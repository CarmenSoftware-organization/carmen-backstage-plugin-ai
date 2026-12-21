import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  EmptyState,
  FetchErrorState,
  Layout,
  PageHeader,
  TableSkeleton,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { getErrorDetail, hugColumns } from '@carmen/backstage-plugin-sdk/utils';
import aiService from '../services/aiService';
import type { AiUsageQuery, AiUsageRow } from '../types';
import { CreditRatesCard } from '../components/CreditRatesCard';
import { StatusStrip } from '../components/StatusStrip';
import { RangeFilters, defaultRange } from '../components/RangeFilters';

const usd = (value: number) => value.toFixed(4);

const AiUsage: React.FC = () => {
  const { t } = useI18n();
  const [query, setQuery] = useState<AiUsageQuery>(() => defaultRange());
  const [rows, setRows] = useState<AiUsageRow[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setRows(null);
    try {
      setRows((await aiService.getUsage(query)).rows);
    } catch (err) {
      setError(getErrorDetail(err, t));
    }
  }, [query, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const list = rows ?? [];
    return {
      requests: list.reduce((n, r) => n + r.requests, 0),
      failed: list.reduce((n, r) => n + r.failed, 0),
      cost: list.reduce((n, r) => n + r.cost_usd, 0),
      bus: new Set(list.map((r) => r.bu_code)).size,
    };
  }, [rows]);

  const columns = useMemo<ColumnDef<AiUsageRow>[]>(
    () => [
      { accessorKey: 'day', header: t('pages.aiUsage.colDay'), meta: { card: 'title' } },
      { accessorKey: 'bu_code', header: t('pages.aiUsage.colBu') },
      { accessorKey: 'endpoint', header: t('pages.aiUsage.colEndpoint') },
      { accessorKey: 'model', header: t('pages.aiUsage.colModel') },
      { accessorKey: 'requests', header: t('pages.aiUsage.colRequests') },
      {
        id: 'outcome',
        accessorFn: (r) => r.failed,
        header: t('pages.aiUsage.colOutcome'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.succeeded} / {row.original.rejected} / {row.original.failed}
          </span>
        ),
      },
      {
        id: 'tokens',
        accessorFn: (r) => r.prompt_tokens + r.completion_tokens,
        header: t('pages.aiUsage.colTokens'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.prompt_tokens} / {row.original.completion_tokens}
          </span>
        ),
      },
      {
        accessorKey: 'cost_usd',
        header: t('pages.aiUsage.colCost'),
        cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{usd(row.original.cost_usd)}</span>,
      },
      {
        accessorKey: 'p95_latency_ms',
        header: t('pages.aiUsage.colP95'),
        cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.p95_latency_ms} ms</span>,
      },
    ],
    [t],
  );
  const huggedColumns = useMemo(() => hugColumns(columns), [columns]);

  const summary: [string, string | number][] = [
    [t('pages.aiUsage.totalRequests'), totals.requests],
    [t('pages.aiUsage.totalFailed'), totals.failed],
    [t('pages.aiUsage.totalCost'), usd(totals.cost)],
    [t('pages.aiUsage.totalBus'), totals.bus],
  ];

  return (
    <Layout>
      <div className="space-y-4 sm:space-y-6">
        <PageHeader title={t('pages.aiUsage.title')} subtitle={t('pages.aiUsage.subtitle')} />
        <StatusStrip />
        <CreditRatesCard />
        <Card>
          <CardHeader className="space-y-3">
            <CardTitle>{t('pages.aiUsage.usageTitle')}</CardTitle>
            <RangeFilters value={query} onApply={setQuery} />
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <FetchErrorState message={t('pages.aiUsage.usageFailed', { detail: error })} onRetry={() => void load()} />
            )}
            {!error && !rows && <TableSkeleton />}
            {rows && (
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {summary.map(([label, value]) => (
                  <div key={label} className="rounded-md border px-3 py-2">
                    <dt className="text-muted-foreground text-xs">{label}</dt>
                    <dd className="font-mono text-lg tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {rows && rows.length === 0 && <EmptyState icon={BarChart3} title={t('pages.aiUsage.usageEmpty')} />}
            {rows && rows.length > 0 && (
              <DataTable columns={huggedColumns} data={rows} pageSize={25} defaultSort={{ id: 'day', desc: true }} />
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default AiUsage;
