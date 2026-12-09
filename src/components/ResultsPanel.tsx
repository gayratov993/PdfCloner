import React from 'react';
import { Archive, CheckCircle2, Download, FolderOutput } from 'lucide-react';
import type { AppLanguage, GeneratedClone } from '../types/pdfCloner';
import { formatBytes } from '../utils/clonerMath';
import { t } from '../utils/i18n';

interface ResultsPanelProps {
  lang: AppLanguage;
  clones: GeneratedClone[];
  saveNotice: string | null;
  onDownloadZip: () => void;
  onSaveToFolder: () => void;
  onDownloadOne: (clone: GeneratedClone) => void;
}

export const ResultsPanel: React.FC<ResultsPanelProps> = ({
  lang,
  clones,
  saveNotice,
  onDownloadZip,
  onSaveToFolder,
  onDownloadOne,
}) => {
  const copy = t(lang);
  const totalBytes = clones.reduce((acc, c) => acc + c.sizeBytes, 0);

  return (
    <section className="flex-1 bg-slate-50 overflow-y-auto p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{copy.resultsTitle}</h2>
            {clones.length > 0 && (
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {clones.length} {lang === 'uz' ? 'ta fayl' : 'files'} · {formatBytes(totalBytes)}
              </p>
            )}
          </div>

          {clones.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onSaveToFolder}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderOutput className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                <span>{copy.saveToFolderBtn}</span>
              </button>
              <button
                type="button"
                onClick={onDownloadZip}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.downloadZipBtn}</span>
              </button>
            </div>
          )}
        </div>

        {saveNotice && (
          <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{saveNotice}</span>
          </div>
        )}

        {clones.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-sm text-slate-600 max-w-md mx-auto">{copy.resultsEmpty}</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4 w-14">{copy.colIndex}</th>
                  <th className="py-2.5 px-4">{copy.colFilename}</th>
                  <th className="py-2.5 px-4">{copy.colStamp}</th>
                  <th className="py-2.5 px-4 text-right">{copy.colSize}</th>
                  <th className="py-2.5 px-4 text-right w-28">{copy.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {clones.map((clone) => (
                  <tr key={clone.index} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                      {clone.index + 1}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                      {clone.filename}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-blue-700 font-semibold">
                      {clone.displayNumber}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 text-right">
                      {formatBytes(clone.sizeBytes)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        aria-label={`${copy.downloadOneBtn} ${clone.filename}`}
                        onClick={() => onDownloadOne(clone)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded border border-slate-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>{copy.downloadOneBtn}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
