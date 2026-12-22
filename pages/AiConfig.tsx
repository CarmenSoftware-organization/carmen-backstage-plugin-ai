import React, { useCallback, useEffect, useState } from 'react';
import { History, Loader2, Pencil, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DevDebugSheet,
  FetchErrorState,
  Layout,
  PageHeader,
  Skeleton,
  TabStrip,
  useGlobalShortcuts,
} from '@carmen/backstage-plugin-sdk/ui';
import { useAuth, useI18n, useUnsavedChanges } from '@carmen/backstage-plugin-sdk/hooks';
import {
  BACKSTAGE_SCOPED_RECORD,
  devLog,
  formatStatusTime,
  getErrorCode,
  getErrorDetail,
} from '@carmen/backstage-plugin-sdk/utils';
import { ChangeDialog } from '../components/ChangeDialog';
import { applyEdits, changedFields, type Edits, parseInput, rebaseEdits, toInput, withEdit } from '../components/configForm';
import { HistorySheet } from '../components/HistorySheet';
import { kindLabel, tabLabel } from '../components/labels';
import { inputId, SettingsForm } from '../components/SettingsForm';
import { TEST_SAMPLES } from '../components/testCases';
import { TestPanel } from '../components/TestPanel';
import { SettingsView } from '../components/SettingsView';
import { settingValue } from '../components/settingValue';
import aiConfigService from '../services/aiConfigService';
import type { AiConfig as Config, AiConfigDraft, AiConfigField, AiConfigVersionWithDoc } from '../types';

type Panel =
  | { kind: 'draft'; draft: AiConfigDraft }
  | { kind: 'rollback'; target: AiConfigVersionWithDoc }
  | { kind: 'history' | 'discard' | 'cancel' };

/** The settings a 422 refused, in the gateway's envelope */
const refusedSettings = (err: unknown): { key: string; message: string }[] => {
  const fields = (err as { response?: { data?: { data?: { fields?: unknown } } } })?.response?.data?.data?.fields;
  return Array.isArray(fields) ? fields : [];
};

