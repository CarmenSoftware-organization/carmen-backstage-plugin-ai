import React, { useState } from 'react';
import { Button, Input, Label } from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import type { AiUsageQuery } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** 30 วันล่าสุดรวมวันนี้ · the last 30 days, today included (micro-ai caps a range at 366 days) */
export function defaultRange(now = new Date()): Required<Pick<AiUsageQuery, 'from' | 'to'>> {
  return { from: isoDay(new Date(now.getTime() - 29 * DAY_MS)), to: isoDay(now) };
}

interface RangeFiltersProps {
  value: AiUsageQuery;
  onApply: (value: AiUsageQuery) => void;
  /** Extra controls (the request log's outcome select) placed before the Apply button. */
  children?: React.ReactNode;
}

/** ช่วงวัน + BU + endpoint ใช้ร่วมกันทั้งสองหน้า · date range, BU and endpoint filters both pages share */
export const RangeFilters: React.FC<RangeFiltersProps> = ({ value, onApply, children }) => {
  const { t } = useI18n();
  const [draft, setDraft] = useState<AiUsageQuery>(value);
  const field = (key: keyof AiUsageQuery, label: string, type = 'text') => (
    <div className="space-y-1">
      <Label htmlFor={`ai-filter-${key}`}>{label}</Label>
      <Input
        id={`ai-filter-${key}`}
        type={type}
        value={draft[key] ?? ''}
        maxLength={type === 'text' ? 50 : undefined}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        className="w-40"
      />
    </div>
  );
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onApply({ ...draft, bu_code: draft.bu_code?.trim(), endpoint: draft.endpoint?.trim() });
      }}
    >
      {field('from', t('pages.aiUsage.from'), 'date')}
      {field('to', t('pages.aiUsage.to'), 'date')}
      {field('bu_code', t('pages.aiUsage.buCode'))}
      {field('endpoint', t('pages.aiUsage.endpoint'))}
      {children}
      <Button type="submit" size="sm">
        {t('pages.aiUsage.apply')}
      </Button>
    </form>
  );
};
