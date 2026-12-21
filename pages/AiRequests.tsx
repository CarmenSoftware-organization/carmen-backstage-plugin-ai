import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollText } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  EmptyState,
  FetchErrorState,
  Label,
  Layout,
  PageHeader,
  TableSkeleton,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { getErrorDetail, hugColumns } from '@carmen/backstage-plugin-sdk/utils';
import aiService from '../services/aiService';
import type { AiOutcome, AiRequestQuery, AiRequestRow } from '../types';
import { RangeFilters, defaultRange } from '../components/RangeFilters';
import { RequestDetailDialog } from '../components/RequestDetailDialog';

const PAGE = 50;
const OUTCOMES: AiOutcome[] = ['success', 'rejected', 'failed'];
const OUTCOME_VARIANT: Record<string, 'secondary' | 'outline' | 'destructive'> = {
  success: 'secondary',
  rejected: 'outline',
  failed: 'destructive',
};

const AiRequests: React.FC = () => {
  const { t } = useI18n();
  const [query, setQuery] = useState<AiRequestQuery>(() => ({ ...defaultRange(), limit: PAGE, offset: 0 }));
  const [outcome, setOutcome] = useState<AiOutcome | ''>('');
  const [rows, setRows] = useState<AiRequestRow[] | null>(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError('');
    setRows(null);
    try {
      setRows((await aiService.listRequests(query)).rows);
    } catch (err) {
      setError(getErrorDetail(err, t));
    }
  }, [query, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const outcomeLabel = (value: string) =>
    OUTCOMES.includes(value as AiOutcome) ? t(`pages.aiRequests.outcome_${value as AiOutcome}`) : value;

  const columns = useMemo<ColumnDef<AiRequestRow>[]>(
    () => [
      {
        accessorKey: 'created_at',
        header: t('pages.aiRequests.colTime'),
        meta: { card: 'title' },
        cell: ({ row }) => (
          <button
            type="button"
            className="text-primary text-left hover:underline"
            onClick={() => setOpenId(row.original.request_id)}
          >
            {new Date(row.original.created_at).toLocaleString()}
          </button>
        ),
      },
      { accessorKey: 'bu_code', header: t('pages.aiUsage.colBu') },
      { accessorKey: 'endpoint', header: t('pages.aiUsage.colEndpoint') },
      { accessorKey: 'document_no', header: t('pages.aiRequests.colDocument') },
      {
        accessorKey: 'outcome',
        header: t('pages.aiRequests.outcome'),
        meta: { card: 'badge' },
        cell: ({ row }) => (
          <Badge variant={OUTCOME_VARIANT[row.original.outcome] ?? 'outline'}>{outcomeLabel(row.original.outcome)}</Badge>
        ),
      },
      {
        accessorKey: 'http_status',
        header: t('pages.aiRequests.colStatus'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.http_status}
            {row.original.error_code && ` ${row.original.error_code}`}
          </span>
        ),
      },
      {
        accessorKey: 'latency_ms',
        header: t('pages.aiRequests.colLatency'),
        cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.latency_ms} ms</span>,
      },
      { accessorKey: 'files_count', header: t('pages.aiRequests.colFiles') },
      {
        accessorKey: 'cost_usd',
        header: t('pages.aiUsage.colCost'),
        cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.cost_usd.toFixed(4)}</span>,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- outcomeLabel only reads t
    [t],
  );
  const huggedColumns = useMemo(() => hugColumns(columns), [columns]);

  const offset = query.offset ?? 0;
  // micro-ai ไม่คืนจำนวนรวม หน้าที่ได้ไม่เต็มจึงเป็นหน้าสุดท้าย · no total: a short page is the last one
  const hasNext = (rows?.length ?? 0) === PAGE;

  return (
    <Layout>
      <div className="space-y-4 sm:space-y-6">
        <PageHeader title={t('pages.aiRequests.title')} subtitle={t('pages.aiRequests.subtitle')} />
        <Card>
          <CardHeader>
            <RangeFilters
              value={query}
              onApply={(value) => setQuery({ ...value, outcome: outcome || undefined, limit: PAGE, offset: 0 })}
            >
              <div className="space-y-1">
                <Label htmlFor="ai-filter-outcome">{t('pages.aiRequests.outcome')}</Label>
                <select
                  id="ai-filter-outcome"
                  className="border-input bg-background h-9 rounded-md border px-2 text-sm"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value as AiOutcome | '')}
                >
                  <option value="">{t('pages.aiRequests.outcomeAll')}</option>
                  {OUTCOMES.map((o) => (
                    <option key={o} value={o}>
                      {outcomeLabel(o)}
                    </option>
                  ))}
                </select>
              </div>
            </RangeFilters>
          </CardHeader>
          <CardContent className="space-y-3">
            {error && (
              <FetchErrorState message={t('pages.aiRequests.loadFailed', { detail: error })} onRetry={() => void load()} />
            )}
            {!error && !rows && <TableSkeleton />}
            {rows && rows.length === 0 && <EmptyState icon={ScrollText} title={t('pages.aiRequests.empty')} />}
            {rows && rows.length > 0 && <DataTable columns={huggedColumns} data={rows} pageSize={PAGE} />}
            {rows && (offset > 0 || hasNext) && (
              <div className="flex items-center justify-end gap-2 text-sm">
                <span className="text-muted-foreground">
                  {t('pages.aiRequests.pageRange', { from: offset + 1, to: offset + rows.length })}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={offset === 0}
                  onClick={() => setQuery({ ...query, offset: Math.max(0, offset - PAGE) })}
                >
                  {t('pages.aiRequests.prev')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!hasNext}
                  onClick={() => setQuery({ ...query, offset: offset + PAGE })}
                >
                  {t('pages.aiRequests.next')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        <RequestDetailDialog requestId={openId} onClose={() => setOpenId(null)} />
      </div>
    </Layout>
  );
};

export default AiRequests;
