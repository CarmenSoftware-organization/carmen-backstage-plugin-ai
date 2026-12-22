import React from 'react';
import { Badge } from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import type { AiConfigDoc, AiConfigField, SettingValue } from '../types';
import { generalKey, settingValue } from './settingValue';

export const isLong = (field: AiConfigField) => field.kind === 'text';

const Value: React.FC<{ field: AiConfigField; value: SettingValue | undefined }> = ({ field, value }) => {
  const { t } = useI18n();
  if (typeof value === 'boolean') {
    return (
      <Badge variant={value ? 'success' : 'secondary'}>{t(value ? 'pages.aiConfig.on' : 'pages.aiConfig.off')}</Badge>
    );
  }
  // enum ว่าง = ไม่ส่งค่า ใช้ค่าเริ่มของโมเดล · an empty enum sends nothing, so the model decides
  if (value === '' && field.kind === 'enum') return <>{t('pages.aiConfig.modelDefault')}</>;
  if (value === undefined || value === null || value === '') return <span className="text-muted-foreground/60">—</span>;
  return <>{String(value)}</>;
};

/** ค่าที่มีผลของ setting หนึ่งตัว บอกด้วยเมื่อมาจากแท็บทั่วไป · one setting's effective value, marked when General supplies it */
export const SettingDisplay: React.FC<{ field: AiConfigField; doc: AiConfigDoc }> = ({ field, doc }) => {
  const { t } = useI18n();
  const own = settingValue(doc, field.key);
  if (own !== null) return <Value field={field} value={own} />;
  return (
    <>
      <Value field={field} value={settingValue(doc, generalKey(field.key))} />
      <span className="text-muted-foreground ml-2 text-xs font-normal">{t('pages.aiConfig.fromGeneral')}</span>
    </>
  );
};

interface SettingsViewProps {
  fields: AiConfigField[];
  doc: AiConfigDoc;
}

/** ค่าของแท็บหนึ่งแบบอ่านอย่างเดียว · one tab's settings, read-only: short values in columns, prompts below */
export const SettingsView: React.FC<SettingsViewProps> = ({ fields, doc }) => {
  const { lang } = useI18n();

  const entry = (field: AiConfigField) => (
    <div key={field.key} className="min-w-0 space-y-0.5">
      <dt className="text-muted-foreground text-xs">{field.label[lang]}</dt>
      <dd className={isLong(field) ? 'text-sm break-words whitespace-pre-wrap' : 'text-sm font-medium break-words'}>
        <SettingDisplay field={field} doc={doc} />
      </dd>
    </div>
  );

  const long = fields.filter(isLong);
  return (
    <div className="@container space-y-4">
      <dl className="grid gap-x-6 gap-y-4 @md:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-5">
        {fields.filter((field) => !isLong(field)).map(entry)}
      </dl>
      {long.length > 0 && <dl className="space-y-4 border-t pt-4">{long.map(entry)}</dl>}
    </div>
  );
};
