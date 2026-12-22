import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, RotateCcw } from 'lucide-react';
import {
  Badge,
  Button,
  FetchErrorState,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { devLog, formatStatusTime, getErrorDetail } from '@carmen/backstage-plugin-sdk/utils';
import aiConfigService from '../services/aiConfigService';
import type { AiConfigField, AiConfigVersion, AiConfigVersionPage, AiConfigVersionWithDoc } from '../types';
import { ChangeList } from './ChangeList';
import { kindLabel, tabLabel } from './labels';
import { SettingsView } from './SettingsView';

interface HistorySheetProps {
  fields: AiConfigField[];
  active: AiConfigVersionWithDoc;
  /** ไม่มี = ไม่มีสิทธิ์แก้ · absent = the user may only read */
  onRollback?: (version: AiConfigVersionWithDoc) => void;
  onClose: () => void;
}

/** ประวัติเวอร์ชัน เปิดดูค่าแล้วย้อนกลับได้ · every version, newest first; open one to see its values and go back to it */
export const HistorySheet: React.FC<HistorySheetProps> = ({ fields, active, onRollback, onClose }) => {
  const { t } = useI18n();
  const [page, setPage] = useState<AiConfigVersionPage>({ versions: [], total: 0 });
  const [selected, setSelected] = useState<AiConfigVersion | null>(null);
  const [detail, setDetail] = useState<AiConfigVersionWithDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // เปิดเวอร์ชันอื่นระหว่างโหลด คำตอบเก่าต้องไม่ทับ · opening another version meanwhile must win over a late answer
  const latest = useRef(0);
  const run = useCallback(
    async (load: () => Promise<() => void>) => {
      const id = ++latest.current;
      setLoading(true);
      setError('');
      try {
        const apply = await load();
        if (id === latest.current) apply();
      } catch (err) {
        devLog('Failed to load AI settings history:', err);
        if (id === latest.current) setError(getErrorDetail(err, t));
      } finally {
        if (id === latest.current) setLoading(false);
      }
    },
    [t],
  );

  const loadPage = useCallback(
    (shown: AiConfigVersion[]) =>
      run(async () => {
        const next = await aiConfigService.getVersions(shown.length);
        // เวอร์ชันใหม่ที่เข้ามาระหว่างนี้ดันแถวเดิมลงหน้าถัดไป · a version added meanwhile pushes shown rows onto this page
        const older = next.versions.filter((v) => shown.every((s) => s.version !== v.version));
        return () => setPage({ versions: [...shown, ...older], total: next.total });
      }),
    [run],
  );
  const open = (version: AiConfigVersion) => {
    setSelected(version);
    setDetail(null);
    void run(async () => {
      const loaded = await aiConfigService.getVersion(version.version);
      return () => setDetail(loaded);
    });
  };
  const backToList = () => {
    latest.current++;
    setSelected(null);
    setError('');
    setLoading(false);
  };

  useEffect(() => {
    void loadPage([]);
  }, [loadPage]);

  const about = (v: AiConfigVersion) => (
    <>
      {t('pages.aiConfig.madeBy', { kind: kindLabel(t, v), by: v.created_by, at: formatStatusTime(v.created_at) })}
      {v.note && <span className="text-foreground block break-words">{v.note}</span>}
    </>
  );
  const name = (v: AiConfigVersion) => t('pages.aiConfig.version', { version: v.version });
  const inUse = (v: AiConfigVersion) =>
    v.version === active.version && <Badge variant="success">{t('pages.aiConfig.inUse')}</Badge>;

  const list = (
    <>
      <ul className="divide-y">
        {page.versions.map((v) => (
          <li key={v.version}>
            <button
              type="button"
              className="hover:bg-muted focus-visible:ring-ring w-full space-y-1 rounded-md px-2 py-3 text-left focus-visible:ring-2 focus-visible:outline-hidden"
              onClick={() => open(v)}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                {name(v)}
                {inUse(v)}
              </span>
              <span className="text-muted-foreground block text-xs">{about(v)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!error && !loading && page.versions.length < page.total && (
        <Button variant="outline" size="sm" className="w-full" onClick={() => void loadPage(page.versions)}>
          {t('pages.aiConfig.showOlder')}
        </Button>
      )}
    </>
  );

  const values = selected && (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={backToList}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('pages.aiConfig.allVersions')}
        </Button>
        {onRollback && detail && detail.version !== active.version && (
          <Button size="sm" onClick={() => onRollback(detail)}>
            <RotateCcw className="mr-2 h-4 w-4" />
            {t('pages.aiConfig.rollback')}
          </Button>
        )}
      </div>
      <p className="text-muted-foreground text-sm">{about(selected)}</p>
      {detail && detail.version !== active.version && (
        <section className="space-y-1">
          <h3 className="text-sm font-semibold">{t('pages.aiConfig.comparedWithActive', { version: active.version })}</h3>
          <ChangeList fields={fields} before={active.doc} after={detail.doc} />
        </section>
      )}
      {detail &&
        Array.from(new Set(fields.map((field) => field.tab))).map((tab) => (
          <section key={tab} className="space-y-3 border-t pt-4">
            <h3 className="text-sm font-semibold">{tabLabel(t, tab)}</h3>
            <SettingsView fields={fields.filter((field) => field.tab === tab)} doc={detail.doc} />
          </section>
        ))}
    </>
  );

  return (
    <Sheet open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {selected ? name(selected) : t('pages.aiConfig.history')}
            {selected && inUse(selected)}
          </SheetTitle>
          <SheetDescription>{t('pages.aiConfig.historyHelp')}</SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-4">
          {selected ? values : list}
          {error && (
            <FetchErrorState
              message={t('pages.aiConfig.historyFailed', { detail: error })}
              onRetry={() => (selected ? open(selected) : void loadPage(page.versions))}
            />
          )}
          {loading &&
            (page.versions.length > 0 && !selected ? (
              <Loader2 className="text-muted-foreground mx-auto h-5 w-5 animate-spin" />
            ) : (
              <Skeleton className="h-40 w-full" />
            ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};
