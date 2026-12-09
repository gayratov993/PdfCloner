import React, { useEffect, useMemo, useRef } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AppLanguage,
  ClonerConfig,
  ExtractedTextItem,
  PageDimension,
} from '../types/pdfCloner';
import {
  formatCloneFilename,
  formatCloneNumber,
  resolveTargetStampSpots,
} from '../utils/clonerMath';
import { renderPdfPageToCanvas } from '../utils/pdfEngine';
import { t } from '../utils/i18n';

interface PdfCanvasStageProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  pdfDoc: PDFDocumentProxy | null;
  pages: PageDimension[];
  textItems: ExtractedTextItem[];
  currentPageIndex: number;
  onChangePage: (pageIdx: number) => void;
  zoom: number;
  onChangeZoom: (zoom: number) => void;
  previewCloneIndex: number;
  onChangePreviewCloneIndex: (idx: number) => void;
  config: ClonerConfig;
  onSelectAnchor: (id: string) => void;
  onSetManualCoords: (pageIndex: number, xPt: number, yPt: number) => void;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
  isLoadingPdf: boolean;
  onDropPdfFile: (file: File) => void;
}

export const PdfCanvasStage: React.FC<PdfCanvasStageProps> = ({
  lang,
  onToggleLang,
  pdfDoc,
  pages,
  textItems,
  currentPageIndex,
  onChangePage,
  zoom,
  onChangeZoom,
  previewCloneIndex,
  onChangePreviewCloneIndex,
  config,
  onSelectAnchor,
  onSetManualCoords,
  onTriggerUpload,
  onLoadSample,
  isLoadingPdf,
  onDropPdfFile,
}) => {
  const copy = t(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = React.useState(false);

  const currentPageDim = pages[currentPageIndex] ?? { pageIndex: 0, width: 595.28, height: 841.89 };

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    renderPdfPageToCanvas(pdfDoc, currentPageIndex, canvasRef.current, zoom).catch((err) => {
      console.error('PDF page render error:', err);
    });
  }, [pdfDoc, currentPageIndex, zoom]);

  const currentPageTextItems = useMemo(
    () => textItems.filter((item) => item.pageIndex === currentPageIndex),
    [textItems, currentPageIndex]
  );

  const previewText = useMemo(
    () => formatCloneNumber(previewCloneIndex, config.numbering),
    [previewCloneIndex, config.numbering]
  );

  const previewFilename = useMemo(
    () => formatCloneFilename(previewCloneIndex, config.numbering, config.naming),
    [previewCloneIndex, config.numbering, config.naming]
  );

  const activeSpotsForCurrentPage = useMemo(() => {
    const spots = resolveTargetStampSpots(config, pages, textItems, currentPageIndex, previewText);
    return spots.filter((s) => s.pageIndex === currentPageIndex);
  }, [config, pages, textItems, currentPageIndex, previewText]);

  const handleCanvasSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pdfDoc || config.placement.mode !== 'manual') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickXPx = e.clientX - rect.left;
    const clickYPx = e.clientY - rect.top;
    const xPt = clickXPx / zoom;
    const yPt = currentPageDim.height - clickYPx / zoom;
    onSetManualCoords(currentPageIndex, Math.round(xPt), Math.round(yPt));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) {
      onDropPdfFile(file);
    }
  };

  return (
    <section
      className="flex-1 flex flex-col min-w-0 bg-slate-100 lg:h-full overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
    >
      {/* Workbench Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Page & Zoom Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 border border-slate-200 rounded-lg p-0.5 bg-slate-50">
            <button
              type="button"
              aria-label="Previous page"
              disabled={!pdfDoc || currentPageIndex <= 0}
              onClick={() => onChangePage(Math.max(0, currentPageIndex - 1))}
              className="p-1.5 rounded text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
              {copy.pageLabel} {pdfDoc ? currentPageIndex + 1 : 0}/{pages.length}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={!pdfDoc || currentPageIndex >= pages.length - 1}
              onClick={() => onChangePage(Math.min(pages.length - 1, currentPageIndex + 1))}
              className="p-1.5 rounded text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 border border-slate-200 rounded-lg p-0.5 bg-slate-50">
            <button
              type="button"
              aria-label={copy.zoomOut}
              disabled={!pdfDoc || zoom <= 0.6}
              onClick={() => onChangeZoom(Math.max(0.6, Number((zoom - 0.15).toFixed(2))))}
              className="p-1.5 rounded text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label={copy.zoomIn}
              disabled={!pdfDoc || zoom >= 2.2}
              onClick={() => onChangeZoom(Math.min(2.2, Number((zoom + 0.15).toFixed(2))))}
              className={`p-1.5 rounded text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed`}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Clone Scrubber & Language Switcher */}
        <div className="flex items-center gap-3 flex-wrap">
          {pdfDoc && (
            <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50">
              <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                {copy.previewCloneLabel}:
              </span>
              <button
                type="button"
                aria-label="Previous clone preview"
                disabled={previewCloneIndex <= 0}
                onClick={() => onChangePreviewCloneIndex(Math.max(0, previewCloneIndex - 1))}
                className="p-1 rounded hover:bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="preview-clone-counter"
                className="text-xs font-mono font-semibold tabular-nums text-slate-900 min-w-[44px] text-center"
              >
                {previewCloneIndex + 1}/{config.numbering.cloneCount}
              </span>
              <button
                type="button"
                aria-label="Next clone preview"
                disabled={previewCloneIndex >= config.numbering.cloneCount - 1}
                onClick={() =>
                  onChangePreviewCloneIndex(Math.min(config.numbering.cloneCount - 1, previewCloneIndex + 1))
                }
                className="p-1 rounded hover:bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span
                data-testid="preview-filename-readout"
                className="text-xs font-mono text-blue-700 font-medium hidden sm:inline truncate max-w-[200px]"
              >
                {previewFilename}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Switch language"
            className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {lang === 'uz' ? 'O‘Z / EN' : 'EN / O‘Z'}
          </button>
        </div>
      </div>

      {/* Main Canvas Stage */}
      <div className="flex-1 overflow-auto p-4 md:p-8 flex items-start justify-center relative">
        {isDraggingFile && (
          <div className="absolute inset-4 z-30 border-2 border-dashed border-blue-600 bg-blue-50/90 rounded-xl flex items-center justify-center pointer-events-none">
            <p className="text-sm font-semibold text-blue-800">{copy.dropTitle}</p>
          </div>
        )}

        {isLoadingPdf ? (
          <div className="my-auto bg-white border border-slate-200 rounded-xl p-10 max-w-md w-full text-center space-y-3">
            <div className="w-10 h-10 mx-auto rounded-lg bg-slate-100 animate-pulse" />
            <p className="text-sm font-semibold text-slate-900">PDF tahlil qilinmoqda...</p>
            <p className="text-xs text-slate-500">Matn koordinatalari va sahifalar tayyorlanmoqda.</p>
          </div>
        ) : !pdfDoc ? (
          <div className="my-auto bg-white border border-slate-200 rounded-xl p-8 md:p-10 max-w-lg w-full text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <FilePlus2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900 text-balance">{copy.dropTitle}</h1>
              <p className="text-sm text-slate-600 leading-relaxed">{copy.dropSubtitle}</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onTriggerUpload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{copy.choosePdfBtn}</span>
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>{copy.loadSample}</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="pdf-page-container"
            onClick={handleCanvasSurfaceClick}
            style={{
              width: `${Math.floor(currentPageDim.width * zoom)}px`,
              height: `${Math.floor(currentPageDim.height * zoom)}px`,
            }}
            className={`relative bg-white shadow-sm border border-slate-300 shrink-0 select-none ${
              config.placement.mode === 'manual' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          >
            <canvas ref={canvasRef} data-testid="pdf-render-canvas" className="block" />

            {/* Interactive Text Hitboxes in Anchor Mode */}
            {config.placement.mode === 'anchor' &&
              currentPageTextItems.map((item) => {
                const isSelected = item.id === config.placement.selectedAnchorId;
                const leftPx = item.x * zoom;
                const topPx = (currentPageDim.height - item.y - item.height) * zoom;
                const widthPx = Math.max(12, item.width * zoom);
                const heightPx = Math.max(12, item.height * zoom * 1.15);

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Select text: ${item.text}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAnchor(item.id);
                    }}
                    style={{
                      left: `${leftPx}px`,
                      top: `${topPx}px`,
                      width: `${widthPx}px`,
                      height: `${heightPx}px`,
                    }}
                    className={`absolute rounded-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-500/15 ring-2 ring-blue-600'
                        : 'hover:bg-blue-500/10 hover:ring-1 hover:ring-blue-400'
                    }`}
                  />
                );
              })}

            {/* Live Rendered Stamp Preview Overlay */}
            {activeSpotsForCurrentPage.map((spot, idx) => {
              const fontPx = config.numbering.fontSize * zoom;
              const leftPx = spot.x * zoom;
              // PDF baseline Y -> CSS baseline offset approximation
              const topPx = (currentPageDim.height - spot.y - config.numbering.fontSize * 0.82) * zoom;

              return (
                <React.Fragment key={idx}>
                  {spot.maskBox && (
                    <div
                      style={{
                        left: `${spot.maskBox.x * zoom}px`,
                        top: `${(currentPageDim.height - spot.maskBox.y - spot.maskBox.height) * zoom}px`,
                        width: `${spot.maskBox.width * zoom}px`,
                        height: `${spot.maskBox.height * zoom}px`,
                      }}
                      className="absolute bg-white pointer-events-none"
                    />
                  )}
                  <div
                    data-testid="live-stamp-preview"
                    style={{
                      left: `${leftPx}px`,
                      top: `${topPx}px`,
                      fontSize: `${fontPx}px`,
                      lineHeight: 1.1,
                      color: config.numbering.colorHex,
                      fontWeight: config.numbering.bold ? 700 : 400,
                      fontFamily:
                        config.numbering.fontFamily === 'mono'
                          ? 'var(--font-mono)'
                          : config.numbering.fontFamily === 'serif'
                          ? 'Georgia, serif'
                          : 'var(--font-sans)',
                    }}
                    className={`absolute pointer-events-none whitespace-nowrap px-1 -mx-1 rounded-xs ring-1 ring-blue-600/70 ${
                      config.numbering.maskBackground ? 'bg-white' : 'bg-blue-50/40'
                    }`}
                  >
                    {previewText}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
