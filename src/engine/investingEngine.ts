import {
  CryptoStake,
  GameState,
  LimitOrder,
  MarketAsset,
  OptionContract,
  ShortPosition,
} from '../types/game';
import {
  chargePaymentSource,
  creditAccount,
  formatMoney,
  getDateLabel,
  pushLog,
  pushNotification,
  uid,
} from './simulationEngine';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function getOptionCurrentValue(opt: OptionContract, livePrice: number): number {
  const intrinsicPerShare =
    opt.type === 'CALL'
      ? Math.max(0, livePrice - opt.strikePrice)
      : Math.max(0, opt.strikePrice - livePrice);
  const timeValue = (opt.monthsRemaining / 6) * opt.entryPrice * 0.04;
  return Math.round((intrinsicPerShare + timeValue) * opt.contracts * 10 * 100) / 100;
}

export function getShortPositionEquity(pos: ShortPosition, livePrice: number): number {
  const unrealized = (pos.entryPrice - livePrice) * pos.quantity;
  return Math.max(0, Math.round((pos.collateralLocked + unrealized) * 100) / 100);
}

export function getAdvancedInvestmentsTotal(state: GameState): number {
  const stakesVal = (state.cryptoStakes ?? []).reduce((s, st) => {
    const asset = state.marketAssets.find((a) => a.id === st.assetId);
    return s + st.quantity * (asset?.price ?? 0);
  }, 0);
  const optionsVal = (state.optionContracts ?? []).reduce((s, opt) => {
    const asset = state.marketAssets.find((a) => a.id === opt.assetId);
    return s + getOptionCurrentValue(opt, asset?.price ?? opt.entryPrice);
  }, 0);
  const shortsVal = (state.shortPositions ?? []).reduce((s, sh) => {
    const asset = state.marketAssets.find((a) => a.id === sh.assetId);
    return s + getShortPositionEquity(sh, asset?.price ?? sh.entryPrice);
  }, 0);
  return Math.round((stakesVal + optionsVal + shortsVal) * 100) / 100;
}

export function toggleWatchlistTicker(state: GameState, ticker: string): GameState {
  const cur = state.watchlistTickers ?? ['APEX', 'BTCX', 'VUSA'];
  const exists = cur.includes(ticker);
  const nextList = exists ? cur.filter((t) => t !== ticker) : [...cur, ticker];
  return { ...state, watchlistTickers: nextList };
}

export function toggleDrip(state: GameState): GameState {
  return { ...state, dripEnabled: !state.dripEnabled };
}

export function placeLimitOrder(
  state: GameState,
  assetId: string,
  side: 'buy' | 'sell',
  triggerPrice: number,
  quantity: number,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return { ok: false, state, error: 'Asset not found.' };
  if (quantity <= 0 || triggerPrice <= 0) {
    return { ok: false, state, error: 'Enter valid trigger price and quantity.' };
  }
  if ((state.limitOrders ?? []).length >= 12) {
    return { ok: false, state, error: 'Max 12 open limit orders at once.' };
  }

  if (side === 'sell') {
    const held = state.portfolio.find((p) => p.assetId === assetId)?.quantity ?? 0;
    if (held < quantity) {
      return { ok: false, state, error: `Insufficient ${asset.ticker} shares held (${held}).` };
    }
  } else {
    const acc = state.accounts.find((a) => a.id === accountId) ?? state.accounts[0];
    if (!acc || acc.balance < triggerPrice * quantity) {
      return { ok: false, state, error: 'Insufficient cash reserve to back buy limit order.' };
    }
  }

  const order: LimitOrder = {
    id: uid('lim'),
    assetId: asset.id,
    ticker: asset.ticker,
    side,
    triggerPrice: Math.round(triggerPrice * 100) / 100,
    quantity,
    accountId,
    createdDay: state.economy.totalDays,
  };

  return {
    ok: true,
    state: {
      ...state,
      limitOrders: [order, ...(state.limitOrders ?? [])],
      lifeLog: pushLog(
        state,
        'Market',
        `Placed ${side.toUpperCase()} limit order: ${quantity} ${asset.ticker} @ ${formatMoney(order.triggerPrice, 2)}.`
      ),
    },
    message: `${side === 'buy' ? 'Buy' : 'Sell'} limit set for ${quantity} ${asset.ticker} @ ${formatMoney(order.triggerPrice, 2)}.`,
  };
}

export function cancelLimitOrder(state: GameState, orderId: string): GameState {
  return {
    ...state,
    limitOrders: (state.limitOrders ?? []).filter((o) => o.id !== orderId),
  };
}

