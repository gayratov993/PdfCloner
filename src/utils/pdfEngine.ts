import * as pdfjsLib from 'pdfjs-dist';
import type { PageViewport, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import JSZip from 'jszip';
import type {
  ClonerConfig,
  ExtractedTextItem,
  GeneratedClone,
  PageDimension,
  StampFontFamily,
} from '../types/pdfCloner';
import {
  estimateTextWidthPt,
  formatCloneFilename,
  formatCloneNumber,
  hexToRgbNormalized,
  resolveTargetStampSpots,
} from './clonerMath';

// Configure PDF.js worker locally (works offline & inside Electron .exe)
pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.min.mjs';

export interface InspectedPdf {
  pdfDoc: PDFDocumentProxy;
  pages: PageDimension[];
  textItems: ExtractedTextItem[];
}

export function getStampCssFontFamily(family: StampFontFamily): string {
  switch (family) {
    case 'times':
      return 'PDFTimesNewRoman';
    case 'serif':
      return 'PDFSerif';
    case 'mono':
      return 'PDFMono';
    case 'sans':
    default:
      return 'PDFSans';
  }
}

let previewFontsPromise: Promise<void> | null = null;

export function ensurePreviewFontsLoaded(): Promise<void> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve();
  }
  if (previewFontsPromise) return previewFontsPromise;

  const definitions: Array<{ family: string; url: string; weight: string }> = [
    { family: 'PDFTimesNewRoman', url: './fonts/LiberationSerif-Regular.ttf', weight: '400' },
    { family: 'PDFTimesNewRoman', url: './fonts/LiberationSerif-Bold.ttf', weight: '700' },
    { family: 'PDFSans', url: './fonts/DejaVuSans.ttf', weight: '400' },
    { family: 'PDFSans', url: './fonts/DejaVuSans-Bold.ttf', weight: '700' },
    { family: 'PDFSerif', url: './fonts/DejaVuSerif.ttf', weight: '400' },
    { family: 'PDFSerif', url: './fonts/DejaVuSerif-Bold.ttf', weight: '700' },
    { family: 'PDFMono', url: './fonts/JetBrainsMono-Regular.ttf', weight: '400' },
    { family: 'PDFMono', url: './fonts/JetBrainsMono-Regular.ttf', weight: '700' },
  ];

  previewFontsPromise = Promise.all(
    definitions.map(async (def) => {
      try {
        const face = new FontFace(def.family, `url(${def.url})`, { weight: def.weight });
        const loaded = await face.load();
        document.fonts.add(loaded);
      } catch {
        // Fallback gracefully if a font cannot load
      }
    })
  ).then(() => undefined);

  return previewFontsPromise;
}

let measureCanvasCtx: CanvasRenderingContext2D | null = null;

export function measureTextWidthPt(
  text: string,
  family: StampFontFamily,
  fontSize: number,
  bold: boolean
): number {
  if (typeof document === 'undefined') {
    return estimateTextWidthPt(text, fontSize, bold);
  }
  if (!measureCanvasCtx) {
    const c = document.createElement('canvas');
    measureCanvasCtx = c.getContext('2d');
  }
  if (!measureCanvasCtx) {
    return estimateTextWidthPt(text, fontSize, bold);
  }
  const cssFamily = getStampCssFontFamily(family);
  measureCanvasCtx.font = `${bold ? 700 : 400} ${fontSize}px "${cssFamily}", serif`;
  const width = measureCanvasCtx.measureText(text).width;
  return width > 0 ? width : estimateTextWidthPt(text, fontSize, bold);
}

export async function inspectPdfDocument(pdfBytes: Uint8Array): Promise<InspectedPdf> {
  const loadingTask = pdfjsLib.getDocument({
    data: pdfBytes.slice(),
    useWorkerFetch: false,
  });

  const pdfDoc = await loadingTask.promise;
  const pages: PageDimension[] = [];
  const textItems: ExtractedTextItem[] = [];

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const pageIndex = pageNum - 1;
    const rawView = page.view as [number, number, number, number];

    pages.push({
      pageIndex,
      width: viewport.width,
      height: viewport.height,
      viewBox: [rawView[0], rawView[1], rawView[2], rawView[3]],
      rotate: page.rotate,
    });

    const content = await page.getTextContent();
    let idxCounter = 0;

    for (const rawItem of content.items) {
      if (!('str' in rawItem)) continue;
      const text = rawItem.str;
      if (!text || !text.trim()) continue;

      // transform: [scaleX, skewY, skewX, scaleY, translateX, translateY]
      const tx = rawItem.transform;
      const fontSize = Math.max(6, Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 12);
      const x = tx[4];
      const y = tx[5];
      const width = Math.max(4, rawItem.width || text.length * fontSize * 0.5);
      const height = Math.max(fontSize, rawItem.height || fontSize);

      textItems.push({
        id: `p${pageIndex}-i${idxCounter++}`,
        pageIndex,
        text,
        x,
        y,
        width,
        height,
        fontSize,
      });
    }
  }

  return { pdfDoc, pages, textItems };
}

let activeRenderTask: RenderTask | null = null;

