import React, { useEffect, useRef, useState } from 'react';
import { AUCTION_LOTS_POOL } from '../../data/expansionData';
import {
  bumpCardCountingHeat,
  getChaos,
  settleBackroomPoker,
  settleCasinoCrash,
} from '../../engine/chaosEngine';
import {
  bidAuctionLot,
  buyLotteryTicket,
  pawnShopItem,
  playBlackjackResult,
  playRouletteSpin,
} from '../../engine/expansionEngine';
import { formatMoney } from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import { Coins, Dices, Flame, Gavel, Package, Rocket, Spade, Ticket } from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: 'casino' | 'auctions' | 'pawn';
  lockedSection?: boolean;
}

const CARD_VALUES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11];
const CARD_LABELS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS = ['♠', '♥', '♦', '♣'];

interface CardDraw {
  label: string;
  suit: string;
  val: number;
}

function drawCard(): CardDraw {
  const idx = Math.floor(Math.random() * CARD_VALUES.length);
  return {
    label: CARD_LABELS[idx],
    suit: SUITS[Math.floor(Math.random() * SUITS.length)],
    val: CARD_VALUES[idx],
  };
}

function handTotal(cards: CardDraw[]): number {
  let sum = cards.reduce((s, c) => s + c.val, 0);
  let aces = cards.filter((c) => c.label === 'A').length;
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return sum;
}