export function openOptionContract(
  state: GameState,
  assetId: string,
  type: 'CALL' | 'PUT',
  contracts: number,
  months: number,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return { ok: false, state, error: 'Asset not found.' };
  if (contracts <= 0 || contracts > 50) return { ok: false, state, error: 'Choose 1–50 contracts.' };

  // Each contract controls 10 shares. Premium scales with asset volatility & duration.
  const volFactor = clamp(asset.volatility * 0.52, 0.04, 0.24);
  const timeFactor = months === 1 ? 0.85 : months === 3 ? 1.25 : 1.7;
  const premiumPerShare = Math.max(0.25, asset.price * volFactor * timeFactor);
  const totalPremium = Math.round(premiumPerShare * 10 * contracts * 100) / 100;

  const strikePrice =
    type === 'CALL'
      ? Math.round(asset.price * 1.03 * 100) / 100
      : Math.round(asset.price * 0.97 * 100) / 100;

  const res = chargePaymentSource(
    state,
    totalPremium,
    accountId,
    'Investment',
    `${type} Option: ${contracts}x ${asset.ticker} @ ${formatMoney(strikePrice, 2)} (${months}m)`
  );
  if (!res.ok) return res;

  const opt: OptionContract = {
    id: uid('opt'),
    assetId: asset.id,
    ticker: asset.ticker,
    type,
    strikePrice,
    entryPrice: asset.price,
    premiumPaid: totalPremium,
    contracts,
    monthsRemaining: months,
  };

  return {
    ok: true,
    state: {
      ...res.state,
      optionContracts: [opt, ...(res.state.optionContracts ?? [])],
      character: {
        ...res.state.character,
        skills: {
          ...res.state.character.skills,
          finance: clamp(res.state.character.skills.finance + 1, 0, 100),
        },
      },
      lifeLog: pushLog(
        res.state,
        'Market',
        `Opened ${contracts} ${asset.ticker} ${type} contract(s) (Strike ${formatMoney(strikePrice, 2)}, Cost ${formatMoney(totalPremium, 2)}).`
      ),
    },
    message: `Bought ${contracts} ${asset.ticker} ${type} contracts for ${formatMoney(totalPremium, 2)}!`,
  };
}

export function closeOptionContract(
  state: GameState,
  contractId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const opt = (state.optionContracts ?? []).find((o) => o.id === contractId);
  if (!opt) return { ok: false, state, error: 'Contract not found.' };
  const asset = state.marketAssets.find((a) => a.id === opt.assetId);
  const livePrice = asset?.price ?? opt.entryPrice;
  const value = getOptionCurrentValue(opt, livePrice);
  const pnl = value - opt.premiumPaid;
  const tax = pnl > 0 ? pnl * state.economy.capitalGainsTaxRate : 0;
  const net = Math.max(0, value - tax);

  let next = net > 0
    ? creditAccount(state, net, accountId, 'Investment', `Closed ${opt.ticker} ${opt.type} option (${pnl >= 0 ? '+' : ''}${formatMoney(pnl, 2)})`)
    : { ...state };

  next = {
    ...next,
    optionContracts: (next.optionContracts ?? []).filter((o) => o.id !== contractId),
    realizedTradeHistory: [
      { id: uid('trd'), ticker: opt.ticker, kind: 'Option' as const, pnl: Math.round((pnl - tax) * 100) / 100, dateLabel: getDateLabel(next.economy) },
      ...(next.realizedTradeHistory ?? []),
    ].slice(0, 30),
    economy: { ...next.economy, totalTaxesPaidLifetime: next.economy.totalTaxesPaidLifetime + tax },
    lifeLog: pushLog(next, 'Market', `Closed ${opt.ticker} ${opt.type} option for ${formatMoney(net, 2)} (${pnl >= 0 ? '+' : ''}${formatMoney(pnl, 2)} P&L).`),
  };
  return { ok: true, state: next, message: `Closed ${opt.ticker} ${opt.type} (${pnl >= 0 ? '+' : ''}${formatMoney(pnl, 2)})!` };
}

export function openShortPosition(
  state: GameState,
  assetId: string,
  quantity: number,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return { ok: false, state, error: 'Asset not found.' };
  if (quantity <= 0) return { ok: false, state, error: 'Invalid short quantity.' };

  // Collateral = 100% notional to guarantee solvency
  const collateral = Math.round(asset.price * quantity * 100) / 100;
  const res = chargePaymentSource(
    state,
    collateral,
    accountId,
    'Investment',
    `Short margin collateral: ${quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)}`
  );
  if (!res.ok) return res;

  const shortPos: ShortPosition = {
    id: uid('shrt'),
    assetId: asset.id,
    ticker: asset.ticker,
    quantity,
    entryPrice: asset.price,
    collateralLocked: collateral,
  };

  return {
    ok: true,
    state: {
      ...res.state,
      shortPositions: [shortPos, ...(res.state.shortPositions ?? [])],
      lifeLog: pushLog(
        res.state,
        'Market',
        `Shorted ${quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)} (Collateral ${formatMoney(collateral, 2)}).`
      ),
    },
    message: `Shorted ${quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)}!`,
  };
}

