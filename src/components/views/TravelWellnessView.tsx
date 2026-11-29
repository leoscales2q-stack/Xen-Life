import React, { useState } from 'react';
import {
  IMMIGRATION_FEES,
  LIFE_CHALLENGES,
  VACATION_PACKAGES,
  WELLNESS_PROCEDURES,
} from '../../data/expansionData';
import { COUNTRY_SYSTEMS } from '../../data/worldData';
import {
  bookVacation,
  emigrateToCountry,
  equipWardrobe,
  interactWithRival,
  performWellnessProcedure,
} from '../../engine/expansionEngine';
import { formatMoney } from '../../engine/simulationEngine';
import { CharacterAppearance, CountryId, GameState } from '../../types/game';
import { CheckCircle2, Globe, HeartPulse, Lock, Plane, Shirt, Swords, Trophy } from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: 'travel' | 'wellness' | 'wardrobe' | 'rivals' | 'challenges';
  lockedSection?: boolean;
}

const WARDROBE_OPTIONS: {
  id: NonNullable<CharacterAppearance['wardrobe']>;
  label: string;
  desc: string;
}[] = [
  { id: 'casual', label: 'Everyday Smart Casual', desc: 'Clean everyday collar & relaxed layering' },
  { id: 'suit', label: 'Executive Tailored Suit', desc: 'Crisp tie, lapels & executive presence (+2 Looks)' },
  { id: 'scrubs', label: 'Medical Surgical Scrubs', desc: 'Hospital V-neck scrubs & badge' },
  { id: 'robe', label: 'Judicial / Barrister Robes', desc: 'Formal white courtroom bands & robe' },
  { id: 'uniform', label: 'Service & Tactical Uniform', desc: 'Structured epaulette officer uniform' },
  { id: 'luxury', label: 'Haute Couture Atelier', desc: 'Gold-lapel luxury tailoring (+2 Looks)' },
];

