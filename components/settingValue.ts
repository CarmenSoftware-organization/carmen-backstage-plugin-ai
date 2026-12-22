import type { AiConfigDoc, SettingValue } from '../types';

/** `po_check.timeout_sec` → `doc.po_check.timeout_sec`; undefined when the document does not have it */
export const settingValue = (doc: AiConfigDoc, key: string): SettingValue | undefined => {
  const [group, name] = key.split('.');
  return doc[group]?.[name];
};

/** The general setting an empty (`null`) one falls back to: `po_check.model` → `general.model` */
export const generalKey = (key: string): string => `general.${key.split('.')[1]}`;