export function closeShortPosition(
  state: GameState,
  shortId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const pos = (state.shortPositions ?? []).find((s) => s.id === shortId);
  if (!pos) return { ok: false, state, error: 'Short position not found.' };
  const asset = state.marketAssets.find((a) => a.id === pos.assetId);
  const livePrice = asset?.price ?? pos.entryPrice;
  const rawPnl = (pos.entryPrice - livePrice) * pos.quantity;
  const payout = Math.max(0, pos.collateralLocked + rawPnl);
  const tax = rawPnl > 0 ? rawPnl * state.economy.capitalGainsTaxRate : 0;
  const net = Math.max(0, payout - tax);

  let next = net > 0
    ? creditAccount(state, net, accountId, 'Investment', `Covered short ${pos.quantity} ${pos.ticker} (${rawPnl >= 0 ? '+' : ''}${formatMoney(rawPnl, 2)})`)
    : { ...state };

  next = {
    ...next,
    shortPositions: (next.shortPositions ?? []).filter((s) => s.id !== shortId),
    realizedTradeHistory: [
      { id: uid('trd'), ticker: pos.ticker, kind: 'Short' as const, pnl: Math.round((rawPnl - tax) * 100) / 100, dateLabel: getDateLabel(next.economy) },
      ...(next.realizedTradeHistory ?? []),
    ].slice(0, 30),
    economy: { ...next.economy, totalTaxesPaidLifetime: next.economy.totalTaxesPaidLifetime + tax },
    lifeLog: pushLog(next, 'Market', `Covered short ${pos.quantity} ${pos.ticker} (${rawPnl >= 0 ? '+' : ''}${formatMoney(rawPnl, 2)} P&L).`),
  };

  return { ok: true, state: next, message: `Covered ${pos.ticker} short (${rawPnl >= 0 ? '+' : ''}${formatMoney(rawPnl, 2)})!` };
}

export function stakeCryptoAsset(
  state: GameState,
  assetId: string,
  quantity: number
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const asset = state.marketAssets.find((a) => a.id === assetId && a.assetClass === 'Crypto');
  if (!asset) return { ok: false, state, error: 'Select a cryptocurrency held in your portfolio.' };
  const held = state.portfolio.find((p) => p.assetId === assetId);
  if (!held || held.quantity < quantity || quantity <= 0) {
    return { ok: false, state, error: `Insufficient ${asset.ticker} balance in spot portfolio.` };
  }

  const apyPct = asset.ticker === 'BTCX' ? 4.8 : asset.ticker === 'ETHX' ? 6.5 : 14.2;
  const nextPortfolio = state.portfolio
    .map((p) => (p.assetId === assetId ? { ...p, quantity: p.quantity - quantity } : p))
    .filter((p) => p.quantity > 0.00001);

  const existingStake = (state.cryptoStakes ?? []).find((s) => s.assetId === assetId);
  const nextStakes: CryptoStake[] = existingStake
    ? (state.cryptoStakes ?? []).map((s) =>
        s.assetId === assetId ? { ...s, quantity: s.quantity + quantity } : s
      )
    : [
        ...(state.cryptoStakes ?? []),
        { assetId: asset.id, ticker: asset.ticker, quantity, apyPct, totalEarned: 0 },
      ];

  return {
    ok: true,
    state: {
      ...state,
      portfolio: nextPortfolio,
      cryptoStakes: nextStakes,
      lifeLog: pushLog(state, 'Market', `Staked ${quantity} ${asset.ticker} into ${apyPct}% APY Yield Vault.`),
    },
    message: `Staked ${quantity} ${asset.ticker} @ ${apyPct}% APY!`,
  };
}

