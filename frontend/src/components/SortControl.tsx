import React from 'react';
import { ArrowUpNarrowWide, ArrowDownWideNarrow, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import type { SortOrder } from '../services/utils';

export interface SortOption {
  value: string;
  label: string;
}

interface SortControlProps {
  sortBy: string;
  onSortByChange: (value: string) => void;
  sortOrder: SortOrder;
  onSortOrderChange: (order: SortOrder) => void;
  options: SortOption[];
  ascLabel?: string;
  descLabel?: string;
}

export const SortControl: React.FC<SortControlProps> = ({
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  options,
  ascLabel = 'Asc ↑',
  descLabel = 'Desc ↓'
}) => {
  return (
    <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 border border-slate-200 p-1 rounded-xl">
      <div className="flex items-center gap-1.5 pl-2 pr-1">
        <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <select
          value={sortBy}
          onChange={(e) => onSortByChange(e.target.value)}
          className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1"
          aria-label="Urutkan berdasarkan"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              Urut: {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onSortOrderChange('desc')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
            sortOrder === 'desc'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
          title="Urutkan Descending (Terbaru / Terbesar / Z-A di atas)"
        >
          <ArrowDownWideNarrow className="w-3.5 h-3.5" />
          {descLabel}
        </button>
        <button
          type="button"
          onClick={() => onSortOrderChange('asc')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
            sortOrder === 'asc'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
          title="Urutkan Ascending (Terlama / Terkecil / A-Z di atas)"
        >
          <ArrowUpNarrowWide className="w-3.5 h-3.5" />
          {ascLabel}
        </button>
      </div>
    </div>
  );
};

interface SortIndicatorProps {
  active: boolean;
  order: SortOrder;
}

export const SortIndicator: React.FC<SortIndicatorProps> = ({ active, order }) => {
  if (!active) {
    return <ArrowUpDown className="w-3 h-3 inline ml-1 opacity-40" />;
  }
  return order === 'asc' ? (
    <ArrowUp className="w-3 h-3 inline ml-1 text-blue-400" />
  ) : (
    <ArrowDown className="w-3 h-3 inline ml-1 text-blue-400" />
  );
};
