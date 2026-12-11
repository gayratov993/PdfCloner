import type {
  AnchorRelativePosition,
  ClonerConfig,
  ComputedStampSpot,
  ExtractedTextItem,
  FileNamingConfig,
  NumberingConfig,
  PageDimension,
  ValidationIssue,
} from '../types/pdfCloner';

export const NUMBER_PRESETS: Array<{ id: string; labelUz: string; labelEn: string; template: string }> = [
  { id: 'plain', labelUz: 'Faqat raqam (1, 2, 3)', labelEn: 'Plain number (1, 2, 3)', template: '{n}' },
  { id: 'nusxa_num', labelUz: 'Nusxa № 1', labelEn: 'Copy № 1', template: 'Nusxa № {n}' },
  { id: 'hash', labelUz: '#1, #2, #3', labelEn: '#1, #2, #3', template: '#{n}' },
  { id: 'parens', labelUz: '(1), (2), (3)', labelEn: '(1), (2), (3)', template: '({n})' },
  { id: 'suffix', labelUz: '1-nusxa', labelEn: 'Copy 1', template: '{n}-nusxa' },
  { id: 'id_code', labelUz: 'ID-01', labelEn: 'ID-01', template: 'ID-{n}' },
];

/**
 * Formats a clone's sequence number with zero-padding and template.
 */
export function formatCloneNumber(cloneIndex: number, config: NumberingConfig): string {
  const raw = config.startNumber + cloneIndex;
  const isNegative = raw < 0;
  const absStr = Math.abs(raw).toString();
  const padded = config.zeroPad > 1 ? absStr.padStart(config.zeroPad, '0') : absStr;
  const numStr = isNegative ? `-${padded}` : padded;
  const template = config.template.trim() || '{n}';
  if (template.includes('{n}')) {
    return template.replace(/\{n\}/g, numStr);
  }
  return `${template}${numStr}`;
}

/**
 * Formats raw numeric string for filename (respects zeroPad if padFilenameNumber is enabled).
 */
export function formatRawNumberForFilename(
  cloneIndex: number,
  numbering: NumberingConfig,
  naming: FileNamingConfig
): string {
  const raw = numbering.startNumber + cloneIndex;
  const isNegative = raw < 0;
  const absStr = Math.abs(raw).toString();
  const padded =
    naming.padFilenameNumber && numbering.zeroPad > 1
      ? absStr.padStart(numbering.zeroPad, '0')
      : absStr;
  return isNegative ? `-${padded}` : padded;
}

/**
 * Strips characters that are illegal in Windows/macOS/Linux filenames.
 */
export function sanitizeFilenameBase(rawBase: string): string {
  const cleaned = rawBase
    .replace(/\.pdf$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'hujjat';
}

/**
 * Produces the output .pdf filename for a clone.
 * Example: baseName="azizjonslayd", preset="dash", num="1" -> "azizjonslayd-1.pdf"
 */
export function formatCloneFilename(
  cloneIndex: number,
  numbering: NumberingConfig,
  naming: FileNamingConfig
): string {
  const safeBase = sanitizeFilenameBase(naming.baseName);
  const numStr = formatRawNumberForFilename(cloneIndex, numbering, naming);

  let stem = `${safeBase}-${numStr}`;
  switch (naming.preset) {
    case 'dash':
      stem = `${safeBase}-${numStr}`;
      break;
    case 'underscore':
      stem = `${safeBase}_${numStr}`;
      break;
    case 'parens':
      stem = `${safeBase} (${numStr})`;
      break;
    case 'prefix':
      stem = `${numStr}-${safeBase}`;
      break;
    case 'custom': {
      const pattern = naming.customPattern.trim() || '{name}-{n}';
      const withName = pattern.replace(/\{name\}/g, safeBase);
      stem = withName.includes('{n}') ? withName.replace(/\{n\}/g, numStr) : `${withName}-${numStr}`;
      break;
    }
  }

  const finalStem = stem.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').trim() || `${safeBase}-${numStr}`;
  return finalStem.toLowerCase().endsWith('.pdf') ? finalStem : `${finalStem}.pdf`;
}

/**
 * Parses a human-friendly 1-based page range like "1, 3-5" into sorted 0-based page indices.
 */
export function parsePageRange(rangeInput: string, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const trimmed = rangeInput.trim().toLowerCase();
  if (!trimmed || trimmed === 'all' || trimmed === '*') {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  const result = new Set<number>();
  const parts = trimmed.split(/[,;]+/);
  for (const part of parts) {
    const token = part.trim();
    if (!token) continue;
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, parseInt(rangeMatch[1], 10));
      const end = Math.min(totalPages, parseInt(rangeMatch[2], 10));
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let p = lo; p <= hi; p += 1) {
        if (p >= 1 && p <= totalPages) {
          result.add(p - 1);
        }
      }
    } else if (/^\d+$/.test(token)) {
      const p = parseInt(token, 10);
      if (p >= 1 && p <= totalPages) {
        result.add(p - 1);
      }
    }
  }

  return Array.from(result).sort((a, b) => a - b);
}

