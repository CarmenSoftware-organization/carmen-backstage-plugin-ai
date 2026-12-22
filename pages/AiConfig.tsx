import React, { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Card,
  CardContent,
  FetchErrorState,
  Layout,
  PageHeader,
  Skeleton,
  TabStrip,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { devLog, formatStatusTime, getErrorDetail } from '@carmen/backstage-plugin-sdk/utils';
import { SettingsView } from '../components/SettingsView';
import aiConfigService from '../services/aiConfigService';
import type { AiConfig as Config, AiConfigField } from '../types';

const AiConfig: React.FC = () => {
  const { t } = useI18n();
  const [data, setData] = useState<{ fields: AiConfigField[]; config: Config } | null>(null);
  const [error, setError] = useState('');
  const [selectedTab, setSelectedTab] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [fields, config] = await Promise.all([aiConfigService.getFields(), aiConfigService.getConfig()]);
      setData({ fields, config });
    } catch (err) {
      devLog('Failed to load AI settings:', err);
      setError(getErrorDetail(err, t));
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  // แท็บมาจาก schema: แท็บใหม่ใน micro-ai ขึ้นเองด้วยชื่อดิบ จนกว่าจะเพิ่มชื่อใน i18n
  // Tabs come from the schema: a tab added to micro-ai shows under its raw name until i18n names it.
  const tabLabel = (tab: string): string => {
    switch (tab) {
      case 'general':
        return t('pages.aiConfig.tabGeneral');
      case 'po_check':
        return t('pages.aiConfig.tabPoCheck');
      case 'invoice_check':
        return t('pages.aiConfig.tabInvoiceCheck');
      default:
        return tab;
    }
  };
  const kindLabel = (kind: string): string => {
    switch (kind) {
      case 'seed':
        return t('pages.aiConfig.kindSeed');
      case 'publish':
        return t('pages.aiConfig.kindPublish');
      case 'rollback':
        return t('pages.aiConfig.kindRollback');
      default:
        return kind;
    }
  };

  const tabs = Array.from(new Set(data?.fields.map((field) => field.tab)));
  const tab = selectedTab || tabs[0];
  const active = data?.config.active;
  const draft = data?.config.draft;

  return (
    <Layout>
      <div className="space-y-4 sm:space-y-6">
        <PageHeader
          title={t('pages.aiConfig.title')}
          subtitle={t('pages.aiConfig.subtitle')}
          afterTitle={
            active && <Badge variant="outline">{t('pages.aiConfig.version', { version: active.version })}</Badge>
          }
        />
        {error && (
          <FetchErrorState message={t('pages.aiConfig.loadFailed', { detail: error })} onRetry={() => void load()} />
        )}
        {!error && !data && <Skeleton className="h-64 w-full" />}
        {!error && data && active && (
          <>
            <div className="text-muted-foreground space-y-1 text-sm">
              <p>
                {t('pages.aiConfig.activeSince', {
                  kind: kindLabel(active.kind),
                  by: active.created_by,
                  at: formatStatusTime(active.created_at),
                })}
                {active.note && <span className="text-foreground"> · {active.note}</span>}
              </p>
              {draft && (
                <p>
                  {t('pages.aiConfig.draftWaiting', { by: draft.updated_by, at: formatStatusTime(draft.updated_at) })}
                </p>
              )}
            </div>
            <Card>
              <CardContent className="space-y-4">
                <TabStrip
                  ariaLabel={t('pages.aiConfig.title')}
                  tabs={tabs.map((id) => ({ id, label: tabLabel(id) }))}
                  value={tab}
                  onChange={setSelectedTab}
                />
                <SettingsView fields={data.fields.filter((field) => field.tab === tab)} doc={active.doc} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
};

export default AiConfig;
