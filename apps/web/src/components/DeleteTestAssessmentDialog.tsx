import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

/** Every query that can list or count assessments. */
export function useInvalidateAssessments() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['my-assessments'] });
    qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    qc.invalidateQueries({ queryKey: ['admin', 'test-assessments'] });
    qc.invalidateQueries({ queryKey: ['reports'] });
  };
}

interface Props {
  /** API path of the DELETE, or null when the dialog is closed. */
  url: string | null;
  onClose: () => void;
  onDeleted?: () => void;
}

/**
 * Confirm and hard-delete one test assessment (plans/archive/2026-12-01-test-org-units.md).
 * The API refuses (404) anything that isn't a test assessment.
 */
export function DeleteTestAssessmentDialog({ url, onClose, onDeleted }: Props) {
  const invalidate = useInvalidateAssessments();
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!url) return;
    setBusy(true);
    const res = await api.delete(url);
    setBusy(false);
    if (res.error !== null) { toast.error(res.error); return; }
    toast.success('Test assessment deleted.');
    invalidate();
    onClose();
    onDeleted?.();
  };

  return (
    <AlertDialog open={url !== null} onOpenChange={(v) => !v && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this test assessment?</AlertDialogTitle>
          <AlertDialogDescription>
            The assessment and all its answers are removed for good. This can't be undone; to get it
            back, take the assessment again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={confirm}>
            {busy ? 'Deleting…' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
