import React, { useState } from 'react';
import { BANKS, CREDIT_CARDS } from '../../data/worldData';
import {
  applyForCreditCard,
  applyForLoan,
  formatMoney,
  openBankAccount,
  payCreditCard,
  repayLoanExtra,
  setPrimaryAccount,
  transferBetweenAccounts,
} from '../../engine/simulationEngine';
import { BankAccountType, GameState, LoanType } from '../../types/game';
import { ArrowRightLeft, Building2, CreditCard, FileText, Landmark, ShieldCheck } from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

type FinanceTab = 'accounts' | 'open_bank' | 'cards' | 'loans' | 'ledger';

export const FinancesView: React.FC<Props> = ({ state, onUpdate, onToast }) => {
  const [subTab, setSubTab] = useState<FinanceTab>('accounts');

  // Transfer state
  const [fromAcc, setFromAcc] = useState(state.accounts[0]?.id ?? '');
  const [toAcc, setToAcc] = useState(state.accounts[1]?.id ?? state.accounts[0]?.id ?? '');
  const [transferAmt, setTransferAmt] = useState('250');

  // Open Account state
  const [newBankId, setNewBankId] = useState(BANKS[0].id);
  const [newAccType, setNewAccType] = useState<BankAccountType>('high_interest_savings');
  const [initDeposit, setInitDeposit] = useState('500');

  // Loan state
  const [loanBankId, setLoanBankId] = useState(BANKS[1].id);
  const [loanType, setLoanType] = useState<LoanType>('Personal');
  const [loanAmt, setLoanAmt] = useState('5000');
  const [loanTerm, setLoanTerm] = useState('24');

  const score = state.creditProfile.score;
  const scoreLabel =
    score >= 780 ? 'Exceptional' : score >= 720 ? 'Very Good' : score >= 660 ? 'Good' : score >= 580 ? 'Fair' : 'Poor';

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = transferBetweenAccounts(state, fromAcc, toAcc, Number(transferAmt));
    if (!res.ok) return onToast(res.error || 'Transfer failed', true);
    onUpdate(res.state);
    onToast(`Transferred ${formatMoney(Number(transferAmt))}`);
  };

  const handleOpenAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const src = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
    const res = openBankAccount(state, newBankId, newAccType, Number(initDeposit), src);
    if (!res.ok) return onToast(res.error || 'Could not open account', true);
    onUpdate(res.state);
    onToast('New bank account opened!');
    setSubTab('accounts');
  };

  const handleLoanApply = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyForLoan(state, loanBankId, loanType, Number(loanAmt), Number(loanTerm));
    if (!res.ok) return onToast(res.error || 'Loan declined', true);
    onUpdate(res.state);
    onToast('Loan approved and disbursed!');
  };

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-white rounded-2xl border border-slate-200/90 p-2 shrink-0">
        <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar">
          {[
            { id: 'accounts' as const, label: 'Accounts' },
            { id: 'open_bank' as const, label: 'Open Bank' },
            { id: 'cards' as const, label: 'Cards' },
            { id: 'loans' as const, label: 'Loans' },
            { id: 'ledger' as const, label: 'Ledger' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                subTab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2 px-2 text-xs font-mono-num shrink-0">
          <span className="text-slate-500">
            Score: <strong className="text-sky-700">{score}</strong> ({scoreLabel})
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5">
        {subTab === 'accounts' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 space-y-2.5">
              {state.accounts.map((acc) => (
                <div key={acc.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">{acc.bankName}</span>
                      <span>·</span>
                      <span>{(acc.apy * 100).toFixed(2)}% APY</span>
                      {acc.isPrimary && (
                        <>
                          <span>·</span>
                          <span className="text-sky-700 font-semibold">Primary</span>
                        </>
                      )}
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{acc.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Monthly fee: {formatMoney(acc.monthlyFee)} · AutoPay bills: Permanent
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-slate-900 font-mono-num">{formatMoney(acc.balance, 2)}</div>
                    <div className="flex items-center justify-end gap-2 mt-2">
                      {!acc.isPrimary && (
                        <button
                          type="button"
                          onClick={() => onUpdate(setPrimaryAccount(state, acc.id))}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                        >
                          Make Primary
                        </button>
                      )}
                      <span className="h-8 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center">
                        AutoPay Active
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Transfer Box */}
            <form onSubmit={handleTransfer} className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 h-fit">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">Internal Transfer</h3>
              </div>
              {state.accounts.length < 2 ? (
                <p className="text-xs text-slate-500">
                  Open a second bank or savings account in "Compare & Open Bank" to transfer funds between accounts.
                </p>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">From Account</label>
                    <select
                      value={fromAcc}
                      onChange={(e) => setFromAcc(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white"
                    >
                      {state.accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.bankName} — {a.label} ({formatMoney(a.balance)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">To Account</label>
                    <select
                      value={toAcc}
                      onChange={(e) => setToAcc(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white"
                    >
                      {state.accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.bankName} — {a.label} ({formatMoney(a.balance)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Amount ($)</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={transferAmt}
                      onChange={(e) => setTransferAmt(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-num"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Transfer Funds
                  </button>
                </>
              )}
            </form>
          </div>
        )}

        {subTab === 'open_bank' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BANKS.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setNewBankId(b.id)}
                  className={`rounded-2xl border p-3.5 cursor-pointer transition-colors bg-white ${
                    newBankId === b.id ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{b.name}</span>
                    <span className="text-xs text-slate-500">{b.tier}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{b.tagline}</p>
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 text-xs font-mono-num">
                    <div>
                      <span className="text-slate-400 block text-[11px]">High-Yield APY</span>
                      <span className="font-bold text-emerald-700">{(b.highYieldApy * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Fixed Deposit</span>
                      <span className="font-bold text-sky-700">{(b.fixedDepositApy * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Current Fee</span>
                      <span className="font-semibold text-slate-800">{formatMoney(b.monthlyCurrentFee)}/mo</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Overdraft</span>
                      <span className="font-semibold text-slate-800">{formatMoney(b.overdraftLimit)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleOpenAccount} className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 h-fit">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">Open New Account</h3>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Selected Bank</label>
                <div className="text-sm font-bold text-slate-900">
                  {BANKS.find((b) => b.id === newBankId)?.name}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Account Type</label>
                <select
                  value={newAccType}
                  onChange={(e) => setNewAccType(e.target.value as BankAccountType)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white"
                >
                  <option value="current">Everyday Current Account</option>
                  <option value="basic_savings">Basic Savings Account</option>
                  <option value="high_interest_savings">High-Interest Savings Account</option>
                  <option value="fixed_deposit">12-Month Fixed Deposit (Locked)</option>
                  <option value="business">Business Operating Account</option>
                  <option value="joint">Joint Household Account</option>
                  <option value="retirement">Retirement Wealth Account (6.8% APY)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Initial Deposit ($)</label>
                <input
                  type="number"
                  min="0"
                  value={initDeposit}
                  onChange={(e) => setInitDeposit(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-num"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Open Account Now
              </button>
            </form>
          </div>
        )}

        {subTab === 'cards' && (
          <div className="space-y-3">
            {/* Credit Score Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 grid grid-cols-2 sm:grid-cols-5 gap-3 items-center">
              <div>
                <div className="text-xs text-slate-500">Credit Score</div>
                <div className="text-3xl font-bold text-sky-700 font-mono-num">{score}</div>
                <div className="text-xs font-semibold text-slate-700">{scoreLabel}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Utilization</div>
                <div className="text-lg font-bold text-slate-900 font-mono-num">{state.creditProfile.utilizationPct}%</div>
                <div className="text-[11px] text-slate-400">Target &lt; 25%</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Payment History</div>
                <div className="text-lg font-bold text-emerald-700 font-mono-num">
                  {Math.round(state.creditProfile.paymentHistoryScore)}%
                </div>
                <div className="text-[11px] text-slate-400">Missed: {state.creditProfile.missedPaymentsCount}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Debt</div>
                <div className="text-lg font-bold text-slate-900 font-mono-num">
                  {formatMoney(state.creditProfile.totalDebt)}
                </div>
                <div className="text-[11px] text-slate-400">Cards & Loans</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Credit History</div>
                <div className="text-lg font-bold text-slate-900 font-mono-num">
                  {state.creditProfile.historyMonths} mo
                </div>
                <div className="text-[11px] text-slate-400">Account age</div>
              </div>
            </div>

            {/* Owned Cards */}
            {state.creditCards.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.creditCards.map((card) => (
                  <div key={card.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{card.bankName}</span>
                        <span>{card.cashbackPct}% Cashback</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{card.name}</div>
                      <div className="mt-3 flex items-baseline justify-between font-mono-num">
                        <span className="text-lg font-bold text-rose-600">{formatMoney(card.balance, 2)}</span>
                        <span className="text-xs text-slate-500">/ {formatMoney(card.limit)} limit</span>
                      </div>
                      <div className="text-xs text-emerald-700 mt-1 font-mono-num">
                        Rewards earned: {formatMoney(card.rewardsPoints, 2)} · APR {(card.apr * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button
                        type="button"
                        disabled={card.balance <= 0}
                        onClick={() => {
                          const src = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
                          const res = payCreditCard(state, card.id, card.balance, src);
                          if (!res.ok) return onToast(res.error || 'Payment failed', true);
                          onUpdate(res.state);
                          onToast(`Paid off ${card.name}!`);
                        }}
                        className="flex-1 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                      >
                        Pay Full Balance
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Available Credit Cards */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Available Credit Card Applications</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {CREDIT_CARDS.map((prod) => {
                  const owned = state.creditCards.some((c) => c.productId === prod.id);
                  const eligible = score >= prod.minCreditScore && state.character.age >= 18;
                  return (
                    <div key={prod.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>{prod.tier}</span>
                          <span className="font-mono-num">Req {prod.minCreditScore}+</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-1">{prod.name}</div>
                        <p className="text-xs text-slate-500 mt-1">{prod.perks}</p>
                        <div className="text-xs font-mono-num text-slate-700 mt-2 space-y-0.5">
                          <div>Limit: {formatMoney(prod.limit)}</div>
                          <div>APR: {(prod.apr * 100).toFixed(1)}% · Fee: {formatMoney(prod.annualFee)}/yr</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={owned || !eligible}
                        onClick={() => {
                          const res = applyForCreditCard(state, prod);
                          if (!res.ok) return onToast(res.error || 'Declined', true);
                          onUpdate(res.state);
                          onToast(`Approved for ${prod.name}!`);
                        }}
                        className="mt-3 h-9 w-full rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {owned ? 'Owned' : eligible ? 'Apply Now' : `Need ${prod.minCreditScore} Score`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {subTab === 'loans' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">Active Loans ({state.loans.length})</h3>
              {state.loans.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                  You are currently loan-free.
                </div>
              ) : (
                state.loans.map((loan) => (
                  <div key={loan.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        {loan.bankName} · {(loan.apr * 100).toFixed(1)}% APR · {loan.monthsRemaining} mo left
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {loan.type} Loan {loan.collateralName ? `(${loan.collateralName})` : ''}
                      </div>
                      <div className="text-xs text-slate-600 font-mono-num mt-1">
                        Payment: {formatMoney(loan.monthlyPayment)}/mo
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-rose-600 font-mono-num">
                        {formatMoney(loan.remainingBalance)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const src = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
                          const res = repayLoanExtra(state, loan.id, Math.min(500, loan.remainingBalance), src);
                          if (!res.ok) return onToast(res.error || 'Payment failed', true);
                          onUpdate(res.state);
                          onToast('Extra loan payment applied!');
                        }}
                        className="mt-2 h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Pay Extra $500
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleLoanApply} className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 h-fit">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">Apply for Loan</h3>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Lender</label>
                <select
                  value={loanBankId}
                  onChange={(e) => setLoanBankId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white"
                >
                  {BANKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} (Rate Factor {b.loanRateModifier}x)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Loan Product</label>
                <select
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value as LoanType)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white"
                >
                  <option value="Personal">Personal Unsecured Loan</option>
                  <option value="Business">Business Expansion Loan</option>
                  <option value="Secured">Secured Collateral Loan</option>
                  <option value="Payday">Emergency Payday Loan (89% APR)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    min="200"
                    max="500000"
                    value={loanAmt}
                    onChange={(e) => setLoanAmt(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Term (Months)</label>
                  <select
                    value={loanTerm}
                    onChange={(e) => setLoanTerm(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono-num bg-white"
                  >
                    <option value="6">6 mo</option>
                    <option value="12">12 mo</option>
                    <option value="24">24 mo</option>
                    <option value="48">48 mo</option>
                    <option value="60">60 mo</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Submit Loan Application
              </button>
            </form>
          </div>
        )}

        {subTab === 'ledger' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900">Recent Transactions</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {state.transactions.slice(0, 60).map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{tx.description}</div>
                    <div className="text-slate-500 font-mono-num">
                      {tx.dateLabel} · {tx.category}
                    </div>
                  </div>
                  <div className={`font-bold font-mono-num shrink-0 ${tx.amount >= 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                    {tx.amount >= 0 ? '+' : ''}
                    {formatMoney(tx.amount, 2)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
