import React from 'react';
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import { cn } from '@carmen/backstage-plugin-sdk/utils';
import type { AiConfigDoc, AiConfigField, SettingValue } from '../types';
import { applyEdits, type Edits, INHERIT, inputLength, isEditable, optionInput, toInput } from './configForm';
import { generalKey, settingValue } from './settingValue';
import { isLong, SettingDisplay } from './SettingsView';

interface SettingsFormProps {
  /** the settings to draw */
  fields: AiConfigField[];
  /** every setting, to show the General value as it is being edited */
  allFields: AiConfigField[];
  doc: AiConfigDoc;
  edits: Edits;
  errors: Record<string, string>;
  onChange: (field: AiConfigField, input: string) => void;
  onBlur: (field: AiConfigField) => void;
}

/** id ของช่องกรอก · the id of a setting's control */
export const inputId = (key: string): string => `ai-config-${key.replace('.', '-')}`;

/** ฟอร์มของแท็บหนึ่ง วาดจาก schema · one tab's form, drawn from the schema */
export const SettingsForm: React.FC<SettingsFormProps> = ({ fields, allFields, doc, edits, errors, onChange, onBlur }) => {
  const { t, lang } = useI18n();
  const edited = applyEdits(doc, allFields, edits);
  const number = (value: number) => value.toLocaleString('en-US');

  const optionLabel = (value: SettingValue | undefined): string => {
    if (typeof value === 'boolean') return t(value ? 'pages.aiConfig.on' : 'pages.aiConfig.off');
    return value ? String(value) : t('pages.aiConfig.modelDefault');
  };

  const hint = (field: AiConfigField, input: string): string | undefined => {
    if (field.kind === 'int' || field.kind === 'float') {
      return t('pages.aiConfig.range', { min: number(field.min), max: number(field.max) });
    }
    if (isLong(field)) {
      return t('pages.aiConfig.characters', { count: number(inputLength(input)), max: number(field.max) });
    }
    if (field.kind === 'string' && field.optional) return t('pages.aiConfig.emptyMeansGeneral');
    return undefined;
  };

  const control = (field: AiConfigField) => {
    const id = inputId(field.key);
    const input = edits[field.key] ?? toInput(field, settingValue(doc, field.key));
    const error = errors[field.key];
    const general = settingValue(edited, generalKey(field.key));
    const note = error ?? hint(field, input);
    const shared = {
      id,
      'aria-invalid': !!error,
      'aria-describedby': note ? `${id}-note` : undefined,
      className: cn(error && 'border-destructive'),
    };
    const typed = {
      ...shared,
      value: input,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(field, e.target.value),
      onBlur: () => onBlur(field),
    };

    let element: React.ReactNode;
    if (!isEditable(field)) {
      element = (
        <p id={id} className="text-sm">
          <SettingDisplay field={field} doc={doc} />
        </p>
      );
    } else if (field.kind === 'enum' || field.kind === 'bool') {
      const options: (string | boolean)[] = field.kind === 'bool' ? [true, false] : (field.options ?? []);
      element = (
        <Select value={input} onValueChange={(value) => onChange(field, value)}>
          <SelectTrigger {...shared}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.optional && (
              <SelectItem value={INHERIT}>
                {t('pages.aiConfig.useGeneral', { value: optionLabel(general) })}
              </SelectItem>
            )}
            {options.map((option) => (
              <SelectItem key={String(option)} value={optionInput(option)}>
                {optionLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    } else if (isLong(field)) {
      element = <Textarea {...typed} rows={18} spellCheck={false} />;
    } else {
      element = (
        <Input
          {...typed}
          autoComplete="off"
          spellCheck={false}
          inputMode={field.kind === 'int' ? 'numeric' : field.kind === 'float' ? 'decimal' : undefined}
          placeholder={field.optional && general ? String(general) : undefined}
        />
      );
    }

    return (
      <div key={field.key} className="min-w-0 space-y-2">
        <Label htmlFor={id}>{field.label[lang]}</Label>
        {element}
        {note && (
          <p id={`${id}-note`} className={cn('text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>
            {note}
          </p>
        )}
      </div>
    );
  };

  const long = fields.filter(isLong);
  return (
    <div className="@container space-y-4">
      <div className="grid gap-4 @md:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-5">
        {fields.filter((field) => !isLong(field)).map(control)}
      </div>
      {long.length > 0 && <div className="space-y-4 border-t pt-4">{long.map(control)}</div>}
    </div>
  );
};
