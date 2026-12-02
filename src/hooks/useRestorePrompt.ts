'use client';

import { useState } from 'react';
import type { PendingRestoreState } from '@/components/ui/RestorePromptModal';

export function useRestorePrompt(onRestored: () => void | Promise<void>) {
  const [pendingRestore, setPendingRestore] = useState<PendingRestoreState | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const checkSoftDeletedConflict = (resStatus: number, data: any): boolean => {
    if (resStatus === 409 && data?.code === 'SOFT_DELETED_DUPLICATE' && data?.restoreEndpoint) {
      setPendingRestore({
        message: data.error,
        recordLabel: data.deletedRecord?.label || 'Deleted Record',
        deletedAt: data.deletedRecord?.deletedAt || null,
        restoreEndpoint: data.restoreEndpoint,
      });
      return true;
    }
    return false;
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoring(true);
    setRestoreError(null);
    try {
      const res = await fetch(pendingRestore.restoreEndpoint, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to restore record');
      }
      setPendingRestore(null);
      await onRestored();
    } catch (err: any) {
      setRestoreError(err.message || 'Failed to restore record');
    } finally {
      setRestoring(false);
    }
  };

  return {
    pendingRestore,
    restoring,
    restoreError,
    checkSoftDeletedConflict,
    confirmRestore,
    cancelRestore: () => setPendingRestore(null),
  };
}
