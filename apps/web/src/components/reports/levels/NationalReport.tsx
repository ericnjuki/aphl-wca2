import { useNavigate } from 'react-router-dom';
import { useCanOpenLevel } from '@/hooks/useCanOpenLevel';
import { useOrgLabels } from '@/store/config';
import { useNationalReport } from '@/hooks/reports/useReportQueries';
import { MaturityLegend } from '../MaturityLegend';
import { MaturityStackedBar } from '../MaturityStackedBar';
import { MaturityBreakdownTable } from '../MaturityBreakdownTable';
import { ChartSkeleton } from '../ChartSkeleton';
import { ReportError } from '../ReportError';
import { ReportKpiCards } from '../ReportKpiCards';
import { UnassignedBanner } from '../UnassignedBanner';
import { archivedLabel } from '@/lib/reports/archived';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { FileText } from 'lucide-react';
import { TestBadge } from '@/components/TestBadge';

const ENV = import.meta.env;
const baseUrl = ENV.VITE_BASE_URL || '/';

export function NationalReport() {
  const navigate = useNavigate();
  const canOpen = useCanOpenLevel();
  const { region } = useOrgLabels();
  const openRegion = canOpen('region') ? (key: string) => navigate(`${baseUrl}reports/regions/${key}`) : undefined;
  const { data, isPending, isError, error } = useNationalReport();

  if (isPending) return <ChartSkeleton />;
  if (isError) return <ReportError error={error} />;

  // Test counties come back for admins only, outside every total: keep them out
  // of the chart and the main table, and list them separately below.
  const items = data.items.filter((r) => !r.test);
  const testItems = data.items.filter((r) => r.test);
  const testRespondents = testItems.reduce((n, r) => n + r.respondents, 0);
  const coveredRegions = items.filter((r) => r.respondents > 0).length;

  const testSection = testItems.length > 0 && (
    <div className="rounded-sm border bg-background">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <h2 className="text-sm font-semibold">Test {region.lowerMany}</h2>
        <TestBadge />
        <span className="text-xs text-muted-foreground">Left out of the figures above. Visible to admins only.</span>
      </div>
      <MaturityBreakdownTable
        rows={testItems.map((r) => ({ key: String(r.region_id), label: archivedLabel(r.region_name, r.archived), ...r }))}
        onRowClick={openRegion}
        labelHeader={region.one}
      />
    </div>
  );

  if (data.meta.total_respondents === 0 && testRespondents === 0) {
    return (
      <div className="p-4 space-y-4">
        <Empty>
          <EmptyHeader>
            <FileText className="h-8 w-8 text-muted-foreground" />
            <EmptyTitle>No assessments completed yet</EmptyTitle>
            <EmptyDescription>
              Reports populate once users complete domain assessments. Invite your team to start.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  if (data.meta.total_respondents === 0) {
    return (
      <div className="flex flex-col gap-4 p-4">
        <Empty>
          <EmptyHeader>
            <FileText className="h-8 w-8 text-muted-foreground" />
            <EmptyTitle>No assessments completed yet</EmptyTitle>
            <EmptyDescription>Only test {region.lowerMany} have respondents so far.</EmptyDescription>
          </EmptyHeader>
        </Empty>
        {testSection}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <UnassignedBanner level="national" count={data.meta.unassigned_respondents} />
      <ReportKpiCards
        totalRespondents={data.meta.total_respondents}
        avgLevel={data.meta.avg_level}
        bucketsCovered={coveredRegions}
        bucketsLabel={region.lowerMany}
      />
      <div className="rounded-sm border bg-background">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <h2 className="text-sm font-semibold">{region.many}</h2>
          <MaturityLegend />
        </div>
        <div id="report-bar-chart" className="p-3">
          <MaturityStackedBar
            data={items.map((r) => ({
              key: String(r.region_id),
              label: archivedLabel(r.region_name, r.archived),
              ...r,
            }))}
            onBarClick={openRegion}
            emptyText={`No ${region.lowerMany} configured`}
          />
        </div>
      </div>
      <MaturityBreakdownTable
        rows={items.map((r) => ({ key: String(r.region_id), label: archivedLabel(r.region_name, r.archived), ...r }))}
        onRowClick={openRegion}
        labelHeader={region.one}
      />
      {testSection}
    </div>
  );
}
