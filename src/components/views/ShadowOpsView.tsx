import React, { useState } from 'react';
import { ART_FORGERY_TARGETS, CONCLAVE_RANKS, SHIPWRECK_SITES } from '../../data/shadowOpsData';
import { getChaos } from '../../engine/chaosEngine';
import {
  agiSingularityOp,
  artForgeryOp,
  blackOpsPoliticsOp,
  chapter11PhoenixOp,
  cyberLabOp,
  deepSeaSalvageOp,
  defenseContractOp,
  designerGeneticsOp,
  doomsdayBunkerOp,
  hostileTakeoverOp,
  micronationOp,
  ransomCrisisOp,
  secretConclaveOp,
  tabloidWarOp,
} from '../../engine/shadowOpsEngine';
import { formatMoney } from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import {
  Anchor,
  Bot,
  Building2,
  Camera,
  Crown,
  Dna,
  Eye,
  Flag,
  Gavel,
  Palette,
  ShieldAlert,
  Siren,
  Terminal,
  TrendingDown,
} from 'lucide-react';

export type ShadowTabId =
  | 'corporate_ai'
  | 'cyber_politics'
  | 'conclave_nation'
  | 'salvage_forgery'
  | 'heirs_ransom';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: ShadowTabId;
}

export const ShadowOpsView: React.FC<Props> = ({ state, onUpdate, onToast, initialTab }) => {
  const [tab, setTab] = useState<ShadowTabId>(initialTab ?? 'corporate_ai');
  const [selectedTickerId, setSelectedTickerId] = useState<string>(state.marketAssets[0]?.id ?? '');
  const [selectedBizId, setSelectedBizId] = useState<string>(state.businesses[0]?.id ?? '');
  const [nationName, setNationName] = useState('Principality of New Meridian');

  const ch = getChaos(state);
  const accId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';

  const runRes = (res: { ok: boolean; state: GameState; error?: string; message?: string }) => {
    onUpdate(res.state);
    if (!res.ok) return onToast(res.error || 'Action failed', true);
    if (res.message) onToast(res.message);
  };

  const controlledIds = ch.hostileTakeovers ?? [];
  const imp = ch.activeImpeachment;
  const dive = ch.activeDeepSeaDive;
  const ransom = ch.activeRansom;

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Sub-navigation bar */}
      <div className="flex gap-1 bg-white rounded-2xl border border-slate-200 p-1.5 shrink-0 overflow-x-auto custom-scroll">
        {[
          { id: 'corporate_ai' as const, label: 'Takeovers & AGI' },
          { id: 'cyber_politics' as const, label: 'Cyber, PAC & Tabloids' },
          { id: 'conclave_nation' as const, label: 'Conclave & Defense' },
          { id: 'salvage_forgery' as const, label: 'Salvage, Art & Bunkers' },
          { id: 'heirs_ransom' as const, label: 'Ransom & Genetics' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-10 px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {tab === 'corporate_ai' && (
          <div className="space-y-3">
            {/* 1. Hostile Corporate Takeovers */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Building2 className="w-4 h-4 text-sky-700" />
                  <span>Hostile Corporate Takeovers & Proxy Wars</span>
                </div>
                <span className="text-xs font-mono-num tabular-nums text-slate-500">
                  {controlledIds.length} controlled
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Accumulate 51% voting control of public market companies ($38k/mo dividend each), strip IP/real estate, or repel raiders.
              </p>

              <select
                value={selectedTickerId}
                onChange={(e) => setSelectedTickerId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-900"
              >
                {state.marketAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.ticker} — {a.name} · {formatMoney(a.price, 2)} ({controlledIds.includes(a.id) ? '51% CONTROLLED' : 'Target'})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => runRes(hostileTakeoverOp(state, selectedTickerId, 'acquire_control', accId))}
                  className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Buy 51% Control
                </button>
                <button
                  type="button"
                  onClick={() => runRes(hostileTakeoverOp(state, selectedTickerId, 'asset_strip', accId))}
                  className="h-10 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Asset-Strip & Liquidate
                </button>
                <button
                  type="button"
                  onClick={() => runRes(hostileTakeoverOp(state, selectedTickerId, 'fend_raider', accId))}
                  className="h-10 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  Poison Pill Defense ($45k)
                </button>
              </div>
            </div>

            {/* 13. Chapter 11 Corporate Raiding & Phoenix Scams */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <TrendingDown className="w-4 h-4 text-amber-700" />
                  <span>Chapter 11 Corporate Raiding & Phoenix Scams</span>
                </div>
                <span className="text-xs font-mono-num tabular-nums text-slate-500">
                  {ch.chapter11ScamsCount ?? 0} restructurings
                </span>
              </div>
              {state.businesses.length === 0 ? (
                <div className="text-xs text-slate-500">
                  Incorporate a business under Career &rarr; Businesses to execute Chapter 11 executive bonus extractions.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedBizId || state.businesses[0]?.id || ''}
                    onChange={(e) => setSelectedBizId(e.target.value)}
                    className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-900"
                  >
                    {state.businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} · Val {formatMoney(b.valuation)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      runRes(chapter11PhoenixOp(state, selectedBizId || state.businesses[0]?.id || '', accId))
                    }
                    className="h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    File Chapter 11 & Extract Bonus
                  </button>
                </div>
              )}
            </div>

            {/* 8. AGI Singularity & Rogue AI Control */}
            <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Bot className="w-4 h-4 text-cyan-400" />
                  <span>AGI Singularity & Autonomous Core</span>
                </div>
                <span className="text-xs font-mono-num tabular-nums text-cyan-300">
                  {ch.agiOnline ? `Online · Alignment ${ch.agiAlignment ?? 72}%` : 'Offline'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Train a frontier autonomous AGI cluster ($1.8M) generating +$145,000/mo passive yield. Keep Alignment above 20% or it leaks files.
              </p>
              {!ch.agiOnline ? (
                <button
                  type="button"
                  onClick={() => runRes(agiSingularityOp(state, 'train_agi', accId))}
                  className="h-10 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Train Frontier AGI Core ($1,800,000)
                </button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => runRes(agiSingularityOp(state, 'unleash_trading', accId))}
                    className="h-10 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Run AGI Hyper-Trading (-18% Align)
                  </button>
                  <button
                    type="button"
                    onClick={() => runRes(agiSingularityOp(state, 'align_patch', accId))}
                    className="h-10 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                  >
                    Safety Alignment Patch ($85k · +25%)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'cyber_politics' && (
          <div className="space-y-3">
            {/* 2. Zero-Day Cyber Lab */}
            <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <span>Zero-Day Cyber Lab & Dark-Web Hacks</span>
                </div>
                <span className="text-xs font-mono-num tabular-nums text-emerald-300">
                  {ch.zeroDayExploitsReady ?? 0} exploits armed · Loot {formatMoney(ch.darkWebHackLoot ?? 0)}
                </span>
              </div>
              <select
                value={selectedTickerId}
                onChange={(e) => setSelectedTickerId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-700 bg-slate-950 text-white text-xs"
              >
                {state.marketAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.ticker} — {a.name} ({formatMoney(a.price, 2)})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => runRes(cyberLabOp(state, 'build_zeroday', selectedTickerId, accId))}
                  className="h-10 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Compile Zero-Day ($18k)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(cyberLabOp(state, 'breach_corp', selectedTickerId, accId))}
                  className="h-10 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Breach Target (-28% Stock)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(cyberLabOp(state, 'drain_darknet', selectedTickerId, accId))}
                  className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Drain Darknet Mixers (25+ Tech)
                </button>
              </div>
            </div>

            {/* 4. Black-Ops Politics & Senate Impeachment */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Gavel className="w-4 h-4 text-indigo-700" />
                  <span>Black-Ops Politics & Senate Hearings</span>
                </div>
                <span className="text-xs font-mono-num tabular-nums text-indigo-700">
                  PAC Influence: {ch.pacInfluence ?? 0}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runRes(blackOpsPoliticsOp(state, 'fund_pac', undefined, accId))}
                  className="h-10 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Fund Super PAC ($80k · +25 Inf)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(blackOpsPoliticsOp(state, 'leak_tape', undefined, accId))}
                  className="h-10 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Leak Hot-Mic Tape ($45k)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(blackOpsPoliticsOp(state, 'tax_loophole', undefined, accId))}
                  className="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Pass Tax Loophole (25 Inf · -6% Tax)
                </button>
                {!imp && (
                  <button
                    type="button"
                    onClick={() => runRes(blackOpsPoliticsOp(state, 'start_impeachment', undefined, accId))}
                    className="h-10 px-3.5 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                  >
                    Face Senate Hearing
                  </button>
                )}
              </div>

              {imp && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{imp.charge} (Round {imp.round}/3)</span>
                    <span className="font-mono-num tabular-nums text-indigo-700">Senate Favor {imp.senateFavor}%</span>
                  </div>
                  <div className="space-y-1 text-slate-700">
                    {imp.log.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                  {!imp.finished ? (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => runRes(blackOpsPoliticsOp(state, 'step_impeachment', 'deflect', accId))}
                        className="h-10 px-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                      >
                        Filibuster (+14)
                      </button>
                      <button
                        type="button"
                        onClick={() => runRes(blackOpsPoliticsOp(state, 'step_impeachment', 'bribe_senator', accId))}
                        className="h-10 px-2 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                      >
                        PAC Bribe ($60k)
                      </button>
                      <button
                        type="button"
                        onClick={() => runRes(blackOpsPoliticsOp(state, 'step_impeachment', 'counter_leak', accId))}
                        className="h-10 px-2 rounded-xl bg-rose-600 text-white font-semibold cursor-pointer"
                      >
                        Counter-Leak
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => runRes(blackOpsPoliticsOp(state, 'clear_impeachment'))}
                      className="h-10 px-4 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                    >
                      Close Docket
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 9. Tabloid Wars */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <Camera className="w-4 h-4 text-rose-600" />
                <span>Tabloid Wars, Staged Romances & Hush-Money NDAs</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => runRes(tabloidWarOp(state, 'paparazzi_ambush', accId))}
                  className="h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Paparazzi Ambush ($14k)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(tabloidWarOp(state, 'staged_romance', accId))}
                  className="h-10 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  PR Showmance ($22k · +55k Subs)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(tabloidWarOp(state, 'nda_hush', accId))}
                  className="h-10 px-3 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  Tabloid NDA (-18% Heat · $35k)
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'conclave_nation' && (
          <div className="space-y-3">
            {/* 6. Global Secret Conclave */}
            <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Eye className="w-4 h-4 text-amber-400" />
                  <span>Global Secret Conclave (Puppet-Master)</span>
                </div>
                <span className="text-xs font-mono-num text-amber-300">
                  Rank: {CONCLAVE_RANKS[ch.conclaveRank ?? 0]}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Rise to Archon or Grand Architect to vote global markets into synthetic Booms, Recessions, or Rate Cuts.
              </p>
              <div className="flex flex-wrap gap-2">
                {(ch.conclaveRank ?? 0) < 3 && (
                  <button
                    type="button"
                    onClick={() => runRes(secretConclaveOp(state, 'promote', accId))}
                    className="h-10 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Ascend Rank ({formatMoney(((ch.conclaveRank ?? 0) + 1) * 450000)})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => runRes(secretConclaveOp(state, 'trigger_boom', accId))}
                  className="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Trigger Market Boom ($250k)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(secretConclaveOp(state, 'trigger_recession', accId))}
                  className="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Trigger Recession ($250k)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(secretConclaveOp(state, 'rate_cut', accId))}
                  className="h-10 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                >
                  Force 2% Rate Cut ($250k)
                </button>
              </div>
            </div>

            {/* 3. Micronation & Golden Passports */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Flag className="w-4 h-4 text-emerald-700" />
                  <span>Sovereign Micronation & Golden Passports</span>
                </div>
                <span className="text-xs font-mono-num text-emerald-700">
                  {ch.micronationDeclared ? ch.micronationName : ch.privateIslandOwned ? 'Island Ready' : 'Requires Island'}
                </span>
              </div>
              {!ch.micronationDeclared ? (
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={nationName}
                    onChange={(e) => setNationName(e.target.value)}
                    placeholder="Micronation Name"
                    className="flex-1 min-w-[180px] h-10 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => runRes(micronationOp(state, 'declare_nation', nationName, accId))}
                    className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Declare Sovereignty ($1.5M)
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => runRes(micronationOp(state, 'toggle_zero_tax', undefined, accId))}
                    className="h-10 px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {ch.micronationZeroTax ? '0% Tax Haven: ON' : 'Enable 0% Tax Haven'}
                  </button>
                  <button
                    type="button"
                    onClick={() => runRes(micronationOp(state, 'sell_passport', undefined, accId))}
                    className="h-10 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Sell Golden Passport (+$450k · Sold {ch.passportsSold ?? 0})
                  </button>
                </div>
              )}
            </div>

            {/* 10. Defense Contracting & Geopolitical Arms */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Crown className="w-4 h-4 text-slate-800" />
                  <span>Aerospace Defense & Shadow Arms Contracting</span>
                </div>
                <span className="text-xs font-mono-num text-slate-500">
                  {ch.armsContractsDone ?? 0} contracts fulfilled
                </span>
              </div>
              {!ch.defenseContractorLicensed ? (
                <button
                  type="button"
                  onClick={() => runRes(defenseContractOp(state, 'license', accId))}
                  className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Acquire Defense Prime Clearance ($950,000)
                </button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => runRes(defenseContractOp(state, 'pentagon_drone', accId))}
                    className="h-10 px-4 rounded-xl bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Fulfill Pentagon Drone Batch (+$420k)
                  </button>
                  <button
                    type="button"
                    onClick={() => runRes(defenseContractOp(state, 'shadow_arms', accId))}
                    className="h-10 px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Shadow Embargo Drop (+$680k Dirty Cash)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'salvage_forgery' && (
          <div className="space-y-3">
            {/* 11. Deep-Sea Shipwreck Salvage */}
            <div className="bg-sky-950 text-white rounded-2xl border border-sky-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Anchor className="w-4 h-4 text-cyan-300" />
                  <span>Deep-Sea Shipwreck Salvage Expeditions</span>
                </div>
                <span className="text-xs font-mono-num text-cyan-200">
                  Recovered {formatMoney(ch.salvageTotalHaul ?? 0)}
                </span>
              </div>

              {!dive ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {SHIPWRECK_SITES.map((s) => (
                    <div key={s.id} className="rounded-xl bg-sky-900/55 border border-sky-800 p-3 flex flex-col justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-white">{s.name}</div>
                        <div className="text-sky-200 mt-0.5 font-mono-num">{s.depthMeters}m · Max {formatMoney(s.potentialMax)}</div>
                        <div className="text-sky-300/85 mt-1">{s.summary}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => runRes(deepSeaSalvageOp(state, 'start', s.id, accId))}
                        className="h-10 px-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold cursor-pointer"
                      >
                        Charter Sub ({formatMoney(s.charterCost)})
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-sky-900/70 border border-sky-700 p-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span>{dive.wreckName} (Stage {dive.stage}/3)</span>
                    <span className="font-mono-num tabular-nums text-cyan-200">
                      Hull {dive.hullIntegrity}% · Bullion {formatMoney(dive.lootFound)}
                    </span>
                  </div>
                  <div className="space-y-1 text-sky-100">
                    {dive.log.map((l, idx) => (
                      <div key={idx}>{l}</div>
                    ))}
                  </div>
                  {!dive.finished ? (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => runRes(deepSeaSalvageOp(state, 'dive_deeper', undefined, accId))}
                        className="h-10 px-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer"
                      >
                        Cut Vault (+Gold / -Hull)
                      </button>
                      <button
                        type="button"
                        onClick={() => runRes(deepSeaSalvageOp(state, 'patch_hull', undefined, accId))}
                        className="h-10 px-2 rounded-xl bg-sky-700 text-white font-semibold cursor-pointer"
                      >
                        Weld Hull (+22%)
                      </button>
                      <button
                        type="button"
                        onClick={() => runRes(deepSeaSalvageOp(state, 'surface', undefined, accId))}
                        className="h-10 px-2 rounded-xl bg-emerald-500 text-slate-950 font-bold cursor-pointer"
                      >
                        Surface & Cash Out
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => runRes(deepSeaSalvageOp(state, 'clear'))}
                      className="h-10 px-4 rounded-xl bg-white text-slate-950 font-bold cursor-pointer"
                    >
                      Dock Vessel
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 5. Master Art Forgery & Museum Swaps */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Palette className="w-4 h-4 text-amber-700" />
                  <span>Master Art Forgery & Museum Swaps</span>
                </div>
                <span className="text-xs font-mono-num text-slate-500">{ch.artForgeriesPulled ?? 0} swaps pulled</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {ART_FORGERY_TARGETS.map((t) => (
                  <div key={t.id} className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{t.title}</div>
                      <div className="text-slate-500">{t.museum}</div>
                      <div className="font-mono-num text-emerald-700 mt-1">
                        Fence {formatMoney(t.fencePayout)} · Risk {t.riskPct}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => runRes(artForgeryOp(state, t.id, accId))}
                      className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                    >
                      Swap Fake ({formatMoney(t.replicaCost)})
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 7. Missile-Silo Doomsday Bunkers */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <ShieldAlert className="w-4 h-4 text-slate-700" />
                  <span>Missile-Silo Doomsday Bunkers</span>
                </div>
                <span className="text-xs font-mono-num text-slate-600">{ch.doomsdayBunkers ?? 0} silos owned</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runRes(doomsdayBunkerOp(state, 'build_silo', accId))}
                  className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Retrofit Cold War Silo ($680k · +$42k/mo)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(doomsdayBunkerOp(state, 'gouge_rations', accId))}
                  className="h-10 px-4 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Sell Panic Berths & Rations (+$180k)
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'heirs_ransom' && (
          <div className="space-y-3">
            {/* 15. Kidnapping & Ransom Rescue Ops */}
            <div className="bg-rose-950 text-white rounded-2xl border border-rose-900 p-4 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Siren className="w-4 h-4 text-rose-300" />
                <span>Abduction & Ransom Tactical Operations</span>
              </div>

              {!ransom ? (
                <div className="space-y-2.5 text-xs">
                  <p className="text-rose-200">
                    High net worth attracts international syndicate kidnappings targeting your circle. Test your tactical extraction response.
                  </p>
                  <button
                    type="button"
                    onClick={() => runRes(ransomCrisisOp(state, 'start', accId))}
                    className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  >
                    Handle Active Kidnapping Alert
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-rose-900/60 border border-rose-700 p-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span>Hostage: {ransom.victimName} (Stage {ransom.stage}/3)</span>
                    <span className="font-mono-num tabular-nums text-amber-300">
                      Demand {formatMoney(ransom.ransomDemand)} · Edge {ransom.tacticalEdge}%
                    </span>
                  </div>
                  <div className="space-y-1 text-rose-100">
                    {ransom.log.map((l, idx) => (
                      <div key={idx}>{l}</div>
                    ))}
                  </div>
                  {!ransom.finished ? (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => runRes(ransomCrisisOp(state, 'hire_mercs', accId))}
                        className="h-10 px-2 rounded-xl bg-white text-slate-950 font-bold cursor-pointer"
                      >
                        Merc Extraction ($65k)
                      </button>
                      <button
                        type="button"
                        onClick={() => runRes(ransomCrisisOp(state, 'bluff', accId))}
                        className="h-10 px-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer"
                      >
                        Bluff Cartel
                      </button>
                      <button
                        type="button"
                        onClick={() => runRes(ransomCrisisOp(state, 'pay_ransom', accId))}
                        className="h-10 px-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        Wire Ransom
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => runRes(ransomCrisisOp(state, 'clear'))}
                      className="h-10 px-4 rounded-xl bg-white text-slate-950 font-bold cursor-pointer"
                    >
                      Stand Down
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 12. Designer Heir Genetics */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Dna className="w-4 h-4 text-emerald-700" />
                  <span>Designer Heir Genetics & Billionaire Legacy Prep</span>
                </div>
                <span className="text-xs font-medium text-emerald-700">
                  {ch.designerHeirTuned ? 'CRISPR Optimized' : 'Standard'}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Invest in Swiss genetic optimization (+10 Smarts, +10 Looks, +8 Health, +15 Child Bond) and 24/7 Ivy League executive tutors.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runRes(designerGeneticsOp(state, 'tune_dna', accId))}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Elite CRISPR Trait Tuning ($320k)
                </button>
                <button
                  type="button"
                  onClick={() => runRes(designerGeneticsOp(state, 'ivy_tutors', accId))}
                  className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  24/7 Ivy League & Olympic Tutors ($75k)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
