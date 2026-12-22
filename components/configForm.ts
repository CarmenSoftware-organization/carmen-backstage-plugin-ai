import type { AiConfigDoc, AiConfigField, SettingValue } from '../types';
import { settingValue } from './settingValue';

/**
 * สิ่งที่ผู้ใช้พิมพ์ เก็บเฉพาะ setting ที่ต่างจากเอกสารที่โหลดมา มีคนแก้ไปก่อนก็วางทับเอกสารใหม่ได้โดยไม่ต้องพิมพ์ซ้ำ
 * What the user typed, only for settings that differ from the loaded document. When someone else
 * saves first, the same edits go on top of the new document and nothing has to be typed again.
 */
export type Edits = Record<string, string>;

/** Select option for "use the General value"; real options are `=<option>` because Radix refuses '' */
export const INHERIT = '@inherit';
export const optionInput = (value: string | boolean): string => `=${value}`;

export const isEditable = (field: AiConfigField): boolean =>
  ['int', 'float', 'string', 'text', 'enum', 'bool'].includes(field.kind);
const isSelect = (field: AiConfigField) => field.kind === 'enum' || field.kind === 'bool';

export const toInput = (field: AiConfigField, value: SettingValue | undefined): string => {
  if (isSelect(field)) return value === null || value === undefined ? INHERIT : optionInput(value as string | boolean);
  return value === null || value === undefined ? '' : String(value);
};

export type InputProblem = 'required' | 'integer' | 'number' | 'range' | 'length';
type Parsed = { value: SettingValue; problem?: undefined } | { problem: InputProblem };

/** The setting an input stands for, or why it is refused. micro-ai checks again and has the last word. */
export const parseInput = (field: AiConfigField, input: string): Parsed => {
  if (isSelect(field)) {
    if (input === INHERIT) return field.optional ? { value: null } : { problem: 'required' };
    const option = input.slice(1);
    return { value: field.kind === 'bool' ? option === 'true' : option };
  }
  const trimmed = input.trim();
  if (trimmed === '' && field.optional) return { value: null };
  if (field.kind === 'int' || field.kind === 'float') {
    if (trimmed === '') return { problem: 'required' };
    if (field.kind === 'int' && !/^-?\d+$/.test(trimmed)) return { problem: 'integer' };
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(trimmed)) return { problem: 'number' };
    const value = Number(trimmed);
    return value < field.min || value > field.max ? { problem: 'range' } : { value };
  }
  const length = inputLength(input);
  if (length === 0 && field.min > 0) return { problem: 'required' };
  if (length < field.min || length > field.max) return { problem: 'length' };
  return { value: field.kind === 'string' ? trimmed : input };
};

/** Characters as micro-ai counts them: code points, without surrounding white space */
export const inputLength = (input: string): number => Array.from(input.trim()).length;

/** `edits` with one more input; an input back at the loaded value is no edit */
export const withEdit = (edits: Edits, doc: AiConfigDoc, field: AiConfigField, input: string): Edits => {
  const { [field.key]: _old, ...rest } = edits;
  return input === toInput(field, settingValue(doc, field.key)) ? rest : { ...rest, [field.key]: input };
};

/** `doc` with every valid edit in it */
export const applyEdits = (doc: AiConfigDoc, fields: AiConfigField[], edits: Edits): AiConfigDoc => {
  const next = { ...doc };
  for (const field of fields) {
    if (!(field.key in edits)) continue;
    const parsed = parseInput(field, edits[field.key]);
    if (parsed.problem) continue;
    const [group, name] = field.key.split('.');
    next[group] = { ...next[group], [name]: parsed.value };
  }
  return next;
};

export const changedFields = (fields: AiConfigField[], before: AiConfigDoc, after: AiConfigDoc): AiConfigField[] =>
  fields.filter((field) => settingValue(before, field.key) !== settingValue(after, field.key));

/**
 * ย้ายสิ่งที่พิมพ์ไปวางบนเอกสารใหม่ `clashes` คือ setting ที่อีกคนแก้เป็นค่าอื่นด้วย
 * Moves the edits onto a newer document. `clashes` are the settings the other person also changed,
 * to something else.
 */
export const rebaseEdits = (
  fields: AiConfigField[],
  before: AiConfigDoc,
  after: AiConfigDoc,
  edits: Edits,
): { edits: Edits; clashes: AiConfigField[] } => {
  const kept = fields
    .filter((field) => field.key in edits)
    .reduce<Edits>((all, field) => withEdit(all, after, field, edits[field.key]), {});
  return { edits: kept, clashes: changedFields(fields, before, after).filter((field) => field.key in kept) };
};

/** The lines that differ: everything between the first and the last changed line */
export const lineDiff = (before: string, after: string): { line: number; removed: string[]; added: string[] } => {
  const a = before.split('\n');
  const b = after.split('\n');
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return { line: start + 1, removed: a.slice(start, a.length - end), added: b.slice(start, b.length - end) };
};