export async function renderPdfPageToCanvas(
  pdfDoc: PDFDocumentProxy,
  pageIndex: number,
  canvas: HTMLCanvasElement,
  scale: number
): Promise<PageViewport | null> {
  if (activeRenderTask) {
    try {
      activeRenderTask.cancel();
    } catch {
      // ignore cancellation error
    }
    activeRenderTask = null;
  }

  const page = await pdfDoc.getPage(pageIndex + 1);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const viewport = page.getViewport({ scale });

  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const task = page.render({
    canvas,
    viewport,
    canvasContext: ctx,
  });
  activeRenderTask = task;

  try {
    await task.promise;
    return viewport;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'RenderingCancelledException') {
      return null;
    }
    throw err;
  } finally {
    if (activeRenderTask === task) {
      activeRenderTask = null;
    }
  }
}

const fontBytesCache = new Map<string, Uint8Array>();

async function loadStampFontBytes(family: StampFontFamily, bold: boolean): Promise<Uint8Array> {
  let path = './fonts/DejaVuSans.ttf';
  if (family === 'times') {
    path = bold ? './fonts/LiberationSerif-Bold.ttf' : './fonts/LiberationSerif-Regular.ttf';
  } else if (family === 'sans') {
    path = bold ? './fonts/DejaVuSans-Bold.ttf' : './fonts/DejaVuSans.ttf';
  } else if (family === 'serif') {
    path = bold ? './fonts/DejaVuSerif-Bold.ttf' : './fonts/DejaVuSerif.ttf';
  } else if (family === 'mono') {
    path = './fonts/JetBrainsMono-Regular.ttf';
  }

  const cached = fontBytesCache.get(path);
  if (cached) return cached;

  const resp = await fetch(path);
  if (!resp.ok) {
    throw new Error(`Shrift fayli yuklanmadi: ${path}`);
  }
  const bytes = new Uint8Array(await resp.arrayBuffer());
  fontBytesCache.set(path, bytes);
  return bytes;
}

export async function generatePdfClones(
  sourcePdfBytes: Uint8Array,
  pages: PageDimension[],
  textItems: ExtractedTextItem[],
  currentPageIndex: number,
  config: ClonerConfig,
  onProgress?: (completed: number, total: number) => void
): Promise<GeneratedClone[]> {
  const fontBytes = await loadStampFontBytes(config.numbering.fontFamily, config.numbering.bold);
  const { r, g, b } = hexToRgbNormalized(config.numbering.colorHex);
  const textColor = rgb(r, g, b);
  const whiteColor = rgb(1, 1, 1);

  const total = config.numbering.cloneCount;
  const results: GeneratedClone[] = [];

  for (let i = 0; i < total; i += 1) {
    const formattedText = formatCloneNumber(i, config.numbering);
    const filename = formatCloneFilename(i, config.numbering, config.naming);

    const doc = await PDFDocument.load(sourcePdfBytes);
    doc.registerFontkit(fontkit);
    const embeddedFont = await doc.embedFont(fontBytes, { subset: true });

    // Measure exact width with the actual embedded TTF font
    const exactWidth = embeddedFont.widthOfTextAtSize(formattedText, config.numbering.fontSize);

    // Resolve spots with exact width so 'before', 'after', and 'replace' match preview identically
    const baseSpots = resolveTargetStampSpots(
      config,
      pages,
      textItems,
      currentPageIndex,
      formattedText,
      exactWidth
    );
    const pdfPages = doc.getPages();

    for (const spot of baseSpots) {
      const targetPage = pdfPages[spot.pageIndex];
      if (!targetPage) continue;

      let maskBox = spot.maskBox;
      if (config.numbering.maskBackground && !maskBox) {
        maskBox = {
          x: spot.x - 3,
          y: spot.y - Math.max(3, config.numbering.fontSize * 0.22),
          width: exactWidth + 6,
          height: config.numbering.fontSize + 6,
        };
      }

      if (maskBox) {
        targetPage.drawRectangle({
          x: maskBox.x,
          y: maskBox.y,
          width: Math.max(maskBox.width, exactWidth + 6),
          height: maskBox.height,
          color: whiteColor,
        });
      }

      targetPage.drawText(formattedText, {
        x: spot.x,
        y: spot.y,
        size: config.numbering.fontSize,
        font: embeddedFont,
        color: textColor,
      });
    }

    const outBytes = await doc.save();
    results.push({
      index: i,
      rawNumber: config.numbering.startNumber + i,
      displayNumber: formattedText,
      filename,
      bytes: outBytes,
      sizeBytes: outBytes.byteLength,
    });

    if (onProgress) {
      onProgress(i + 1, total);
    }

    // Keep browser responsive on large batches
    if (i % 4 === 3) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  return results;
}

export async function createClonesZip(clones: GeneratedClone[]): Promise<Blob> {
  const zip = new JSZip();
  for (const clone of clones) {
    zip.file(clone.filename, clone.bytes);
  }
  return await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export function triggerBrowserDownload(blobOrBytes: Blob | Uint8Array, filename: string): void {
  const blob =
    blobOrBytes instanceof Blob
      ? blobOrBytes
      : new Blob([blobOrBytes.slice().buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
