'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';

interface TrashToggleButtonProps {
  showTrash: boolean;
  onToggle: () => void;
  className?: string;
}

export function TrashToggleButton({
  showTrash,
  onToggle,
  className = '',
}: TrashToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showTrash}
      title={showTrash ? 'Back to active records' : 'View deleted records (Trash)'}
      className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition cursor-pointer ${
        showTrash
          ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
      } ${className}`}
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{showTrash ? 'Viewing Trash' : 'Trash'}</span>
    </button>
  );
}
