import { describe, expect, it } from 'vitest';
import { compareAnswers, failureText } from './testCases';

describe('compareAnswers', () => {
  it('lines items up by their own key when one side has more of them', () => {
    const rule = (rule_id: string, status: string) => ({ rule_id, status });
    const rows = compareAnswers(
      { rules: [rule('R01', 'pass'), rule('R19', 'pass')] },
      { rules: [rule('R01', 'pass'), rule('R18', 'warn'), rule('R19', 'pass')] },
    );
    expect(rows.filter((row) => row.active !== row.draft).map((row) => row.path)).toEqual([
      'rules[R18].rule_id',
      'rules[R18].status',
    ]);
  });

  it('leaves out what differs on every run, and tells null, empty and missing apart', () => {
    expect(
      compareAnswers({ request_id: 'a', no: null, list: [] }, { request_id: 'b', no: 'null!', list: [{ x: 1 }] }),
    ).toEqual([
      { path: 'no', active: 'null', draft: 'null!' },
      { path: 'list', active: '[]', draft: undefined },
      { path: 'list[1].x', active: undefined, draft: '1' },
    ]);
  });
});

it('failureText reads the error of either feature', () => {
  expect(failureText({ code: 'AI_FAILED', message: 'no answer' })).toBe('AI_FAILED: no answer');
  expect(failureText({ code: 'invalid_request', error: 'buyer.tax_id' })).toBe('invalid_request: buyer.tax_id');
  expect(failureText(null)).toBe('');
});
