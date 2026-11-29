import React from 'react';
import { PRISON_CRAFT_RECIPES, PRISON_GANGS } from '../../data/chaosData';
import { COUNTRY_SYSTEMS } from '../../data/worldData';
import {
  advancePrisonTunnelOrRiot,
  craftPrisonContraband,
  getChaos,
} from '../../engine/chaosEngine';
import { resurrectViaCryoOrClone } from '../../engine/empireExpansionEngine';
import {
  continueAsChild,
  performExtendedPrisonAction,
  postCitizenBail,
  startCitizenTrial,
} from '../../engine/expansionEngine';
import {
  childhoodAction,
  prisonGangOrEscape,
  resolveProbateDispute,
  toddlerAction,
} from '../../engine/megaExpansionEngine';
import {
  formatMoney,
  getNetWorth,
  getRemainingStudiesThisYear,
  hasPhoneInternetAccess,
  MAX_STUDIES_PER_YEAR,
  performLifeActivity,
  performPrisonAction,
  treatHealthCondition,
} from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Calendar,
  Dumbbell,
  FastForward,
  GraduationCap,
  HeartPulse,
  History,
  Moon,
  Plus,
  Scissors,
  ShieldAlert,
  Sparkles,
  StepForward,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onAdvance: (step: 'day' | 'month' | 'year') => void;
  onToast: (msg: string, isError?: boolean) => void;
  onOpenLifeLogs?: () => void;
  onJumpToOccupation?: (target: 'career' | 'education') => void;
}

