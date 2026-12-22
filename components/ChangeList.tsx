import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import type { AiConfigDoc, AiConfigField } from '../types';
import { changedFields, lineDiff } from './configForm';
import { tabLabel } from './labels';
import { settingValue } from './settingValue';
import { isLong, SettingDisplay } from './SettingsView';

const Lines: React.FC<{ sign: '−' | '+'; lines: string[]; className: string }> = ({ sign, lines, className }) =>
  lines.length > 0 && (
    <ul className={`border-l-2 py-1 pr-2 pl-2 text-xs ${className}`}>
      {lines.map((line, i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden className="shrink-0 select-none">
            {sign}
          </span>
          <span className="min-w-0 break-words whitespace-pre-wrap">{line || ' '}</span>
        </li>
      ))}
    </ul>
  );

interface ChangeListProps {
  fields: AiConfigField[];
  before: AiConfigDoc;
  after: AiConfigDoc;
}

/** setting ที่ต่างกันระหว่างสองเอกสาร · every setting that differs between two documents, old value first */
export const ChangeList: React.FC<ChangeListProps> = ({ fields, before, after }) => {
  const { t, lang } = useI18n();
  const changes = changedFields(fields, before, after);
  if (changes.length === 0) return <p className="text-muted-foreground text-sm">{t('pages.aiConfig.noDifference')}</p>;

  return (
    <ul className="divide-y" aria-label={t('pages.aiConfig.changes')}>
      {changes.map((field) => {
        const title = `${tabLabel(t, field.tab)} · ${field.label[lang]}`;
        if (isLong(field)) {
          const diff = lineDiff(
            String(settingValue(before, field.key) ?? ''),
            String(settingValue(after, field.key) ?? ''),
          );
          return (
            <li key={field.key} className="space-y-1 py-2">
              <p className="text-muted-foreground text-xs">
                {title} · {t('pages.aiConfig.fromLine', { line: diff.line })}
              </p>
              <Lines sign="−" lines={diff.removed} className="border-destructive bg-destructive/10" />
              <Lines sign="+" lines={diff.added} className="border-success bg-success/10" />
            </li>
          );
        }
        return (
          <li key={field.key} className="space-y-0.5 py-2">
            <p className="text-muted-foreground text-xs">{title}</p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm break-all">
              <span className="text-muted-foreground">
                <SettingDisplay field={field} doc={before} />
              </span>
              <ArrowRight className="text-muted-foreground h-3.5 w-3.5 shrink-0" aria-label={t('pages.aiConfig.becomes')} />
              <span className="font-medium">
                <SettingDisplay field={field} doc={after} />
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
};