export const TravelWellnessView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection = false,
}) => {
  const [tab, setTab] = useState<'travel' | 'wellness' | 'wardrobe' | 'rivals' | 'challenges'>(initialTab ?? 'travel');
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const currentCountry = state.character.country ?? 'uk';
  const addictions = state.character.addictions ?? [];
  const rivals = state.rivals ?? [];
  const completedChallenges = state.completedChallenges ?? [];

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {!lockedSection && (
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-200/90 p-1.5 overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'travel' as const, label: 'Travel & Emigrate' },
            { id: 'wellness' as const, label: 'Wellness & Rehab' },
            { id: 'wardrobe' as const, label: 'Wardrobe' },
            { id: 'rivals' as const, label: `Rivals (${rivals.length})` },
            { id: 'challenges' as const, label: `Challenges (${completedChallenges.length}/${LIFE_CHALLENGES.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-9 px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {tab === 'travel' && (
          <div className="space-y-4">
            {/* Vacations */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Plane className="w-4 h-4 text-sky-600" />
                <span>Luxury Vacations &amp; Retreats</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VACATION_PACKAGES.map((pkg) => (
                  <div key={pkg.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{pkg.tier} · {pkg.countryCode}</span>
                        <span className="font-mono-num text-emerald-700 font-semibold">
                          +{pkg.happinessBoost} Happy · +{pkg.healthBoost} HP
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{pkg.destination}</div>
                      <p className="text-xs text-slate-600 mt-1">{pkg.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-sm font-bold font-mono-num text-slate-900">{formatMoney(pkg.cost)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const res = bookVacation(state, pkg.id, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Booking failed', true);
                          onUpdate(res.state);
                          onToast(res.message || 'Vacation booked!');
                        }}
                        className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Book Trip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Emigration */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Globe className="w-4 h-4 text-emerald-600" />
                  <span>Emigrate &amp; Tax Residency</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono-num">
                  Passports: {(state.character.dualCitizenship ?? [currentCountry]).map((c) => COUNTRY_SYSTEMS[c]?.shortCode).join(' · ')}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {(Object.keys(COUNTRY_SYSTEMS) as CountryId[]).map((cid) => {
                  const sys = COUNTRY_SYSTEMS[cid];
                  const feeInfo = IMMIGRATION_FEES[cid];
                  const isCurrent = currentCountry === cid;
                  return (
                    <div
                      key={cid}
                      className={`bg-white rounded-2xl border p-3 flex flex-col justify-between gap-2 ${
                        isCurrent ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 font-mono-num">
                          <span className="font-bold text-slate-800">{sys.shortCode}</span>
                          <span>Income Tax {Math.round(sys.incomeTaxRate * 100)}%</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">{sys.name}</div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{feeInfo.perkNote}</p>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => {
                          const res = emigrateToCountry(state, cid, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Emigration denied', true);
                          onUpdate(res.state);
                          onToast(res.message || `Moved to ${sys.name}!`);
                        }}
                        className="h-10 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-emerald-50 disabled:text-emerald-800"
                      >
                        {isCurrent ? 'Current Residence' : `Emigrate (${formatMoney(feeInfo.visaFee)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'wellness' && (
          <div className="space-y-3">
            {addictions.length > 0 && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900">
                <strong>Active Compulsion / Addiction:</strong> {addictions.join(', ')}. Complete Meridian Recovery &amp; Rehab below to cure it.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WELLNESS_PROCEDURES.map((proc) => (
                <div key={proc.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-rose-600 flex items-center gap-1">
                        <HeartPulse className="w-3.5 h-3.5" /> {proc.category}
                      </span>
                      <span className="font-mono-num">
                        +{proc.healthDelta} HP · +{proc.happinessDelta} Happy · +{proc.looksDelta} Looks
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">{proc.name}</div>
                    <p className="text-xs text-slate-600 mt-1">{proc.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-sm font-bold font-mono-num text-slate-900">{formatMoney(proc.cost)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = performWellnessProcedure(state, proc.id, primaryAccId);
                        if (!res.ok) return onToast(res.error || 'Procedure failed', true);
                        onUpdate(res.state);
                        onToast(res.message || 'Procedure complete!');
                      }}
                      className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Book Session
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'wardrobe' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 text-xs text-slate-600">
              Equip outfits onto your live character portrait anytime. Tailored Suits and Couture grant +2 Appearance on change.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {WARDROBE_OPTIONS.map((opt) => {
                const active = (state.character.appearance.wardrobe ?? 'casual') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdate(equipWardrobe(state, opt.id));
                      onToast(`Equipped ${opt.label}!`);
                    }}
                    className={`min-h-[78px] rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                      active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold flex items-center gap-1.5">
                        <Shirt className="w-4 h-4" /> {opt.label}
                      </span>
                      {active && <span className="text-[10px] font-bold uppercase">Equipped</span>}
                    </div>
                    <p className={`text-xs mt-1 ${active ? 'text-slate-300' : 'text-slate-500'}`}>{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'rivals' && (
          <div className="space-y-3">
            {rivals.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                No active rivals in your sector right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {rivals.map((riv) => (
                  <div key={riv.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Swords className="w-4 h-4 text-rose-600" /> {riv.name}
                      </span>
                      <span className="font-mono-num text-slate-500">
                        Skill {riv.skillLevel} · {riv.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">{riv.title} · Hostility {riv.hostility}%</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = interactWithRival(state, riv.id, 'outperform');
                          onUpdate(res.state);
                          if (!res.ok) return onToast(res.error || 'Lost round', true);
                          onToast(res.message || 'Outperformed rival!');
                        }}
                        className="h-10 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                      >
                        Outperform
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = interactWithRival(state, riv.id, 'truce');
                          onUpdate(res.state);
                          if (res.ok && res.message) onToast(res.message);
                        }}
                        className="h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                      >
                        Call Truce
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'challenges' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Career &amp; Dynasty Challenges</span>
              </div>
              <span className="text-xs font-mono-num font-bold text-slate-600">
                {completedChallenges.length} / {LIFE_CHALLENGES.length} Completed
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {LIFE_CHALLENGES.map((ch) => {
                const done = completedChallenges.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${
                      done ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-xs font-bold text-slate-900">{ch.title}</div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{ch.description}</p>
                      <div className="text-[11px] font-semibold text-amber-700 mt-1">Reward: {ch.rewardText}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
