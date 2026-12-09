import React, { useEffect } from 'react';
import { Download, Monitor, X } from 'lucide-react';
import type { AppLanguage } from '../types/pdfCloner';
import { t } from '../utils/i18n';

interface ExeSetupModalProps {
  lang: AppLanguage;
  open: boolean;
  isDesktopExe: boolean;
  onClose: () => void;
}

export const ExeSetupModal: React.FC<ExeSetupModalProps> = ({
  lang,
  open,
  isDesktopExe,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const copy = t(lang);

  const handleDownloadBuilderBundle = () => {
    window.location.href = '/api/download-desktop-bundle';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exe-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="exe-modal-title" className="text-base font-bold text-slate-900">
                {copy.exeTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isDesktopExe
                  ? lang === 'uz'
                    ? 'Siz hozir Desktop (.EXE) rejimida ishlayapsiz'
                    : 'Currently running in Desktop (.EXE) mode'
                  : 'PDF-Cloner-Setup-1.0.0.exe (Windows x64 NSIS Installer)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={copy.closeBtn}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{copy.exeSubtitle}</p>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">
            {lang === 'uz'
              ? 'Do‘stingiz ham o‘rnata oladigan tayyor Setup (.exe) yasash bosqichlari:'
              : 'Steps to build a shareable Windows Setup (.exe) installer:'}
          </p>
          <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
            <li>
              {lang === 'uz'
                ? 'Quyidagi tugma orqali tayyor Electron loyiha arxivini (.zip) kompyuteringizga yuklab oling va oching.'
                : 'Download and extract the complete Electron desktop project bundle (.zip) below.'}
            </li>
            <li>
              {lang === 'uz'
                ? 'Ichidagi build-exe.bat faylini ikki marta bosing (Node.js o‘rnatilgan bo‘lsa kifoya).'
                : 'Double-click build-exe.bat on Windows (requires Node.js).'}
            </li>
            <li>
              {lang === 'uz'
                ? 'dist-electron papkasida tayyor PDF-Cloner-Setup-1.0.0.exe fayli hosil bo‘ladi — uni Telegram yoki fleshka orqali do‘stingizga tashlasangiz, oddiy dasturdek Setup qilib ishlata oladi.'
                : 'Send dist-electron/PDF-Cloner-Setup-1.0.0.exe to your friend so they can install PDF Cloner with a Desktop shortcut.'}
            </li>
          </ol>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {copy.closeBtn}
          </button>
          <button
            type="button"
            onClick={handleDownloadBuilderBundle}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.exeDownloadBuilder}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
