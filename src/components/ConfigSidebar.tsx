import React, { useMemo } from 'react';
import { Crosshair, FileText, Hash, Layers, Search, Type } from 'lucide-react';
import type {
  AnchorRelativePosition,
  AppLanguage,
  ClonerConfig,
  ExtractedTextItem,
  FilenamePatternPreset,
  PageDimension,
  StampFontFamily,
  ValidationIssue,
} from '../types/pdfCloner';
import {
  formatCloneFilename,
  formatCloneNumber,
  NUMBER_PRESETS,
} from '../utils/clonerMath';
import { t } from '../utils/i18n';

export type SidebarTab = 'placement' | 'numbering' | 'naming';

interface ConfigSidebarProps {
  lang: AppLanguage;
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  config: ClonerConfig;
  onChangeConfig: (updater: (prev: ClonerConfig) => ClonerConfig) => void;
  hasPdf: boolean;
  pages: PageDimension[];
  currentPageIndex: number;
  textItems: ExtractedTextItem[];
  validationIssues: ValidationIssue[];
  isGenerating: boolean;
  generationProgress: { done: number; total: number } | null;
  onGenerate: () => void;
}

const COLOR_SWATCHES = ['#0F172A', '#1D4ED8', '#DC2626', '#15803D', '#475569'];
const CLONE_COUNT_PRESETS = [5, 10, 20, 50];