export function unstakeCryptoAsset(
  state: GameState,
  assetId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const stake = (state.cryptoStakes ?? []).find((s) => s.assetId === assetId);
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!stake || !asset) return { ok: false, state, error: 'Staked position not found.' };

  const existingSpot = state.portfolio.find((p) => p.assetId === assetId);
  const nextPortfolio = existingSpot
    ? state.portfolio.map((p) =>
        p.assetId === assetId ? { ...p, quantity: p.quantity + stake.quantity } : p
      )
    : [
        ...state.portfolio,
        {
          assetId: asset.id,
          ticker: asset.ticker,
          name: asset.name,
          assetClass: asset.assetClass,
          quantity: stake.quantity,
          avgBuyPrice: asset.price,
          totalDividendsEarned: 0,
        },
      ];

  return {
    ok: true,
    state: {
      ...state,
      portfolio: nextPortfolio,
      cryptoStakes: (state.cryptoStakes ?? []).filter((s) => s.assetId !== assetId),
      lifeLog: pushLog(state, 'Market', `Unstaked ${stake.quantity.toFixed(3)} ${stake.ticker} back to spot wallet.`),
    },
    message: `Unstaked ${stake.quantity.toFixed(3)} ${stake.ticker}!`,
  };
}

export function processDailyLimitOrders(state: GameState): GameState {
  const orders = state.limitOrders ?? [];
  if (orders.length === 0) return state;

  let next = { ...state };
  const remaining: LimitOrder[] = [];

  for (const ord of orders) {
    const asset = next.marketAssets.find((m) => m.id === ord.assetId);
    if (!asset) continue;

    const triggered =
      ord.side === 'buy' ? asset.price <= ord.triggerPrice : asset.price >= ord.triggerPrice;
    if (!triggered) {
      remaining.push(ord);
      continue;
    }

    if (ord.side === 'buy') {
      const cost = asset.price * ord.quantity;
      const res = chargePaymentSource(
        next,
        cost,
        ord.accountId,
        'Investment',
        `Limit BUY filled: ${ord.quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)}`
      );
      if (!res.ok) {
        remaining.push(ord);
        continue;
      }
      next = res.state;
      const existing = next.portfolio.find((p) => p.assetId === asset.id);
      next.portfolio = existing
        ? next.portfolio.map((p) =>
            p.assetId === asset.id
              ? {
                  ...p,
                  avgBuyPrice: (p.avgBuyPrice * p.quantity + cost) / (p.quantity + ord.quantity),
                  quantity: p.quantity + ord.quantity,
                }
              : p
          )
        : [
            ...next.portfolio,
            {
              assetId: asset.id,
              ticker: asset.ticker,
              name: asset.name,
              assetClass: asset.assetClass,
              quantity: ord.quantity,
              avgBuyPrice: asset.price,
              totalDividendsEarned: 0,
            },
          ];
      next.phone = {
        ...next.phone,
        notifications: pushNotification(
          next,
          'trade',
          `Limit BUY Filled: ${asset.ticker}`,
          `Bought ${ord.quantity} ${asset.ticker} at ${formatMoney(asset.price, 2)}.`
        ),
      };
      next.lifeLog = pushLog(
        next,
        'Market',
        `Limit BUY executed: ${ord.quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)}.`
      );
    } else {
      const held = next.portfolio.find((p) => p.assetId === asset.id);
      if (!held || held.quantity < ord.quantity) continue;
      const gross = asset.price * ord.quantity;
      const profit = gross - held.avgBuyPrice * ord.quantity;
      const tax = profit > 0 ? profit * next.economy.capitalGainsTaxRate : 0;
      const net = gross - tax;
      next = creditAccount(
        next,
        net,
        ord.accountId,
        'Investment',
        `Limit SELL filled: ${ord.quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)}`
      );
      next.portfolio = next.portfolio
        .map((p) => (p.assetId === asset.id ? { ...p, quantity: p.quantity - ord.quantity } : p))
        .filter((p) => p.quantity > 0.00001);
      next.realizedTradeHistory = [
        {
          id: uid('trd'),
          ticker: asset.ticker,
          kind: 'Limit' as const,
          pnl: Math.round((profit - tax) * 100) / 100,
          dateLabel: getDateLabel(next.economy),
        },
        ...(next.realizedTradeHistory ?? []),
      ].slice(0, 30);
      next.phone = {
        ...next.phone,
        notifications: pushNotification(
          next,
          'trade',
          `Limit SELL Filled: ${asset.ticker}`,
          `Sold ${ord.quantity} ${asset.ticker} for ${formatMoney(net, 2)}.`
        ),
      };
      next.lifeLog = pushLog(
        next,
        'Market',
        `Limit SELL executed: ${ord.quantity} ${asset.ticker} @ ${formatMoney(asset.price, 2)} (${profit >= 0 ? '+' : ''}${formatMoney(profit, 2)} P&L).`
      );
    }
  }

  return { ...next, limitOrders: remaining };
}

