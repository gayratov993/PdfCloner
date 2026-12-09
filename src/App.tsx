import React, { useCallback, useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ConfigSidebar, type SidebarTab } from './components/ConfigSidebar';
import { ExeSetupModal } from './components/ExeSetupModal';
import { PdfCanvasStage } from './components/PdfCanvasStage';
import { ResultsPanel } from './components/ResultsPanel';
import { TopBar, type ActiveNavSection } from './components/TopBar';
import type {
  AppLanguage,
  ClonerConfig,
  ExtractedTextItem,
  GeneratedClone,
  PageDimension,
} from './types/pdfCloner';
import { sanitizeFilenameBase, validateClonerConfig } from './utils/clonerMath';
import { t } from './utils/i18n';
import {
  createClonesZip,
  generatePdfClones,
  inspectPdfDocument,
  triggerBrowserDownload,
} from './utils/pdfEngine';
import { createSamplePdfBytes } from './utils/samplePdf';

interface ElectronBridge {
  isDesktopExe: boolean;
  saveClonesToFolder: (
    files: Array<{ filename: string; bytes: number[] }>
  ) => Promise<{ canceled: boolean; savedCount: number; folderPath: string | null }>;
}

interface DirectoryPickerWindow extends Window {
  electronAPI?: ElectronBridge;
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<{
    getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<{
      createWritable: () => Promise<{
        write: (data: BufferSource) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  }>;
}

const DEFAULT_CONFIG: ClonerConfig = {
  placement: {
    mode: 'anchor',
    selectedAnchorId: null,
    anchorSearchQuery: '',
    relativePosition: 'after',
    gapPt: 8,
    offsetX: 0,
    offsetY: 0,
    manualPageIndex: 0,
    manualX: 420,
    manualY: 765,
    pageScope: 'current',
    customPageRange: '1',
  },
  numbering: {
    cloneCount: 10,
    startNumber: 1,
    zeroPad: 0,
    template: '{n}',
    fontFamily: 'sans',
    fontSize: 13,
    bold: true,
    colorHex: '#0F172A',
    maskBackground: false,
  },
  naming: {
    baseName: 'azizjonslayd',
    preset: 'dash',
    customPattern: '{name}-{n}',
    padFilenameNumber: false,
  },
};

export default function App() {
  const [lang, setLang] = useState<AppLanguage>('uz');
  const [activeNav, setActiveNav] = useState<ActiveNavSection>('workspace');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('placement');
  const [exeModalOpen, setExeModalOpen] = useState(false);

  const [sourceBytes, setSourceBytes] = useState<Uint8Array | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<PageDimension[]>([]);
  const [textItems, setTextItems] = useState<ExtractedTextItem[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [previewCloneIndex, setPreviewCloneIndex] = useState(0);

  const [config, setConfig] = useState<ClonerConfig>(DEFAULT_CONFIG);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [generatedClones, setGeneratedClones] = useState<GeneratedClone[]>([]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copy = t(lang);
  const win = window as DirectoryPickerWindow;
  const isDesktopExe = Boolean(win.electronAPI?.isDesktopExe);

  const loadPdfFromBytes = useCallback(async (bytes: Uint8Array, rawFilename: string) => {
    setIsLoadingPdf(true);
    setLoadError(null);
    setSaveNotice(null);
    try {
      const inspected = await inspectPdfDocument(bytes);
      setSourceBytes(bytes);
      setPdfDoc(inspected.pdfDoc);
      setPages(inspected.pages);
      setTextItems(inspected.textItems);
      setCurrentPageIndex(0);
      setPreviewCloneIndex(0);
      setGeneratedClones([]);

      // Pick a smart initial anchor ("Nusxa" if present, else first text item)
      const preferredAnchor =
        inspected.textItems.find((item) => item.text.toLowerCase().includes('nusxa')) ??
        inspected.textItems[0] ??
        null;

      setConfig((prev) => ({
        ...prev,
        placement: {
          ...prev.placement,
          selectedAnchorId: preferredAnchor ? preferredAnchor.id : null,
          mode: preferredAnchor ? 'anchor' : 'manual',
          anchorSearchQuery: '',
        },
        naming: {
          ...prev.naming,
          baseName: sanitizeFilenameBase(rawFilename),
        },
      }));
      setActiveNav('workspace');
    } catch (err) {
      console.error('Failed to load PDF:', err);
      setLoadError(
        err instanceof Error
          ? err.message
          : 'PDF faylni o‘qishda xatolik yuz berdi. Boshqa PDF fayl tanlab ko‘ring.'
      );
    } finally {
      setIsLoadingPdf(false);
    }
  }, []);

  const handleFileSelected = async (file: File) => {
    const buffer = await file.arrayBuffer();
    await loadPdfFromBytes(new Uint8Array(buffer), file.name);
  };

  const handleLoadSample = async () => {
    setIsLoadingPdf(true);
    try {
      const sampleBytes = await createSamplePdfBytes();
      await loadPdfFromBytes(sampleBytes, 'azizjonslayd.pdf');
    } catch (err) {
      console.error('Sample PDF error:', err);
      setLoadError('Namuna PDF yaratishda xatolik yuz berdi.');
      setIsLoadingPdf(false);
    }
  };

  const handleSelectNav = (section: ActiveNavSection) => {
    setActiveNav(section);
    if (section === 'naming') {
      setSidebarTab('naming');
    } else if (section === 'workspace') {
      setSidebarTab('placement');
    }
  };

  const validationIssues = useMemo(
    () => validateClonerConfig(config, Boolean(sourceBytes), pages.length, textItems),
    [config, sourceBytes, pages.length, textItems]
  );

  const handleGenerate = async () => {
    if (!sourceBytes || validationIssues.length > 0) return;
    setIsGenerating(true);
    setGenerationProgress({ done: 0, total: config.numbering.cloneCount });
    setSaveNotice(null);
    try {
      const clones = await generatePdfClones(
        sourceBytes,
        pages,
        textItems,
        currentPageIndex,
        config,
        (done, total) => setGenerationProgress({ done, total })
      );
      setGeneratedClones(clones);
      setActiveNav('results');
    } catch (err) {
      console.error('Clone generation error:', err);
      setLoadError(
        err instanceof Error ? err.message : 'PDF klonlarni yaratishda xatolik yuz berdi.'
      );
    } finally {
      setIsGenerating(false);
      setGenerationProgress(null);
    }
  };

  const handleDownloadZip = async () => {
    if (generatedClones.length === 0) return;
    const zipBlob = await createClonesZip(generatedClones);
    const base = sanitizeFilenameBase(config.naming.baseName);
    triggerBrowserDownload(zipBlob, `${base}-clones.zip`);
  };

  const handleSaveToFolder = async () => {
    if (generatedClones.length === 0) return;
    setSaveNotice(null);

    // 1. Electron Desktop .EXE native folder dialog
    if (win.electronAPI?.saveClonesToFolder) {
      const payload = generatedClones.map((c) => ({
        filename: c.filename,
        bytes: Array.from(c.bytes),
      }));
      const res = await win.electronAPI.saveClonesToFolder(payload);
      if (!res.canceled) {
        setSaveNotice(`${res.savedCount} ${copy.savedToFolderSuccess} (${res.folderPath})`);
      }
      return;
    }

    // 2. Browser File System Access API
    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await win.showDirectoryPicker({ mode: 'readwrite' });
        for (const clone of generatedClones) {
          const fileHandle = await dirHandle.getFileHandle(clone.filename, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(clone.bytes.slice().buffer);
          await writable.close();
        }
        setSaveNotice(`${generatedClones.length} ${copy.savedToFolderSuccess}`);
        return;
      } catch (err) {
        // User cancelled or blocked inside sandboxed iframe
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    setSaveNotice(copy.folderApiUnsupported);
  };

  const handleDownloadOne = (clone: GeneratedClone) => {
    triggerBrowserDownload(clone.bytes.slice(), clone.filename);
  };

  const clampedPreviewIndex = Math.min(previewCloneIndex, Math.max(0, config.numbering.cloneCount - 1));

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900 lg:overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        aria-label="Upload PDF file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = '';
        }}
      />

      <TopBar
        lang={lang}
        activeSection={activeNav}
        resultsCount={generatedClones.length}
        onSelectSection={handleSelectNav}
        onOpenExeModal={() => setExeModalOpen(true)}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />

      {/* Mobile Secondary Navigation */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => handleSelectNav('workspace')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
            activeNav === 'workspace' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
          }`}
        >
          {copy.navWorkspace}
        </button>
        <button
          type="button"
          onClick={() => handleSelectNav('results')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
            activeNav === 'results' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
          }`}
        >
          {copy.navResults} {generatedClones.length > 0 ? `(${generatedClones.length})` : ''}
        </button>
        <button
          type="button"
          onClick={() => setExeModalOpen(true)}
          className="px-3 py-1.5 text-xs font-semibold rounded-md text-slate-600 whitespace-nowrap"
        >
          {copy.navExe}
        </button>
      </div>

      {loadError && (
        <div role="alert" className="bg-red-50 border-b border-red-200 px-6 py-2.5 text-xs text-red-800 flex items-center justify-between">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            className="text-red-700 font-semibold hover:underline cursor-pointer"
          >
            {copy.closeBtn}
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <ConfigSidebar
          lang={lang}
          activeTab={sidebarTab}
          onChangeTab={(tab) => {
            setSidebarTab(tab);
            if (activeNav === 'results') setActiveNav('workspace');
          }}
          config={config}
          onChangeConfig={(updater) => setConfig(updater)}
          hasPdf={Boolean(sourceBytes)}
          pages={pages}
          currentPageIndex={currentPageIndex}
          textItems={textItems}
          validationIssues={validationIssues}
          isGenerating={isGenerating}
          generationProgress={generationProgress}
          onGenerate={handleGenerate}
        />

        {activeNav === 'results' ? (
          <ResultsPanel
            lang={lang}
            clones={generatedClones}
            saveNotice={saveNotice}
            onDownloadZip={handleDownloadZip}
            onSaveToFolder={handleSaveToFolder}
            onDownloadOne={handleDownloadOne}
          />
        ) : (
          <PdfCanvasStage
            lang={lang}
            onToggleLang={() => setLang((prev) => (prev === 'uz' ? 'en' : 'uz'))}
            pdfDoc={pdfDoc}
            pages={pages}
            textItems={textItems}
            currentPageIndex={currentPageIndex}
            onChangePage={setCurrentPageIndex}
            zoom={zoom}
            onChangeZoom={setZoom}
            previewCloneIndex={clampedPreviewIndex}
            onChangePreviewCloneIndex={setPreviewCloneIndex}
            config={config}
            onSelectAnchor={(id) =>
              setConfig((prev) => ({
                ...prev,
                placement: { ...prev.placement, mode: 'anchor', selectedAnchorId: id },
              }))
            }
            onSetManualCoords={(pageIndex, xPt, yPt) =>
              setConfig((prev) => ({
                ...prev,
                placement: {
                  ...prev.placement,
                  mode: 'manual',
                  manualPageIndex: pageIndex,
                  manualX: xPt,
                  manualY: yPt,
                },
              }))
            }
            onTriggerUpload={() => fileInputRef.current?.click()}
            onLoadSample={handleLoadSample}
            isLoadingPdf={isLoadingPdf}
            onDropPdfFile={handleFileSelected}
          />
        )}
      </main>

      <ExeSetupModal
        lang={lang}
        open={exeModalOpen}
        isDesktopExe={isDesktopExe}
        onClose={() => setExeModalOpen(false)}
      />
    </div>
  );
}