export const ConfigSidebar: React.FC<ConfigSidebarProps> = ({
  lang,
  activeTab,
  onChangeTab,
  config,
  onChangeConfig,
  hasPdf,
  pages,
  currentPageIndex,
  textItems,
  validationIssues,
  isGenerating,
  generationProgress,
  onGenerate,
}) => {
  const copy = t(lang);

  const filteredTextItems = useMemo(() => {
    const query = config.placement.anchorSearchQuery.trim().toLowerCase();
    const list = textItems.filter((item) => {
      if (!query) return item.pageIndex === currentPageIndex;
      return item.text.toLowerCase().includes(query);
    });
    return list.slice(0, 80);
  }, [textItems, config.placement.anchorSearchQuery, currentPageIndex]);

  const selectedAnchor = useMemo(
    () => textItems.find((item) => item.id === config.placement.selectedAnchorId) ?? null,
    [textItems, config.placement.selectedAnchorId]
  );

  const previewFilenameSamples = useMemo(() => {
    const count = Math.max(1, config.numbering.cloneCount);
    const indices = count <= 4 ? Array.from({ length: count }, (_, i) => i) : [0, 1, 2, count - 1];
    return {
      hasEllipsis: count > 4,
      items: indices.map((idx) => ({
        idx,
        filename: formatCloneFilename(idx, config.numbering, config.naming),
        numberText: formatCloneNumber(idx, config.numbering),
      })),
    };
  }, [config.numbering, config.naming]);

  const generateLabel = isGenerating
    ? generationProgress
      ? `${copy.generatingBtn} (${generationProgress.done}/${generationProgress.total})`
      : copy.generatingBtn
    : lang === 'uz'
    ? `${config.numbering.cloneCount} ta ${copy.generateBtn}`
    : `${copy.generateBtn} (${config.numbering.cloneCount})`;

  return (
    <aside className="w-full lg:w-[376px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full overflow-hidden">
      {/* Segmented Section Tabs */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-200 shrink-0">
        <div role="tablist" aria-label="Configuration sections" className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'placement'}
            onClick={() => onChangeTab('placement')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'placement'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.tabPlacement}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'numbering'}
            onClick={() => onChangeTab('numbering')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'numbering'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Hash className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.tabNumbering}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'naming'}
            onClick={() => onChangeTab('naming')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'naming'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.tabNaming}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'placement' && (
          <div className="space-y-5">
            {/* Mode switch */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                {copy.placementModeLabel}
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      placement: { ...prev.placement, mode: 'anchor' },
                    }))
                  }
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    config.placement.mode === 'anchor'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {copy.modeAnchor}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      placement: { ...prev.placement, mode: 'manual' },
                    }))
                  }
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    config.placement.mode === 'manual'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {copy.modeManual}
                </button>
              </div>
            </div>

            {config.placement.mode === 'anchor' ? (
              <>
                {/* Relative Position: Before / After / Replace */}
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-2">
                    {copy.relativePosLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        { value: 'before', label: copy.posBefore },
                        { value: 'after', label: copy.posAfter },
                        { value: 'replace', label: copy.posReplace },
                      ] as Array<{ value: AnchorRelativePosition; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            placement: { ...prev.placement, relativePosition: opt.value },
                          }))
                        }
                        className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          config.placement.relativePosition === opt.value
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search & Select Extracted PDF Text */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="anchor-search" className="text-xs font-semibold text-slate-700">
                      {copy.anchorHint}
                    </label>
                  </div>
                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="anchor-search"
                      type="text"
                      value={config.placement.anchorSearchQuery}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          placement: { ...prev.placement, anchorSearchQuery: e.target.value },
                        }))
                      }
                      placeholder={copy.anchorSearchPlaceholder}
                      className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  {selectedAnchor && (
                    <div className="mb-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 flex items-center justify-between gap-2">
                      <span className="truncate font-medium">
                        {copy.selectedAnchorPrefix} “{selectedAnchor.text}”
                      </span>
                      <span className="text-[11px] font-mono text-blue-700 tabular-nums shrink-0">
                        p.{selectedAnchor.pageIndex + 1}
                      </span>
                    </div>
                  )}

                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-48 overflow-y-auto bg-slate-50/50">
                    {!hasPdf ? (
                      <div className="p-3 text-xs text-slate-500 text-center">PDF yuklanmagan</div>
                    ) : filteredTextItems.length === 0 ? (
                      <div className="p-3 text-xs text-slate-500 text-center">{copy.noTextFound}</div>
                    ) : (
                      filteredTextItems.map((item) => {
                        const isSelected = item.id === config.placement.selectedAnchorId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                placement: { ...prev.placement, selectedAnchorId: item.id },
                              }))
                            }
                            className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-blue-50 text-blue-900 font-semibold'
                                : 'text-slate-700 hover:bg-white'
                            }`}
                          >
                            <span className="truncate">{item.text}</span>
                            <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                              {item.pageIndex + 1}-s
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">{copy.manualHint}</p>
                <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono tabular-nums text-slate-700">
                  {copy.manualCoordsPrefix} X = {Math.round(config.placement.manualX)} pt · Y ={' '}
                  {Math.round(config.placement.manualY)} pt
                </div>
              </div>
            )}

            {/* Fine Offset Controls */}
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
              {config.placement.mode === 'anchor' && (
                <div>
                  <label htmlFor="gap-pt" className="block text-[11px] font-medium text-slate-600 mb-1">
                    {copy.gapLabel}
                  </label>
                  <input
                    id="gap-pt"
                    type="number"
                    value={config.placement.gapPt}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        placement: { ...prev.placement, gapPt: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              )}
              <div>
                <label htmlFor="offset-x" className="block text-[11px] font-medium text-slate-600 mb-1">
                  {copy.offsetXLabel}
                </label>
                <input
                  id="offset-x"
                  type="number"
                  value={config.placement.offsetX}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      placement: { ...prev.placement, offsetX: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label htmlFor="offset-y" className="block text-[11px] font-medium text-slate-600 mb-1">
                  {copy.offsetYLabel}
                </label>
                <input
                  id="offset-y"
                  type="number"
                  value={config.placement.offsetY}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      placement: { ...prev.placement, offsetY: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Page Scope */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Layers className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>{copy.pageScopeLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { value: 'current', label: copy.scopeCurrent },
                    { value: 'all', label: copy.scopeAll },
                    { value: 'custom', label: copy.scopeCustom },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        placement: { ...prev.placement, pageScope: opt.value },
                      }))
                    }
                    className={`py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      config.placement.pageScope === opt.value
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {config.placement.pageScope === 'custom' && (
                <input
                  type="text"
                  aria-label={copy.scopeCustom}
                  value={config.placement.customPageRange}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      placement: { ...prev.placement, customPageRange: e.target.value },
                    }))
                  }
                  placeholder={copy.customRangePlaceholder}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              )}
              {pages.length > 0 && (
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {lang === 'uz' ? `Jami sahifalar: ${pages.length}` : `Total pages: ${pages.length}`}
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'numbering' && (
          <div className="space-y-5">
            {/* Clone Count + Quick Presets */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="clone-count-input" className="text-xs font-semibold text-slate-700">
                  {copy.cloneCountLabel}
                </label>
                <div className="flex items-center gap-1">
                  {CLONE_COUNT_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          numbering: { ...prev.numbering, cloneCount: n },
                        }))
                      }
                      className={`px-2 py-1 text-[11px] font-mono font-semibold rounded border transition-colors cursor-pointer tabular-nums ${
                        config.numbering.cloneCount === n
                          ? 'bg-blue-50 border-blue-600 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="clone-count-input"
                type="number"
                min={1}
                max={500}
                value={config.numbering.cloneCount}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    numbering: {
                      ...prev.numbering,
                      cloneCount: Math.max(1, Math.min(500, parseInt(e.target.value || '1', 10) || 1)),
                    },
                  }))
                }
                className="w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* Start Number & Padding */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="start-number-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {copy.startNumLabel}
                </label>
                <input
                  id="start-number-input"
                  type="number"
                  value={config.numbering.startNumber}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      numbering: { ...prev.numbering, startNumber: parseInt(e.target.value || '1', 10) || 1 },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {copy.zeroPadLabel}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                  {[
                    { pad: 0, label: '1' },
                    { pad: 2, label: '01' },
                    { pad: 3, label: '001' },
                  ].map((opt) => (
                    <button
                      key={opt.pad}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          numbering: { ...prev.numbering, zeroPad: opt.pad },
                        }))
                      }
                      className={`py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
                        config.numbering.zeroPad === opt.pad
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Ready-made Number Presets */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                {copy.readyPresetsLabel}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {NUMBER_PRESETS.map((preset) => {
                  const active = config.numbering.template === preset.template;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          numbering: { ...prev.numbering, template: preset.template },
                        }))
                      }
                      className={`text-left px-2.5 py-2 text-xs rounded-lg border transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-blue-50 border-blue-600 text-blue-800 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {lang === 'uz' ? preset.labelUz : preset.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Template */}
            <div>
              <label htmlFor="number-template-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {copy.customTemplateLabel}
              </label>
              <input
                id="number-template-input"
                type="text"
                value={config.numbering.template}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    numbering: { ...prev.numbering, template: e.target.value },
                  }))
                }
                placeholder="{n}"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* Typography & Style */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="font-family-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {copy.fontFamilyLabel}
                  </label>
                  <select
                    id="font-family-select"
                    value={config.numbering.fontFamily}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        numbering: {
                          ...prev.numbering,
                          fontFamily: e.target.value as StampFontFamily,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    <option value="times">Times New Roman</option>
                    <option value="sans">Sans (DejaVu)</option>
                    <option value="serif">Serif (Classic)</option>
                    <option value="mono">Mono (Code)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="font-size-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {copy.fontSizeLabel}
                  </label>
                  <input
                    id="font-size-input"
                    type="number"
                    min={6}
                    max={72}
                    value={config.numbering.fontSize}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        numbering: {
                          ...prev.numbering,
                          fontSize: Math.max(6, Math.min(72, Number(e.target.value) || 12)),
                        },
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-700 mr-1">{copy.colorLabel}:</span>
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Color ${hex}`}
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          numbering: { ...prev.numbering, colorHex: hex },
                        }))
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                        config.numbering.colorHex.toUpperCase() === hex
                          ? 'ring-2 ring-blue-600 ring-offset-1 scale-105 border-white'
                          : 'border-slate-300'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      numbering: { ...prev.numbering, bold: !prev.numbering.bold },
                    }))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    config.numbering.bold
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Type className="w-3 h-3" aria-hidden="true" />
                  <span>B</span>
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={config.numbering.maskBackground}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      numbering: { ...prev.numbering, maskBackground: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>{copy.maskBgLabel}</span>
              </label>
            </div>
          </div>
        )}

        {activeTab === 'naming' && (
          <div className="space-y-5">
            <div>
              <label htmlFor="base-filename-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {copy.baseNameLabel}
              </label>
              <input
                id="base-filename-input"
                type="text"
                value={config.naming.baseName}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    naming: { ...prev.naming, baseName: e.target.value },
                  }))
                }
                placeholder={copy.baseNamePlaceholder}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                {copy.filenamePatternLabel}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'dash', label: '{name}-1.pdf' },
                    { id: 'underscore', label: '{name}_1.pdf' },
                    { id: 'parens', label: '{name} (1).pdf' },
                    { id: 'prefix', label: '1-{name}.pdf' },
                    { id: 'custom', label: lang === 'uz' ? 'Maxsus shablon' : 'Custom pattern' },
                  ] as Array<{ id: FilenamePatternPreset; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        naming: { ...prev.naming, preset: opt.id },
                      }))
                    }
                    className={`px-2.5 py-2 text-xs font-mono rounded-lg border text-left transition-colors cursor-pointer truncate ${
                      config.naming.preset === opt.id
                        ? 'bg-blue-50 border-blue-600 text-blue-800 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {config.naming.preset === 'custom' && (
              <div>
                <label htmlFor="custom-pattern-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {lang === 'uz' ? 'Shablon ({name} va {n})' : 'Pattern ({name} and {n})'}
                </label>
                <input
                  id="custom-pattern-input"
                  type="text"
                  value={config.naming.customPattern}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      naming: { ...prev.naming, customPattern: e.target.value },
                    }))
                  }
                  placeholder="{name}-{n}"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.naming.padFilenameNumber}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    naming: { ...prev.naming, padFilenameNumber: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>{copy.padFilenameLabel}</span>
            </label>

            {/* Filename Preview Table */}
            <div className="pt-2 border-t border-slate-100">
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                {copy.filenamePreviewLabel}
              </span>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50">
                {previewFilenameSamples.items.map((item, pos) => (
                  <React.Fragment key={item.idx}>
                    {previewFilenameSamples.hasEllipsis && pos === 3 && (
                      <div className="px-3 py-1 text-[11px] font-mono text-slate-400 text-center bg-white">
                        ···
                      </div>
                    )}
                    <div className="px-3 py-2 flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-900 truncate">{item.filename}</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0 ml-2">
                        {item.numberText}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Validation & Primary Generate CTA Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2.5 shrink-0">
        {validationIssues.length > 0 && hasPdf && (
          <div role="alert" className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
            {lang === 'uz' ? validationIssues[0].messageUz : validationIssues[0].messageEn}
          </div>
        )}
        <button
          type="button"
          onClick={onGenerate}
          disabled={!hasPdf || validationIssues.length > 0 || isGenerating}
          className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        >
          {generateLabel}
        </button>
      </div>
    </aside>
  );
};
