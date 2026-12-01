// Admin bulk delete of test assessments (plans/archive/2026-12-01-test-org-units.md →
// Admin bulk delete). Lists every test assessment, any status; deletes a
// selection or all of them. The API re-checks each id and never deletes a
// real assessment.

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FlaskConical, Trash2 } from 'lucide-react';

import { ContentLayout } from '@/components/admin-panel/content-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { NoAccessNotice } from '@/components/NoAccessNotice';
import { useInvalidateAssessments } from '@/components/DeleteTestAssessmentDialog';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

interface TestAssessment {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  facility_name: string | null;
  domain_code: string;
  domain_name: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  review_status: 'pending' | 'approved' | 'rejected';
  started_at: string;
  completed_at: string | null;
}

const statusLabel = (a: TestAssessment) =>
  a.status === 'completed' ? `completed · ${a.review_status}` : a.status.replace('_', ' ');

function TestAssessmentsPage() {
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin');
  const invalidate = useInvalidateAssessments();
  const { data, isPending, isError, error } = useQuery({
    queryKey: ['admin', 'test-assessments'],
    enabled: isAdmin,
    queryFn: async () => {
      const res = await api.get<{ assessments: TestAssessment[] }>('/admin/test-assessments');
      if (res.error !== null) throw new Error(res.error);
      return res.data.assessments;
    },
    refetchOnMount: 'always',
  });

  const rows = useMemo(() => data ?? [], [data]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  // Ids that are no longer listed (deleted elsewhere) drop out of the selection.
  const selectedIds = rows.filter((r) => selected.has(r.id)).map((r) => r.id);
  const allSelected = rows.length > 0 && selectedIds.length === rows.length;
  const [confirm, setConfirm] = useState<'selected' | 'all' | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (id: number) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const runDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    const body = confirm === 'all' ? { all: true } : { ids: selectedIds };
    const res = await api.post<{ deleted: number; skipped: number }>('/admin/test-assessments/delete', body);
    setBusy(false);
    if (res.error !== null) { toast.error(res.error); return; }
    const { deleted, skipped } = res.data;
    toast.success(`Deleted ${deleted} test assessment${deleted === 1 ? '' : 's'}.` +
      (skipped ? ` ${skipped} skipped (no longer a test assessment or already gone).` : ''));
    setSelected(new Set());
    setConfirm(null);
    invalidate();
  };

  const count = confirm === 'all' ? rows.length : selectedIds.length;

  const navBar = (
    <div className="flex min-h-13 max-h-13 w-full items-center gap-2 pr-2 py-2">
      <h1 className="font-bold text-sm">Test assessments</h1>
      <div className="flex-1" />
      {isAdmin && rows.length > 0 && (
        <>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-destructive hover:text-destructive"
            disabled={selectedIds.length === 0}
            onClick={() => setConfirm('selected')}
          >
            <Trash2 className="h-4 w-4" /> Delete selected{selectedIds.length ? ` (${selectedIds.length})` : ''}
          </Button>
          <Button size="sm" variant="destructive" className="h-8 gap-1.5" onClick={() => setConfirm('all')}>
            <Trash2 className="h-4 w-4" /> Delete all ({rows.length})
          </Button>
        </>
      )}
    </div>
  );

  return (
    <ContentLayout nav={navBar}>
      <div className="flex flex-col min-h-[calc(100vh-26px-56px)] max-h-[calc(100vh-26px-56px)] w-full">
        {!isAdmin ? (
          <NoAccessNotice what="test assessments" />
        ) : isPending ? (
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-10 rounded-sm" />
            <Skeleton className="h-10 rounded-sm" />
            <Skeleton className="h-10 rounded-sm" />
          </div>
        ) : isError ? (
          <div className="p-4 text-sm text-destructive">Error: {(error as Error).message}</div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <Empty>
              <EmptyHeader>
                <FlaskConical className="h-8 w-8 text-muted-foreground" />
                <EmptyTitle>No test assessments</EmptyTitle>
                <EmptyDescription>
                  Assessments taken in the test units show up here, so they can be cleared out after testing.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Select all"
                      checked={allSelected ? true : selectedIds.length > 0 ? 'indeterminate' : false}
                      onCheckedChange={(v) => setSelected(v === true ? new Set(rows.map((r) => r.id)) : new Set())}
                    />
                  </TableHead>
                  <TableHead className="text-xs uppercase tracking-wide">Person</TableHead>
                  <TableHead className="hidden md:table-cell text-xs uppercase tracking-wide">Facility</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide">Domain</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide">Status</TableHead>
                  <TableHead className="hidden md:table-cell text-xs uppercase tracking-wide">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((a) => (
                  <TableRow
                    key={a.id}
                    data-state={selected.has(a.id) ? 'selected' : undefined}
                    className="cursor-pointer transition-colors hover:bg-[rgba(70,130,180,0.08)]"
                    onClick={() => toggle(a.id)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${a.full_name} · ${a.domain_name}`}
                        checked={selected.has(a.id)}
                        onCheckedChange={() => toggle(a.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{a.full_name}</span>
                        <span className="text-xs text-muted-foreground">{a.email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                      {a.facility_name ?? '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{a.domain_name}</span>
                        <span className="text-xs font-mono text-muted-foreground">{a.domain_code}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="whitespace-nowrap text-[10px] uppercase">
                        {statusLabel(a)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                      {new Date(a.completed_at ?? a.started_at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <AlertDialog open={confirm !== null} onOpenChange={(v) => !v && !busy && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === 'all'
                ? `Delete all ${count} test assessment${count === 1 ? '' : 's'}?`
                : `Delete ${count} selected test assessment${count === 1 ? '' : 's'}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              They and all their answers are removed for good. This can't be undone; to get one back, the
              person takes the assessment again. Real assessments are never touched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={runDelete}>
              {busy ? 'Deleting…' : `Delete ${count}`}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ContentLayout>
  );
}

export default TestAssessmentsPage;
