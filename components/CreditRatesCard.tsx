import React, { useCallback, useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FetchErrorState,
  Input,
  Label,
  Skeleton,
} from '@carmen/backstage-plugin-sdk/ui';
import { useAuth, useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { getErrorDetail } from '@carmen/backstage-plugin-sdk/utils';
import aiService from '../services/aiService';
import type { AiCreditRates, AiCreditRatesPatch } from '../types';
import { featureLabel } from './featureLabel';

const MAX_RATE = 1000;

const isValidRate = (value: string) => /^\d+$/.test(value) && Number(value) <= MAX_RATE;

/** ส่งเฉพาะที่เปลี่ยน · only what changed, so a stale page cannot overwrite a rate it did not touch */
function diff(saved: AiCreditRates, draft: Record<string, string>, enforce: boolean): AiCreditRatesPatch {
  const rates = Object.fromEntries(
    Object.entries(draft)
      .map(([feature, value]) => [feature, Number(value)] as const)
      .filter(([feature, value]) => saved.rates[feature] !== value),
  );
  return {
    ...(Object.keys(rates).length ? { rates } : {}),
    ...(enforce !== saved.enforce ? { enforce } : {}),
  };
}

/**
 * อัตรา AI credit ต่อหน้าของแต่ละฟีเจอร์ และสวิตช์ enforce · per-page AI credit rates and the enforce switch.
 * Read needs `ai_usage.read` (the page's own permission); editing needs `ai_credit.manage`.
 */
export const CreditRatesCard: React.FC = () => {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('ai_credit.manage');
  const [saved, setSaved] = useState<AiCreditRates | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [draftEnforce, setDraftEnforce] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setSaved(await aiService.getCreditRates());
    } catch (err) {
      setError(getErrorDetail(err, t));
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (current: AiCreditRates) => {
    setDraft(Object.fromEntries(Object.entries(current.rates).map(([k, v]) => [k, String(v)])));
    setDraftEnforce(current.enforce);
  };

  const save = async (current: AiCreditRates, values: Record<string, string>) => {
    const patch = diff(current, values, draftEnforce);
    if (!patch.rates && patch.enforce === undefined) {
      setDraft(null);
      return;
    }
    setSaving(true);
    try {
      setSaved(await aiService.patchCreditRates(patch));
      setDraft(null);
      toast.success(t('pages.aiUsage.ratesSaved'));
    } catch (err) {
      toast.error(t('pages.aiUsage.ratesSaveFailed', { detail: getErrorDetail(err, t) }));
    } finally {
      setSaving(false);
    }
  };

  const hasInvalid = draft ? Object.values(draft).some((v) => !isValidRate(v)) : false;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>{t('pages.aiUsage.ratesTitle')}</CardTitle>
          <CardDescription>{t('pages.aiUsage.ratesSubtitle')}</CardDescription>
        </div>
        {canManage && saved && !draft && (
          <Button variant="outline" size="sm" onClick={() => startEdit(saved)}>
            <Pencil className="mr-2 h-4 w-4" />
            {t('common.action.edit')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <FetchErrorState message={t('pages.aiUsage.ratesLoadFailed', { detail: error })} onRetry={() => void load()} />
        )}
        {!error && !saved && <Skeleton className="h-16 w-full" />}
        {saved && !draft && (
          <>
            <Badge variant={saved.enforce ? 'default' : 'secondary'}>
              {saved.enforce ? t('pages.aiUsage.enforceOn') : t('pages.aiUsage.enforceOff')}
            </Badge>
            <dl className="grid gap-2 sm:grid-cols-2">
              {Object.entries(saved.rates).map(([feature, rate]) => (
                <div key={feature} className="flex items-baseline justify-between gap-2 rounded-md border px-3 py-2">
                  <dt className="text-sm">{featureLabel(t, feature)}</dt>
                  <dd className="font-mono text-sm tabular-nums">{t('pages.aiUsage.perPage', { count: rate })}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {saved && draft && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!hasInvalid) void save(saved, draft);
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.keys(saved.rates).map((feature) => (
                <div key={feature} className="space-y-1">
                  <Label htmlFor={`ai-rate-${feature}`}>{featureLabel(t, feature)}</Label>
                  <Input
                    id={`ai-rate-${feature}`}
                    inputMode="numeric"
                    value={draft[feature] ?? ''}
                    aria-invalid={!isValidRate(draft[feature] ?? '')}
                    onChange={(e) => setDraft({ ...draft, [feature]: e.target.value.trim() })}
                  />
                </div>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draftEnforce}
                onChange={(e) => setDraftEnforce(e.target.checked)}
              />
              {t('pages.aiUsage.enforceLabel')}
            </label>
            {hasInvalid && <p className="text-destructive-ink text-sm">{t('pages.aiUsage.rateInvalid')}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setDraft(null)} disabled={saving}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={saving || hasInvalid}>
                {t('common.action.save')}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
