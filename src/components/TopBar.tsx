import React from 'react';
import { Upload } from 'lucide-react';
import type { AppLanguage } from '../types/pdfCloner';
import { t } from '../utils/i18n';

export type ActiveNavSection = 'workspace' | 'numbering' | 'naming' | 'results';

interface TopBarProps {
  lang: AppLanguage;
  activeSection: ActiveNavSection;
  resultsCount: number;
  onSelectSection: (section: ActiveNavSection) => void;
  onTriggerUpload: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  activeSection,
  resultsCount,
  onSelectSection,
  onTriggerUpload,
}) => {
  const copy = t(lang);

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#workspace"
        onClick={(e) => {
          e.preventDefault();
          onSelectSection('workspace');
        }}
        className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
      >
        {copy.brand}
      </a>

      {/* Zone 2: 4 clean single-line navigation links */}
      <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
        <button
          type="button"
          onClick={() => onSelectSection('workspace')}
          className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
            activeSection === 'workspace'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          {copy.navWorkspace}
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('numbering')}
          className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
            activeSection === 'numbering'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          {copy.navNumbering}
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('naming')}
          className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
            activeSection === 'naming'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          {copy.navNaming}
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('results')}
          className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
            activeSection === 'results'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          {resultsCount > 0 ? `${copy.navResults} (${resultsCount})` : copy.navResults}
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{copy.topCtaUpload}</span>
        </button>
      </div>
    </header>
  );
};
