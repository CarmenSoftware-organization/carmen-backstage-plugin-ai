/** ค่าของ setting หนึ่งตัว · the value of one setting; null = use the general tab's value */
export type SettingValue = string | number | boolean | null;

/**
 * setting หนึ่งตัวตามที่ micro-ai ประกาศ หน้าเว็บวาดจากรายการนี้ ห้ามระบุชื่อ setting ในโค้ด
 * One setting as micro-ai declares it. Pages draw from this list and never name a setting themselves.
 */
export interface AiConfigField {
  /** dotted path in `doc`, e.g. `po_check.timeout_sec` */
  key: string;
  label: { en: string; th: string };
  tab: string;
  /** int, float, string, text, enum or bool; an unknown kind is shown as plain text */
  kind: string;
  min: number;
  max: number;
  options?: string[];
  optional?: boolean;
}

export type AiConfigDoc = Record<string, Record<string, SettingValue>>;

export interface AiConfigVersion {
  version: number;
  /** seed, publish or rollback */
  kind: string;
  rollback_of: number | null;
  note: string;
  created_by: string;
  created_at: string;
}

export interface AiConfigDraft {
  doc: AiConfigDoc;
  base_version: number;
  updated_by: string;
  /** Concurrency token: send it back as this exact string, never through `Date` */
  updated_at: string;
}

export interface AiConfig {
  active: AiConfigVersionWithDoc;
  draft: AiConfigDraft | null;
}

export type AiConfigVersionWithDoc = AiConfigVersion & { doc: AiConfigDoc };

export interface AiConfigVersionPage {
  versions: AiConfigVersion[];
  total: number;
}
