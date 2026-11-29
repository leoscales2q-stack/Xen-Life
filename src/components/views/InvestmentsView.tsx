import React, { useState } from 'react';
import { runActivistShortOrSqueeze } from '../../engine/empireExpansionEngine';
import {
  cancelLimitOrder,
  closeOptionContract,
  closeShortPosition,
  getComputeAssetInsights,
  getOptionCurrentValue,
  getShortPositionEquity,
  openOptionContract,
  openShortPosition,
  placeLimitOrder,
  stakeCryptoAsset,
  toggleDrip,
  toggleWatchlistTicker,
  unstakeCryptoAsset,
} from '../../engine/investingEngine';
import { formatMoney, getInvestmentsValue, tradeMarketAsset } from '../../engine/simulationEngine';
import { AssetClass, GameState, MarketAsset } from '../../types/game';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  Coins,
  Globe,
  Layers,
  Newspaper,
  Repeat,
  ShieldAlert,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

type DeskTab = 'markets' | 'options_shorts' | 'limits' | 'staking' | 'analytics';
type CatFilter = 'All' | 'Watchlist' | AssetClass;

const Sparkline: React.FC<{ data: number[]; up: boolean }> = ({ data, up }) => {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / Math.max(1, data.length - 1)) * 100;
      const y = 26 - ((v - min) / range) * 22;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 100 30" className="w-20 h-7 shrink-0" aria-hidden="true">
      <polyline
        fill="none"
        stroke={up ? '#059669' : '#DC2626'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
};