export const LifeView: React.FC<Props> = ({
  state,
  onUpdate,
  onAdvance,
  onToast,
  onOpenLifeLogs,
  onJumpToOccupation,
}) => {
  const { character, lifeLog, utilities, job, specialCareer } = state;
  const netStatus = hasPhoneInternetAccess(state);
  const countryCode = COUNTRY_SYSTEMS[character.country ?? 'uk']?.shortCode ?? 'UK';
  const conditions = character.conditions ?? [];
  const hasHealthIns = utilities.subscriptions.healthInsurance;
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const prisonMonths = character.prisonMonthsLeft ?? 0;
  const studiesLeft = getRemainingStudiesThisYear(state);

  const roleSummary = specialCareer
    ? specialCareer.rankTitle
    : job
    ? job.title
    : character.enrolledDegree
    ? `${character.enrolledDegree} Student`
    : character.isRetired
    ? 'Retired'
    : character.lifeStage;

  const statBars = [
    { label: 'Health', val: character.health, color: 'bg-rose-500' },
    { label: 'Happy', val: character.happiness, color: 'bg-amber-500' },
    { label: 'Smarts', val: character.intelligence, color: 'bg-sky-500' },
    { label: 'Looks', val: character.looks, color: 'bg-emerald-500' },
  ];

  return (
    <div className="h-full flex flex-col md:grid md:grid-cols-12 gap-3 overflow-hidden">
      {/* Main Story Feed Column */}
      <div className="flex-1 md:col-span-7 flex flex-col studio-card rounded-2xl overflow-hidden min-h-0">
        {/* Compact Context Bar */}
        <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
          <div className="truncate font-medium text-slate-700">
            <span>{countryCode}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{roleSummary}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="font-mono-num">Energy {character.energy}%</span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 font-medium">
            {onOpenLifeLogs && (
              <button
                type="button"
                onClick={onOpenLifeLogs}
                className="h-7 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <History className="w-3 h-3 text-emerald-700" />
                <span>Life Logs</span>
              </button>
            )}
            <span className={`flex items-center gap-1 ${utilities.electricityDisconnected ? 'text-rose-600' : 'text-emerald-700'}`}>
              <Zap className="w-3 h-3" />
              <span className="hidden sm:inline">{utilities.electricityDisconnected ? 'No Power' : 'Power'}</span>
            </span>
            <span className={`flex items-center gap-1 ${netStatus.online ? 'text-sky-700' : 'text-rose-600'}`}>
              {netStatus.online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span className="hidden sm:inline">{netStatus.online ? netStatus.via : 'Offline'}</span>
            </span>
          </div>
        </div>

        {/* Scrollable Story Feed + Urgent Cards */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3">
          {!character.isAlive && (
            <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-3 border border-slate-800">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono-num text-slate-400">
                    In Memoriam · Age {character.age}
                  </div>
                  <h2 className="text-base font-bold mt-0.5">
                    {character.firstName} {character.lastName}
                  </h2>
                </div>
                {character.endOfLifeRibbon && (
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${character.endOfLifeRibbon.colorClass}`}>
                    {character.endOfLifeRibbon.title}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Passed away at age {character.age} ({character.causeOfDeath}).
                {character.endOfLifeRibbon ? ` ${character.endOfLifeRibbon.subtitle}` : ''}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">Career Apex</div>
                  <div className="font-semibold text-white truncate">
                    {specialCareer?.rankTitle || job?.title || (character.isRetired ? 'Retiree' : 'Private Citizen')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Final Net Worth</div>
                  <div className="font-mono-num font-bold text-emerald-400">
                    {formatMoney(getNetWorth(state))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Lifetime Taxes</div>
                  <div className="font-mono-num font-semibold text-slate-200">
                    {formatMoney(state.economy.totalTaxesPaidLifetime)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Legacy &amp; Record</div>
                  <div className="font-mono-num font-semibold text-slate-200 truncate">
                    {state.ownedProperties.length} homes · {state.relationships.filter((r) => r.role === 'Child').length} kids · {state.criminalRecord?.offensesCount ?? 0} offenses
                  </div>
                </div>
              </div>
              {(() => {
                const livingKids = state.relationships.filter((r) => r.role === 'Child' && r.alive);
                const ch = getChaos(state);
                if (livingKids.length === 0 && !ch.cryoVaultPurchased && !ch.cloneHeirName) return null;
                return (
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                    {livingKids.map((kid) => (
                      <button
                        key={kid.id}
                        type="button"
                        onClick={() => {
                          const res = continueAsChild(state, kid.id);
                          if (!res.ok) return onToast(res.error || 'Cannot continue', true);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Continue Life as {kid.name} (Age {Math.max(18, kid.age)})
                      </button>
                    ))}
                    {ch.cryoVaultPurchased && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = resurrectViaCryoOrClone(state, 'cryo');
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Thaw from Cryo-Vault (+35 Yrs, Age 28)
                      </button>
                    )}
                    {ch.cloneHeirName && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = resurrectViaCryoOrClone(state, 'clone');
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Awaken Secret Clone ({ch.cloneHeirName})
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {prisonMonths > 0 && character.isAlive && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-rose-900">
                    Incarcerated · <span className="font-mono-num">{prisonMonths}</span> months left
                  </div>
                  <p className="text-xs text-rose-700 mt-0.5">
                    Hire counsel to fight the conviction in live court, post bail, or work inside.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = startCitizenTrial(state, 'public', primaryAccId);
                    if (!res.ok) return onToast(res.error || 'Trial unavailable', true);
                    onUpdate(res.state);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Fight in Court (Public $0)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = startCitizenTrial(state, 'private', primaryAccId);
                    if (!res.ok) return onToast(res.error || 'Need $3,500', true);
                    onUpdate(res.state);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Private Counsel ($3.5k)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = startCitizenTrial(state, 'elite', primaryAccId);
                    if (!res.ok) return onToast(res.error || 'Need $12,000', true);
                    onUpdate(res.state);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Elite Firm ($12k)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = postCitizenBail(state, primaryAccId);
                    if (!res.ok) return onToast(res.error || 'Bail failed', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Bail ({formatMoney(Math.max(1200, prisonMonths * 450))})
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-rose-200/70">
                <button
                  type="button"
                  onClick={() => {
                    const res = performPrisonAction(state, 'behavior', primaryAccId);
                    if (!res.ok) return onToast(res.error || 'Action unavailable', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 text-xs font-semibold cursor-pointer"
                >
                  Good Behavior (-1m)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = performExtendedPrisonAction(state, 'prison_job');
                    if (!res.ok) return onToast(res.error || 'Unavailable', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 text-xs font-semibold cursor-pointer"
                >
                  Prison Job (+$95)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = performExtendedPrisonAction(state, 'yard_workout');
                    if (!res.ok) return onToast(res.error || 'Unavailable', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 text-xs font-semibold cursor-pointer"
                >
                  Yard Workout
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = performExtendedPrisonAction(state, 'library_study');
                    if (!res.ok) return onToast(res.error || 'Unavailable', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 text-xs font-semibold cursor-pointer"
                >
                  Library Study
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = performExtendedPrisonAction(state, 'parole_hearing');
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Parole deferred', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Parole Hearing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = performPrisonAction(state, 'escape', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Escape foiled!', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Escape
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-rose-200/70">
                <button
                  type="button"
                  onClick={() => {
                    const res = prisonGangOrEscape(state, 'join_gang', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Action failed', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 text-xs font-semibold cursor-pointer"
                >
                  Yard Syndicate (+5 Fit)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = prisonGangOrEscape(state, 'hustle_commissary', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Action failed', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-900 text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Commissary Hustle (+$420)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = prisonGangOrEscape(state, 'bribe_guard', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Need $3,000', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Bribe Guard ($3k · -6m)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = prisonGangOrEscape(state, 'attempt_escape', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Escape failed', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Break Out (Fugitive Risk)
                </button>
              </div>

              {/* Interactive Contraband Crafting, Gangs & Tunnel Breakout */}
              {(() => {
                const ch = getChaos(state);
                return (
                  <div className="pt-2 border-t border-rose-200 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-rose-950">
                        Cell Tunnel &amp; Contraband ({ch.prisonTunnelProgress}% Dug)
                      </span>
                      <span className="font-mono-num text-rose-800">
                        Gang: {ch.prisonGang ?? 'Unaffiliated'} · Items {ch.prisonCraftedItems.length}/3
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-rose-200 overflow-hidden">
                      <div
                        className="h-full bg-rose-700 transition-all"
                        style={{ width: `${ch.prisonTunnelProgress}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRISON_CRAFT_RECIPES.map((rec) => {
                        const owned = ch.prisonCraftedItems.includes(rec.id);
                        return (
                          <button
                            key={rec.id}
                            type="button"
                            disabled={owned}
                            onClick={() => {
                              const res = craftPrisonContraband(state, rec.id);
                              onUpdate(res.state);
                              if (!res.ok) return onToast(res.error || 'Caught!', true);
                              if (res.message) onToast(res.message);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-white border border-rose-300 text-rose-950 font-semibold cursor-pointer disabled:bg-emerald-100 disabled:text-emerald-900"
                          >
                            {owned ? `✓ ${rec.name}` : `Craft ${rec.name}`}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRISON_GANGS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          title={g.perk}
                          onClick={() => {
                            const res = advancePrisonTunnelOrRiot(state, 'dig_tunnel', g.id);
                            onUpdate(res.state);
                            if (res.message) onToast(res.message);
                          }}
                          className={`h-8 px-2.5 rounded-lg font-semibold cursor-pointer ${
                            ch.prisonGang === g.id
                              ? 'bg-slate-900 text-white'
                              : 'bg-rose-100 text-rose-900 hover:bg-rose-200'
                          }`}
                        >
                          {g.id}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = advancePrisonTunnelOrRiot(state, 'dig_tunnel');
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                      >
                        Dig Tunnel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = advancePrisonTunnelOrRiot(state, 'start_riot');
                          onUpdate(res.state);
                          if (!res.ok) return onToast(res.error || 'Riot crushed!', true);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                      >
                        Start Yard Riot
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = advancePrisonTunnelOrRiot(state, 'breakout_run');
                          onUpdate(res.state);
                          if (!res.ok) return onToast(res.error || 'Spotted!', true);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        Tunnel Breakout!
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {character.isAlive && prisonMonths === 0 && character.isFugitive && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3 flex items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  <strong>Fugitive Status Active:</strong> Heat {character.notoriety ?? 0}% · Lay low or emigrate via Travel before raids escalate.
                </span>
              </div>
            </div>
          )}

          {state.pendingProbate && character.isAlive && (
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-indigo-950">
                    Probate Court Inheritance Dispute · {formatMoney(state.pendingProbate.contestedAmount)}
                  </div>
                  <p className="text-xs text-indigo-900 mt-0.5">{state.pendingProbate.summary}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const res = resolveProbateDispute(state, 'contest');
                    onUpdate(res.state);
                    onToast(res.message, !res.ok);
                  }}
                  className="h-9 px-3.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Contest in Court
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = resolveProbateDispute(state, 'settle');
                    onUpdate(res.state);
                    onToast(res.message, !res.ok);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-indigo-300 bg-white hover:bg-indigo-100 text-indigo-950 text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Settle ({formatMoney(Math.round(state.pendingProbate.contestedAmount * 0.4))})
                </button>
              </div>
            </div>
          )}

          {character.isAlive && character.age <= 4 && (
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-950">Nursery &amp; Early Milestones (Ages 0–4)</span>
                <span className="font-mono-num text-emerald-800">Age {character.age} · {character.lifeStage}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { id: 'first_steps' as const, label: 'First Steps' },
                  { id: 'finger_paint' as const, label: 'Finger Paint' },
                  { id: 'pediatric_check' as const, label: 'Pediatric Checkup' },
                  { id: 'bedtime_story' as const, label: 'Bedtime Story' },
                ].map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      const res = toddlerAction(state, act.id);
                      if (!res.ok) return onToast(res.error || 'Unavailable', true);
                      onUpdate(res.state);
                      if (res.message) onToast(res.message);
                    }}
                    className="h-10 px-2.5 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-100 text-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {character.isAlive && character.age >= 5 && character.age <= 17 && (
            <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-sky-950">Childhood &amp; Schoolyard</span>
                <span className="font-mono-num text-sky-800">Age {character.age} · {character.familyWealth}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { id: 'chores' as const, label: 'Do Chores' },
                  { id: 'ask_allowance' as const, label: 'Ask Allowance' },
                  { id: 'stand_up_bully' as const, label: 'Confront Bully' },
                  { id: 'field_trip' as const, label: 'Field Trip' },
                ].map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      const res = childhoodAction(state, act.id);
                      if (!res.ok) return onToast(res.error || 'Unavailable', true);
                      onUpdate(res.state);
                      if (res.message) onToast(res.message);
                    }}
                    className="h-9 px-2.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {character.isAlive && character.health < 35 && conditions.length === 0 && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  <strong>Low Health ({character.health}%):</strong> Visit the clinic soon to recover.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdate(performLifeActivity(state, 'doctor'));
                  onToast('Visited medical clinic (+12 Health).');
                }}
                className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Clinic
              </button>
            </div>
          )}

          {conditions.length > 0 && character.isAlive && (
            <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-3 space-y-2">
              <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Untreated Medical Condition{conditions.length > 1 ? 's' : ''}</span>
              </div>
              {conditions.map((cond) => {
                const cost = Math.max(20, Math.round(cond.treatmentCost * (hasHealthIns ? 0.25 : 1)));
                return (
                  <div key={cond.id} className="bg-white rounded-xl border border-rose-200/80 p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {cond.name} ({cond.severity})
                      </div>
                      <div className="text-[10px] font-mono-num text-rose-700">
                        -{cond.monthlyHealthImpact} Health/mo · -{cond.monthlyHappinessImpact} Happy/mo
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={cond.treatedThisMonth}
                      onClick={() => {
                        const res = treatHealthCondition(state, cond.id, primaryAccId);
                        if (!res.ok) return onToast(res.error || 'Treatment failed', true);
                        onUpdate(res.state);
                        onToast(res.cured ? `Cured ${cond.name}!` : `Treated ${cond.name}.`);
                      }}
                      className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold font-mono-num shrink-0 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {cond.treatedThisMonth ? 'Treated' : `Treat ${formatMoney(cost)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Chronicle Entries */}
          <div className="divide-y divide-slate-100">
            {lifeLog.map((entry, idx) => (
              <div
                key={entry.id}
                className={
                  idx === 0
                    ? 'p-3 rounded-xl bg-emerald-50/45 border border-emerald-200/60 mb-2'
                    : 'py-2.5 px-1'
                }
              >
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono-num">
                  <span className="font-bold text-slate-900">Age {entry.age}</span>
                  <span>·</span>
                  <span>{entry.dateLabel}</span>
                  <span>·</span>
                  <span className={idx === 0 ? 'font-semibold text-emerald-700' : ''}>{entry.category}</span>
                </div>
                <p className={`mt-1 leading-snug ${idx === 0 ? 'text-sm font-semibold text-slate-900' : 'text-xs text-slate-700'}`}>
                  {entry.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Action & Stats Footer (Only visible on < md) */}
        <div className="md:hidden border-t border-slate-200 bg-slate-50/95 px-3 py-2 space-y-2 shrink-0">
          {character.isAlive && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onAdvance('day')}
                className="h-10 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
              >
                <StepForward className="w-3.5 h-3.5" />
                <span>+1 Day</span>
              </button>
              <button
                type="button"
                onClick={() => onAdvance('month')}
                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-transform cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.75]" />
                <span>Age (+1M)</span>
              </button>
              <button
                type="button"
                onClick={() => onAdvance('year')}
                className="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>+1 Year</span>
              </button>
            </div>
          )}

          {/* Classic BitLife 4 Stat Bars */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {statBars.map((s) => (
              <div key={s.label} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">{s.label}</span>
                  <span className="font-mono-num font-bold text-slate-900">{s.val}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div className={`h-full ${s.color} rounded-full transition-all`} style={{ width: `${s.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Right Column (Stats, Skills & Quick Actions) */}
      <div className="hidden md:flex md:col-span-5 flex-col gap-3 overflow-y-auto custom-scroll pr-0.5">
        {/* Desktop Age Cluster */}
        {character.isAlive && (
          <div className="studio-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">Time Controls</span>
              <span className="text-[11px] text-slate-400 font-mono-num">
                Space +1M · P Phone · M Mute
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onAdvance('day')}
                className="h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <StepForward className="w-3.5 h-3.5" /> +1 Day
              </button>
              <button
                type="button"
                onClick={() => onAdvance('month')}
                className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <FastForward className="w-3.5 h-3.5" /> Age +1M
              </button>
              <button
                type="button"
                onClick={() => onAdvance('year')}
                className="h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calendar className="w-3.5 h-3.5" /> +1 Year
              </button>
            </div>
            {onJumpToOccupation && (specialCareer || job || character.enrolledDegree) && (
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 truncate">
                    {specialCareer ? 'Special Track' : job ? 'Active Job' : 'Enrolled Program'}
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {specialCareer?.rankTitle || job?.title || character.enrolledDegree}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToOccupation(specialCareer || job ? 'career' : 'education')}
                  className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {specialCareer || job ? (
                    <>
                      <Briefcase className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Open Career</span>
                    </>
                  ) : (
                    <>
                      <GraduationCap className="w-3.5 h-3.5 text-sky-700" />
                      <span>Open School</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Vitals & Attributes */}
        <div className="studio-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900">Vitals &amp; Traits</h3>
            <span className="text-[11px] text-slate-500">{character.traits.join(' · ')}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {statBars.map((s) => (
              <div key={s.label} className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-2.5 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-700">{s.label}</span>
                  <span className="font-mono-num font-bold text-slate-900">{s.val}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                  <div className={`h-full ${s.color} rounded-full transition-all`} style={{ width: `${s.val}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { label: 'Energy', val: character.energy, color: 'bg-indigo-500' },
              { label: 'Stress', val: character.stress ?? 15, color: 'bg-orange-500' },
              { label: 'Burnout', val: character.burnout ?? 0, color: 'bg-rose-700' },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-slate-500">{s.label}</span>
                  <span className="font-mono-num font-bold text-slate-800">{s.val}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full ${s.color} rounded-full transition-all`} style={{ width: `${s.val}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-100">
            {Object.entries(character.skills).map(([key, val]) => (
              <div key={key} className="rounded-lg bg-slate-50 border border-slate-200/60 px-2 py-1.5 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 capitalize">{key.slice(0, 5)}</span>
                <span className="text-xs font-bold text-slate-900 font-mono-num">{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Desktop Quick Self-Care */}
        <div className="studio-card rounded-2xl p-4">
          <h3 className="text-xs font-bold text-slate-900 mb-2">Quick Self-Care</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                id: 'study' as const,
                label: 'Study',
                sub: studiesLeft > 0 ? `+3 Smarts (${studiesLeft}/${MAX_STUDIES_PER_YEAR})` : `Limit (0/${MAX_STUDIES_PER_YEAR})`,
                icon: <BookOpen className="w-4 h-4 text-sky-600" />,
                disabled: studiesLeft <= 0,
              },
              { id: 'gym' as const, label: 'Work Out', sub: '+4 Health', icon: <Dumbbell className="w-4 h-4 text-emerald-600" />, disabled: false },
              { id: 'doctor' as const, label: 'Clinic', sub: '+12 Health', icon: <HeartPulse className="w-4 h-4 text-rose-600" />, disabled: false },
              { id: 'groom' as const, label: 'Grooming', sub: '+3 Looks', icon: <Scissors className="w-4 h-4 text-amber-600" />, disabled: false },
              { id: 'relax' as const, label: 'Rest', sub: '+35 Energy', icon: <Moon className="w-4 h-4 text-indigo-600" />, disabled: false },
              { id: 'retire' as const, label: 'Retire', sub: 'Age 55+ / $500k', icon: <Sparkles className="w-4 h-4 text-slate-700" />, disabled: false },
            ].map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={!character.isAlive || act.disabled}
                onClick={() => {
                  if (act.id === 'study' && studiesLeft <= 0) {
                    return onToast(`Yearly study limit (${MAX_STUDIES_PER_YEAR}/${MAX_STUDIES_PER_YEAR}) reached.`, true);
                  }
                  onUpdate(performLifeActivity(state, act.id));
                }}
                className="min-h-[44px] p-2 rounded-xl border border-slate-200 hover:border-slate-900 text-left flex items-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                  {act.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{act.label}</div>
                  <div className="text-[10px] text-slate-500 truncate">{act.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