export function processMonthlyInvestingTick(state: GameState): GameState {
  let next = { ...state };
  const primaryAccId = next.accounts.find((a) => a.isPrimary)?.id || next.accounts[0]?.id || '';

  // 1. Crypto staking yields (compounded into staked quantity!)
  if ((next.cryptoStakes ?? []).length > 0) {
    next.cryptoStakes = (next.cryptoStakes ?? []).map((st) => {
      const monthlyRate = st.apyPct / 100 / 12;
      const earnedCoins = st.quantity * monthlyRate;
      const asset = next.marketAssets.find((m) => m.id === st.assetId);
      const usdVal = earnedCoins * (asset?.price ?? 0);
      return {
        ...st,
        quantity: Math.round((st.quantity + earnedCoins) * 10000) / 10000,
        totalEarned: Math.round((st.totalEarned + usdVal) * 100) / 100,
      };
    });
  }

  // 2. Expiring option contracts auto-settle
  const contracts = next.optionContracts ?? [];
  if (contracts.length > 0) {
    const active: OptionContract[] = [];
    for (const c of contracts) {
      const left = c.monthsRemaining - 1;
      if (left > 0) {
        active.push({ ...c, monthsRemaining: left });
        continue;
      }
      const asset = next.marketAssets.find((a) => a.id === c.assetId);
      const livePrice = asset?.price ?? c.entryPrice;
      const intrinsic =
        c.type === 'CALL'
          ? Math.max(0, livePrice - c.strikePrice)
          : Math.max(0, c.strikePrice - livePrice);
      const payout = Math.round(intrinsic * c.contracts * 10 * 100) / 100;
      const netPnl = payout - c.premiumPaid;
      const tax = netPnl > 0 ? netPnl * next.economy.capitalGainsTaxRate : 0;
      if (payout - tax > 0 && primaryAccId) {
        next = creditAccount(
          next,
          payout - tax,
          primaryAccId,
          'Investment',
          `Option expired ITM: ${c.ticker} ${c.type}`
        );
      }
      next.realizedTradeHistory = [
        {
          id: uid('trd'),
          ticker: c.ticker,
          kind: 'Option' as const,
          pnl: Math.round((netPnl - tax) * 100) / 100,
          dateLabel: getDateLabel(next.economy),
        },
        ...(next.realizedTradeHistory ?? []),
      ].slice(0, 30);
      next.lifeLog = pushLog(
        next,
        'Market',
        `${c.ticker} ${c.type} option expired ${payout > 0 ? `in the money (+${formatMoney(payout - tax, 2)})` : 'worthless'}.`
      );
    }
    next.optionContracts = active;
  }

  // 3. Auto-liquidate short positions if loss exceeds 95% of collateral
  const shorts = next.shortPositions ?? [];
  if (shorts.length > 0) {
    const survivingShorts: ShortPosition[] = [];
    for (const sh of shorts) {
      const asset = next.marketAssets.find((a) => a.id === sh.assetId);
      const livePrice = asset?.price ?? sh.entryPrice;
      const equity = getShortPositionEquity(sh, livePrice);
      if (equity <= sh.collateralLocked * 0.05) {
        next.realizedTradeHistory = [
          {
            id: uid('trd'),
            ticker: sh.ticker,
            kind: 'Short' as const,
            pnl: -sh.collateralLocked,
            dateLabel: getDateLabel(next.economy),
          },
          ...(next.realizedTradeHistory ?? []),
        ].slice(0, 30);
        next.lifeLog = pushLog(
          next,
          'Market',
          `Margin call liquidated your ${sh.ticker} short position (-${formatMoney(sh.collateralLocked, 2)}).`,
          true
        );
      } else {
        survivingShorts.push(sh);
      }
    }
    next.shortPositions = survivingShorts;
  }

  return next;
}

export function getComputeAssetInsights(asset: MarketAsset) {
  const hist = asset.history.length > 0 ? asset.history : [asset.price];
  const high = Math.max(...hist);
  const low = Math.min(...hist);
  const sma5 = hist.slice(-5).reduce((s, v) => s + v, 0) / Math.min(5, hist.length);
  const sma12 = hist.slice(-12).reduce((s, v) => s + v, 0) / Math.min(12, hist.length);
  const chgPct = ((asset.price - asset.previousPrice) / Math.max(0.01, asset.previousPrice)) * 100;
  const trendSignal = asset.price >= sma5 && sma5 >= sma12 ? 'Bullish' : asset.price < sma5 && sma5 < sma12 ? 'Bearish' : 'Neutral';
  return { high, low, sma5, sma12, chgPct, trendSignal };
}
