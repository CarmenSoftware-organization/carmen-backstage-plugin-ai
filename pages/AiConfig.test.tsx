import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AiConfig from './AiConfig';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() }));
const auth = vi.hoisted(() => ({ hasPermission: vi.fn() }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('../../../services/api', () => ({ default: api }));
vi.mock('../../../context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('sonner', () => ({ toast }));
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
    auth.hasPermission.mockReturnValue(true);
    api.get.mockImplementation((path: string) => reply(path));
  });

  it('shows the version in use and who put it there', async () => {
    render(<AiConfig />);
    expect(await screen.findByText('Version 7')).toBeInTheDocument();
    expect(screen.getByText(/Published by ann@carmen\.test/)).toHaveTextContent('Longer timeout');
    expect(screen.queryByText(/has no effect until/)).not.toBeInTheDocument();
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

  it('offers a retry when loading fails', async () => {
    const user = userEvent.setup();
    api.get.mockRejectedValueOnce(new Error('down'));
    render(<AiConfig />);
    await user.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Version 7')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// ความละเอียดเกินมิลลิวินาที: ผ่าน Date แล้วเพี้ยน · finer than milliseconds, so a trip through Date would change it
const TOKEN = '2026-12-22T04:00:00.123456Z';
const draftOf = (change: object, base_version = 7) => ({
  doc: { ...config.active.doc, po_check: { ...config.active.doc.po_check, ...change } },
  base_version,
  updated_by: 'bob@carmen.test',
  updated_at: TOKEN,
});
const refusal = (status: number, code: string, data: unknown = null) => ({
  response: { status, data: { success: false, status, message: code, error: { code, id: 'x' }, data } },
});
const CONFLICT = refusal(409, 'AI_CONFIG_CONFLICT');

const start = async (draft: unknown = null) => {
  const user = userEvent.setup();
  api.get.mockImplementation((path: string) => reply(path, draft));
  render(<AiConfig />);
  await screen.findByText('Version 7');
  return user;
};
const edit = async (draft: unknown = null) => {
  const user = await start(draft);
  await user.click(screen.getByRole('button', { name: /^edit/i }));
  await user.click(screen.getByRole('tab', { name: /PO check/ }));
  return user;
};
const type = async (user: ReturnType<typeof userEvent.setup>, label: string, text: string) => {
  await user.clear(screen.getByLabelText(label));
  if (text) await user.type(screen.getByLabelText(label), text);
};
const saveButton = () => screen.getByRole('button', { name: 'Save draft' });

describe('AiConfig: editing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.hasPermission.mockReturnValue(true);
  });

  it('gives someone who may only read no way to change anything', async () => {
    auth.hasPermission.mockReturnValue(false);
    const user = await start(draftOf({ price_tolerance: 2 }));
    expect(auth.hasPermission).toHaveBeenCalledWith('ai_config.manage', { clusterId: expect.any(String) });
    expect(screen.queryByRole('button', { name: /edit|discard|publish/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'View changes' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('PO check · Price tolerance');
    expect(within(dialog).queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
  });

  it('saves the whole document with the change in it, and what the user had seen', async () => {
    const user = await edit();
    expect(saveButton()).toBeDisabled();
    const saved = draftOf({ price_tolerance: 2.5 });
    api.put.mockResolvedValue({ data: { data: saved } });
    await type(user, 'Price tolerance', '2.5');
    await user.click(saveButton());

    expect(api.put).toHaveBeenCalledExactlyOnceWith('/api-system/ai/config/draft', {
      doc: saved.doc,
      base_version: 7,
      draft_updated_at: null,
    });
    expect(await screen.findByText('Draft with 1 change.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Price tolerance')).not.toBeInTheDocument();
  });

  it('edits the draft when there is one and sends its token back unchanged', async () => {
    const user = await edit(draftOf({ price_tolerance: 2 }));
    expect(screen.getByLabelText('Price tolerance')).toHaveValue('2');
    api.put.mockResolvedValue({ data: { data: draftOf({ price_tolerance: 3 }) } });
    await type(user, 'Price tolerance', '3');
    await user.keyboard('{Control>}s{/Control}');
    expect(api.put.mock.calls[0][1].draft_updated_at).toBe(TOKEN);
  });

  it('sends null for an emptied setting that can use the General value', async () => {
    const user = await edit(draftOf({ model: 'y/own' }));
    api.put.mockResolvedValue({ data: { data: draftOf({ model: null }) } });
    await type(user, 'Model', '');
    expect(screen.getByLabelText('Model')).toHaveAttribute('placeholder', 'x/base');
    await user.click(saveButton());
    expect(api.put.mock.calls[0][1].doc.po_check.model).toBeNull();
  });

  it('refuses a value outside its range without calling the server', async () => {
    const user = await edit();
    await type(user, 'Price tolerance', '101');
    await user.tab();
    expect(screen.getByLabelText('Price tolerance')).toHaveAccessibleDescription('Enter a value from 0 to 100');

    await user.click(screen.getByRole('tab', { name: 'General' }));
    await user.click(saveButton());
    expect(api.put).not.toHaveBeenCalled();
    // back on the tab that holds the mistake
    expect(screen.getByLabelText('Price tolerance')).toBeInvalid();

    await type(user, 'Price tolerance', '100');
    expect(screen.getByLabelText('Price tolerance')).toBeValid();
  });

  it('puts what the server refuses next to its setting', async () => {
    const user = await edit();
    api.put.mockRejectedValue(
      refusal(422, 'AI_CONFIG_INVALID', { fields: [{ key: 'general.model', message: 'must not equal po_check.model' }] }),
    );
    await type(user, 'Price tolerance', '3');
    await user.click(saveButton());
    expect(await screen.findByText('must not equal “Model”')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /General/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps what was typed when someone else saved first, and can then save it', async () => {
    const user = await edit();
    const theirs = draftOf({ price_tolerance: 9, instructions: 'Theirs' });
    api.put.mockRejectedValueOnce(CONFLICT);
    await type(user, 'Price tolerance', '3');
    api.get.mockImplementation((path: string) => reply(path, theirs));
    await user.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('You both changed PO check · Price tolerance');
    expect(screen.getByLabelText('Price tolerance')).toHaveValue('3');
    expect(screen.getByLabelText('Prompt instructions')).toHaveValue('Theirs');

    api.put.mockResolvedValue({ data: { data: draftOf({ price_tolerance: 3, instructions: 'Theirs' }) } });
    await user.click(saveButton());
    expect(api.put).toHaveBeenLastCalledWith(
      '/api-system/ai/config/draft',
      expect.objectContaining({
        doc: draftOf({ price_tolerance: 3, instructions: 'Theirs' }).doc,
        draft_updated_at: TOKEN,
      }),
    );
  });

  it('asks before throwing typed values away', async () => {
    const user = await edit();
    await type(user, 'Price tolerance', '3');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Price tolerance')).toHaveValue('3');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.queryByLabelText('Price tolerance')).not.toBeInTheDocument();
  });
});

describe('AiConfig: draft and history', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.hasPermission.mockReturnValue(true);
  });

  it('publishes the draft that was reviewed, with the note, then loads the new version', async () => {
    const user = await start(draftOf({ price_tolerance: 2, instructions: 'Read line one.\nRead line 2.' }));
    await user.click(screen.getByRole('button', { name: 'Review and publish' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Read line two.')).toBeInTheDocument();
    expect(within(dialog).getByText('Read line 2.')).toBeInTheDocument();
    expect(within(dialog).queryByText('Read line one.')).not.toBeInTheDocument();

    // the answer has no doc, so the page must not use it as the active version
    api.post.mockResolvedValue({ data: { data: { ...config.active, version: 8, doc: undefined } } });
    api.get.mockImplementation((path: string) =>
      path.endsWith('/schema')
        ? reply(path)
        : Promise.resolve({ data: { data: { active: { ...config.active, version: 8 }, draft: null } } }),
    );
    await user.type(screen.getByLabelText('Note (optional)'), 'Looser prices');
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }));
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/api-system/ai/config/publish', {
      draft_updated_at: TOKEN,
      note: 'Looser prices',
    });
    expect(await screen.findByText('Version 8')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('loads the latest when publishing meets a newer change', async () => {
    const user = await start(draftOf({ price_tolerance: 2 }));
    await user.click(screen.getByRole('button', { name: 'Review and publish' }));
    api.post.mockRejectedValue(CONFLICT);
    api.get.mockImplementation((path: string) => reply(path));
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(screen.queryByText(/Draft with/)).not.toBeInTheDocument());
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('nothing was done'));
  });

  it('does not offer to publish a draft of an older version, but lets it be saved again', async () => {
    const user = await start(draftOf({ price_tolerance: 2 }, 5));
    expect(screen.getByText(/made from version 5, but version 7 is in use/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /publish/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit draft' }));
    api.put.mockResolvedValue({ data: { data: draftOf({ price_tolerance: 2 }, 7) } });
    await user.click(saveButton());
    expect(api.put.mock.calls[0][1]).toMatchObject({ base_version: 7, draft_updated_at: TOKEN });
    expect(await screen.findByRole('button', { name: 'Review and publish' })).toBeInTheDocument();
  });

  it('discards the draft after asking', async () => {
    const user = await start(draftOf({ price_tolerance: 2 }));
    await user.click(screen.getByRole('button', { name: 'Discard draft' }));
    expect(api.delete).not.toHaveBeenCalled();
    api.delete.mockResolvedValue({ data: { data: { draft: null } } });
    api.get.mockImplementation((path: string) => reply(path));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Discard draft' }));
    expect(api.delete).toHaveBeenCalledExactlyOnceWith('/api-system/ai/config/draft', {
      params: { draft_updated_at: TOKEN },
    });
    await waitFor(() => expect(screen.queryByText(/Draft with/)).not.toBeInTheDocument());
  });

  it('shows an old version, what differs, and goes back to it', async () => {
    const user = await start();
    const { doc: _doc, ...active } = config.active;
    const old = { ...active, version: 3, kind: 'seed', note: 'From the start', created_by: 'system' };
    api.get.mockImplementation((path: string) => {
      if (path.endsWith('/versions')) return Promise.resolve({ data: { data: { versions: [active, old], total: 2 } } });
      if (path.endsWith('/versions/3')) {
        return Promise.resolve({ data: { data: { ...old, doc: draftOf({ price_tolerance: 4 }).doc } } });
      }
      return reply(path);
    });
    await user.click(screen.getByRole('button', { name: 'History' }));
    await user.click(await screen.findByRole('button', { name: /Version 3/ }));
    const changes = await screen.findByRole('list', { name: 'Changes' });
    expect(within(changes).getAllByRole('listitem')).toHaveLength(1);
    expect(changes).toHaveTextContent('PO check · Price tolerance04');

    await user.click(screen.getByRole('button', { name: 'Go back to this version' }));
    api.post.mockResolvedValue({ data: { data: { ...active, version: 8, kind: 'rollback', rollback_of: 3 } } });
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Go back to this version' }));
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/api-system/ai/config/rollback', {
      version: 3,
      base_version: 7,
      note: '',
    });
  });
});

describe('AiConfig: testing the draft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.hasPermission.mockReturnValue(true);
  });

  const side = (version: number, more = {}) => ({
    version,
    status: 200,
    body: { request_id: `r${version}`, lines: [{ po_detail_id: 'd1', qty: 8, result: 'match' }] },
    latency_ms: 5900,
    cost_usd: 0.0042,
    model: 'x/base',
    prompt_version: `p@v${version}`,
    log_id: `log-${version}`,
    ...more,
  });
  const pdf = new File(['%PDF-'], 'note.pdf', { type: 'application/pdf' });
  const open = async () => {
    const user = await start(draftOf({ price_tolerance: 2 }));
    await user.click(screen.getByRole('button', { name: 'Test draft' }));
    return user;
  };
  const runButton = () => screen.getByRole('button', { name: 'Run test' });

  it('sends the file and data for the draft on screen, and shows what differs', async () => {
    const user = await open();
    expect(screen.getByText(/pays for both AI calls/)).toBeInTheDocument();
    expect(runButton()).toBeDisabled();
    await user.upload(screen.getByLabelText('Document'), pdf);
    api.post.mockResolvedValue({
      data: {
        data: {
          active: side(7),
          draft: side(0, {
            body: { request_id: 'r0', lines: [{ po_detail_id: 'd1', qty: 96, result: 'match' }] },
            cost_usd: 0.00012147,
          }),
        },
      },
    });
    await user.click(runButton());

    const [url, form, options] = api.post.mock.calls[0];
    expect(url).toBe('/api-system/ai/config/test/po_check');
    expect(options.params).toEqual({ draft_updated_at: TOKEN });
    expect((form as FormData).get('file')).toHaveProperty('name', 'note.pdf');
    expect(JSON.parse((form as FormData).get('payload') as string).po_lines).toHaveLength(1);

    expect(await screen.findByText('1 of 3 values differ')).toBeInTheDocument();
    expect(screen.getByText(/can read the same file differently each time/)).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'lines[d1].qty 8 96' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Draft' })).toHaveTextContent('$0.000121');
    expect(screen.queryByRole('row', { name: /result/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all values' }));
    expect(screen.getByRole('row', { name: 'lines[d1].result match match' })).toBeInTheDocument();
  });

  it('shows why one side failed, and still what the other side read', async () => {
    const user = await open();
    await user.upload(screen.getByLabelText('Document'), pdf);
    const failed = side(0, { status: 504, body: { code: 'AI_TIMEOUT', message: 'over the time limit' } });
    api.post.mockResolvedValue({ data: { data: { active: side(7), draft: failed } } });
    await user.click(runButton());
    expect(await screen.findByRole('region', { name: 'Draft' })).toHaveTextContent('AI_TIMEOUT: over the time limit');
    expect(screen.getByRole('row', { name: 'lines[d1].qty 8 —' })).toBeInTheDocument();
    expect(screen.getByText(/Only this side answered: Version 7/)).toBeInTheDocument();
    expect(screen.queryByText(/values differ/)).not.toBeInTheDocument();
    expect(screen.queryByText(/differently each time/)).not.toBeInTheDocument();
  });

  it('does not run with a file or data the gateway would refuse', async () => {
    const user = await open();
    const noFilter = userEvent.setup({ applyAccept: false });
    await noFilter.upload(screen.getByLabelText('Document'), new File(['x'], 'a.heic', { type: 'image/heic' }));
    expect(screen.getByLabelText('Document')).toHaveAccessibleDescription('Choose a PDF, JPEG, PNG or WebP file');
    expect(runButton()).toBeDisabled();

    await user.upload(screen.getByLabelText('Document'), pdf);
    expect(runButton()).toBeEnabled();
    await user.clear(screen.getByLabelText(/Data sent/));
    await user.type(screen.getByLabelText(/Data sent/), '[[]');
    expect(screen.getByLabelText(/Data sent/)).toHaveAccessibleDescription('This is not a valid JSON object');
    expect(runButton()).toBeDisabled();
  });

  it('keeps the file across an edit of the draft, and says the old result is outdated', async () => {
    const user = await open();
    await user.upload(screen.getByLabelText('Document'), pdf);
    api.post.mockResolvedValue({ data: { data: { active: side(7), draft: side(0) } } });
    await user.click(runButton());
    expect(await screen.findByText('Both gave the same answer')).toBeInTheDocument();
    expect(screen.queryByText(/changed after this test/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit draft' }));
    await user.click(screen.getByRole('tab', { name: /PO check/ }));
    const newer = { ...draftOf({ price_tolerance: 3 }), updated_at: '2026-12-22T05:00:00.654321Z' };
    api.put.mockResolvedValue({ data: { data: newer } });
    await type(user, 'Price tolerance', '3');
    await user.click(saveButton());

    expect(await screen.findByText(/changed after this test/)).toBeInTheDocument();
    await user.click(runButton());
    expect(api.post.mock.calls[1][2].params).toEqual({ draft_updated_at: newer.updated_at });
    expect((api.post.mock.calls[1][1] as FormData).get('file')).toHaveProperty('name', 'note.pdf');
  });

  it('says when another test is running, and loads the latest when the draft is not the current one', async () => {
    const user = await open();
    await user.upload(screen.getByLabelText('Document'), pdf);
    api.post.mockRejectedValueOnce(refusal(503, 'MICRO_AI_BUSY'));
    await user.click(runButton());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Another test is running')));

    api.post.mockRejectedValueOnce(CONFLICT);
    api.get.mockImplementation((path: string) => reply(path));
    await user.click(runButton());
    await waitFor(() => expect(screen.queryByText(/Draft with/)).not.toBeInTheDocument());
  });

  it('is not offered to someone who may only read', async () => {
    auth.hasPermission.mockReturnValue(false);
    await start(draftOf({ price_tolerance: 2 }));
    expect(screen.queryByRole('button', { name: 'Test draft' })).not.toBeInTheDocument();
  });
});
