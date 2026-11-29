import React from 'react';
import { getChaos } from '../../../engine/chaosEngine';
import { runCyberTerminalOp } from '../../../engine/megaExpansionEngine';
import { cyberLabOp } from '../../../engine/shadowOpsEngine';
import { formatMoney } from '../../../engine/simulationEngine';
import { PhoneAppProps } from '../phoneTypes';
import { Cpu, ShieldAlert, ShieldCheck, Terminal, Zap } from 'lucide-react';

export const CyberTerminalPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, cardSurface }) => {
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const rigs = state.cyberMiners ?? 0;
  const ch = getChaos(state);
  const topTech = state.marketAssets[0];

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-slate-900 text-emerald-400 border border-slate-800 p-3.5 space-y-1 font-mono-num">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Cyber Terminal</span>
          </span>
          <span>Tech {state.character.skills.tech}/100</span>
        </div>
        <div className="text-lg font-bold text-white tabular-nums">{rigs} Active Mining Rigs</div>
        <div className="text-[11px] text-emerald-300">
          Yield: +{formatMoney(rigs * 320)}/mo {state.utilities.electricityDisconnected ? '(Paused — Power Off)' : ''}
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950 text-white border border-slate-800 p-3 space-y-2">
        <div className="font-bold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Zero-Day Exploit Lab</span>
          </span>
          <span className="font-mono-num text-[11px] text-emerald-300">{ch.zeroDayExploitsReady ?? 0} armed</span>
        </div>
        <p className="text-slate-300">
          Compile zero-day exploits ($18k), breach {topTech?.ticker || 'markets'} (-28% stock drop), or siphon darknet mixers.
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              const res = cyberLabOp(state, 'build_zeroday', topTech?.id, primaryAccId);
              onUpdate(res.state);
              if (!res.ok) return onToast(res.error || 'Failed', true);
              onToast(res.message || 'Zero-Day armed!');
            }}
            className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
          >
            Compile ($18k)
          </button>
          <button
            type="button"
            onClick={() => {
              const res = cyberLabOp(state, 'breach_corp', topTech?.id, primaryAccId);
              onUpdate(res.state);
              if (!res.ok) return onToast(res.error || 'Failed', true);
              onToast(res.message || 'Breach executed!');
            }}
            className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
          >
            Breach {topTech?.ticker || 'Corp'}
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            const res = cyberLabOp(state, 'drain_darknet', topTech?.id, primaryAccId);
            onUpdate(res.state);
            if (!res.ok) return onToast(res.error || 'Failed', true);
            onToast(res.message || 'Drained darknet escrow!');
          }}
          className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
        >
          Siphon Darknet Mixers (25+ Tech)
        </button>
      </div>

      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="font-bold flex items-center gap-1.5">
          <Cpu className="w-4 h-4 text-sky-500" />
          <span>Crypto Mining Cluster</span>
        </div>
        <p className="opacity-70">Add GPU mining rigs to earn passive monthly coin payouts while grid power is active.</p>
        <button
          type="button"
          onClick={() => {
            const res = runCyberTerminalOp(state, 'buy_miner', primaryAccId);
            if (!res.ok) return onToast(res.error || 'Failed', true);
            onUpdate(res.state);
            onToast(res.message || 'Rig deployed!');
          }}
          className="w-full h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
        >
          Buy GPU Mining Rig ($1,800)
        </button>
      </div>

      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="font-bold flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Smart Contract Bug Bounty</span>
        </div>
        <p className="opacity-70">Audit DeFi protocols for vulnerabilities. Requires Tech Skill 30+.</p>
        <button
          type="button"
          onClick={() => {
            const res = runCyberTerminalOp(state, 'audit_contract', primaryAccId);
            if (!res.ok) return onToast(res.error || 'Failed', true);
            onUpdate(res.state);
            onToast(res.message || 'Audit paid!');
          }}
          className="w-full h-10 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
        >
          Run Security Audit (+$900+)
        </button>
      </div>

      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="font-bold flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-500" />
          <span>High-Risk DEX Token Launch</span>
        </div>
        <p className="opacity-70">Deploy liquidity ($2,500) for a speculative meme token—high upside or drain risk.</p>
        <button
          type="button"
          onClick={() => {
            const res = runCyberTerminalOp(state, 'launch_token', primaryAccId);
            onUpdate(res.state);
            if (!res.ok) return onToast(res.error || 'Failed', true);
            onToast(res.message || 'Token launched!');
          }}
          className="w-full h-10 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer"
        >
          Deploy Token ($2,500)
        </button>
      </div>
    </div>
  );
};
