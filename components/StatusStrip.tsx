import React, { useCallback, useEffect, useState } from 'react';
import { Badge, FetchErrorState, Skeleton } from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { getErrorDetail } from '@carmen/backstage-plugin-sdk/utils';
import aiService from '../services/aiService';
import type { AiStatus } from '../types';

/** สถานะ micro-ai: เวอร์ชัน โมเดล และบันทึก request · micro-ai's version, model and whether its log is readable */
export const StatusStrip: React.FC = () => {
  const { t } = useI18n();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setStatus(await aiService.getStatus());
    } catch (err) {
      setError(getErrorDetail(err, t));
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return <FetchErrorState message={t('pages.aiUsage.statusFailed', { detail: error })} onRetry={() => void load()} />;
  }
  if (!status) return <Skeleton className="h-8 w-full" />;
  const isLogUp = status.log === 'up';
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" data-testid="ai-status">
      <span className="font-medium">{t('pages.aiUsage.statusTitle')}</span>
      <span className="text-muted-foreground">{t('pages.aiUsage.statusVersion', { version: status.version })}</span>
      <span className="text-muted-foreground">{t('pages.aiUsage.statusModel', { model: status.model })}</span>
      <Badge variant={isLogUp ? 'secondary' : 'destructive'}>
        {isLogUp ? t('pages.aiUsage.logUp') : t('pages.aiUsage.logDown', { state: status.log })}
      </Badge>
    </div>
  );
};
