import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AiConfig from './AiConfig';

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../../../services/api', () => ({ default: api }));
vi.mock('../../../components/Layout', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const field = (key: string, en: string, kind: string, more = {}) => ({
  key,
  label: { en, th: `${en} (th)` },
  tab: key.split('.')[0],
  kind,
  min: 0,
  max: 100,
  ...more,
});
const fields = [
  field('general.model', 'Model', 'string'),
  field('general.reasoning', 'Reasoning effort', 'enum', { options: ['', 'low'] }),
  field('po_check.model', 'Model', 'string', { optional: true }),
  field('po_check.reasoning', 'Reasoning effort', 'enum', { options: ['', 'low'], optional: true }),
  field('po_check.instructions', 'Prompt instructions', 'text'),
  field('po_check.price_tolerance', 'Price tolerance', 'float'),
  field('invoice_check.rd_vat_check', 'Check the seller', 'bool'),
  field('receipt_scan.shiny', 'Shiny', 'gauge'),
];
const config = {
  active: {
    version: 7,
    kind: 'publish',
    rollback_of: null,
    note: 'Longer timeout',
    created_by: 'ann@carmen.test',
    created_at: '2026-12-22T03:04:05.123456Z',
    doc: {
      general: { model: 'x/base', reasoning: '' },
      po_check: { model: null, reasoning: 'low', instructions: 'Read line one.\nRead line two.', price_tolerance: 0 },
      invoice_check: { rd_vat_check: false },
      receipt_scan: { shiny: 5 },
    },
  },
  draft: null as unknown,
};

const reply = (path: string, draft: unknown = null) =>
  Promise.resolve({ data: { data: path.endsWith('/schema') ? { fields } : { ...config, draft } } });
const value = (label: string) => screen.getByText(label).nextElementSibling as HTMLElement;

describe('AiConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((path: string) => reply(path));
  });

  it('shows the version in use and who put it there', async () => {
    render(<AiConfig />);
    expect(await screen.findByText('Version 7')).toBeInTheDocument();
    expect(screen.getByText(/Published by ann@carmen\.test/)).toHaveTextContent('Longer timeout');
    expect(screen.queryByText(/draft is waiting/)).not.toBeInTheDocument();
    expect(api.get.mock.calls.map(([path]) => path)).toEqual([
      '/api-system/ai/config/schema',
      '/api-system/ai/config',
    ]);
  });

  it('draws the tabs from the schema, including one it has no name for', async () => {
    const user = userEvent.setup();
    render(<AiConfig />);
    await screen.findByText('Version 7');
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'General',
      'PO check',
      'Invoice check',
      'receipt_scan',
    ]);
    expect(value('Model')).toHaveTextContent(/^x\/base$/);
    expect(value('Reasoning effort')).toHaveTextContent("Model's default");

    await user.click(screen.getByRole('tab', { name: 'receipt_scan' }));
    expect(value('Shiny')).toHaveTextContent('5');
  });

  it('shows the general value where a feature has none of its own, and says so', async () => {
    const user = userEvent.setup();
    render(<AiConfig />);
    await user.click(await screen.findByRole('tab', { name: 'PO check' }));
    expect(within(value('Model')).getByText('from General')).toBeInTheDocument();
    expect(value('Model')).toHaveTextContent('x/base');
    expect(value('Reasoning effort')).toHaveTextContent(/^low$/);
    expect(value('Price tolerance')).toHaveTextContent(/^0$/);
    expect(value('Prompt instructions').textContent).toBe('Read line one.\nRead line two.');
  });

  it('shows a switch that is off as Off', async () => {
    const user = userEvent.setup();
    render(<AiConfig />);
    await user.click(await screen.findByRole('tab', { name: 'Invoice check' }));
    expect(value('Check the seller')).toHaveTextContent('Off');
  });

  it('says when a draft is waiting', async () => {
    const draft = { doc: config.active.doc, base_version: 7, updated_by: 'bob@carmen.test', updated_at: '2026-12-22T04:00:00Z' };
    api.get.mockImplementation((path: string) => reply(path, draft));
    render(<AiConfig />);
    expect(await screen.findByText(/draft is waiting, last saved by bob@carmen\.test/)).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const user = userEvent.setup();
    api.get.mockRejectedValueOnce(new Error('down'));
    render(<AiConfig />);
    await user.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Version 7')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
