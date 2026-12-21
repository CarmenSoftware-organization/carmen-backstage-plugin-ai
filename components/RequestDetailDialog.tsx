import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  FetchErrorState,
  JsonViewer,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { formatBytes, getErrorDetail } from '@carmen/backstage-plugin-sdk/utils';
import aiService from '../services/aiService';
import type { AiRequestDetail } from '../types';

interface RequestDetailDialogProps {
  requestId: string | null;
  onClose: () => void;
}

/** รายละเอียด request: การเรียกโมเดลทีละครั้งและ hash ของไฟล์ · one request's model calls and file hashes */
export const RequestDetailDialog: React.FC<RequestDetailDialogProps> = ({ requestId, onClose }) => {
  const { t } = useI18n();
  const [detail, setDetail] = useState<AiRequestDetail | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!requestId) return;
    let isCurrent = true;
    setDetail(null);
    setError('');
    aiService
      .getRequest(requestId)
      .then((d) => isCurrent && setDetail(d))
      .catch((err: unknown) => isCurrent && setError(getErrorDetail(err, t)));
    return () => {
      isCurrent = false;
    };
  }, [requestId, attempt, t]);

  return (
    <Dialog open={!!requestId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono text-sm">
            {t('pages.aiRequests.detailTitle', { id: requestId ?? '' })}
          </DialogTitle>
          {detail && (
            <DialogDescription>
              {t('pages.aiRequests.versions', { service: detail.service_version, prompt: detail.prompt_version })}
              {detail.trace_id && ` · ${t('pages.aiRequests.trace', { id: detail.trace_id })}`}
            </DialogDescription>
          )}
        </DialogHeader>
        {error && (
          <FetchErrorState
            message={t('pages.aiRequests.detailFailed', { detail: error })}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        )}
        {!error && !detail && <Skeleton className="h-40 w-full" />}
        {detail && (
          <div className="space-y-4 text-sm">
            {detail.error_message && (
              <p>
                <span className="font-medium">{t('pages.aiRequests.error')}: </span>
                <span className="font-mono">{detail.error_code}</span> {detail.error_message}
              </p>
            )}
            <section className="space-y-2">
              <h3 className="font-medium">{t('pages.aiRequests.calls')}</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>{t('pages.aiRequests.colStep')}</TableHead>
                    <TableHead>{t('pages.aiRequests.colAttempt')}</TableHead>
                    <TableHead>{t('pages.aiRequests.colProvider')}</TableHead>
                    <TableHead>{t('pages.aiRequests.outcome')}</TableHead>
                    <TableHead>{t('pages.aiRequests.colLatency')}</TableHead>
                    <TableHead>{t('pages.aiUsage.colTokens')}</TableHead>
                    <TableHead>{t('pages.aiUsage.colCost')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.calls.map((c) => (
                    <TableRow key={c.seq}>
                      <TableCell>{c.seq}</TableCell>
                      <TableCell>{c.step}</TableCell>
                      <TableCell>{c.attempt}</TableCell>
                      <TableCell>
                        {c.provider} · {c.model}
                      </TableCell>
                      <TableCell>
                        {c.outcome} ({c.http_status})
                      </TableCell>
                      <TableCell className="font-mono tabular-nums">{c.latency_ms} ms</TableCell>
                      <TableCell className="font-mono tabular-nums">
                        {c.prompt_tokens} / {c.completion_tokens}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums">{c.cost_usd.toFixed(4)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
            {detail.files.length > 0 && (
              <section className="space-y-1">
                <h3 className="font-medium">{t('pages.aiRequests.files')}</h3>
                <ul className="space-y-1 font-mono text-xs">
                  {detail.files.map((f) => (
                    <li key={f.index}>
                      #{f.index} {f.mime_type} · {formatBytes(f.bytes)} · {f.sha256}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {detail.summary !== null && detail.summary !== undefined && (
              <section className="space-y-1">
                <h3 className="font-medium">{t('pages.aiRequests.summary')}</h3>
                <JsonViewer data={detail.summary} />
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
