import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreditRatesCard } from './CreditRatesCard';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

const auth = vi.hoisted(() => ({ hasPermission: (() => true) as (perm: string) => boolean }));
vi.mock('../../../context/AuthContext', () => ({ useAuth: () => auth }));

const svc = vi.hoisted(() => ({ getCreditRates: vi.fn(), patchCreditRates: vi.fn() }));
vi.mock('../services/aiService', () => ({ default: svc }));

const saved = { rates: { ocr_grn_po_match: 1, ocr_ap_invoice: 2 }, enforce: false };

describe('CreditRatesCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.hasPermission = () => true;
    svc.getCreditRates.mockResolvedValue(saved);
    svc.patchCreditRates.mockImplementation(async (patch) => ({
      rates: { ...saved.rates, ...patch.rates },
      enforce: patch.enforce ?? saved.enforce,
    }));
  });

  it('shows each rate and the shadow state', async () => {
    render(<CreditRatesCard />);
    expect(await screen.findByText('GRN delivery note vs PO')).toBeInTheDocument();
    expect(screen.getByText('1 credit / page')).toBeInTheDocument();
    expect(screen.getByText('2 credits / page')).toBeInTheDocument();
    expect(screen.getByText(/^Shadow:/)).toBeInTheDocument();
  });

  it('sends only the rate that changed, so it cannot overwrite a rate set elsewhere', async () => {
    const user = userEvent.setup();
    render(<CreditRatesCard />);
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    const input = screen.getByLabelText('GRN delivery note vs PO');
    await user.clear(input);
    await user.type(input, '3');
    await user.click(screen.getByRole('button', { name: /save/i }));
    expect(svc.patchCreditRates).toHaveBeenCalledWith({ rates: { ocr_grn_po_match: 3 } });
    expect(await screen.findByText('3 credits / page')).toBeInTheDocument();
  });

  it('sends enforce alone when only the switch changed', async () => {
    const user = userEvent.setup();
    render(<CreditRatesCard />);
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /save/i }));
    expect(svc.patchCreditRates).toHaveBeenCalledWith({ enforce: true });
  });

  it('refuses a rate that is not a whole number from 0 to 1000', async () => {
    const user = userEvent.setup();
    render(<CreditRatesCard />);
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    const input = screen.getByLabelText('GRN delivery note vs PO');
    await user.clear(input);
    await user.type(input, '1001');
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    expect(svc.patchCreditRates).not.toHaveBeenCalled();
  });

  it('offers no edit without ai_credit.manage', async () => {
    auth.hasPermission = (perm) => perm !== 'ai_credit.manage';
    render(<CreditRatesCard />);
    await screen.findByText('GRN delivery note vs PO');
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
  });
});
