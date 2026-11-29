import React, { useState } from 'react';
import {
  cancelLimitOrder,
  closeOptionContract,
  getOptionCurrentValue,
  openOptionContract,
  placeLimitOrder,
  stakeCryptoAsset,
  toggleWatchlistTicker,
  unstakeCryptoAsset,
} from '../../../engine/investingEngine';
import {
  formatMoney,
  getInvestmentsValue,
  getTotalBankBalances,
  payAllPendingBills,
  payCreditCard,
  payPendingBill,
  repayLoanExtra,
  tradeMarketAsset,
  transferBetweenAccounts,
} from '../../../engine/simulationEngine';
import { PhoneAppProps } from '../phoneTypes';
import { ArrowRightLeft, CreditCard, Receipt, Search, Star, TrendingDown, TrendingUp } from 'lucide-react';

function renderMiniSparkline(history: number[], positive: boolean) {
  const pts = history.slice(-12);
  if (pts.length < 2) return null;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = Math.max(0.01, max - min);
  const coords = pts
    .map((v, i) => {
      const x = (i / (pts.length - 1)) * 64;
      const y = 20 - ((v - min) / range) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="64" height="22" viewBox="0 0 64 22" className="shrink-0" aria-hidden="true">
      <polyline
        fill="none"
        stroke={positive ? '#10b981' : '#f43f5e'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export const BankPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const [fromAcc, setFromAcc] = useState(state.accounts.find((a) => a.isPrimary)?.id ?? state.accounts[0]?.id ?? '');
  const [toAcc, setToAcc] = useState(state.accounts[1]?.id ?? state.accounts[0]?.id ?? '');
  const [transferAmt, setTransferAmt] = useState('250');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'in' | 'out'>('all');

  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  const visibleTx = state.transactions.filter((t) =>
    ledgerFilter === 'in' ? t.amount > 0 : ledgerFilter === 'out' ? t.amount < 0 : true
  );

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-sky-900 text-white p-3.5 space-y-1">
        <div className="text-[11px] text-sky-200">Total Liquid Cash</div>
        <div className="text-2xl font-bold font-mono-num tabular-nums">
          {formatMoney(getTotalBankBalances(state), 2)}
        </div>
        <div className="text-[11px] text-slate-300 font-mono-num">
          FICO {state.creditProfile.score} · {state.accounts.length} account{state.accounts.length === 1 ? '' : 's'} · {state.loans.length} loan{state.loans.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Accounts */}
      <div className="space-y-1.5">
        {state.accounts.map((a) => (
          <div key={a.id} className={`rounded-xl border p-3 flex justify-between items-center gap-2 ${cardSurface}`}>
            <div className="min-w-0">
              <div className="font-bold truncate">
                {a.bankName} {a.isPrimary ? '· Primary' : ''}
              </div>
              <div className="opacity-65 text-[11px] font-mono-num">
                {a.label} · {(a.apy * 100).toFixed(1)}% APY
              </div>
            </div>
            <div className="font-bold font-mono-num tabular-nums shrink-0">{formatMoney(a.balance, 2)}</div>
          </div>
        ))}
      </div>

      {/* Instant Transfer */}
      {state.accounts.length > 1 && (
        <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
          <div className="font-bold flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-sky-500" />
            <span>Transfer Between Accounts</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={fromAcc}
              onChange={(e) => setFromAcc(e.target.value)}
              className={`h-9 px-2 rounded-lg border text-[11px] ${inputCls}`}
            >
              {state.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  From: {a.bankName.split(' ')[0]} ({formatMoney(a.balance)})
                </option>
              ))}
            </select>
            <select
              value={toAcc}
              onChange={(e) => setToAcc(e.target.value)}
              className={`h-9 px-2 rounded-lg border text-[11px] ${inputCls}`}
            >
              {state.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  To: {a.bankName.split(' ')[0]} ({a.label})
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={transferAmt}
              onChange={(e) => setTransferAmt(e.target.value)}
              className={`flex-1 h-10 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
            />
            <button
              type="button"
              onClick={() => {
                if (fromAcc === toAcc) return onToast('Pick two different accounts.', true);
                const res = transferBetweenAccounts(state, fromAcc, toAcc, Number(transferAmt));
                if (!res.ok) return onToast(res.error || 'Transfer failed', true);
                onUpdate(res.state);
                onToast('Transfer completed!');
              }}
              className="h-10 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer whitespace-nowrap"
            >
              Send
            </button>
          </div>
        </div>
      )}

      {/* Pending Bills */}
      {state.pendingBills.length > 0 && primaryAcc && (
        <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="font-bold text-rose-500 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              <span>Pending Bills ({state.pendingBills.length})</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const res = payAllPendingBills(state, primaryAcc.id);
                if (!res.ok) return onToast(res.error || 'Payment failed', true);
                onUpdate(res.state);
                onToast(`Paid ${res.paidCount} bills (${formatMoney(res.totalPaid, 2)})!`);
              }}
              className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold font-mono-num shrink-0 cursor-pointer"
            >
              Pay All ({formatMoney(state.pendingBills.reduce((s, b) => s + b.amount, 0), 2)})
            </button>
          </div>
          {state.pendingBills.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-500/15 last:border-0">
              <div className="min-w-0">
                <div className="font-semibold truncate">{b.title}</div>
                <div className="text-[10px] opacity-60">{b.category} · Due Day {b.dueDay}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = payPendingBill(state, b.id, primaryAcc.id);
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  onUpdate(res.state);
                  onToast(`Paid ${b.title}`);
                }}
                className="h-8 px-2.5 rounded-lg bg-slate-900 text-white font-semibold font-mono-num shrink-0 cursor-pointer"
              >
                Pay {formatMoney(b.amount, 2)}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Active Loans Quick Repay */}
      {state.loans.length > 0 && primaryAcc && (
        <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
          <div className="font-bold">Active Loans ({state.loans.length})</div>
          {state.loans.map((loan) => (
            <div key={loan.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-500/15 last:border-0">
              <div className="min-w-0">
                <div className="font-semibold truncate">{loan.type} · {loan.bankName}</div>
                <div className="text-[10px] opacity-65 font-mono-num">
                  Bal {formatMoney(loan.remainingBalance)} · {formatMoney(loan.monthlyPayment)}/mo
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const amt = Math.min(loan.remainingBalance, 500);
                  const res = repayLoanExtra(state, loan.id, amt, primaryAcc.id);
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  onUpdate(res.state);
                  onToast(`Paid ${formatMoney(amt)} toward ${loan.type} loan!`);
                }}
                className="h-8 px-2.5 rounded-lg bg-sky-600 text-white font-semibold font-mono-num shrink-0 cursor-pointer"
              >
                Pay {formatMoney(Math.min(loan.remainingBalance, 500))}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Statement Ledger */}
      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold">Statement</span>
          <div className="flex gap-1">
            {(['all', 'in', 'out'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLedgerFilter(f)}
                className={`h-7 px-2 rounded-md text-[10px] font-semibold capitalize cursor-pointer ${
                  ledgerFilter === f ? 'bg-sky-600 text-white' : 'bg-slate-500/15'
                }`}
              >
                {f === 'all' ? 'All' : f === 'in' ? 'Income' : 'Spent'}
              </button>
            ))}
          </div>
        </div>
        {visibleTx.length === 0 ? (
          <div className="opacity-60 text-[11px]">No matching transactions.</div>
        ) : (
          visibleTx.slice(0, 8).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-500/15 last:border-0">
              <div className="min-w-0">
                <div className="truncate font-medium">{t.description}</div>
                <div className="text-[10px] opacity-55">{t.dateLabel} · {t.category}</div>
              </div>
              <span className={`font-mono-num tabular-nums font-bold shrink-0 ${t.amount >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {t.amount >= 0 ? '+' : ''}
                {formatMoney(t.amount, 2)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const TradePhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const [subTab, setSubTab] = useState<'market' | 'portfolio' | 'pro'>('market');
  const [tradeFilter, setTradeFilter] = useState<'All' | 'Star' | 'Stock' | 'Crypto' | 'ETF' | 'Bond'>('All');
  const [query, setQuery] = useState('');
  const [tradeQty, setTradeQty] = useState('1');
  const [proAssetId, setProAssetId] = useState(state.marketAssets[0]?.id ?? '');
  const [limitTarget, setLimitTarget] = useState('');

  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const watchlist = state.watchlistTickers ?? ['APEX', 'BTCX', 'VUSA'];
  const portfolioValue = getInvestmentsValue(state);
  const totalCostBasis = state.portfolio.reduce((s, p) => s + p.avgBuyPrice * p.quantity, 0);
  const totalPnL = portfolioValue - totalCostBasis;
  const totalPnLPct = totalCostBasis > 0 ? (totalPnL / totalCostBasis) * 100 : 0;

  const visibleAssets = state.marketAssets.filter((a) => {
    const matchesCat =
      tradeFilter === 'All'
        ? true
        : tradeFilter === 'Star'
        ? watchlist.includes(a.ticker)
        : a.assetClass === tradeFilter;
    const q = query.trim().toLowerCase();
    const matchesQ = !q || a.ticker.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const proAsset = state.marketAssets.find((m) => m.id === proAssetId) || state.marketAssets[0];
  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-2.5 text-xs">
      <div className={`rounded-2xl border p-3 flex justify-between items-center gap-2 ${cardSurface}`}>
        <div>
          <div className="opacity-65 text-[11px]">Desk Portfolio</div>
          <div className="text-lg font-bold font-mono-num tabular-nums text-emerald-500">
            {formatMoney(portfolioValue, 2)}
          </div>
          {state.portfolio.length > 0 && (
            <div className={`text-[10px] font-mono-num font-semibold ${totalPnL >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {totalPnL >= 0 ? '+' : ''}
              {formatMoney(totalPnL, 2)} ({totalPnLPct >= 0 ? '+' : ''}
              {totalPnLPct.toFixed(1)}%)
            </div>
          )}
        </div>
        <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
          {[
            { id: 'market' as const, label: 'Spot' },
            { id: 'portfolio' as const, label: `Held (${state.portfolio.length})` },
            { id: 'pro' as const, label: 'Pro' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`h-8 px-2 rounded-lg text-[11px] font-semibold cursor-pointer ${
                subTab === t.id ? 'bg-slate-900 text-white' : ''
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'market' ? (
        <>
          <div className="flex gap-1.5 items-center">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 opacity-50 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search ticker..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`w-full h-9 pl-8 pr-2.5 rounded-xl border text-xs ${inputCls}`}
              />
            </div>
            <div className="flex gap-1">
              {['1', '5', '10', '25'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setTradeQty(q)}
                  className={`h-9 px-2 rounded-lg text-[11px] font-mono-num font-bold cursor-pointer ${
                    tradeQty === q ? 'bg-sky-600 text-white' : 'bg-slate-500/15'
                  }`}
                >
                  {q}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-1 overflow-x-auto">
            {(['All', 'Star', 'Stock', 'Crypto', 'ETF', 'Bond'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTradeFilter(cat)}
                className={`flex-1 h-8 px-2 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  tradeFilter === cat ? 'bg-slate-900 text-white' : 'bg-slate-500/15'
                }`}
              >
                {cat === 'Star' ? 'Watch' : cat}
              </button>
            ))}
          </div>

          {visibleAssets.map((asset) => {
            const held = state.portfolio.find((p) => p.assetId === asset.id)?.quantity ?? 0;
            const chg = ((asset.price - asset.previousPrice) / asset.previousPrice) * 100;
            const qtyNum = Number(tradeQty) || 1;
            const isStarred = watchlist.includes(asset.ticker);
            return (
              <div key={asset.id} className={`rounded-xl border p-2.5 space-y-1.5 ${cardSurface}`}>
                <div className="flex justify-between items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Toggle star ${asset.ticker}`}
                    onClick={() => onUpdate(toggleWatchlistTicker(state, asset.ticker))}
                    className={`shrink-0 cursor-pointer ${isStarred ? 'text-amber-500' : 'opacity-35'}`}
                  >
                    <Star className="w-3.5 h-3.5" fill={isStarred ? 'currentColor' : 'none'} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold font-mono-num">{asset.ticker} · {asset.assetClass}</div>
                    <div className="opacity-65 text-[11px] truncate">{asset.name}</div>
                  </div>
                  {renderMiniSparkline(asset.history, chg >= 0)}
                  <div className="text-right font-mono-num tabular-nums shrink-0">
                    <div className="font-bold">{formatMoney(asset.price, 2)}</div>
                    <div className={chg >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                      {chg >= 0 ? '+' : ''}
                      {chg.toFixed(1)}%
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="opacity-65 font-mono-num text-[11px]">
                    Held: {held} · {formatMoney(asset.price * qtyNum, 2)} order
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!primaryAcc) return;
                        const res = tradeMarketAsset(state, asset.id, 'buy', qtyNum, primaryAcc.id);
                        if (!res.ok) return onToast(res.error || 'Trade failed', true);
                        onUpdate(res.state);
                        onToast(`Bought ${qtyNum} ${asset.ticker}!`);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Buy {qtyNum}
                    </button>
                    <button
                      type="button"
                      disabled={held <= 0}
                      onClick={() => {
                        if (!primaryAcc) return;
                        const sellAmt = Math.min(held, qtyNum);
                        const res = tradeMarketAsset(state, asset.id, 'sell', sellAmt, primaryAcc.id);
                        if (!res.ok) return onToast(res.error || 'Trade failed', true);
                        onUpdate(res.state);
                        onToast(`Sold ${sellAmt} ${asset.ticker}!`);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-rose-600 text-white font-semibold disabled:opacity-30 cursor-pointer"
                    >
                      Sell
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      ) : subTab === 'pro' ? (
        <div className="space-y-2.5">
          {/* Quick Limit + Options Ticket */}
          {proAsset && (
            <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
              <div className="font-bold">Pro Order &amp; Options Ticket</div>
              <select
                value={proAsset.id}
                onChange={(e) => setProAssetId(e.target.value)}
                className={`w-full h-9 px-2 rounded-lg border text-xs ${inputCls}`}
              >
                {state.marketAssets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.ticker} ({formatMoney(m.price, 2)})
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="any"
                  placeholder={`Buy Limit ($${(proAsset.price * 0.95).toFixed(2)})`}
                  value={limitTarget}
                  onChange={(e) => setLimitTarget(e.target.value)}
                  className={`flex-1 h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!primaryAcc) return;
                    const trig = Number(limitTarget) || Math.round(proAsset.price * 0.95 * 100) / 100;
                    const res = placeLimitOrder(state, proAsset.id, 'buy', trig, Number(tradeQty) || 1, primaryAcc.id);
                    if (!res.ok) return onToast(res.error || 'Failed', true);
                    onUpdate(res.state);
                    onToast(res.message || 'Limit placed!');
                  }}
                  className="h-9 px-3 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Limit Buy
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!primaryAcc) return;
                    const res = openOptionContract(state, proAsset.id, 'CALL', 1, 3, primaryAcc.id);
                    if (!res.ok) return onToast(res.error || 'Failed', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  1x 3M CALL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!primaryAcc) return;
                    const res = openOptionContract(state, proAsset.id, 'PUT', 1, 3, primaryAcc.id);
                    if (!res.ok) return onToast(res.error || 'Failed', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                >
                  1x 3M PUT
                </button>
              </div>
            </div>
          )}

          {/* Open Limits & Contracts */}
          {(state.limitOrders ?? []).map((ord) => (
            <div key={ord.id} className={`rounded-xl border p-2.5 flex items-center justify-between ${cardSurface}`}>
              <span className="font-mono-num">
                LIMIT {ord.side.toUpperCase()} {ord.quantity} {ord.ticker} @ {formatMoney(ord.triggerPrice, 2)}
              </span>
              <button
                type="button"
                onClick={() => onUpdate(cancelLimitOrder(state, ord.id))}
                className="h-7 px-2 rounded-lg bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ))}
          {(state.optionContracts ?? []).map((opt) => {
            const live = state.marketAssets.find((m) => m.id === opt.assetId)?.price ?? opt.entryPrice;
            const val = getOptionCurrentValue(opt, live);
            return (
              <div key={opt.id} className={`rounded-xl border p-2.5 flex items-center justify-between ${cardSurface}`}>
                <span className="font-mono-num">
                  {opt.ticker} {opt.type} · Val {formatMoney(val, 2)} ({opt.monthsRemaining}m)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!primaryAcc) return;
                    const res = closeOptionContract(state, opt.id, primaryAcc.id);
                    if (res.ok) onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-7 px-2 rounded-lg bg-slate-900 text-white text-[10px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            );
          })}

          {/* Crypto Staking Quick Panel */}
          <div className={`rounded-2xl border p-3 space-y-1.5 ${cardSurface}`}>
            <div className="font-bold">Crypto Staking Vaults</div>
            {state.marketAssets.filter((m) => m.assetClass === 'Crypto').map((c) => {
              const heldSpot = state.portfolio.find((p) => p.assetId === c.id)?.quantity ?? 0;
              const staked = (state.cryptoStakes ?? []).find((s) => s.assetId === c.id);
              return (
                <div key={c.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-500/15 last:border-0">
                  <div className="font-mono-num">
                    <span className="font-bold">{c.ticker}</span> · Staked {staked ? staked.quantity.toFixed(3) : '0'}
                  </div>
                  <div className="flex gap-1">
                    {heldSpot > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = stakeCryptoAsset(state, c.id, Math.min(heldSpot, Number(tradeQty) || heldSpot));
                          if (res.ok) onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                      >
                        Stake
                      </button>
                    )}
                    {staked && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = unstakeCryptoAsset(state, c.id);
                          if (res.ok) onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-7 px-2 rounded-lg border border-slate-400 text-[10px] font-semibold cursor-pointer"
                      >
                        Unstake
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : state.portfolio.length === 0 ? (
        <div className={`rounded-2xl border p-5 text-center opacity-70 ${cardSurface}`}>
          No positions yet. Switch to Spot to buy stocks, ETFs, bonds, or crypto.
        </div>
      ) : (
        state.portfolio.map((hold) => {
          const live = state.marketAssets.find((m) => m.id === hold.assetId);
          const curPrice = live?.price ?? hold.avgBuyPrice;
          const mktVal = curPrice * hold.quantity;
          const pnl = (curPrice - hold.avgBuyPrice) * hold.quantity;
          const pnlPct = hold.avgBuyPrice > 0 ? ((curPrice - hold.avgBuyPrice) / hold.avgBuyPrice) * 100 : 0;
          return (
            <div key={hold.assetId} className={`rounded-xl border p-3 space-y-2 ${cardSurface}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold font-mono-num">
                    {hold.ticker} · {hold.quantity.toFixed(hold.assetClass === 'Crypto' ? 3 : 1)} units
                  </div>
                  <div className="text-[11px] opacity-65 truncate">
                    Avg {formatMoney(hold.avgBuyPrice, 2)} · Now {formatMoney(curPrice, 2)}
                  </div>
                </div>
                <div className="text-right font-mono-num tabular-nums shrink-0">
                  <div className="font-bold">{formatMoney(mktVal, 2)}</div>
                  <div className={`text-[11px] flex items-center justify-end gap-0.5 ${pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {pnl >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {pnl >= 0 ? '+' : ''}
                    {formatMoney(pnl, 2)} ({pnlPct.toFixed(1)}%)
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] opacity-65 font-mono-num">
                  Dividends earned: {formatMoney(hold.totalDividendsEarned, 2)}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!primaryAcc) return;
                      const amt = Math.min(hold.quantity, 1);
                      const res = tradeMarketAsset(state, hold.assetId, 'sell', amt, primaryAcc.id);
                      if (!res.ok) return onToast(res.error || 'Failed', true);
                      onUpdate(res.state);
                    }}
                    className="h-8 px-2.5 rounded-lg border border-rose-400 text-rose-500 font-semibold cursor-pointer"
                  >
                    Sell 1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!primaryAcc) return;
                      const res = tradeMarketAsset(state, hold.assetId, 'sell', hold.quantity, primaryAcc.id);
                      if (!res.ok) return onToast(res.error || 'Failed', true);
                      onUpdate(res.state);
                      onToast(`Liquidated ${hold.ticker} (${formatMoney(mktVal, 2)})`);
                    }}
                    className="h-8 px-2.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                  >
                    Sell All
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export const WalletPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, onOpenApp, cardSurface }) => {
  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const scorePct = Math.max(0, Math.min(100, ((state.creditProfile.score - 300) / 550) * 100));

  return (
    <div className="space-y-3 text-xs">
      <div className={`rounded-2xl border p-3.5 space-y-2 ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <span className="opacity-65">Credit Score</span>
          <span className="font-mono-num font-semibold text-sky-500">
            {state.creditProfile.score >= 760
              ? 'Excellent'
              : state.creditProfile.score >= 700
              ? 'Good'
              : state.creditProfile.score >= 640
              ? 'Fair'
              : 'Building'}
          </span>
        </div>
        <div className="text-3xl font-bold font-mono-num tabular-nums">{state.creditProfile.score}</div>
        <div className="h-2 rounded-full bg-slate-500/20 overflow-hidden">
          <div className="h-full bg-sky-500 rounded-full" style={{ width: `${scorePct}%` }} />
        </div>
        <div className="text-[11px] opacity-65 font-mono-num">
          Utilization {state.creditProfile.utilizationPct.toFixed(0)}% · Payment History {state.creditProfile.paymentHistoryScore}%
        </div>
      </div>

      {state.creditCards.length === 0 ? (
        <div className={`rounded-2xl border p-4 text-center space-y-2 ${cardSurface}`}>
          <CreditCard className="w-7 h-7 mx-auto opacity-50" />
          <div className="font-semibold">No Credit Cards in Wallet</div>
          <p className="opacity-65 text-[11px]">Apply for a credit card in the Banking &amp; Credit menu.</p>
        </div>
      ) : (
        state.creditCards.map((c) => {
          const util = c.limit > 0 ? Math.min(100, (c.balance / c.limit) * 100) : 0;
          return (
            <div key={c.id} className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="font-bold">{c.name}</div>
                  <div className="text-[10px] opacity-65 font-mono-num">
                    {(c.apr * 100).toFixed(1)}% APR · Rewards {formatMoney(c.rewardsPoints, 2)}
                  </div>
                </div>
                <div className="text-right font-mono-num">
                  <div className="font-bold">{formatMoney(c.balance, 2)}</div>
                  <div className="text-[10px] opacity-60">of {formatMoney(c.limit)}</div>
                </div>
              </div>
              <div className="h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
                <div
                  className={`h-full rounded-full ${util > 75 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${util}%` }}
                />
              </div>
              {c.balance > 0 && primaryAcc && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Math.min(c.balance, 100);
                      const res = payCreditCard(state, c.id, amt, primaryAcc.id);
                      if (!res.ok) return onToast(res.error || 'Failed', true);
                      onUpdate(res.state);
                      onToast(`Paid ${formatMoney(amt, 2)} on ${c.name}`);
                    }}
                    className="flex-1 h-8 rounded-lg border border-slate-400 font-semibold font-mono-num cursor-pointer"
                  >
                    Pay {formatMoney(Math.min(c.balance, 100))}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = payCreditCard(state, c.id, c.balance, primaryAcc.id);
                      if (!res.ok) return onToast(res.error || 'Failed', true);
                      onUpdate(res.state);
                      onToast(`Paid off ${c.name}!`);
                    }}
                    className="flex-1 h-8 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                  >
                    Pay Full Balance
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}

      <button
        type="button"
        onClick={() => onOpenApp('bank')}
        className="w-full h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
      >
        Open Bank &amp; Pay Bills
      </button>
    </div>
  );
};
