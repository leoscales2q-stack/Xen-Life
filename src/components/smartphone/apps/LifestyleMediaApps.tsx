import React, { useEffect, useState } from 'react';
import { COUNTRY_SYSTEMS, SHOP_ITEMS, SMARTPHONES } from '../../../data/worldData';
import { runSwiftRideDriverShift } from '../../../engine/expansionEngine';
import {
  buyShopItem,
  buySmartphone,
  chargePaymentSource,
  creditAccount,
  formatMoney,
  performLifeActivity,
  treatHealthCondition,
} from '../../../engine/simulationEngine';
import { startAmbientStation, stopAmbientStation } from '../../../utils/sound';
import { PhoneAppProps } from '../phoneTypes';
import {
  Activity,
  Car,
  Droplets,
  Flame,
  HeartPulse,
  Pause,
  Play,
  Search,
  ShoppingBag,
  SkipBack,
  SkipForward,
  Stethoscope,
  Utensils,
} from 'lucide-react';

export const SwiftRidePhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, cardSurface }) => {
  const [tab, setTab] = useState<'ride' | 'drive' | 'eats'>('ride');
  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];

  const meals = [
    { id: 'meal_coffee', name: 'Artisan Espresso & Croissant', price: 11, energy: 16, happy: 4 },
    { id: 'meal_ramen', name: 'Midnight Tonkotsu Ramen', price: 19, energy: 14, happy: 6 },
    { id: 'meal_salad', name: 'Protein Salmon Bowl', price: 22, energy: 18, happy: 5 },
    { id: 'meal_steak', name: 'Prime Bistro Dinner Box', price: 42, energy: 24, happy: 10 },
  ];

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
        {(['ride', 'drive', 'eats'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 h-8 rounded-lg font-semibold capitalize cursor-pointer ${
              tab === t ? 'bg-orange-600 text-white' : ''
            }`}
          >
            {t === 'drive' ? 'Driver Mode' : t === 'eats' ? 'SwiftEats' : 'Book Ride'}
          </button>
        ))}
      </div>

      {tab === 'ride' && (
        <div className="space-y-2">
          <div className={`rounded-2xl border p-3.5 space-y-2 ${cardSurface}`}>
            <div className="font-bold flex items-center gap-1.5">
              <Car className="w-4 h-4 text-orange-500" />
              <span>City Dispatch</span>
            </div>
            <p className="opacity-70">Skip transit delays and arrive refreshed across town.</p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!primaryAcc) return;
                  const res = chargePaymentSource(state, 18, primaryAcc.id, 'Shopping', 'SwiftRide Standard Cab');
                  if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                  onUpdate({
                    ...res.state,
                    character: {
                      ...res.state.character,
                      happiness: Math.min(100, res.state.character.happiness + 4),
                    },
                  });
                  onToast('SwiftRide arrived ($18 · +4 Happy)!');
                }}
                className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>Standard Sedan</span>
                <span className="font-mono-num">$18</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!primaryAcc) return;
                  const res = chargePaymentSource(state, 48, primaryAcc.id, 'Shopping', 'SwiftRide Black Executive');
                  if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                  onUpdate({
                    ...res.state,
                    character: {
                      ...res.state.character,
                      happiness: Math.min(100, res.state.character.happiness + 9),
                      energy: Math.min(100, res.state.character.energy + 6),
                    },
                  });
                  onToast('Executive Black Car arrived ($48 · +9 Happy)!');
                }}
                className="h-10 px-3 rounded-xl bg-orange-600 text-white font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>Executive Black Chauffeur</span>
                <span className="font-mono-num">$48</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'drive' && (
        <div className={`rounded-2xl border p-3.5 space-y-2.5 ${cardSurface}`}>
          <div className="font-bold">SwiftRide Partner Earnings</div>
          {state.ownedVehicles.length > 0 ? (
            <div className="space-y-1">
              <div className="text-[11px] opacity-75">
                Active Vehicle: <strong>{state.ownedVehicles[0].model}</strong>
              </div>
              <div className="text-[11px] opacity-65 font-mono-num">
                Prestige {state.ownedVehicles[0].prestige ?? 3}/10 · Condition {Math.round(state.ownedVehicles[0].condition)}%
              </div>
            </div>
          ) : (
            <div className="text-[11px] opacity-75">
              No car owned — you can still run foot/bike courier deliveries, or buy a car for VIP payouts!
            </div>
          )}
          <button
            type="button"
            disabled={state.character.energy < 15}
            onClick={() => {
              if (state.ownedVehicles.length > 0) {
                const res = runSwiftRideDriverShift(state);
                if (!res.ok) return onToast(res.error || 'Cannot drive right now', true);
                onUpdate(res.state);
                onToast(res.message || 'Driver shift complete!');
              } else {
                const pay = Math.round(35 + Math.random() * 45);
                const next = creditAccount(state, pay, null, 'Salary', 'SwiftRide courier delivery gig');
                onUpdate({
                  ...next,
                  character: { ...next.character, energy: Math.max(0, next.character.energy - 14) },
                });
                onToast(`Delivered order on foot (+${formatMoney(pay)})!`);
              }
            }}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-40"
          >
            {state.ownedVehicles.length > 0 ? 'Run VIP Driver Shift (-16 Energy)' : 'Run Courier Delivery (+$35–$80)'}
          </button>
        </div>
      )}

      {tab === 'eats' && (
        <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
          <div className="font-bold flex items-center gap-1.5">
            <Utensils className="w-4 h-4 text-rose-500" />
            <span>SwiftEats Menu</span>
          </div>
          {meals.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-500/15 last:border-0">
              <div className="min-w-0">
                <div className="font-semibold truncate">{m.name}</div>
                <div className="opacity-65 text-[11px]">+{m.energy} Energy · +{m.happy} Happy</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!primaryAcc) return;
                  const res = chargePaymentSource(state, m.price, primaryAcc.id, 'Shopping', `SwiftEats: ${m.name}`);
                  if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                  onUpdate({
                    ...res.state,
                    character: {
                      ...res.state.character,
                      energy: Math.min(100, res.state.character.energy + m.energy),
                      happiness: Math.min(100, res.state.character.happiness + m.happy),
                    },
                  });
                  onToast(`Delivered ${m.name}!`);
                }}
                className="h-9 px-3 rounded-lg bg-orange-600 text-white font-mono-num font-semibold shrink-0 cursor-pointer"
              >
                ${m.price}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const FitPulsePhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, cardSurface }) => {
  const conditions = state.character.conditions ?? [];
  const hasHealthIns = state.utilities.subscriptions.healthInsurance;
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const steps = Math.round(3400 + state.character.skills.fitness * 95);

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-3.5 flex items-center justify-between">
        <div>
          <div className="text-[11px] text-emerald-100">Daily Steps &amp; Conditioning</div>
          <div className="text-2xl font-bold font-mono-num tabular-nums">{steps.toLocaleString()}</div>
          <div className="text-[11px] text-emerald-100 font-mono-num">
            Health {state.character.health}% · Energy {state.character.energy}% · Fit {state.character.skills.fitness}
          </div>
        </div>
        <Activity className="w-9 h-9 text-emerald-200 shrink-0" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            onUpdate(performLifeActivity(state, 'gym'));
            onToast('Logged FitPulse workout (+4 Health, +4 Fitness)!');
          }}
          className="h-10 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
        >
          Workout Session
        </button>
        <button
          type="button"
          onClick={() => {
            onUpdate(performLifeActivity(state, 'relax'));
            onToast('Guided recovery & breathwork (+35% Energy)!');
          }}
          className={`h-10 rounded-xl border font-semibold flex items-center justify-center gap-1 cursor-pointer ${cardSurface}`}
        >
          <Droplets className="w-3.5 h-3.5 text-sky-500" /> Recovery
        </button>
      </div>

      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="font-bold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4 text-rose-500" />
            <span>Telehealth Clinic</span>
          </span>
          <span className="text-[10px] opacity-70">{hasHealthIns ? 'Insured (75% off)' : 'Standard fee'}</span>
        </div>

        {conditions.length === 0 ? (
          <div className="opacity-70 flex items-center gap-1.5">
            <HeartPulse className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>All vitals clear — no active medical conditions.</span>
          </div>
        ) : (
          conditions.map((cond) => {
            const cost = Math.max(20, Math.round(cond.treatmentCost * (hasHealthIns ? 0.25 : 1)));
            return (
              <div key={cond.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-500/15 last:border-0">
                <div className="min-w-0">
                  <div className="font-bold text-rose-500 truncate">{cond.name} ({cond.severity})</div>
                  <div className="text-[10px] opacity-65 truncate">{cond.description}</div>
                </div>
                <button
                  type="button"
                  disabled={!state.character.isAlive || cond.treatedThisMonth}
                  onClick={() => {
                    const res = treatHealthCondition(state, cond.id, primaryAccId);
                    if (!res.ok) return onToast(res.error || 'Treatment failed', true);
                    onUpdate(res.state);
                    onToast(res.cured ? `Cured ${cond.name}!` : `Treated ${cond.name}!`);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-slate-900 text-white font-mono-num font-semibold shrink-0 cursor-pointer disabled:opacity-40"
                >
                  {cond.treatedThisMonth ? 'Treated' : `Treat ${formatMoney(cost)}`}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const MusicPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, cardSurface }) => {
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [stationIdx, setStationIdx] = useState(0);
  const [moodUsed, setMoodUsed] = useState(false);

  const stations = [
    { name: 'Meridian Lo-Fi Beats', artist: 'City Chill Radio', bpm: '84 BPM', genre: 'Lo-Fi', eq: [38, 64, 52, 78, 44, 62] },
    { name: 'Midnight Synthwave', artist: 'Neon Drive FM', bpm: '112 BPM', genre: 'Synth', eq: [70, 54, 88, 60, 82, 48] },
    { name: 'Apex Gym Phonk', artist: 'Workout Pulse', bpm: '138 BPM', genre: 'Gym', eq: [92, 76, 95, 84, 72, 88] },
    { name: 'Classical Symphony', artist: 'Royal Philharmonic', bpm: '72 BPM', genre: 'Orchestra', eq: [45, 58, 72, 66, 52, 40] },
  ];
  const releases = state.specialCareer?.id === 'music' ? state.specialCareer.releases : [];
  const current = stations[(stationIdx + stations.length) % stations.length];

  useEffect(() => {
    if (musicPlaying) {
      startAmbientStation(stationIdx);
    } else {
      stopAmbientStation();
    }
    return () => {
      stopAmbientStation();
    };
  }, [musicPlaying, stationIdx]);

  const applyListeningMood = (kind: 'focus' | 'gym' | 'chill') => {
    if (moodUsed) return;
    if (kind !== 'chill' && state.character.energy < 6) {
      onToast('Need at least 6% Energy for intense focus/training audio.', true);
      return;
    }
    setMoodUsed(true);
    setMusicPlaying(true);
    if (kind === 'focus') {
      onUpdate({
        ...state,
        character: {
          ...state.character,
          energy: Math.max(0, state.character.energy - 6),
          intelligence: Math.min(100, state.character.intelligence + 2),
        },
      });
      onToast('Deep Focus audio session complete (+2 Intel, -6 Energy)!');
    } else if (kind === 'gym') {
      onUpdate({
        ...state,
        character: {
          ...state.character,
          energy: Math.max(0, state.character.energy - 6),
          skills: { ...state.character.skills, fitness: Math.min(100, state.character.skills.fitness + 2) },
        },
      });
      onToast('Gym Hype set complete (+2 Fitness, -6 Energy)!');
    } else {
      onUpdate({
        ...state,
        character: {
          ...state.character,
          happiness: Math.min(100, state.character.happiness + 4),
        },
      });
      onToast('Chill Unwind session complete (+4 Happiness)!');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-gradient-to-br from-rose-600 to-indigo-700 text-white p-4 space-y-3">
        <div className="flex items-center justify-between text-[10px] opacity-85">
          <span>VibeStream Hi-Fi · {current.genre}</span>
          <span className="font-mono-num tabular-nums">{current.bpm}</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-base font-bold truncate">{current.name}</div>
            <div className="text-xs opacity-80">{current.artist}</div>
          </div>
          <div className="flex items-end gap-1 h-7 shrink-0" aria-hidden="true">
            {current.eq.map((bar, i) => (
              <div
                key={i}
                className="w-1.5 rounded-sm bg-white/90 transition-all duration-200"
                style={{ height: musicPlaying ? `${Math.max(25, bar)}%` : '22%', opacity: musicPlaying ? 0.95 : 0.45 }}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStationIdx((s) => (s - 1 + stations.length) % stations.length)}
            className="h-9 w-9 rounded-xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMusicPlaying((p) => !p)}
            className="flex-1 h-9 px-3 rounded-xl bg-white text-slate-900 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{musicPlaying ? 'Playing Audio' : 'Listen Live'}</span>
          </button>
          <button
            type="button"
            onClick={() => setStationIdx((s) => (s + 1) % stations.length)}
            className="h-9 w-9 rounded-xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <span className="font-bold">Listening Mood Boost</span>
          <span className="text-[10px] opacity-65 font-mono-num">{moodUsed ? 'Session Claimed' : '1x / open'}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={moodUsed || state.character.energy < 6}
            onClick={() => applyListeningMood('focus')}
            className="h-11 px-1.5 rounded-xl bg-indigo-600 text-white font-semibold text-[11px] leading-tight cursor-pointer disabled:opacity-40"
          >
            Deep Focus
            <div className="text-[10px] font-mono-num opacity-85">+2 Smarts</div>
          </button>
          <button
            type="button"
            disabled={moodUsed || state.character.energy < 6}
            onClick={() => applyListeningMood('gym')}
            className="h-11 px-1.5 rounded-xl bg-rose-600 text-white font-semibold text-[11px] leading-tight cursor-pointer disabled:opacity-40"
          >
            Gym Hype
            <div className="text-[10px] font-mono-num opacity-85">+2 Fit</div>
          </button>
          <button
            type="button"
            disabled={moodUsed}
            onClick={() => applyListeningMood('chill')}
            className="h-11 px-1.5 rounded-xl bg-emerald-600 text-white font-semibold text-[11px] leading-tight cursor-pointer disabled:opacity-40"
          >
            Chill Unwind
            <div className="text-[10px] font-mono-num opacity-85">+4 Happy</div>
          </button>
        </div>
      </div>

      <div className={`rounded-2xl border p-3 space-y-1.5 ${cardSurface}`}>
        <div className="font-bold">Stations</div>
        {stations.map((st, idx) => (
          <button
            key={st.name}
            type="button"
            onClick={() => {
              setStationIdx(idx);
              setMusicPlaying(true);
            }}
            className={`w-full text-left px-2.5 py-2 rounded-xl flex justify-between items-center cursor-pointer ${
              idx === stationIdx ? 'bg-rose-600/15 text-rose-500 font-bold' : 'hover:bg-slate-500/10'
            }`}
          >
            <span className="truncate">{st.name}</span>
            <span className="text-[10px] font-mono-num tabular-nums opacity-75">{st.bpm}</span>
          </button>
        ))}
      </div>

      {releases.length > 0 && (
        <div className={`rounded-2xl border p-3 space-y-1.5 ${cardSurface}`}>
          <div className="font-bold">Your Released Discography</div>
          {releases.map((r) => (
            <div key={r.id} className="flex justify-between py-1 border-b border-slate-500/15 last:border-0">
              <span className="font-semibold truncate">{r.title}</span>
              <span className="font-mono-num text-emerald-500">+{formatMoney(r.monthlyRoyalty)}/mo</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const NewsPhoneApp: React.FC<PhoneAppProps> = ({ state, cardSurface }) => {
  const [newsSection, setNewsSection] = useState<'Headlines' | 'Economy' | 'Life'>('Headlines');
  const country = COUNTRY_SYSTEMS[state.character.country ?? 'us'];
  const topMover = [...state.marketAssets].sort(
    (a, b) =>
      Math.abs((b.price - b.previousPrice) / b.previousPrice) -
      Math.abs((a.price - a.previousPrice) / a.previousPrice)
  )[0];
  const moverPct = topMover
    ? ((topMover.price - topMover.previousPrice) / topMover.previousPrice) * 100
    : 0;

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
        {(['Headlines', 'Economy', 'Life'] as const).map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setNewsSection(sec)}
            className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
              newsSection === sec ? 'bg-red-700 text-white' : ''
            }`}
          >
            {sec}
          </button>
        ))}
      </div>

      {newsSection === 'Headlines' && (
        <div className="space-y-2">
          <div className={`rounded-2xl border p-3 space-y-1.5 ${cardSurface}`}>
            <div className="font-bold text-sm">{country.name} Daily Wire</div>
            <p className="leading-relaxed">{state.economy.marketNewsHeadline}</p>
            <div className="text-[11px] opacity-70">
              Policy: {state.economy.rulingPolicy ?? 'Growth'} · Next election {state.economy.nextElectionYear ?? state.economy.year + 2}
            </div>
          </div>
          {(() => {
            const playerHeadlines = state.lifeLog
              .filter(
                (e) =>
                  e.isMajor ||
                  e.category === 'Achievement' ||
                  /escaped|elected|championship|award|ipo|probate|royal|graduated|married/i.test(e.text)
              )
              .slice(0, 3);
            if (playerHeadlines.length === 0) return null;
            return (
              <div className={`rounded-2xl border p-3 space-y-1.5 ${cardSurface}`}>
                <div className="font-bold text-sky-500">Breaking National &amp; Local Feed</div>
                {playerHeadlines.map((entry) => (
                  <div key={entry.id} className="pt-1 border-t border-slate-500/15 first:border-0 first:pt-0">
                    <div className="text-[10px] opacity-60 font-mono-num">
                      {entry.dateLabel} · {entry.category}
                    </div>
                    <div className="leading-snug mt-0.5">{entry.text}</div>
                  </div>
                ))}
              </div>
            );
          })()}
          {topMover && (
            <div className={`rounded-2xl border p-3 space-y-1 ${cardSurface}`}>
              <div className="font-bold">Top Market Mover: {topMover.ticker}</div>
              <div className={`font-mono-num font-semibold ${moverPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {formatMoney(topMover.price, 2)} ({moverPct >= 0 ? '+' : ''}
                {moverPct.toFixed(1)}% today)
              </div>
            </div>
          )}
          {(state.character.notoriety ?? 0) >= 25 && (
            <div className={`rounded-2xl border p-3 space-y-1 ${cardSurface}`}>
              <div className="font-bold flex items-center gap-1 text-rose-500">
                <Flame className="w-3.5 h-3.5" /> Police Blotter Alert
              </div>
              <p className="opacity-80">Task force tracking underworld heat ({state.character.notoriety}%).</p>
            </div>
          )}
        </div>
      )}

      {newsSection === 'Economy' && (
        <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
          <div className="font-bold text-sm">{country.name} Macro &amp; Taxes</div>
          <div className="grid grid-cols-2 gap-2 font-mono-num">
            <div>
              <div className="opacity-60 text-[10px]">Cycle</div>
              <div className="font-bold">{state.economy.cycle}</div>
            </div>
            <div>
              <div className="opacity-60 text-[10px]">Inflation</div>
              <div className="font-bold">{(state.economy.inflationRate * 100).toFixed(1)}%</div>
            </div>
            <div>
              <div className="opacity-60 text-[10px]">Income Tax</div>
              <div className="font-bold">{(state.economy.incomeTaxRateEffective * 100).toFixed(0)}%</div>
            </div>
            <div>
              <div className="opacity-60 text-[10px]">Base Rate</div>
              <div className="font-bold">{(state.economy.baseInterestRate * 100).toFixed(2)}%</div>
            </div>
          </div>
        </div>
      )}

      {newsSection === 'Life' && (
        <div className="space-y-1.5">
          {state.lifeLog.slice(0, 6).map((entry) => (
            <div key={entry.id} className={`rounded-xl border p-2.5 ${cardSurface}`}>
              <div className="text-[10px] opacity-60 font-mono-num">{entry.dateLabel} · Age {entry.age} · {entry.category}</div>
              <div className="mt-0.5 leading-snug">{entry.text}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ShopPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const [tab, setTab] = useState<'catalog' | 'phones' | 'orders'>('catalog');
  const [cat, setCat] = useState<'All' | 'Clothing' | 'Electronics' | 'Watch' | 'Furniture' | 'Luxury'>('All');
  const [query, setQuery] = useState('');
  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];

  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  const visibleItems = SHOP_ITEMS.filter((item) => {
    const okCat = cat === 'All' || item.category === cat;
    const q = query.trim().toLowerCase();
    const okQ = !q || item.name.toLowerCase().includes(q) || item.brand.toLowerCase().includes(q);
    return okCat && okQ;
  });

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${tab === 'catalog' ? 'bg-indigo-600 text-white' : ''}`}
        >
          Catalog
        </button>
        <button
          type="button"
          onClick={() => setTab('phones')}
          className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${tab === 'phones' ? 'bg-indigo-600 text-white' : ''}`}
        >
          Phones
        </button>
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${tab === 'orders' ? 'bg-indigo-600 text-white' : ''}`}
        >
          Orders ({state.phone.orders.length})
        </button>
      </div>

      {tab === 'catalog' && (
        <>
          <div className="relative">
            <Search className="w-3.5 h-3.5 opacity-50 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search watches, tech, luxury..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`w-full h-9 pl-8 pr-3 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {(['All', 'Clothing', 'Electronics', 'Watch', 'Furniture', 'Luxury'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  cat === c ? 'bg-slate-900 text-white' : 'bg-slate-500/15'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          {visibleItems.map((item) => (
            <div key={item.id} className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${cardSurface}`}>
              <div className="min-w-0">
                <div className="font-bold truncate">{item.name}</div>
                <div className="opacity-65 text-[11px] font-mono-num">
                  {item.brand} · {formatMoney(item.price)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!primaryAcc) return;
                  const res = buyShopItem(state, item, primaryAcc.id);
                  if (!res.ok) return onToast(res.error || 'Purchase failed', true);
                  onUpdate(res.state);
                  onToast(`Ordered ${item.name}!`);
                }}
                className="h-9 px-3 rounded-lg bg-indigo-600 text-white font-semibold shrink-0 cursor-pointer"
              >
                Buy
              </button>
            </div>
          ))}
        </>
      )}

      {tab === 'phones' &&
        SMARTPHONES.map((sp) => {
          const owned = state.phone.ownedPhone?.id === sp.id;
          return (
            <div key={sp.id} className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${cardSurface}`}>
              <div className="min-w-0">
                <div className="font-bold truncate">{sp.brand} {sp.model}</div>
                <div className="opacity-65 text-[11px] font-mono-num">
                  {sp.os} · {sp.storageGB}GB · {formatMoney(sp.price)}
                </div>
              </div>
              <button
                type="button"
                disabled={owned}
                onClick={() => {
                  if (!primaryAcc) return;
                  const res = buySmartphone(state, sp, primaryAcc.id, true);
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  onUpdate(res.state);
                  onToast(`Upgraded to ${sp.model}!`);
                }}
                className="h-9 px-3 rounded-lg bg-slate-900 text-white font-semibold shrink-0 cursor-pointer disabled:opacity-40"
              >
                {owned ? 'Active' : 'Upgrade'}
              </button>
            </div>
          );
        })}

      {tab === 'orders' &&
        (state.phone.orders.length === 0 ? (
          <div className={`rounded-2xl border p-5 text-center opacity-65 ${cardSurface}`}>
            <ShoppingBag className="w-7 h-7 mx-auto mb-1 opacity-50" />
            No online orders placed yet.
          </div>
        ) : (
          state.phone.orders.map((ord) => (
            <div key={ord.id} className={`rounded-xl border p-3 flex justify-between items-center gap-2 ${cardSurface}`}>
              <div className="min-w-0">
                <div className="font-bold truncate">{ord.itemName}</div>
                <div className="text-[10px] opacity-60 font-mono-num">{formatMoney(ord.price)}</div>
              </div>
              <span className="font-semibold text-sky-500 shrink-0">{ord.status}</span>
            </div>
          ))
        ))}
    </div>
  );
};