const AiConfig: React.FC = () => {
  const { t, lang } = useI18n();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('ai_config.manage', { clusterId: BACKSTAGE_SCOPED_RECORD });
  const [data, setData] = useState<{ fields: AiConfigField[]; config: Config } | null>(null);
  const [error, setError] = useState('');
  const [selectedTab, setSelectedTab] = useState('');
  /** null = not editing */
  const [edits, setEdits] = useState<Edits | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [conflict, setConflict] = useState('');
  const [saving, setSaving] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [testing, setTesting] = useState(false);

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

  const fields = data?.fields ?? [];
  const active = data?.config.active;
  const draft = data?.config.draft;
  /** what the form starts from */
  const base = (draft ?? active)?.doc ?? {};
  const tabs = Array.from(new Set(fields.map((field) => field.tab)));
  const tab = selectedTab || tabs[0];
  const editing = edits !== null;
  const dirty = editing && Object.keys(edits).length > 0;
  const stale = !!draft && draft.base_version !== active?.version;
  // draft ที่ค้างจากเวอร์ชันเก่าต้องบันทึกซ้ำก่อนเผยแพร่ แม้ไม่ได้แก้อะไร · a draft of an older version must be saved again to be publishable
  const canSave = dirty || (editing && stale);
  const changes = draft && active ? changedFields(fields, active.doc, draft.doc) : [];
  const changeCount = changes.length;
  const testable = Object.keys(TEST_SAMPLES);

  useUnsavedChanges(dirty);

  const problemText = (field: AiConfigField, input: string): string => {
    const range = { min: field.min.toLocaleString('en-US'), max: field.max.toLocaleString('en-US') };
    switch (parseInput(field, input).problem) {
      case 'required':
        return t('pages.aiConfig.required');
      case 'integer':
        return t('pages.aiConfig.notInteger');
      case 'number':
        return t('pages.aiConfig.notNumber');
      case 'range':
        return t('pages.aiConfig.outOfRange', range);
      case 'length':
        return t('pages.aiConfig.badLength', range);
      default:
        return '';
    }
  };

  const showErrors = (found: Record<string, string>) => {
    setErrors(found);
    const first = fields.find((field) => found[field.key]);
    if (!first) return;
    setSelectedTab(first.tab);
    // ช่องอาจอยู่ในแท็บที่ยังไม่ถูกวาด · the control may be on a tab that is not drawn yet
    setTimeout(() => document.getElementById(inputId(first.key))?.focus());
  };

  const change = (field: AiConfigField, input: string) => {
    setEdits((current) => withEdit(current ?? {}, base, field, input));
    setErrors(({ [field.key]: _cleared, ...rest }) => rest);
  };
  const validate = (field: AiConfigField) => {
    const problem = problemText(field, edits?.[field.key] ?? toInput(field, settingValue(base, field.key)));
    if (problem) setErrors((current) => ({ ...current, [field.key]: problem }));
  };

  const stopEditing = () => {
    setEdits(null);
    setErrors({});
    setConflict('');
  };

  /** Someone saved first: load theirs and keep what was typed on top of it */
  const rebase = async (typed: Edits) => {
    const config = await aiConfigService.getConfig();
    const { edits: kept, clashes } = rebaseEdits(fields, base, (config.draft ?? config.active).doc, typed);
    setData({ fields, config });
    setEdits(kept);
    setConflict(
      clashes.length > 0
        ? t('pages.aiConfig.conflictClash', {
            names: clashes.map((field) => `${tabLabel(t, field.tab)} · ${field.label[lang]}`).join(', '),
          })
        : t('pages.aiConfig.conflictKept'),
    );
  };

  const save = async () => {
    if (!data || !edits || !canSave || saving) return;
    const found = Object.fromEntries(
      fields
        .filter((field) => field.key in edits)
        .map((field) => [field.key, problemText(field, edits[field.key])])
        .filter(([, problem]) => problem),
    );
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }
    setSaving(true);
    try {
      const saved = await aiConfigService.saveDraft(applyEdits(base, fields, edits), data.config);
      setData({ fields, config: { ...data.config, draft: saved } });
      stopEditing();
      toast.success(t('pages.aiConfig.draftSaved'));
    } catch (err) {
      devLog('Failed to save the AI settings draft:', err);
      const refused = refusedSettings(err);
      if (getErrorCode(err) === 'AI_CONFIG_CONFLICT') {
        try {
          await rebase(edits);
        } catch (reloadErr) {
          toast.error(t('pages.aiConfig.loadFailed', { detail: getErrorDetail(reloadErr, t) }));
        }
      } else if (refused.length > 0) {
        showErrors(Object.fromEntries(refused.map(({ key, message }) => [key, withLabels(message)])));
        toast.error(t('pages.aiConfig.refused', { names: refusedNames(refused) }));
      } else {
        toast.error(t('pages.aiConfig.saveFailed', { detail: getErrorDetail(err, t) }));
      }
    } finally {
      setSaving(false);
    }
  };

  /** micro-ai names settings by key in its messages; the user knows them by label */
  const withLabels = (message: string): string =>
    fields.reduce((text, field) => text.split(field.key).join(`“${field.label[lang]}”`), message);

  const refusedNames = (refused: { key: string }[]): string =>
    refused
      .map(({ key }) => {
        const field = fields.find((candidate) => candidate.key === key);
        return field ? `${tabLabel(t, field.tab)} · ${field.label[lang]}` : key;
      })
      .join(', ');

  /** Discard, publish or roll back, then show what the server now has */
  const act = async (run: () => Promise<string>) => {
    try {
      toast.success(await run());
      setTesting(false);
    } catch (err) {
      devLog('Failed to change the AI settings:', err);
      const refused = refusedSettings(err);
      if (refused.length > 0) {
        toast.error(t('pages.aiConfig.refused', { names: refusedNames(refused) }));
        return;
      }
      if (getErrorCode(err) !== 'AI_CONFIG_CONFLICT') {
        toast.error(t('pages.aiConfig.actionFailed', { detail: getErrorDetail(err, t) }));
        return;
      }
      toast.error(t('pages.aiConfig.conflictReloaded'));
    }
    await load();
    setPanel(null);
  };

  const cancel = () => (dirty ? setPanel({ kind: 'cancel' }) : stopEditing());
  useGlobalShortcuts(editing && !panel && !saving ? { onSave: () => void save(), onCancel: cancel } : {});

  return (
    <Layout>
      <div className={editing ? 'space-y-4 pb-24 sm:space-y-6' : 'space-y-4 sm:space-y-6'}>
        <PageHeader
          title={t('pages.aiConfig.title')}
          subtitle={t('pages.aiConfig.subtitle')}
          afterTitle={
            active && <Badge variant="outline">{t('pages.aiConfig.version', { version: active.version })}</Badge>
          }
          actions={
            !error &&
            data &&
            !editing && (
              <>
                <Button variant="outline" size="sm" onClick={() => setPanel({ kind: 'history' })}>
                  <History className="mr-2 h-4 w-4" />
                  {t('pages.aiConfig.history')}
                </Button>
                {canManage && (
                  <Button size="sm" onClick={() => setEdits({})}>
                    <Pencil className="mr-2 h-4 w-4" />
                    {t(draft ? 'pages.aiConfig.editDraft' : 'common.action.edit')}
                  </Button>
                )}
              </>
            )
          }
        />
        {error && (
          <FetchErrorState message={t('pages.aiConfig.loadFailed', { detail: error })} onRetry={() => void load()} />
        )}
        {!error && !data && <Skeleton className="h-64 w-full" />}
        {!error && data && active && (
          <>
            <p className="text-muted-foreground text-sm">
              {t('pages.aiConfig.activeSince', {
                kind: kindLabel(t, active),
                by: active.created_by,
                at: formatStatusTime(active.created_at),
              })}
              {active.note && <span className="text-foreground"> · {active.note}</span>}
            </p>
            {draft && !editing && (
              <Card className="border-warning">
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1 text-sm">
                    <p>
                      <span className="font-medium">{t('pages.aiConfig.draftChanges', { count: changeCount })}</span>{' '}
                      <span className="text-muted-foreground">
                        {t('pages.aiConfig.draftWaiting', {
                          by: draft.updated_by,
                          at: formatStatusTime(draft.updated_at),
                        })}
                      </span>
                    </p>
                    {stale && (
                      <p>
                        {t('pages.aiConfig.draftStale', { base: draft.base_version, version: active.version })}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {canManage && (
                      <Button variant="outline" size="sm" onClick={() => setPanel({ kind: 'discard' })}>
                        {t('pages.aiConfig.discard')}
                      </Button>
                    )}
                    {canManage && !testing && (
                      <Button variant="outline" size="sm" onClick={() => setTesting(true)}>
                        {t('pages.aiConfig.testDraft')}
                      </Button>
                    )}
                    <Button
                      variant={canManage && !stale ? 'default' : 'outline'}
                      size="sm"
                      disabled={changeCount === 0}
                      onClick={() => setPanel({ kind: 'draft', draft })}
                    >
                      {t(canManage && !stale ? 'pages.aiConfig.reviewAndPublish' : 'pages.aiConfig.viewChanges')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            {draft && testing && (
              <TestPanel
                draft={draft}
                initialFeature={changes.find((field) => testable.includes(field.tab))?.tab ?? testable[0]}
                hidden={editing}
                onConflict={() => {
                  toast.error(t('pages.aiConfig.conflictReloaded'));
                  void load();
                }}
                onClose={() => setTesting(false)}
              />
            )}
            {conflict && (
              <p role="alert" className="border-warning bg-warning/10 rounded-md border px-4 py-3 text-sm">
                {conflict}
              </p>
            )}
            <Card>
              <CardContent className="space-y-4">
                <TabStrip
                  ariaLabel={t('pages.aiConfig.title')}
                  tabs={tabs.map((id) => ({
                    id,
                    label: tabLabel(t, id),
                    hasError: fields.some((field) => field.tab === id && errors[field.key]),
                  }))}
                  value={tab}
                  onChange={setSelectedTab}
                />
                {editing ? (
                  <SettingsForm
                    fields={fields.filter((field) => field.tab === tab)}
                    allFields={fields}
                    doc={base}
                    edits={edits}
                    errors={errors}
                    onChange={change}
                    onBlur={validate}
                  />
                ) : (
                  <SettingsView fields={fields.filter((field) => field.tab === tab)} doc={active.doc} />
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {editing && (
        <div className="unsaved-bar fixed right-0 bottom-0 left-0 z-40 md:left-16 lg:left-60">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2 text-sm">
              {dirty ? (
                <>
                  <span className="bg-warning h-2 w-2 animate-pulse rounded-full" />
                  {t('common.state.unsavedChanges')}
                </>
              ) : (
                <span className="text-muted-foreground">{t('common.state.noChanges')}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={saving} onClick={cancel}>
                <X className="mr-2 h-4 w-4" />
                {t('common.cancel')}
              </Button>
              <Button size="sm" disabled={saving || !canSave} onClick={() => void save()}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {saving ? t('common.busy.saving') : t('pages.aiConfig.saveDraft')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {data && active && panel?.kind === 'history' && (
        <HistorySheet
          fields={fields}
          active={active}
          onRollback={canManage ? (target) => setPanel({ kind: 'rollback', target }) : undefined}
          onClose={() => setPanel(null)}
        />
      )}
      {active && panel?.kind === 'draft' && (
        <ChangeDialog
          title={t(canManage && !stale ? 'pages.aiConfig.publishTitle' : 'pages.aiConfig.changes')}
          description={t('pages.aiConfig.comparedWithActive', { version: active.version })}
          fields={fields}
          before={active.doc}
          after={panel.draft.doc}
          confirm={
            canManage && !stale
              ? {
                  text: t('pages.aiConfig.publish'),
                  run: (note) =>
                    act(async () => {
                      const { version } = await aiConfigService.publish(panel.draft, note);
                      return t('pages.aiConfig.published', { version });
                    }),
                }
              : undefined
          }
          onClose={() => setPanel(null)}
        />
      )}
      {data && active && panel?.kind === 'rollback' && (
        <ChangeDialog
          title={t('pages.aiConfig.rollbackTitle', { version: panel.target.version })}
          description={t('pages.aiConfig.comparedWithActive', { version: active.version })}
          fields={fields}
          before={active.doc}
          after={panel.target.doc}
          confirm={{
            text: t('pages.aiConfig.rollback'),
            run: (note) =>
              act(async () => {
                const { version } = await aiConfigService.rollback(panel.target.version, data.config, note);
                return t('pages.aiConfig.rolledBack', { from: panel.target.version, version });
              }),
          }}
          onClose={() => setPanel(null)}
        />
      )}
      <ConfirmDialog
        open={panel?.kind === 'discard'}
        onOpenChange={(open) => !open && setPanel(null)}
        title={t('pages.aiConfig.discardTitle')}
        description={t('pages.aiConfig.discardHelp', { count: changeCount })}
        confirmText={t('pages.aiConfig.discard')}
        confirmVariant="destructive"
        onConfirm={() =>
          act(async () => {
            if (draft) await aiConfigService.discardDraft(draft);
            return t('pages.aiConfig.discarded');
          })
        }
      />
      <ConfirmDialog
        open={panel?.kind === 'cancel'}
        onOpenChange={(open) => !open && setPanel(null)}
        title={t('pages.aiConfig.cancelTitle')}
        description={t('pages.aiConfig.cancelHelp')}
        confirmText={t('pages.aiConfig.cancelConfirm')}
        cancelText={t('pages.aiConfig.keepEditing')}
        confirmVariant="destructive"
        onConfirm={() => {
          stopEditing();
          setPanel(null);
        }}
      />
      <DevDebugSheet
        title="AI Settings"
        fabClassName={editing ? 'bottom-20' : undefined}
        tabs={[
          { key: 'config', label: 'Config', data: data?.config, endpoint: 'GET /api-system/ai/config' },
          { key: 'schema', label: 'Schema', data: data?.fields, endpoint: 'GET /api-system/ai/config/schema' },
        ]}
      />
    </Layout>
  );
};

export default AiConfig;