export const CasinoAuctionsView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection = false,
}) => {
  const [tab, setTab] = useState<'casino' | 'auctions' | 'pawn'>(initialTab ?? 'casino');
  const [wager, setWager] = useState<number>(100);
  const [bjPlayer, setBjPlayer] = useState<CardDraw[]>([]);
  const [bjDealer, setBjDealer] = useState<CardDraw[]>([]);
  const [bjActive, setBjActive] = useState(false);
  const [bjStatus, setBjStatus] = useState<string>('Place your bet and Deal!');
  const [countingCards, setCountingCards] = useState(false);
  const [rouletteResult, setRouletteResult] = useState<{ num: number; color: string } | null>(null);

  // Crash state
  const [crashActive, setCrashActive] = useState(false);
  const [crashMult, setCrashMult] = useState(1.0);
  const [crashStatus, setCrashStatus] = useState('Pick a stake & Launch Rocket — cash out before crash!');
  const crashTargetRef = useRef(2.0);
  const crashWagerRef = useRef(100);
  const crashMultRef = useRef(1.0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  // Backroom Poker state
  const [pokerResult, setPokerResult] = useState<string>('High-roller VIP room: $2,500 ante showdown.');

  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const chaos = getChaos(state);
  const casinoBanned = Boolean(chaos.casinoBannedYear && chaos.casinoBannedYear >= state.economy.year);
  const auctionLots = state.auctionLots && state.auctionLots.length > 0 ? state.auctionLots : AUCTION_LOTS_POOL;

  useEffect(() => {
    if (!crashActive) return;
    const timer = window.setInterval(() => {
      const prev = crashMultRef.current;
      const nextVal = Math.round((prev + 0.08 + prev * 0.03) * 100) / 100;
      if (nextVal >= crashTargetRef.current) {
        window.clearInterval(timer);
        crashMultRef.current = crashTargetRef.current;
        setCrashMult(crashTargetRef.current);
        setCrashActive(false);
        const res = settleCasinoCrash(stateRef.current, crashWagerRef.current, null, primaryAccId, false);
        onUpdateRef.current(res.state);
        const msg = res.message || `Crashed @ ${crashTargetRef.current.toFixed(2)}x!`;
        setCrashStatus(msg);
        onToastRef.current(msg, true);
        return;
      }
      crashMultRef.current = nextVal;
      setCrashMult(nextVal);
    }, 110);
    return () => window.clearInterval(timer);
  }, [crashActive, primaryAccId]);

  const launchCrash = () => {
    if (casinoBanned) return onToast(`Pit security banned you until ${state.economy.year + 1}!`, true);
    const acc = state.accounts.find((a) => a.id === primaryAccId);
    if (!acc || acc.balance < wager) return onToast('Insufficient funds for Crash wager.', true);
    const r = Math.random();
    const crashPoint = r < 0.08 ? 1.04 : Math.max(1.12, Math.round((0.96 / (1 - Math.min(0.95, r))) * 100) / 100);
    crashTargetRef.current = Math.min(25, crashPoint);
    crashWagerRef.current = wager;
    crashMultRef.current = 1.0;
    setCrashMult(1.0);
    setCrashActive(true);
    setCrashStatus('Rocket ascending... hit Cash Out!');
  };

  const cashOutCrash = () => {
    if (!crashActive) return;
    setCrashActive(false);
    const mult = crashMultRef.current;
    const res = settleCasinoCrash(state, crashWagerRef.current, mult, primaryAccId, false);
    if (!res.ok) return onToast(res.error || 'Cashout failed', true);
    onUpdate(res.state);
    setCrashStatus(res.message || `Cashed out @ ${mult.toFixed(2)}x!`);
    onToast(res.message || 'Cashed out!');
  };

  const playVipPoker = (move: 'check' | 'bluff' | 'all_in') => {
    if (casinoBanned) return onToast(`Pit security banned you until ${state.economy.year + 1}!`, true);
    const ante = Math.max(500, wager);
    const winOdds = move === 'all_in' ? 0.48 : move === 'bluff' ? 0.54 : 0.58;
    const mult = move === 'all_in' ? 3 : move === 'bluff' ? 2 : 1.5;
    const won = Math.random() < winOdds;
    const delta = won ? Math.round(ante * mult) : -ante;
    const summary = won
      ? `${move === 'bluff' ? 'Stone-cold river bluff' : move === 'all_in' ? 'All-In Full House' : 'Top Pair hold'} beat VIP Syndicate`
      : `Villain showed Pocket Aces on ${move.replace('_', ' ')}`;
    const res = settleBackroomPoker(state, delta, primaryAccId, summary);
    if (!res.ok) return onToast(res.error || 'Not enough chips for VIP Poker', true);
    onUpdate(res.state);
    setPokerResult(res.message || summary);
    onToast(res.message || summary, !won);
  };

  const startBlackjack = () => {
    if (casinoBanned) return onToast(`Pit security banned you until ${state.economy.year + 1}!`, true);
    const acc = state.accounts.find((a) => a.id === primaryAccId);
    if (!acc || acc.balance < wager) {
      return onToast('Insufficient cash balance for this wager.', true);
    }
    const p1 = drawCard();
    const p2 = drawCard();
    const d1 = drawCard();
    const d2 = drawCard();
    const pHand = [p1, p2];
    const dHand = [d1, d2];
    const pScore = handTotal(pHand);

    if (pScore === 21) {
      const res = playBlackjackResult(state, wager, 2.5, primaryAccId);
      if (!res.ok) return onToast(res.error || 'Bet failed', true);
      onUpdate(res.state);
      setBjPlayer(pHand);
      setBjDealer(dHand);
      setBjActive(false);
      setBjStatus(`BLACKJACK 21! Paid 2.5x (${formatMoney(wager * 2.5)})!`);
      onToast(res.message || 'Blackjack!');
      return;
    }

    setBjPlayer(pHand);
    setBjDealer(dHand);
    setBjActive(true);
    setBjStatus(`Your hand: ${pScore} · Dealer shows ${d1.label}${d1.suit}`);
  };

  const finishDealerAndSettle = (finalPlayer: CardDraw[], betAmount: number) => {
    const pScore = handTotal(finalPlayer);
    const dealerHand = [...bjDealer];
    while (handTotal(dealerHand) < 17) {
      dealerHand.push(drawCard());
    }
    const dScore = handTotal(dealerHand);
    setBjDealer(dealerHand);
    setBjActive(false);

    let mult: 0 | 1 | 2 = 0;
    let statusText = '';
    const countWinBias = countingCards && Math.random() < 0.25;
    if (pScore > 21) {
      mult = 0;
      statusText = `Bust (${pScore}) — Dealer wins.`;
    } else if (dScore > 21 || pScore > dScore || (countWinBias && pScore >= 17)) {
      mult = 2;
      statusText = countWinBias && pScore <= dScore
        ? `Edge Play Read! Advantage won hand (${pScore})!`
        : `You Win (${pScore} vs Dealer ${dScore})!`;
    } else if (pScore === dScore) {
      mult = 1;
      statusText = `Push (${pScore}) — Wager returned.`;
    } else {
      mult = 0;
      statusText = `Dealer Wins (${dScore} vs ${pScore}).`;
    }

    const res = playBlackjackResult(state, betAmount, mult, primaryAccId);
    if (!res.ok) return onToast(res.error || 'Error settling hand', true);
    let nextState = res.state;
    if (countingCards) {
      const heatRes = bumpCardCountingHeat(nextState);
      nextState = heatRes.state;
      if (heatRes.banned) {
        setCountingCards(false);
        onToast('Pit bosses caught you counting cards & banned you for the year!', true);
      }
    }
    onUpdate(nextState);
    setBjStatus(statusText);
    onToast(res.message || statusText, mult === 0);
  };

  const handleHit = () => {
    if (!bjActive) return;
    const nextHand = [...bjPlayer, drawCard()];
    setBjPlayer(nextHand);
    const total = handTotal(nextHand);
    if (total >= 21) {
      finishDealerAndSettle(nextHand, wager);
    } else {
      setBjStatus(`Your hand: ${total} · Hit or Stand?`);
    }
  };

  const handleDouble = () => {
    if (!bjActive) return;
    const acc = state.accounts.find((a) => a.id === primaryAccId);
    if (!acc || acc.balance < wager * 2) return onToast('Insufficient cash to double down.', true);
    const nextHand = [...bjPlayer, drawCard()];
    setBjPlayer(nextHand);
    finishDealerAndSettle(nextHand, wager * 2);
  };

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {!lockedSection && (
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-200/90 p-1.5 shrink-0">
          {[
            { id: 'casino' as const, label: 'Casino & Lotto' },
            { id: 'auctions' as const, label: `Estate Auctions (${auctionLots.length})` },
            { id: 'pawn' as const, label: `Pawn Shop (${state.inventory.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {tab === 'casino' && (
          <div className="space-y-3">
            {/* Wager Selector + Lottery */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-700">Table Stake:</span>
                {[50, 100, 500, 2500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={bjActive || crashActive}
                    onClick={() => setWager(amt)}
                    className={`h-10 px-3 rounded-xl font-mono-num font-bold text-xs cursor-pointer ${
                      wager === amt ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                    }`}
                  >
                    {formatMoney(amt)}
                  </button>
                ))}
                <span className="font-mono-num text-[11px] font-semibold text-rose-600 tabular-nums">
                  Pit Heat {chaos.casinoHeat}%{casinoBanned ? ' (BANNED THIS YEAR)' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = buyLotteryTicket(state, primaryAccId);
                  if (!res.ok) return onToast(res.error || 'Ticket purchase failed', true);
                  onUpdate(res.state);
                  onToast(res.message || 'Checked Lotto ticket!');
                }}
                className="h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Ticket className="w-4 h-4" />
                <span>Mega Lotto ($25)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Interactive Blackjack */}
              <div className="bg-emerald-950 text-white rounded-2xl p-4 space-y-3 border border-emerald-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Dices className="w-4 h-4 text-emerald-300" />
                    <span>High-Limit Blackjack</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCountingCards((v) => !v)}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
                      countingCards
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-emerald-900 text-emerald-100 border-emerald-700'
                    }`}
                  >
                    {countingCards ? 'Counting Cards (+Edge/+18% Heat)' : 'Count Cards: OFF'}
                  </button>
                </div>

                <div className="rounded-xl bg-emerald-900/60 border border-emerald-800 p-3 space-y-2 text-xs">
                  <div>
                    <div className="text-[11px] text-emerald-200">
                      Dealer {bjDealer.length > 0 && !bjActive ? `(${handTotal(bjDealer)})` : ''}
                    </div>
                    <div className="flex gap-1.5 mt-1 flex-wrap font-mono-num">
                      {bjDealer.length === 0 ? (
                        <span className="text-emerald-300/60">—</span>
                      ) : (
                        bjDealer.map((c, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 font-bold text-xs"
                          >
                            {bjActive && idx === 1 ? '??' : `${c.label}${c.suit}`}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-emerald-200">
                      Your Hand {bjPlayer.length > 0 ? `(${handTotal(bjPlayer)})` : ''}
                    </div>
                    <div className="flex gap-1.5 mt-1 flex-wrap font-mono-num">
                      {bjPlayer.length === 0 ? (
                        <span className="text-emerald-300/60">—</span>
                      ) : (
                        bjPlayer.map((c, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 font-bold text-xs"
                          >
                            {c.label}{c.suit}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-xs font-medium text-emerald-100">{bjStatus}</div>

                {!bjActive ? (
                  <button
                    type="button"
                    onClick={startBlackjack}
                    className="w-full h-11 rounded-xl bg-white text-slate-900 hover:bg-emerald-50 text-xs font-bold cursor-pointer"
                  >
                    Deal Hand ({formatMoney(wager)})
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={handleHit}
                      className="h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold cursor-pointer"
                    >
                      Hit
                    </button>
                    <button
                      type="button"
                      onClick={() => finishDealerAndSettle(bjPlayer, wager)}
                      className="h-11 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                    >
                      Stand
                    </button>
                    <button
                      type="button"
                      onClick={handleDouble}
                      className="h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Double
                    </button>
                  </div>
                )}
              </div>

              {/* European Roulette */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                      <Coins className="w-4 h-4 text-rose-600" />
                      <span>Monte Carlo Roulette</span>
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-500">0 = 36x · Colors = 2x</span>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center">
                    {rouletteResult ? (
                      <div className="space-y-1">
                        <div className="text-[11px] text-slate-500">Winning Pocket</div>
                        <div
                          className={`text-2xl font-extrabold font-mono-num ${
                            rouletteResult.color === 'red'
                              ? 'text-rose-600'
                              : rouletteResult.color === 'green'
                              ? 'text-emerald-600'
                              : 'text-slate-900'
                          }`}
                        >
                          #{rouletteResult.num} · {rouletteResult.color.toUpperCase()}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 py-2">
                        Pick Red (2x), Black (2x), or Zero Green (36x) to spin the wheel.
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['red', 'black', 'green'] as const).map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        const res = playRouletteSpin(state, wager, color, primaryAccId);
                        if (!res.ok) return onToast(res.error || 'Spin failed', true);
                        onUpdate(res.state);
                        if (res.rolledNumber !== undefined && res.rolledColor) {
                          setRouletteResult({ num: res.rolledNumber, color: res.rolledColor });
                        }
                        onToast(res.message || 'Wheel spun!');
                      }}
                      className={`h-11 rounded-xl text-white text-xs font-bold cursor-pointer ${
                        color === 'red'
                          ? 'bg-rose-600 hover:bg-rose-500'
                          : color === 'black'
                          ? 'bg-slate-900 hover:bg-slate-800'
                          : 'bg-emerald-600 hover:bg-emerald-500'
                      }`}
                    >
                      {color === 'green' ? '0 (36x)' : `${color.toUpperCase()} (2x)`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Underground Crash Multiplier */}
              <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <Rocket className="w-4 h-4 text-amber-400" />
                      <span>High-Roller Crash</span>
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-400">Live Multiplier</span>
                  </div>
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 text-center">
                    <div className="text-3xl font-extrabold font-mono-num tabular-nums text-amber-400">
                      {crashMult.toFixed(2)}x
                    </div>
                    <div className="text-xs text-slate-300 mt-1">{crashStatus}</div>
                  </div>
                </div>
                {!crashActive ? (
                  <button
                    type="button"
                    onClick={launchCrash}
                    className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Launch Crash ({formatMoney(wager)})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={cashOutCrash}
                    className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold font-mono-num cursor-pointer"
                  >
                    CASH OUT @ {crashMult.toFixed(2)}x ({formatMoney(Math.round(wager * crashMult))})
                  </button>
                )}
              </div>

              {/* VIP Backroom Poker */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                      <Spade className="w-4 h-4 text-slate-900" />
                      <span>VIP Backroom Hold&apos;em</span>
                    </div>
                    <span className="text-[11px] font-mono-num text-rose-600 font-semibold">
                      Stake {formatMoney(Math.max(500, wager))}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
                    {pokerResult}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => playVipPoker('check')}
                    className="h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Value Bet (1.5x)
                  </button>
                  <button
                    type="button"
                    onClick={() => playVipPoker('bluff')}
                    className="h-11 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                  >
                    River Bluff (2x)
                  </button>
                  <button
                    type="button"
                    onClick={() => playVipPoker('all_in')}
                    className="h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Flame className="w-3.5 h-3.5" /> All-In (3x)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'auctions' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 text-xs text-slate-600">
              Acquire authenticated collector watches, fine art, and estate jewelry below retail appraisal value.
            </div>
            {auctionLots.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                All current estate lots have been sold! Advance to a new year for fresh auction consignments.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {auctionLots.map((lot) => (
                  <div key={lot.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{lot.category} · {lot.brand}</span>
                        <span className="font-mono-num">Est. {formatMoney(lot.estimatedValue)}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{lot.name}</div>
                      <p className="text-xs text-slate-600 mt-1">{lot.description}</p>
                      <div className="text-xs text-emerald-700 font-medium mt-1.5">
                        +{lot.happinessBoost} Happiness · +{lot.looksBoost} Looks
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div className="text-xs font-mono-num">
                        <span className="text-slate-500">Winning Bid:</span>{' '}
                        <strong className="text-slate-900">{formatMoney(lot.openingBid)}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = bidAuctionLot(state, lot.id, lot.openingBid, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Bid failed', true);
                          onUpdate(res.state);
                          onToast(res.message || 'Won lot!');
                        }}
                        className="h-10 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Gavel className="w-3.5 h-3.5" /> Win Lot
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'pawn' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 text-xs text-slate-600">
              Trade owned watches, jewelry, electronics, and designer items for immediate liquid cash at 48% appraisal.
            </div>
            {state.inventory.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                <Package className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                No possessions in inventory to pawn right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.inventory.map((item) => {
                  const offer = Math.round(item.price * 0.48);
                  return (
                    <div key={item.instanceId} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          Retail {formatMoney(item.price)} · Instant {formatMoney(offer)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = pawnShopItem(state, item.instanceId);
                          if (!res.ok) return onToast(res.error || 'Pawn failed', true);
                          onUpdate(res.state);
                          onToast(res.message || 'Pawned item!');
                        }}
                        className="h-10 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Pawn
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
