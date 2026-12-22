import { describe, expect, it } from 'vitest';
import type { AiConfigField } from '../types';
import { applyEdits, INHERIT, lineDiff, parseInput, rebaseEdits, toInput, withEdit } from './configForm';

const field = (kind: string, more: Partial<AiConfigField> = {}): AiConfigField => ({
  key: `po_check.${kind}`,
  label: { en: kind, th: kind },
  tab: 'po_check',
  kind,
  min: 1,
  max: 10,
  ...more,
});

describe('parseInput', () => {
  it.each([
    ['int', '5', 5],
    ['int', ' 10 ', 10],
    ['float', '1.5', 1.5],
    ['string', ' x/y ', 'x/y'],
    ['text', 'one\ntwo\n', 'one\ntwo\n'],
    ['enum', '=', ''],
    ['enum', '=low', 'low'],
    ['bool', '=false', false],
  ])('%s %j becomes %j', (kind, input, value) => {
    expect(parseInput(field(kind), input)).toEqual({ value });
  });

  it.each([
    ['int', '', 'required'],
    ['int', '1.5', 'integer'],
    ['int', '0', 'range'],
    ['int', '11', 'range'],
    ['float', '1e1', 'number'],
    ['float', 'abc', 'number'],
    ['float', '10.01', 'range'],
    ['string', '   ', 'required'],
    ['text', 'x'.repeat(11), 'length'],
  ])('%s %j is refused: %s', (kind, input, problem) => {
    expect(parseInput(field(kind), input)).toEqual({ problem });
  });

  it('counts characters the way micro-ai does: code points without outer white space', () => {
    expect(parseInput(field('text'), ` ${'😀'.repeat(10)} `)).toEqual({ value: ` ${'😀'.repeat(10)} ` });
  });

  it('reads an empty or inheriting input as null only on an optional setting', () => {
    const optional = { optional: true };
    expect(parseInput(field('string', optional), '')).toEqual({ value: null });
    expect(parseInput(field('enum', optional), INHERIT)).toEqual({ value: null });
    expect(parseInput(field('enum'), INHERIT)).toEqual({ problem: 'required' });
  });

  it('keeps null and the empty option apart', () => {
    const effort = field('enum', { optional: true });
    expect(toInput(effort, null)).not.toBe(toInput(effort, ''));
    expect([null, '', 'low'].map((v) => parseInput(effort, toInput(effort, v)))).toEqual([
      { value: null },
      { value: '' },
      { value: 'low' },
    ]);
  });
});

describe('edits', () => {
  const [a, b, c] = ['a', 'b', 'c'].map((name) => field('int', { key: `po_check.${name}` }));
  const doc = { po_check: { a: 1, b: 2, c: 3 } };

  it('forgets an input that is back at the loaded value', () => {
    const edits = withEdit({}, doc, a, '9');
    expect(edits).toEqual({ 'po_check.a': '9' });
    expect(withEdit(edits, doc, a, '1')).toEqual({});
  });

  it('applies to a copy', () => {
    expect(applyEdits(doc, [a, b, c], { 'po_check.a': '9' })).toEqual({ po_check: { a: 9, b: 2, c: 3 } });
    expect(doc.po_check.a).toBe(1);
  });

  it('moves onto a newer document and names what both changed', () => {
    const newer = { po_check: { a: 5, b: 7, c: 4 } };
    // a: both changed; b: both changed it to the same value; c: only they changed it
    expect(rebaseEdits([a, b, c], doc, newer, { 'po_check.a': '9', 'po_check.b': '7' })).toEqual({
      edits: { 'po_check.a': '9' },
      clashes: [a],
    });
  });
});

describe('lineDiff', () => {
  it.each([
    ['one\ntwo\nthree', 'one\n2\nthree', { line: 2, removed: ['two'], added: ['2'] }],
    ['one\ntwo', 'one\ntwo\nthree', { line: 3, removed: [], added: ['three'] }],
    ['a\na\na', 'a\na', { line: 3, removed: ['a'], added: [] }],
  ])('%j → %j', (before, after, diff) => {
    expect(lineDiff(before, after)).toEqual(diff);
  });
});
