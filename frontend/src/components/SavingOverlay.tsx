import React from 'react';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SavingOverlay: React.FC = () => {
  const { isSaving, savingText } = useApp();

  if (!isSaving) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl px-7 py-6 max-w-sm w-full flex flex-col items-center text-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
        </div>
        <div>
          <h4 className="text-sm sm:text-base font-black text-slate-900">
            Sedang Menyimpan Data...
          </h4>
          <p className="text-xs font-semibold text-blue-700 mt-1">
            {savingText}
          </p>
          <p className="text-[11px] text-slate-500 mt-1.5">
            Mohon tunggu sebentar, sedang menyinkronkan ke Google Sheets
          </p>
        </div>
      </div>
    </div>
  );
};
