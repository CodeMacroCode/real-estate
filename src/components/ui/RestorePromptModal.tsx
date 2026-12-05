'use client';

import React from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

export interface PendingRestoreState {
  message: string;
  recordLabel: string;
  deletedAt?: string | null;
  restoreEndpoint: string;
}

interface RestorePromptModalProps {
  pendingRestore: PendingRestoreState | null;
  restoring?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function RestorePromptModal({
  pendingRestore,
  restoring = false,
  onConfirm,
  onCancel,
}: RestorePromptModalProps) {
  return (
    <Modal
      isOpen={Boolean(pendingRestore)}
      onClose={onCancel}
      title="Restore Previously Deleted Record?"
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-amber-950">
              {pendingRestore?.recordLabel || 'Existing deleted record found'}
            </p>
            <p className="text-amber-800 leading-relaxed">
              {pendingRestore?.message}
            </p>
            {pendingRestore?.deletedAt && (
              <p className="text-[11px] text-amber-700">
                Deleted on: {new Date(pendingRestore.deletedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={restoring}
            className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={restoring}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{restoring ? 'Restoring...' : 'Restore Record'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