/**
 * Estimates text width in PDF points when exact font metrics aren't loaded yet.
 */
export function estimateTextWidthPt(text: string, fontSize: number, bold = false): number {
  const factor = bold ? 0.62 : 0.56;
  return Math.max(fontSize * 0.5, text.length * fontSize * factor);
}

/**
 * Computes PDF bottom-left coordinates for a stamp relative to an extracted text item.
 */
export function computeAnchorStampSpot(
  anchor: ExtractedTextItem,
  position: AnchorRelativePosition,
  offsetX: number,
  offsetY: number,
  gapPt: number,
  stampWidthPt: number,
  stampHeightPt: number
): ComputedStampSpot {
  let x = anchor.x;
  const y = anchor.y + offsetY;

  if (position === 'before') {
    x = anchor.x - gapPt - stampWidthPt + offsetX;
    return {
      pageIndex: anchor.pageIndex,
      x: Math.max(4, x),
      y,
    };
  }

  if (position === 'after') {
    x = anchor.x + anchor.width + gapPt + offsetX;
    return {
      pageIndex: anchor.pageIndex,
      x,
      y,
    };
  }

  // 'replace' — covers the original anchor box and places the number inside it
  const boxWidth = Math.max(anchor.width + 4, stampWidthPt + 4);
  const boxHeight = Math.max(anchor.height + 4, stampHeightPt + 4);
  return {
    pageIndex: anchor.pageIndex,
    x: anchor.x + offsetX,
    y,
    maskBox: {
      x: anchor.x - 2 + offsetX,
      y: anchor.y - Math.max(3, stampHeightPt * 0.22) + offsetY,
      width: boxWidth,
      height: boxHeight,
    },
  };
}

/**
 * Resolves all page stamp spots for a given PDF document and cloner configuration.
 */
