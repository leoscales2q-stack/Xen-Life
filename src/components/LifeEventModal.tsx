import React, { useState } from 'react';
import { formatMoney } from '../engine/simulationEngine';
import { ActiveLifeEvent, LifeEventChoice } from '../types/game';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Coins,
  HeartPulse,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';

interface Props {
  event: ActiveLifeEvent;
  onResolve: (choice: LifeEventChoice) => void;
}

const CATEGORY_META: Record<
  ActiveLifeEvent['category'],
  { headerBg: string; tagText: string; icon: React.ReactNode }
> = {
  Finance: {
    headerBg: 'bg-emerald-950 text-white',
    tagText: 'text-emerald-300',
    icon: <Coins className="w-5 h-5 text-emerald-400 shrink-0" />,
  },
  Career: {
    headerBg: 'bg-slate-900 text-white',
    tagText: 'text-sky-300',
    icon: <Briefcase className="w-5 h-5 text-sky-400 shrink-0" />,
  },
  Health: {
    headerBg: 'bg-rose-950 text-white',
    tagText: 'text-rose-300',
    icon: <HeartPulse className="w-5 h-5 text-rose-400 shrink-0" />,
  },
  Social: {
    headerBg: 'bg-indigo-950 text-white',
    tagText: 'text-indigo-300',
    icon: <Users className="w-5 h-5 text-indigo-300 shrink-0" />,
  },
  Economy: {
    headerBg: 'bg-cyan-950 text-white',
    tagText: 'text-cyan-300',
    icon: <TrendingUp className="w-5 h-5 text-cyan-300 shrink-0" />,
  },
  Life: {
    headerBg: 'bg-amber-950 text-white',
    tagText: 'text-amber-300',
    icon: <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />,
  },
};

function buildDeltaBadges(ch: LifeEventChoice): { label: string; positive: boolean }[] {
  const items: { label: string; positive: boolean }[] = [];
  if (ch.cashDelta) {
    items.push({
      label: `${ch.cashDelta > 0 ? '+' : ''}${formatMoney(ch.cashDelta)} Cash`,
      positive: ch.cashDelta > 0,
    });
  }
  if (ch.healthDelta) {
    items.push({ label: `${ch.healthDelta > 0 ? '+' : ''}${ch.healthDelta} Health`, positive: ch.healthDelta > 0 });
  }
  if (ch.happinessDelta) {
    items.push({ label: `${ch.happinessDelta > 0 ? '+' : ''}${ch.happinessDelta} Happy`, positive: ch.happinessDelta > 0 });
  }
  if (ch.intelligenceDelta) {
    items.push({ label: `${ch.intelligenceDelta > 0 ? '+' : ''}${ch.intelligenceDelta} Smarts`, positive: ch.intelligenceDelta > 0 });
  }
  if (ch.looksDelta) {
    items.push({ label: `${ch.looksDelta > 0 ? '+' : ''}${ch.looksDelta} Looks`, positive: ch.looksDelta > 0 });
  }
  if (ch.fameDelta) {
    items.push({ label: `${ch.fameDelta > 0 ? '+' : ''}${ch.fameDelta} Fame`, positive: ch.fameDelta > 0 });
  }
  if (ch.karmaDelta) {
    items.push({ label: `${ch.karmaDelta > 0 ? '+' : ''}${ch.karmaDelta} Karma`, positive: ch.karmaDelta > 0 });
  }
  if (ch.stressDelta) {
    items.push({ label: `${ch.stressDelta > 0 ? '+' : ''}${ch.stressDelta} Stress`, positive: ch.stressDelta < 0 });
  }
  if (ch.energyDelta) {
    items.push({ label: `${ch.energyDelta > 0 ? '+' : ''}${ch.energyDelta} Energy`, positive: ch.energyDelta > 0 });
  }
  if (ch.followersDelta) {
    items.push({ label: `${ch.followersDelta > 0 ? '+' : ''}${ch.followersDelta.toLocaleString()} Followers`, positive: ch.followersDelta > 0 });
  }
  if (ch.affectionDelta) {
    items.push({ label: `${ch.affectionDelta > 0 ? '+' : ''}${ch.affectionDelta}% Bond`, positive: ch.affectionDelta > 0 });
  }
  if (ch.skillBoost) {
    items.push({
      label: `+${ch.skillBoost.amount} ${ch.skillBoost.key[0].toUpperCase()}${ch.skillBoost.key.slice(1)}`,
      positive: true,
    });
  }
  return items;
}

export const LifeEventModal: React.FC<Props> = ({ event, onResolve }) => {
  const [selectedChoice, setSelectedChoice] = useState<LifeEventChoice | null>(null);
  const meta = CATEGORY_META[event.category] || CATEGORY_META.Life;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
        {/* Header */}
        <div className={`px-5 py-4 flex items-start justify-between gap-3 ${meta.headerBg}`}>
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
              {event.isUrgent ? <AlertTriangle className="w-5 h-5 text-amber-400" /> : meta.icon}
            </div>
            <div className="min-w-0">
              <div className={`text-[11px] font-bold uppercase tracking-wider ${meta.tagText}`}>
                {event.isUrgent ? `Urgent ${event.category} Decision` : `${event.category} Life Event`}
                {event.subContext ? ` · ${event.subContext}` : ''}
              </div>
              <h2 className="text-lg font-bold text-white mt-0.5 leading-snug">{event.title}</h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {!selectedChoice ? (
            <>
              <p className="text-sm text-slate-700 leading-relaxed">{event.prompt}</p>
              <div className="space-y-2.5">
                {event.choices.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChoice(ch)}
                    className="w-full text-left p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {idx + 1}. {ch.label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 group-hover:text-slate-900 shrink-0">
                        Choose →
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 font-mono-num mt-1">{ch.description}</div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Outcome: {selectedChoice.label}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{selectedChoice.outcomeText}</p>
                {(() => {
                  const badges = buildDeltaBadges(selectedChoice);
                  if (badges.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {badges.map((b) => (
                        <span
                          key={b.label}
                          className={`px-2 py-1 rounded-md text-[11px] font-mono-num font-bold ${
                            b.positive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => onResolve(selectedChoice)}
                className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
