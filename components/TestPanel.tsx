import React, { useState } from 'react';
import { FlaskConical, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { cn, devLog, getErrorCode, getErrorDetail } from '@carmen/backstage-plugin-sdk/utils';
import aiConfigService from '../services/aiConfigService';
import type { AiConfigDraft, AiConfigTestResult, AiConfigTestSide } from '../types';
import { tabLabel } from './labels';
import {
  compareAnswers,
  failureText,
  isJsonObject,
  TEST_FILE_MAX_BYTES,
  TEST_FILE_TYPES,
  TEST_SAMPLES,
} from './testCases';

const Side: React.FC<{ name: string; side: AiConfigTestSide }> = ({ name, side }) => {
  const { t } = useI18n();
  const isOk = side.status === 200;
  const facts = [
    [t('pages.aiConfig.testTime'), t('pages.aiConfig.testSeconds', { seconds: (side.latency_ms / 1000).toFixed(1) })],
    [t('pages.aiConfig.testCost'), `$${side.cost_usd.toFixed(6)}`],
    [t('pages.aiConfig.testModel'), side.model || '—'],
    [t('pages.aiConfig.testLogId'), side.log_id || '—'],
  ];
  return (
    <section aria-label={name} className="min-w-0 space-y-2 rounded-md border p-4">
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        {name}
        <Badge variant={isOk ? 'success' : 'destructive'}>
          {isOk ? t('pages.aiConfig.testAnswered') : t('pages.aiConfig.testFailedSide', { status: side.status })}
        </Badge>
      </h3>
      {!isOk && <p className="text-destructive text-sm break-words">{failureText(side.body)}</p>}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
        {facts.map(([label, value]) => (
          <React.Fragment key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-all">{value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </section>
  );
};

const Comparison: React.FC<{ result: AiConfigTestResult; names: [string, string] }> = ({ result, names }) => {
  const { t } = useI18n();
  const [wantsAll, setWantsAll] = useState(false);
  const answers = [result.active, result.draft].map((side) => (side.status === 200 ? side.body : undefined));
  const rows = compareAnswers(answers[0], answers[1]);
  const isDifferent = (row: (typeof rows)[number]) => row.active !== row.draft;
  const different = rows.filter(isDifferent);
  // ฝั่งเดียวตอบ = ไม่มีอะไรให้เทียบ · with one answer there is nothing to compare, so just show what it read
  const answered = names.filter((_, i) => answers[i] !== undefined);
  const isOneSided = answered.length === 1;
  const showAll = wantsAll || isOneSided;
  if (rows.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {isOneSided
            ? t('pages.aiConfig.testOneSided', { name: answered[0] })
            : different.length === 0
              ? t('pages.aiConfig.testSame')
              : t('pages.aiConfig.testDifferent', { count: different.length, total: rows.length })}
        </p>
        {!isOneSided && (
          <Button variant="outline" size="sm" onClick={() => setWantsAll(!wantsAll)}>
            {t(wantsAll ? 'pages.aiConfig.testShowDifferent' : 'pages.aiConfig.testShowAll')}
          </Button>
        )}
      </div>
      {!isOneSided && different.length > 0 && (
        <p className="text-muted-foreground text-sm">{t('pages.aiConfig.testMayVary')}</p>
      )}
      {(showAll || different.length > 0) && (
        <div className="overflow-hidden rounded-md border">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead>{t('pages.aiConfig.testValue')}</TableHead>
                {names.map((name) => (
                  <TableHead key={name}>{name}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {(showAll ? rows : different).map((row) => (
                <TableRow
                  key={row.path}
                  // on the cells: the host's striping wins over a colour on the row
                  className={cn(wantsAll && !isOneSided && isDifferent(row) && '[&>td]:bg-warning/15')}
                >
                  <TableCell className="text-muted-foreground align-top text-xs break-all">{row.path}</TableCell>
                  {[row.active, row.draft].map((value, i) => (
                    <TableCell key={i} className="align-top text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">
                      {value ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

interface TestPanelProps {
  draft: AiConfigDraft;
  initialFeature: string;
  /** ซ่อนไว้โดยไม่ทิ้งไฟล์และข้อมูล ระหว่างแก้ฉบับร่าง · hidden while the draft is edited, keeping the file and data */
  hidden: boolean;
  /** Someone changed the draft or the version in use */
  onConflict: () => void;
  onClose: () => void;
}

/** ทดสอบฉบับร่างกับไฟล์จริง เทียบกับตัวที่ใช้อยู่ · tries the draft on a real file, next to the version in use */
export const TestPanel: React.FC<TestPanelProps> = ({
  draft,
  initialFeature,
  hidden,
  onConflict,
  onClose,
}) => {
  const { t } = useI18n();
  const [feature, setFeature] = useState(initialFeature);
  const [payloads, setPayloads] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(TEST_SAMPLES).map(([key, sample]) => [key, JSON.stringify(sample, null, 2)])),
  );
  const [file, setFile] = useState<File | null>(null);
  const [running, setRunning] = useState(false);
  const [last, setLast] = useState<{ result: AiConfigTestResult; feature: string; token: string } | null>(null);

  const payload = payloads[feature];
  const fileProblem =
    file &&
    (!TEST_FILE_TYPES.includes(file.type)
      ? t('pages.aiConfig.testFileType')
      : file.size > TEST_FILE_MAX_BYTES
        ? t('pages.aiConfig.testFileSize')
        : '');
  const isPayloadValid = isJsonObject(payload);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || fileProblem || !isPayloadValid || running) return;
    setRunning(true);
    setLast(null);
    try {
      const result = await aiConfigService.testDraft(feature, draft, file, payload);
      setLast({ result, feature, token: draft.updated_at });
    } catch (err) {
      devLog('Failed to test the AI settings draft:', err);
      const code = getErrorCode(err);
      if (code === 'AI_CONFIG_CONFLICT') onConflict();
      else if (code === 'MICRO_AI_BUSY') toast.error(t('pages.aiConfig.testBusy'));
      else toast.error(t('pages.aiConfig.testError', { detail: getErrorDetail(err, t) }));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card className={cn(hidden && 'hidden')}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{t('pages.aiConfig.testTitle')}</CardTitle>
        <Button variant="ghost" size="icon" disabled={running} aria-label={t('pages.aiConfig.testClose')} onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="@container space-y-4">
        <form onSubmit={(e) => void run(e)} className="space-y-4">
          <div className="grid gap-4 @2xl:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ai-test-feature">{t('pages.aiConfig.testFeature')}</Label>
                <Select value={feature} onValueChange={setFeature} disabled={running}>
                  <SelectTrigger id="ai-test-feature">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(TEST_SAMPLES).map((key) => (
                      <SelectItem key={key} value={key}>
                        {tabLabel(t, key)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ai-test-file">{t('pages.aiConfig.testFile')}</Label>
                <Input
                  id="ai-test-file"
                  type="file"
                  accept={TEST_FILE_TYPES.join(',')}
                  disabled={running}
                  aria-invalid={!!fileProblem}
                  aria-describedby="ai-test-file-note"
                  className={cn(fileProblem && 'border-destructive')}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <p
                  id="ai-test-file-note"
                  className={cn('text-xs', fileProblem ? 'text-destructive' : 'text-muted-foreground')}
                >
                  {fileProblem || t('pages.aiConfig.testFileHelp')}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-test-payload">{t('pages.aiConfig.testData')}</Label>
              <Textarea
                id="ai-test-payload"
                rows={10}
                spellCheck={false}
                disabled={running}
                value={payload}
                aria-invalid={!isPayloadValid}
                aria-describedby="ai-test-payload-note"
                className={cn('font-mono text-xs', !isPayloadValid && 'border-destructive')}
                onChange={(e) => setPayloads({ ...payloads, [feature]: e.target.value })}
              />
              <p
                id="ai-test-payload-note"
                className={cn('text-xs', isPayloadValid ? 'text-muted-foreground' : 'text-destructive')}
              >
                {t(isPayloadValid ? 'pages.aiConfig.testDataHelp' : 'pages.aiConfig.testDataBad')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={running || !file || !!fileProblem || !isPayloadValid}>
              {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FlaskConical className="mr-2 h-4 w-4" />}
              {t(running ? 'pages.aiConfig.testRunning' : 'pages.aiConfig.testRun')}
            </Button>
            <p className="text-muted-foreground text-sm">{t('pages.aiConfig.testCostNotice')}</p>
          </div>
        </form>

        <div aria-live="polite">
          {last && (
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-sm font-semibold">
                {t('pages.aiConfig.testResult', { feature: tabLabel(t, last.feature) })}
              </h3>
              {last.token !== draft.updated_at && (
                <p className="border-warning bg-warning/10 rounded-md border px-4 py-3 text-sm">
                  {t('pages.aiConfig.testOutdated')}
                </p>
              )}
              <div className="grid gap-4 @2xl:grid-cols-2">
                <Side name={t('pages.aiConfig.testActive', { version: last.result.active.version })} side={last.result.active} />
                <Side name={t('pages.aiConfig.testDraftSide')} side={last.result.draft} />
              </div>
              <Comparison
                key={last.result.draft.log_id}
                result={last.result}
                names={[
                  t('pages.aiConfig.testActive', { version: last.result.active.version }),
                  t('pages.aiConfig.testDraftSide'),
                ]}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