export const InvestmentsView: React.FC<Props> = ({ state, onUpdate, onToast }) => {
  const [deskTab, setDeskTab] = useState<DeskTab>('markets');
  const [catFilter, setCatFilter] = useState<CatFilter>('Stock');
  const [selectedAssetId, setSelectedAssetId] = useState(state.marketAssets[0].id);
  const [qty, setQty] = useState('5');
  const [accId, setAccId] = useState(state.accounts[0]?.id ?? '');

  // Limit order controls
  const [limitSide, setLimitSide] = useState<'buy' | 'sell'>('buy');
  const [limitTrigger, setLimitTrigger] = useState('');
  const [limitQty, setLimitQty] = useState('5');

  // Options & Short controls
  const [optType, setOptType] = useState<'CALL' | 'PUT'>('CALL');
  const [optContracts, setOptContracts] = useState('2');
  const [optMonths, setOptMonths] = useState<1 | 3 | 6>(3);
  const [shortQty, setShortQty] = useState('5');

  // Staking amount
  const [stakeQty, setStakeQty] = useState('1');

  const selectedAsset: MarketAsset =
    state.marketAssets.find((a) => a.id === selectedAssetId) || state.marketAssets[0];
  const held = state.portfolio.find((p) => p.assetId === selectedAsset.id);
  const watchlist = state.watchlistTickers ?? ['APEX', 'BTCX', 'VUSA'];
  const portfolioVal = getInvestmentsValue(state);

  const portfolioCost = state.portfolio.reduce((sum, h) => sum + h.quantity * h.avgBuyPrice, 0);
  const totalPnl = portfolioVal - portfolioCost;
  const estAnnualDividends = state.portfolio.reduce((sum, h) => {
    const asset = state.marketAssets.find((m) => m.id === h.assetId);
    if (!asset) return sum;
    return sum + h.quantity * asset.price * (asset.dividendYieldPct / 100);
  }, 0);
  const effectiveAccId = accId || state.accounts[0]?.id || '';
  const activeAcc = state.accounts.find((a) => a.id === effectiveAccId) || state.accounts[0];

  const visibleAssets = state.marketAssets.filter((a) => {
    if (catFilter === 'All') return true;
    if (catFilter === 'Watchlist') return watchlist.includes(a.ticker);
    return a.assetClass === catFilter;
  });

  const insights = getComputeAssetInsights(selectedAsset);

  const executeTrade = (side: 'buy' | 'sell') => {
    const q = Number(qty);
    const res = tradeMarketAsset(state, selectedAsset.id, side, q, effectiveAccId);
    if (!res.ok) return onToast(res.error || 'Trade failed', true);
    onUpdate(res.state);
    onToast(`${side === 'buy' ? 'Bought' : 'Sold'} ${q} ${selectedAsset.ticker}`);
  };

  const applyBuyPreset = (pct: number) => {
    const cash = activeAcc?.balance ?? 0;
    const rawUnits = (cash * pct) / Math.max(0.01, selectedAsset.price);
    const formatted =
      selectedAsset.assetClass === 'Crypto'
        ? Math.max(0.01, Math.floor(rawUnits * 100) / 100)
        : Math.max(1, Math.floor(rawUnits));
    setQty(String(formatted));
  };

  const applySellPreset = (pct: number) => {
    if (!held || held.quantity <= 0) return;
    const rawUnits = held.quantity * pct;
    const formatted =
      selectedAsset.assetClass === 'Crypto'
        ? Math.max(0.01, Math.round(rawUnits * 100) / 100)
        : Math.max(1, Math.round(rawUnits));
    setQty(String(Math.min(held.quantity, formatted)));
  };

  const cryptoAssets = state.marketAssets.filter((m) => m.assetClass === 'Crypto');
  const limitOrders = state.limitOrders ?? [];
  const optionContracts = state.optionContracts ?? [];
  const shortPositions = state.shortPositions ?? [];
  const cryptoStakes = state.cryptoStakes ?? [];
  const tradeHistory = state.realizedTradeHistory ?? [];

  // Option premium preview
  const optVolFactor = Math.max(0.04, Math.min(0.24, selectedAsset.volatility * 0.52));
  const optTimeFactor = optMonths === 1 ? 0.85 : optMonths === 3 ? 1.25 : 1.7;
  const estOptionCost =
    Math.round(
      Math.max(0.25, selectedAsset.price * optVolFactor * optTimeFactor) *
        10 *
        Math.max(1, Number(optContracts) || 1) *
        100
    ) / 100;
  const previewStrike =
    optType === 'CALL'
      ? Math.round(selectedAsset.price * 1.03 * 100) / 100
      : Math.round(selectedAsset.price * 0.97 * 100) / 100;

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Macro Ticker + Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 px-3 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
          <Newspaper className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span className="truncate font-medium">{state.economy.marketNewsHeadline}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono-num shrink-0 text-slate-600">
          <span><strong>{state.economy.cycle}</strong></span>
          <span>·</span>
          <span>CPI <strong>{(state.economy.inflationRate * 100).toFixed(1)}%</strong></span>
          <span>·</span>
          <span>Desk Total <strong className="text-slate-900">{formatMoney(portfolioVal)}</strong></span>
          <span>·</span>
          <span>
            Spot P&amp;L{' '}
            <strong className={totalPnl >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
              {totalPnl >= 0 ? '+' : ''}
              {formatMoney(totalPnl)}
            </strong>
          </span>
          <span>·</span>
          <span>Div/yr <strong className="text-sky-700">{formatMoney(estAnnualDividends)}</strong></span>
          <button
            type="button"
            onClick={() => {
              onUpdate(toggleDrip(state));
              onToast(state.dripEnabled ? 'DRIP disabled — dividends pay cash.' : 'DRIP enabled — dividends auto-buy shares!');
            }}
            className={`h-6 px-2 rounded-md border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
              state.dripEnabled
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Repeat className="w-3 h-3" /> DRIP {state.dripEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Desk Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-1.5 shrink-0">
        <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar">
          {[
            { id: 'markets' as const, label: 'Markets & Spot' },
            { id: 'options_shorts' as const, label: `Options & Shorts (${optionContracts.length + shortPositions.length})` },
            { id: 'limits' as const, label: `Limit Orders (${limitOrders.length})` },
            { id: 'staking' as const, label: `Crypto Staking (${cryptoStakes.length})` },
            { id: 'analytics' as const, label: `Portfolio & Ledger (${state.portfolio.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDeskTab(tab.id)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                deskTab === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 overflow-y-auto md:overflow-hidden custom-scroll grid grid-cols-1 md:grid-cols-12 gap-3 content-start md:content-stretch">
        {/* Left / Center Primary Pane */}
        <div className="md:col-span-7 lg:col-span-8 max-h-[300px] md:max-h-none overflow-y-auto custom-scroll space-y-2.5 pr-0.5">
          {deskTab === 'markets' && (
            <>
              <div className="flex gap-1 bg-white rounded-xl border border-slate-200 p-1 overflow-x-auto no-scrollbar">
                {(['Watchlist', 'All', 'Stock', 'Crypto', 'ETF', 'Bond'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(cat)}
                    className={`h-7 px-2.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      catFilter === cat ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat === 'Watchlist' ? `Watchlist (${watchlist.length})` : cat === 'Stock' ? 'Stocks' : cat === 'ETF' ? 'ETFs' : cat === 'Bond' ? 'Bonds' : cat}
                  </button>
                ))}
              </div>

              {visibleAssets.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                  No assets in this view. Tap the star icon on any asset to add it to your watchlist.
                </div>
              ) : (
                visibleAssets.map((asset) => {
                  const chgPct = ((asset.price - asset.previousPrice) / Math.max(0.001, asset.previousPrice)) * 100;
                  const up = chgPct >= 0;
                  const isStarred = watchlist.includes(asset.ticker);
                  const pos = state.portfolio.find((p) => p.assetId === asset.id);
                  return (
                    <div
                      key={asset.id}
                      onClick={() => {
                        setSelectedAssetId(asset.id);
                        setLimitTrigger(String(asset.price));
                      }}
                      className={`w-full bg-white rounded-2xl border p-3 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors ${
                        selectedAssetId === asset.id
                          ? 'border-slate-900 ring-1 ring-slate-900'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={`Watchlist ${asset.ticker}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdate(toggleWatchlistTicker(state, asset.ticker));
                        }}
                        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                          isStarred ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-slate-500'
                        }`}
                      >
                        <Star className="w-4 h-4" fill={isStarred ? 'currentColor' : 'none'} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 font-mono-num">{asset.ticker}</span>
                          <span className="text-xs font-medium text-slate-600 truncate">{asset.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                          {asset.assetClass} · {asset.sector} · Yield {asset.dividendYieldPct}%
                          {pos ? ` · Held ${pos.quantity.toFixed(asset.assetClass === 'Crypto' ? 2 : 0)}` : ''}
                          {asset.isScamRisk && ' · High Risk'}
                        </div>
                      </div>
                      <Sparkline data={asset.history} up={up} />
                      <div className="text-right font-mono-num shrink-0">
                        <div className="text-sm font-bold text-slate-900">{formatMoney(asset.price, 2)}</div>
                        <div className={`text-xs font-semibold flex items-center justify-end ${up ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          {chgPct >= 0 ? '+' : ''}
                          {chgPct.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}

          {deskTab === 'options_shorts' && (
            <div className="space-y-3">
              {/* Call & Put Options Desk */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Options Contracts · {selectedAsset.ticker}</h3>
                    <p className="text-[11px] text-slate-500">1 contract covers 10 shares · Settles automatically at expiry</p>
                  </div>
                  <span className="text-xs font-mono-num font-bold text-slate-900">{formatMoney(selectedAsset.price, 2)}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Side</label>
                    <div className="flex gap-1">
                      {(['CALL', 'PUT'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setOptType(t)}
                          className={`flex-1 h-9 rounded-lg font-bold cursor-pointer ${
                            optType === t
                              ? t === 'CALL'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-rose-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Expiry</label>
                    <div className="flex gap-1">
                      {([1, 3, 6] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setOptMonths(m)}
                          className={`flex-1 h-9 rounded-lg font-mono-num font-semibold cursor-pointer ${
                            optMonths === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {m}M
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Contracts</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={optContracts}
                      onChange={(e) => setOptContracts(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 font-mono-num text-xs"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        const res = openOptionContract(
                          state,
                          selectedAsset.id,
                          optType,
                          Math.max(1, Number(optContracts) || 1),
                          optMonths,
                          effectiveAccId
                        );
                        if (!res.ok) return onToast(res.error || 'Option order failed', true);
                        onUpdate(res.state);
                        if (res.message) onToast(res.message);
                      }}
                      className="w-full h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                    >
                      Buy Option
                    </button>
                  </div>
                </div>
                <div className="text-[11px] font-mono-num text-slate-600 flex flex-wrap gap-3 pt-1 border-t border-slate-100">
                  <span>Strike: <strong>{formatMoney(previewStrike, 2)}</strong></span>
                  <span>Est. Premium: <strong>{formatMoney(estOptionCost, 2)}</strong></span>
                  <span>Exposure: <strong>{(Math.max(1, Number(optContracts) || 1) * 10)} shares</strong></span>
                </div>

                {optionContracts.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {optionContracts.map((opt) => {
                      const live = state.marketAssets.find((m) => m.id === opt.assetId)?.price ?? opt.entryPrice;
                      const val = getOptionCurrentValue(opt, live);
                      const pnl = val - opt.premiumPaid;
                      return (
                        <div key={opt.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 font-mono-num">
                            <div className="font-bold text-slate-900">
                              {opt.ticker} {opt.type} · {opt.contracts}x @ {formatMoney(opt.strikePrice, 2)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Paid {formatMoney(opt.premiumPaid, 2)} · Val {formatMoney(val, 2)} · {opt.monthsRemaining}m left
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-mono-num font-bold ${pnl >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                              {pnl >= 0 ? '+' : ''}{formatMoney(pnl, 2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const res = closeOptionContract(state, opt.id, effectiveAccId);
                                if (!res.ok) return onToast(res.error || 'Close failed', true);
                                onUpdate(res.state);
                                if (res.message) onToast(res.message);
                              }}
                              className="h-8 px-2.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Short Selling Desk */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <TrendingDown className="w-4 h-4 text-rose-600" />
                      <span>Short Selling · {selectedAsset.ticker}</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">Profit when price falls · 100% cash collateral locked</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      value={shortQty}
                      onChange={(e) => setShortQty(e.target.value)}
                      className="w-20 h-9 px-2.5 rounded-lg border border-slate-200 font-mono-num text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = openShortPosition(state, selectedAsset.id, Math.max(1, Number(shortQty) || 1), effectiveAccId);
                        if (!res.ok) return onToast(res.error || 'Short failed', true);
                        onUpdate(res.state);
                        if (res.message) onToast(res.message);
                      }}
                      className="h-9 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Short {selectedAsset.ticker}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = runActivistShortOrSqueeze(state, selectedAsset.id, 'short_report', effectiveAccId);
                        onUpdate(res.state);
                        if (!res.ok) return onToast(res.error || 'Report failed', true);
                        if (res.message) onToast(res.message);
                      }}
                      className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Short Report ($15k · -32%)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = runActivistShortOrSqueeze(state, selectedAsset.id, 'meme_squeeze', effectiveAccId);
                        onUpdate(res.state);
                        if (!res.ok) return onToast(res.error || 'Squeeze failed', true);
                        if (res.message) onToast(res.message);
                      }}
                      className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Meme Squeeze ($12k · +55%)
                    </button>
                  </div>
                </div>
                {shortPositions.length === 0 ? (
                  <div className="text-xs text-slate-500">No active short positions.</div>
                ) : (
                  <div className="space-y-1.5">
                    {shortPositions.map((sh) => {
                      const live = state.marketAssets.find((m) => m.id === sh.assetId)?.price ?? sh.entryPrice;
                      const pnl = (sh.entryPrice - live) * sh.quantity;
                      return (
                        <div key={sh.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="font-mono-num">
                            <div className="font-bold text-slate-900">
                              SHORT {sh.quantity} {sh.ticker} @ {formatMoney(sh.entryPrice, 2)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Now {formatMoney(live, 2)} · Collateral {formatMoney(sh.collateralLocked, 2)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-mono-num font-bold ${pnl >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                              {pnl >= 0 ? '+' : ''}{formatMoney(pnl, 2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const res = closeShortPosition(state, sh.id, effectiveAccId);
                                if (!res.ok) return onToast(res.error || 'Cover failed', true);
                                onUpdate(res.state);
                                if (res.message) onToast(res.message);
                              }}
                              className="h-8 px-2.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Cover
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {deskTab === 'limits' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-sky-600" />
                  <span>Limit Orders · {selectedAsset.ticker} (Spot {formatMoney(selectedAsset.price, 2)})</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Orders execute automatically on daily ticks when price hits your trigger target.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="flex gap-1">
                  {(['buy', 'sell'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setLimitSide(s)}
                      className={`flex-1 h-9 rounded-lg font-bold capitalize cursor-pointer ${
                        limitSide === s ? (s === 'buy' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white') : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="any"
                  placeholder={`Target ($${selectedAsset.price.toFixed(2)})`}
                  value={limitTrigger}
                  onChange={(e) => setLimitTrigger(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 font-mono-num"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Quantity"
                  value={limitQty}
                  onChange={(e) => setLimitQty(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trig = Number(limitTrigger) || (limitSide === 'buy' ? selectedAsset.price * 0.95 : selectedAsset.price * 1.08);
                    const res = placeLimitOrder(state, selectedAsset.id, limitSide, trig, Number(limitQty) || 1, effectiveAccId);
                    if (!res.ok) return onToast(res.error || 'Limit order failed', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  Place Limit
                </button>
              </div>

              {limitOrders.length === 0 ? (
                <div className="text-xs text-slate-500 pt-2">No open limit orders queued.</div>
              ) : (
                <div className="space-y-1.5 pt-2">
                  {limitOrders.map((ord) => (
                    <div key={ord.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="font-mono-num">
                        <span className={`font-bold uppercase ${ord.side === 'buy' ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {ord.side}
                        </span>{' '}
                        <strong>{ord.quantity} {ord.ticker}</strong> @ {formatMoney(ord.triggerPrice, 2)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate(cancelLimitOrder(state, ord.id));
                          onToast('Limit order canceled.');
                        }}
                        className="h-7 px-2.5 rounded-lg border border-slate-300 hover:bg-white text-[11px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {deskTab === 'staking' && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-600" />
                    <span>Crypto Staking Yield Vaults</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Lock spot crypto holdings to earn monthly compounded token yield. Unstake back to spot anytime.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-600">Stake Amount:</label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={stakeQty}
                    onChange={(e) => setStakeQty(e.target.value)}
                    className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 font-mono-num text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {cryptoAssets.map((c) => {
                    const spotHeld = state.portfolio.find((p) => p.assetId === c.id)?.quantity ?? 0;
                    const staked = cryptoStakes.find((s) => s.assetId === c.id);
                    const apy = c.ticker === 'BTCX' ? 4.8 : c.ticker === 'ETHX' ? 6.5 : 14.2;
                    return (
                      <div key={c.id} className="rounded-xl border border-slate-200 p-3 space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-900">{c.ticker} · {c.name}</span>
                          <span className="font-mono-num font-bold text-emerald-700">{apy}% APY</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          Spot: {spotHeld.toFixed(3)} · Staked: {staked ? staked.quantity.toFixed(4) : '0.0000'}
                          {staked ? ` (Earned ${formatMoney(staked.totalEarned, 2)})` : ''}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={spotHeld <= 0}
                            onClick={() => {
                              const amt = Math.min(spotHeld, Math.max(0.01, Number(stakeQty) || spotHeld));
                              const res = stakeCryptoAsset(state, c.id, amt);
                              if (!res.ok) return onToast(res.error || 'Stake failed', true);
                              onUpdate(res.state);
                              if (res.message) onToast(res.message);
                            }}
                            className="flex-1 h-8 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-400"
                          >
                            Stake
                          </button>
                          <button
                            type="button"
                            disabled={!staked}
                            onClick={() => {
                              const res = unstakeCryptoAsset(state, c.id);
                              if (!res.ok) return onToast(res.error || 'Unstake failed', true);
                              onUpdate(res.state);
                              if (res.message) onToast(res.message);
                            }}
                            className="flex-1 h-8 rounded-lg border border-slate-300 font-semibold cursor-pointer disabled:opacity-40"
                          >
                            Unstake
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {deskTab === 'analytics' && (
            <div className="space-y-3">
              {/* Allocation Breakdown */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Asset Allocation &amp; Holdings</span>
                </div>
                {state.portfolio.length === 0 && cryptoStakes.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    <Globe className="w-6 h-6 mx-auto mb-1.5 text-slate-400" />
                    No spot holdings yet. Switch to Markets &amp; Spot to build positions.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {state.portfolio.map((h) => {
                      const asset = state.marketAssets.find((m) => m.id === h.assetId);
                      const livePrice = asset?.price ?? h.avgBuyPrice;
                      const val = h.quantity * livePrice;
                      const pnl = val - h.quantity * h.avgBuyPrice;
                      const pct = portfolioVal > 0 ? Math.min(100, Math.round((val / portfolioVal) * 100)) : 0;
                      return (
                        <button
                          key={h.assetId}
                          type="button"
                          onClick={() => setSelectedAssetId(h.assetId)}
                          className="w-full rounded-xl border border-slate-200 p-3 text-left hover:border-slate-900 cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-bold text-slate-900">{h.ticker} · {h.name}</span>
                              <div className="text-[11px] text-slate-500 font-mono-num">
                                {h.quantity.toFixed(h.assetClass === 'Crypto' ? 3 : 1)} units @ avg {formatMoney(h.avgBuyPrice, 2)} · Weight {pct}%
                              </div>
                            </div>
                            <div className="text-right font-mono-num">
                              <div className="font-bold text-slate-900">{formatMoney(val, 2)}</div>
                              <div className={`text-[11px] font-semibold ${pnl >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {pnl >= 0 ? '+' : ''}{formatMoney(pnl, 2)}
                              </div>
                            </div>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full bg-slate-900 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Realized P&L Ledger */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                  <span>Realized Trade Ledger</span>
                </div>
                {tradeHistory.length === 0 ? (
                  <div className="text-xs text-slate-500">Closed spot sells, options, limits, and shorts appear here.</div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {tradeHistory.slice(0, 12).map((tr) => (
                      <div key={tr.id} className="py-1.5 flex items-center justify-between text-xs font-mono-num">
                        <div>
                          <span className="font-bold text-slate-900">{tr.ticker}</span>{' '}
                          <span className="text-slate-500">({tr.kind}) · {tr.dateLabel}</span>
                        </div>
                        <span className={`font-bold ${tr.pnl >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {tr.pnl >= 0 ? '+' : ''}{formatMoney(tr.pnl, 2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Persistent Spot Ticket + Technical Insights */}
        <div className="md:col-span-5 lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-3.5 flex flex-col justify-between h-fit md:max-h-full md:overflow-y-auto custom-scroll space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{selectedAsset.assetClass} · {selectedAsset.sector}</span>
              <span className="font-mono-num text-xs font-bold text-sky-700">Yield {selectedAsset.dividendYieldPct}%</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-1">
              {selectedAsset.ticker} — {selectedAsset.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{selectedAsset.description}</p>

            {/* Enhanced Price + 5D SMA Chart */}
            <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
              <div className="flex items-center justify-between font-mono-num">
                <span className="text-xs text-slate-500">Spot Price</span>
                <span className="text-lg font-bold text-slate-900">{formatMoney(selectedAsset.price, 2)}</span>
              </div>
              {(() => {
                const hist = selectedAsset.history.length > 1 ? selectedAsset.history : [selectedAsset.previousPrice, selectedAsset.price];
                const minP = Math.min(...hist);
                const maxP = Math.max(...hist);
                const span = maxP - minP || 1;
                const up = selectedAsset.price >= selectedAsset.previousPrice;
                const stroke = up ? '#059669' : '#DC2626';
                const fill = up ? 'rgba(5, 150, 105, 0.12)' : 'rgba(220, 38, 38, 0.12)';
                const linePts = hist
                  .map((v, i) => {
                    const x = (i / Math.max(1, hist.length - 1)) * 220;
                    const y = 54 - ((v - minP) / span) * 46;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                const smaPts = hist
                  .map((_, i) => {
                    const win = hist.slice(Math.max(0, i - 4), i + 1);
                    const avg = win.reduce((s, n) => s + n, 0) / win.length;
                    const x = (i / Math.max(1, hist.length - 1)) * 220;
                    const y = 54 - ((avg - minP) / span) * 46;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                const areaPts = `0,58 ${linePts} 220,58`;
                return (
                  <div className="space-y-1">
                    <svg viewBox="0 0 220 60" className="w-full h-20 overflow-visible">
                      <line x1="0" y1="15" x2="220" y2="15" stroke="#CBD5E1" strokeDasharray="2 3" strokeWidth="0.7" />
                      <line x1="0" y1="35" x2="220" y2="35" stroke="#CBD5E1" strokeDasharray="2 3" strokeWidth="0.7" />
                      <polygon fill={fill} points={areaPts} />
                      <polyline
                        fill="none"
                        stroke="#64748B"
                        strokeDasharray="3 2"
                        strokeWidth="1.2"
                        points={smaPts}
                      />
                      <polyline
                        fill="none"
                        stroke={stroke}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={linePts}
                      />
                    </svg>
                    <div className="flex justify-between text-[10px] font-mono-num text-slate-500">
                      <span>Low {formatMoney(insights.low, 2)}</span>
                      <span>SMA5 {formatMoney(insights.sma5, 2)}</span>
                      <span>High {formatMoney(insights.high, 2)}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Technical Signal Grid */}
              <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-200/70 text-[10px] font-mono-num">
                <div>
                  <span className="text-slate-500 block">Signal</span>
                  <strong
                    className={
                      insights.trendSignal === 'Bullish'
                        ? 'text-emerald-700'
                        : insights.trendSignal === 'Bearish'
                        ? 'text-rose-600'
                        : 'text-slate-700'
                    }
                  >
                    {insights.trendSignal}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">12D SMA</span>
                  <strong className="text-slate-900">{formatMoney(insights.sma12, 2)}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Volatility</span>
                  <strong className="text-slate-900">{(selectedAsset.volatility * 100).toFixed(0)}%</strong>
                </div>
              </div>
            </div>

            {held && (
              <div className="mt-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-700 font-mono-num flex justify-between">
                <span>Held: <strong>{held.quantity.toFixed(selectedAsset.assetClass === 'Crypto' ? 3 : 1)}</strong> (Avg {formatMoney(held.avgBuyPrice, 2)})</span>
                <strong className="text-slate-900">{formatMoney(held.quantity * selectedAsset.price, 2)}</strong>
              </div>
            )}
            {selectedAsset.isScamRisk && (
              <div className="mt-2 p-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>High volatility token — sharp drawdown risk.</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Settlement Bank Account</label>
              <select
                value={effectiveAccId}
                onChange={(e) => setAccId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.bankName} — {a.label} ({formatMoney(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Spot Quantity</label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-num"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[10px] text-slate-500 mr-0.5">Buy:</span>
                {[0.25, 0.5, 1].map((pct) => (
                  <button
                    key={`b-${pct}`}
                    type="button"
                    onClick={() => applyBuyPreset(pct)}
                    className="h-7 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold font-mono-num text-slate-700 cursor-pointer"
                  >
                    {pct === 1 ? 'Max' : `${pct * 100}%`}
                  </button>
                ))}
                {held && held.quantity > 0 && (
                  <>
                    <span className="text-[10px] text-slate-500 ml-1 mr-0.5">Sell:</span>
                    {[0.25, 0.5, 1].map((pct) => (
                      <button
                        key={`s-${pct}`}
                        type="button"
                        onClick={() => applySellPreset(pct)}
                        className="h-7 px-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-[11px] font-semibold font-mono-num text-rose-700 cursor-pointer"
                      >
                        {pct === 1 ? 'All' : `${pct * 100}%`}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-1.5">
                Order Value: {formatMoney((Number(qty) || 0) * selectedAsset.price, 2)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => executeTrade('buy')}
                className="h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <TrendingUp className="w-4 h-4" /> Buy {selectedAsset.ticker}
              </button>
              <button
                type="button"
                disabled={!held || held.quantity <= 0}
                onClick={() => executeTrade('sell')}
                className="h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:bg-slate-200 disabled:text-slate-400"
              >
                Sell {selectedAsset.ticker}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
