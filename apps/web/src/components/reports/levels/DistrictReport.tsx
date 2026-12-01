import { useNavigate } from 'react-router-dom';
import { TestBadge } from '@/components/TestBadge';
import { useCanOpenLevel } from '@/hooks/useCanOpenLevel';
import { useOrgLabels } from '@/store/config';
import { useDistrictReport } from '@/hooks/reports/useReportQueries';
import { MaturityLegend } from '../MaturityLegend';
import { MaturityStackedBar } from '../MaturityStackedBar';
import { MaturityBreakdownTable } from '../MaturityBreakdownTable';
import { ChartSkeleton } from '../ChartSkeleton';
import { ReportError } from '../ReportError';
import { ReportKpiCards } from '../ReportKpiCards';
import { PrivacyHiddenNotice } from '../PrivacyHiddenNotice';
import { UnassignedBanner } from '../UnassignedBanner';
import { archivedLabel } from '@/lib/reports/archived';

const ENV = import.meta.env;
const baseUrl = ENV.VITE_BASE_URL || '/';

interface Props { districtId: number }

export function DistrictReport({ districtId }: Props) {
  const navigate = useNavigate();
  const canOpen = useCanOpenLevel();
  const { district } = useOrgLabels();
  const openFacility = canOpen('facility') ? (key: string) => navigate(`${baseUrl}reports/facilities/${key}`) : undefined;
  const { data, isPending, isError, error } = useDistrictReport(districtId);

  if (isPending) return <ChartSkeleton />;
  if (isError) return <ReportError error={error} />;

  const covered = data.items.filter((r) => r.respondents > 0 || !!r.suppressed).length;

  return (
    <div className="flex flex-col gap-4 p-4">
      {data.meta.privacy_hidden && <PrivacyHiddenNotice entity="district" />}
      <UnassignedBanner level="district" count={data.meta.unassigned_respondents} />
      <ReportKpiCards
        totalRespondents={data.meta.total_respondents}
        avgLevel={data.meta.avg_level}
        bucketsCovered={covered}
        bucketsLabel="facilities"
        hidden={data.meta.privacy_hidden}
      />
      <div className="rounded-sm border bg-background">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Facilities in {data.district.name}</h2>
            {data.district.is_test && <TestBadge />}
          </div>
          <MaturityLegend />
        </div>
        <div id="report-bar-chart" className="p-3">
          <MaturityStackedBar
            data={data.items.map((r) => ({ key: String(r.facility_id), label: archivedLabel(r.facility_name, r.archived), ...r }))}
            onBarClick={openFacility}
            emptyText={`No facilities in this ${district.lower}`}
          />
        </div>
      </div>
      <MaturityBreakdownTable
        rows={data.items.map((r) => ({ key: String(r.facility_id), label: archivedLabel(r.facility_name, r.archived), ...r }))}
        onRowClick={openFacility}
        labelHeader="Facility"
      />
    </div>
  );
}
