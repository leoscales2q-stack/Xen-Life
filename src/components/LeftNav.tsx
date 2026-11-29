import React from 'react';
import { getChaos } from '../engine/chaosEngine';
import { formatMoney } from '../engine/simulationEngine';
import { GameState } from '../types/game';
import {
  Briefcase,
  Compass,
  HeartHandshake,
  Landmark,
  ScrollText,
  TrendingUp,
} from 'lucide-react';

export type DockTab = 'life' | 'occupation' | 'assets' | 'social' | 'activities';

interface Props {
  activeTab: DockTab;
  onSelect: (tab: DockTab) => void;
  state: GameState;
}

export const LeftNav: React.FC<Props> = ({ activeTab, onSelect, state }) => {
  const overdueBills = state.pendingBills.filter((b) => b.isOverdue).length;
  const sickCount = (state.character.conditions ?? []).length;
  const ch = getChaos(state);

  const items: {
    id: DockTab;
    label: string;
    shortLabel: string;
    subtitle: string;
    icon: React.ReactNode;
    alertCount?: number;
    alertUrgent?: boolean;
  }[] = [
    {
      id: 'life',
      label: 'Life Story',
      shortLabel: 'Life',
      subtitle: 'Feed & Vitals',
      icon: <ScrollText className="w-5 h-5" />,
    },
    {
      id: 'occupation',
      label: 'Occupation',
      shortLabel: 'Work',
      subtitle: 'Jobs, School & Biz',
      icon: <Briefcase className="w-5 h-5" />,
    },
    {
      id: 'assets',
      label: 'Assets & Wealth',
      shortLabel: 'Assets',
      subtitle: 'Banks, Markets & Ops',
      icon: <Landmark className="w-5 h-5" />,
      alertCount: state.pendingBills.length,
      alertUrgent: overdueBills > 0,
    },
    {
      id: 'social',
      label: 'Relationships',
      shortLabel: 'Social',
      subtitle: 'Family, Love & Court',
      icon: <HeartHandshake className="w-5 h-5" />,
    },
    {
      id: 'activities',
      label: 'Activities Hub',
      shortLabel: 'Acts',
      subtitle: 'Empire, Crime & Life',
      icon: <Compass className="w-5 h-5" />,
      alertCount: sickCount,
      alertUrgent: sickCount > 0,
    },
  ];

  const { economy, character } = state;

  return (
    <nav className="order-last md:order-first w-full md:w-60 bg-[#0D1526] text-slate-300 border-t md:border-t-0 md:border-r border-slate-800/90 px-1.5 py-1.5 md:p-3.5 grid grid-cols-5 md:flex md:flex-col md:justify-between gap-1 shrink-0">
      <div className="contents md:block md:space-y-1.5">
        <div className="hidden md:flex items-center justify-between px-2.5 pb-2 border-b border-slate-800/80 mb-2">
          <span className="font-display font-extrabold text-sm text-white tracking-tight">
            Meridian Life
          </span>
          <span className="text-[11px] font-mono-num text-slate-400">
            Gen {state.dynastyHistory?.length ? state.dynastyHistory.length + 1 : 1}
          </span>
        </div>

        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative min-h-[48px] md:min-h-[48px] px-1 md:px-3 py-1.5 rounded-xl flex flex-col md:flex-row items-center justify-center md:justify-between gap-0.5 md:gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <div className="flex flex-col md:flex-row items-center gap-0.5 md:gap-2.5 min-w-0 text-left">
                <span className="shrink-0">{item.icon}</span>
                <span className="text-[10px] md:hidden font-semibold leading-none whitespace-nowrap">
                  {item.shortLabel}
                </span>
                <div className="hidden md:block min-w-0">
                  <div className="text-xs font-bold leading-tight truncate">{item.label}</div>
                  <div className={`text-[10px] truncate ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                    {item.subtitle}
                  </div>
                </div>
              </div>
              {item.alertCount !== undefined && item.alertCount > 0 && (
                <span
                  className={`md:static absolute top-1 right-1.5 text-[9px] md:text-[10px] font-bold font-mono-num px-1.5 py-0.5 rounded-md ${
                    item.alertUrgent
                      ? 'bg-rose-500 text-white'
                      : active
                      ? 'bg-emerald-800 text-white'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {item.alertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop Live World & Status Summary Footer */}
      <div className="hidden md:block rounded-2xl bg-slate-900/90 border border-slate-800 p-3 space-y-2 text-[11px]">
        <div className="flex items-center justify-between text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Macro Cycle</span>
          </span>
          <span className="font-semibold text-white">{economy.cycle}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80 font-mono-num">
          <div>
            <div className="text-[10px] text-slate-400">Rate / Tax</div>
            <div className="text-slate-200 font-semibold">
              {(economy.baseInterestRate * 100).toFixed(1)}% · {Math.round(economy.incomeTaxRateEffective * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Heat / Dirty</div>
            <div className={`font-semibold ${(character.notoriety ?? 0) > 40 ? 'text-rose-400' : 'text-slate-200'}`}>
              {character.notoriety ?? 0}% · {formatMoney(ch.dirtyCash)}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