export function resolveTargetStampSpots(
  config: ClonerConfig,
  pages: PageDimension[],
  textItems: ExtractedTextItem[],
  currentPageIndex: number,
  sampleFormattedText: string,
  measuredStampWidthPt?: number
): ComputedStampSpot[] {
  if (pages.length === 0) return [];

  const stampWidthPt =
    typeof measuredStampWidthPt === 'number' && measuredStampWidthPt > 0
      ? measuredStampWidthPt
      : estimateTextWidthPt(
          sampleFormattedText,
          config.numbering.fontSize,
          config.numbering.bold
        );
  const stampHeightPt = config.numbering.fontSize;

  let targetPageIndices: number[] = [];
  if (config.placement.pageScope === 'current') {
    targetPageIndices = [Math.min(Math.max(0, currentPageIndex), pages.length - 1)];
  } else if (config.placement.pageScope === 'all') {
    targetPageIndices = pages.map((p) => p.pageIndex);
  } else {
    targetPageIndices = parsePageRange(config.placement.customPageRange, pages.length);
  }

  if (config.placement.mode === 'anchor') {
    const selectedAnchor = textItems.find((t) => t.id === config.placement.selectedAnchorId);
    if (!selectedAnchor) return [];

    // If scope is 'current' or anchor's page only when on its page, match anchor on each target page if text matches,
    // or fallback to the selected anchor's relative coordinates on those pages.
    return targetPageIndices.map((pageIdx) => {
      const samePageMatch =
        pageIdx === selectedAnchor.pageIndex
          ? selectedAnchor
          : textItems.find(
              (item) =>
                item.pageIndex === pageIdx &&
                item.text.trim().toLowerCase() === selectedAnchor.text.trim().toLowerCase()
            ) ?? { ...selectedAnchor, pageIndex: pageIdx };

      return computeAnchorStampSpot(
        samePageMatch,
        config.placement.relativePosition,
        config.placement.offsetX,
        config.placement.offsetY,
        config.placement.gapPt,
        stampWidthPt,
        stampHeightPt
      );
    });
  }

  // Manual placement mode
  return targetPageIndices.map((pageIdx) => {
    const dim = pages[pageIdx] ?? pages[0];
    const xMin = dim.viewBox?.[0] ?? 0;
    const yMin = dim.viewBox?.[1] ?? 0;
    const xMax = dim.viewBox?.[2] ?? dim.width;
    const yMax = dim.viewBox?.[3] ?? dim.height;

    const clampedX = Math.min(Math.max(xMin + 4, config.placement.manualX + config.placement.offsetX), xMax - 8);
    const clampedY = Math.min(Math.max(yMin + 4, config.placement.manualY + config.placement.offsetY), yMax - 8);
    return {
      pageIndex: pageIdx,
      x: clampedX,
      y: clampedY,
      maskBox: config.numbering.maskBackground
        ? {
            x: clampedX - 3,
            y: clampedY - Math.max(3, stampHeightPt * 0.22),
            width: stampWidthPt + 6,
            height: stampHeightPt + 6,
          }
        : undefined,
    };
  });
}

/**
 * Validates configuration before batch cloning.
 */
export function validateClonerConfig(
  config: ClonerConfig,
  hasPdfLoaded: boolean,
  totalPages: number,
  textItems: ExtractedTextItem[]
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!hasPdfLoaded) {
    issues.push({
      field: 'file',
      messageUz: 'Avval kompyuterdan PDF fayl tanlang yoki namuna PDF yuklang.',
      messageEn: 'Select a PDF file first or load the sample PDF.',
    });
    return issues;
  }

  if (!Number.isInteger(config.numbering.cloneCount) || config.numbering.cloneCount < 1 || config.numbering.cloneCount > 500) {
    issues.push({
      field: 'cloneCount',
      messageUz: 'Klonlar soni 1 dan 500 gacha butun son bo‘lishi kerak.',
      messageEn: 'Clone count must be an integer between 1 and 500.',
    });
  }

  if (!config.naming.baseName.trim()) {
    issues.push({
      field: 'baseName',
      messageUz: 'Chiquvchi fayl nomini kiriting (masalan: azizjonslayd).',
      messageEn: 'Enter an output base filename.',
    });
  }

  if (config.placement.mode === 'anchor') {
    const found = textItems.some((t) => t.id === config.placement.selectedAnchorId);
    if (!found) {
      issues.push({
        field: 'anchor',
        messageUz: 'Raqam qo‘yiladigan tayanch matnni PDF ustidan yoki ro‘yxatdan tanlang.',
        messageEn: 'Select an anchor text from the PDF preview or text list.',
      });
    }
  }

  if (config.placement.pageScope === 'custom') {
    const pages = parsePageRange(config.placement.customPageRange, totalPages);
    if (pages.length === 0) {
      issues.push({
        field: 'pageRange',
        messageUz: `Sahifa oralig‘i noto‘g‘ri (1 dan ${totalPages} gacha, masalan: 1, 2-3).`,
        messageEn: `Invalid page range (use 1 to ${totalPages}, e.g. 1, 2-3).`,
      });
    }
  }

  return issues;
}

export function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 0.06, g: 0.09, b: 0.16 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
