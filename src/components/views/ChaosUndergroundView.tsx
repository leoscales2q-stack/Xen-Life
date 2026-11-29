import React, { useState } from 'react';
import {
  CAR_PERFORMANCE_MODS,
  CURSED_RELICS_CATALOG,
  CYBER_IMPLANTS_CATALOG,
  HAUNTED_MANSIONS_CATALOG,
  HEIST_CREW_SPECIALISTS,
  HEIST_TARGETS,
  MAFIA_FRONT_CATALOG,
  STREET_RIVAL_DRIVERS,
  TRIVIA_LADDER_QUESTIONS,
  TRIVIA_PRIZES,
} from '../../data/chaosData';
import {
  answerTriviaLadder,
  blackmailAction,
  buyCursedRelic,
  buyHauntedMansion,
  buyMafiaFront,
  clearFinishedHeist,
  clearRealityShow,
  clearStreetRace,
  clearTrivia,
  getChaos,
  hirePrivateInvestigator,
  holdSeanceOrExorcise,
  installCyberImplant,
  installVehicleMod,
  joinObsidianCircle,
  launderDirtyCashNow,
  orderMafiaHitOrTurf,
  runObsidianCabalOp,
  runScandalFactoryOp,
  sellCursedRelic,
  startOrManageSecretAffair,
  startRealityShow,
  startStreetRaceDuel,
  startTriviaLadder,
  startVaultHeist,
  stepRealityShow,
  stepStreetRaceDuel,
  stepVaultHeist,
  takeImmortalitySerum,
  useTriviaFiftyFifty,
  walkAwayTrivia,
} from '../../engine/chaosEngine';
import { formatMoney } from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import {
  Car,
  Cpu,
  Eye,
  Flame,
  Ghost,
  Lock,
  ShieldAlert,
  Sparkles,
  Trophy,
  Tv,
  UserX,
  Vault,
} from 'lucide-react';

export type ChaosTabId = 'heists' | 'racing' | 'shows' | 'blackmail' | 'cabal' | 'haunted';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: ChaosTabId;
}

export const ChaosUndergroundView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab = 'heists',
}) => {
  const [tab, setTab] = useState<ChaosTabId>(initialTab);
  const [selectedCrew, setSelectedCrew] = useState<string[]>(['hacker_zero', 'driver_drift']);
  const [selectedCarId, setSelectedCarId] = useState<string>(state.ownedVehicles[0]?.instanceId ?? '');
  const [pinkSlipMode, setPinkSlipMode] = useState<boolean>(false);
  const [riggedTickerId, setRiggedTickerId] = useState<string>(state.marketAssets[0]?.id ?? '');

  const ch = getChaos(state);
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const activeCarId = state.ownedVehicles.some((v) => v.instanceId === selectedCarId)
    ? selectedCarId
    : state.ownedVehicles[0]?.instanceId ?? '';

  const notify = (res: { ok: boolean; state: GameState; message?: string; error?: string }) => {
    onUpdate(res.state);
    if (!res.ok) onToast(res.error || 'Action failed', true);
    else if (res.message) onToast(res.message);
  };

  const toggleCrewMember = (id: string) => {
    setSelectedCrew((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 3
        ? [...prev, id]
        : [...prev.slice(1), id]
    );
  };

  const TABS: { id: ChaosTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'heists', label: 'Heists & Mafia', icon: <Vault className="w-3.5 h-3.5" /> },
    { id: 'racing', label: 'Street Racing', icon: <Car className="w-3.5 h-3.5" /> },
    { id: 'shows', label: 'Reality TV & $1M', icon: <Tv className="w-3.5 h-3.5" /> },
    { id: 'blackmail', label: 'PIs & Affairs', icon: <UserX className="w-3.5 h-3.5" /> },
    { id: 'cabal', label: 'Cabal & Bio-Lab', icon: <Cpu className="w-3.5 h-3.5" /> },
    { id: 'haunted', label: 'Haunted Vault', icon: <Ghost className="w-3.5 h-3.5" /> },
  ];

  const hauntedOwned = state.ownedProperties.filter((p) => p.isHaunted);

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Navigation Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex gap-1 overflow-x-auto no-scrollbar shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-10 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Status Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-4 font-mono-num">
          <div>
            <span className="text-slate-400">Dirty Cash: </span>
            <strong className="text-amber-300 tabular-nums">{formatMoney(ch.dirtyCash)}</strong>
          </div>
          <div>
            <span className="text-slate-400">Police Heat: </span>
            <strong className="text-rose-400 tabular-nums">{state.character.notoriety ?? 0}%</strong>
          </div>
          <div>
            <span className="text-slate-400">Casino Heat: </span>
            <strong className="text-sky-300 tabular-nums">{ch.casinoHeat}%</strong>
          </div>
          <div>
            <span className="text-slate-400">Fronts: </span>
            <strong className="text-emerald-300 tabular-nums">{ch.mafiaFronts.length}</strong>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono-num text-[11px] text-slate-300">
          <span>Implants {ch.cyberImplants.length}/4</span>
          {ch.obsidianCircleMember && <span className="text-amber-300 font-bold">· Obsidian Member</span>}
          {ch.privateIslandOwned && <span className="text-emerald-300 font-bold">· Sovereign Island</span>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {/* TAB 1: VAULT HEISTS & MAFIA LAUNDERING */}
        {tab === 'heists' && (
          <div className="space-y-3">
            {/* Active Heist or Setup */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Vault className="w-4 h-4 text-rose-600" />
                  <span>Multi-Step Vault Heists</span>
                </div>
                <span className="text-xs font-mono-num text-slate-500">4 Stages · Dirty Cash Payout</span>
              </div>

              {ch.activeHeist ? (
                <div className="rounded-xl bg-slate-950 text-white p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{ch.activeHeist.targetName}</div>
                      <div className="text-[11px] text-slate-400">
                        Crew: {ch.activeHeist.crewNames.join(', ')}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-sm font-bold text-emerald-400 tabular-nums">
                        Pot: {formatMoney(ch.activeHeist.potValue)}
                      </div>
                      <div className="text-[11px] text-rose-400 tabular-nums">
                        Heat {ch.activeHeist.heatAccumulated}% · Stage {Math.min(4, ch.activeHeist.stage)}/4
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-2.5 space-y-1 text-xs text-slate-200 max-h-32 overflow-y-auto custom-scroll">
                    {ch.activeHeist.log.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>

                  {!ch.activeHeist.finished ? (
                    ch.activeHeist.stage <= 3 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => notify(stepVaultHeist(state, 'stealth'))}
                          className="h-10 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Stage {ch.activeHeist.stage}: Silent Stealth (Low Heat)
                        </button>
                        <button
                          type="button"
                          onClick={() => notify(stepVaultHeist(state, 'force'))}
                          className="h-10 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Stage {ch.activeHeist.stage}: Heavy Force (+28% Loot)
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => notify(stepVaultHeist(state, 'split'))}
                          className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Honor Split with Crew
                        </button>
                        <button
                          type="button"
                          onClick={() => notify(stepVaultHeist(state, 'betray'))}
                          className="h-10 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Betray Crew &amp; Take 100%
                        </button>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdate(clearFinishedHeist(state))}
                      className="w-full h-10 rounded-xl bg-white text-slate-900 text-xs font-bold cursor-pointer"
                    >
                      Close Heist Dossier
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1.5">
                      1. Pick Crew Specialists (1–3 members · selected {selectedCrew.length})
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {HEIST_CREW_SPECIALISTS.map((sp) => {
                        const active = selectedCrew.includes(sp.id);
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => toggleCrewMember(sp.id)}
                            className={`text-left p-2.5 rounded-xl border text-xs cursor-pointer ${
                              active
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="font-bold">{sp.name}</div>
                            <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                              {sp.role} · {sp.cutPct}% cut
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1.5">2. Select Vault Target</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {HEIST_TARGETS.map((tgt) => (
                        <div
                          key={tgt.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{tgt.name}</span>
                              <span className="font-mono-num font-bold text-emerald-700 tabular-nums">
                                {formatMoney(tgt.basePot)}
                              </span>
                            </div>
                            <p className="text-slate-600 mt-1">{tgt.summary}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => notify(startVaultHeist(state, tgt.id, selectedCrew))}
                            className="h-10 w-full rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                          >
                            Launch Operation (Diff {tgt.difficulty})
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Mafia Empire & Money Laundering */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Flame className="w-4 h-4 text-amber-600" />
                  <span>Money Laundering &amp; Syndicate Operations</span>
                </div>
                <button
                  type="button"
                  onClick={() => notify(launderDirtyCashNow(state))}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Wash Dirty Cash ({formatMoney(ch.dirtyCash)})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => notify(orderMafiaHitOrTurf(state, 'turf_war'))}
                  className="h-10 px-3 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold cursor-pointer"
                >
                  Start Turf War (+Loot)
                </button>
                <button
                  type="button"
                  onClick={() => notify(orderMafiaHitOrTurf(state, 'bribe_chief'))}
                  className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Bribe Police Chief ($18k · -42% Heat)
                </button>
                <button
                  type="button"
                  onClick={() => notify(orderMafiaHitOrTurf(state, 'order_hit'))}
                  className="h-10 px-3 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold cursor-pointer"
                >
                  Order Hit on Rival ($22k)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {MAFIA_FRONT_CATALOG.map((front) => {
                  const owned = ch.mafiaFronts.some((f) => f.id === front.id);
                  return (
                    <div
                      key={front.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{front.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          Washes {formatMoney(front.launderRateMonthly)}/mo · Cost {formatMoney(front.cost)}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={owned}
                        onClick={() => notify(buyMafiaFront(state, front.id, primaryAccId))}
                        className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0 cursor-pointer disabled:bg-emerald-600"
                      >
                        {owned ? 'Owned' : 'Acquire'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STREET RACING & PINK-SLIP MODS */}
        {tab === 'racing' && (
          <div className="space-y-3">
            {state.ownedVehicles.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-600">
                Buy a car in the Dealership (Assets → Marketplace) to install street mods and race for pink slips!
              </div>
            ) : (
              <>
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Car className="w-4 h-4 text-sky-600" />
                      <span>Garage Performance Mods</span>
                    </div>
                    <select
                      value={activeCarId}
                      onChange={(e) => setSelectedCarId(e.target.value)}
                      className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
                    >
                      {state.ownedVehicles.map((v) => (
                        <option key={v.instanceId} value={v.instanceId}>
                          {v.model} ({v.horsepower ?? 140} HP · {v.topSpeedMph ?? 115} mph)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {CAR_PERFORMANCE_MODS.map((mod) => {
                      const car = state.ownedVehicles.find((v) => v.instanceId === activeCarId);
                      const installed = (car?.installedMods ?? []).includes(mod.id);
                      return (
                        <div
                          key={mod.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-slate-900">{mod.name}</div>
                            <div className="text-[11px] text-slate-500">
                              +{mod.hpBoost} HP · +{mod.speedBoost} mph · {mod.desc}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={installed || !activeCarId}
                            onClick={() => notify(installVehicleMod(state, activeCarId, mod.id, primaryAccId))}
                            className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold font-mono-num shrink-0 cursor-pointer disabled:bg-emerald-600"
                          >
                            {installed ? 'Installed' : formatMoney(mod.cost)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-rose-600" />
                      <span>Midnight Street Duels &amp; Pink Slips</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPinkSlipMode((p) => !p)}
                      className={`h-10 px-3 rounded-xl text-xs font-bold cursor-pointer border ${
                        pinkSlipMode
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {pinkSlipMode ? 'Pink-Slip Stakes: ON (Winner Keeps Car)' : 'Cash Stakes Mode'}
                    </button>
                  </div>

                  {ch.activeStreetRace ? (
                    <div className="rounded-xl bg-slate-950 text-white p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs font-mono-num">
                        <span>
                          vs <strong>{ch.activeStreetRace.rivalName}</strong> ({ch.activeStreetRace.rivalCarModel})
                        </span>
                        <span className="tabular-nums text-amber-300">
                          Turn {ch.activeStreetRace.turn}/3 · Gap {ch.activeStreetRace.playerLead >= 0 ? '+' : ''}
                          {ch.activeStreetRace.playerLead}L
                        </span>
                      </div>
                      <div className="rounded-lg bg-slate-900 p-2.5 space-y-1 text-xs text-slate-200">
                        {ch.activeStreetRace.log.map((line, idx) => (
                          <div key={idx}>{line}</div>
                        ))}
                      </div>
                      {!ch.activeStreetRace.finished ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => notify(stepStreetRaceDuel(state, 'launch'))}
                            className="h-10 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                          >
                            Redline Launch
                          </button>
                          <button
                            type="button"
                            disabled={ch.activeStreetRace.nitroUsed}
                            onClick={() => notify(stepStreetRaceDuel(state, 'nitrous'))}
                            className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-40"
                          >
                            Fire Nitrous
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(stepStreetRaceDuel(state, 'draft'))}
                            className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                          >
                            Slipstream Draft
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(stepStreetRaceDuel(state, 'dodge'))}
                            className="h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                          >
                            Dodge Spike Strip
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdate(clearStreetRace(state))}
                          className="w-full h-10 rounded-xl bg-white text-slate-900 text-xs font-bold cursor-pointer"
                        >
                          Return to Garage
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {STREET_RIVAL_DRIVERS.map((riv, idx) => (
                        <div
                          key={riv.name}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-slate-900">{riv.name}</div>
                            <div className="text-[11px] text-slate-600 font-mono-num">
                              {riv.carModel} ({riv.carHp} HP) · Purse {formatMoney(riv.stake)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => notify(startStreetRaceDuel(state, activeCarId, idx, pinkSlipMode))}
                            className="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shrink-0 cursor-pointer"
                          >
                            Race
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: REALITY TV & MILLIONAIRE TRIVIA */}
        {tab === 'shows' && (
          <div className="space-y-3">
            {/* Reality TV */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Tv className="w-4 h-4 text-pink-600" />
                  <span>Reality TV Primetime Seasons</span>
                </div>
                <span className="text-xs font-mono-num text-slate-500">4 Episodes · Up to $850k</span>
              </div>

              {ch.activeRealityShow ? (
                <div className="rounded-xl bg-slate-950 text-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm">{ch.activeRealityShow.showName}</div>
                    <div className="text-xs font-mono-num text-pink-300 tabular-nums">
                      Ep {ch.activeRealityShow.episode}/4 · Alliance {ch.activeRealityShow.allianceStrength}% · Favor{' '}
                      {ch.activeRealityShow.viewerFavor}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900 p-2.5 space-y-1 text-xs text-slate-200">
                    {ch.activeRealityShow.log.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                  {!ch.activeRealityShow.finished ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => notify(stepRealityShow(state, 'alliance'))}
                        className="h-10 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                      >
                        Secret Alliance
                      </button>
                      <button
                        type="button"
                        onClick={() => notify(stepRealityShow(state, 'backstab'))}
                        className="h-10 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold cursor-pointer"
                      >
                        Blindside Rival
                      </button>
                      <button
                        type="button"
                        onClick={() => notify(stepRealityShow(state, 'immunity'))}
                        className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                      >
                        Win Immunity
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdate(clearRealityShow(state))}
                      className="w-full h-10 rounded-xl bg-white text-slate-900 text-xs font-bold cursor-pointer"
                    >
                      Wrap Season
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => onUpdate(startRealityShow(state, 'Survival'))}
                    className="h-12 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                  >
                    Audition: Apex Island Cutthroat ($850k)
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate(startRealityShow(state, 'Dating'))}
                    className="h-12 px-4 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold cursor-pointer"
                  >
                    Audition: Diamond Mansion Singles ($450k)
                  </button>
                </div>
              )}
            </div>

            {/* Millionaire Trivia Ladder */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>Who Wants $1,000,000 Live Trivia</span>
                </div>
                <span className="text-xs font-mono-num text-emerald-700 font-bold">
                  {ch.activeTrivia ? `Banked ${formatMoney(ch.activeTrivia.currentPot)}` : '7 Steps to $1M'}
                </span>
              </div>

              {ch.activeTrivia ? (
                ch.activeTrivia.finished ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center space-y-2.5">
                    <div className="text-sm font-bold text-slate-900">
                      {ch.activeTrivia.wonGrand
                        ? 'GRAND CHAMPION — $1,000,000 WON!'
                        : ch.activeTrivia.currentPot > 0
                        ? `Walked away with ${formatMoney(ch.activeTrivia.currentPot)}!`
                        : 'Wrong answer — went home empty-handed.'}
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdate(clearTrivia(state))}
                      className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      Play Another Round
                    </button>
                  </div>
                ) : (
                  (() => {
                    const t = ch.activeTrivia!;
                    const q = TRIVIA_LADDER_QUESTIONS.find((item) => item.id === t.questionIds[t.step]);
                    const nextPrize = TRIVIA_PRIZES[t.step] ?? 1000000;
                    if (!q) return null;
                    return (
                      <div className="rounded-xl bg-indigo-950 text-white p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs font-mono-num text-indigo-200">
                          <span>Question {t.step + 1} / 7</span>
                          <span className="font-bold text-amber-300 tabular-nums">
                            Playing for {formatMoney(nextPrize)}
                          </span>
                        </div>
                        <div className="text-sm font-bold">{q.prompt}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, idx) => {
                            const hidden = t.hiddenIndices.includes(idx);
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={hidden}
                                onClick={() => notify(answerTriviaLadder(state, idx))}
                                className="min-h-[44px] px-3 py-2 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-white text-xs font-semibold text-left cursor-pointer disabled:opacity-20"
                              >
                                {hidden ? '— Eliminated —' : opt}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={t.usedFiftyFifty}
                            onClick={() => onUpdate(useTriviaFiftyFifty(state))}
                            className="h-10 px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-40"
                          >
                            Lifeline: 50 / 50
                          </button>
                          {t.currentPot > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = walkAwayTrivia(state);
                                onUpdate(res.state);
                                if (res.message) onToast(res.message);
                              }}
                              className="h-10 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Walk Away ({formatMoney(t.currentPot)})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdate(startTriviaLadder(state))}
                  className="w-full h-11 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  Take the Hot Seat ($1,000 → $1,000,000)
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PIs, BLACKMAIL & SECRET DOUBLE LIFE */}
        {tab === 'blackmail' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-slate-800" />
                  <span>Private Investigators &amp; Blackmail Vault</span>
                </div>
                <button
                  type="button"
                  onClick={() => notify(hirePrivateInvestigator(state, primaryAccId))}
                  className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Hire PI Dossier ($3,500)
                </button>
              </div>

              {ch.blackmailTargets.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500 text-center">
                  Retain a Private Investigator to dig up corporate scandals and leverage VIP targets.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {ch.blackmailTargets.map((t) => (
                    <div key={t.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900">{t.name}</span>{' '}
                          <span className="text-slate-500">· {t.role}</span>
                        </div>
                        <span
                          className={`font-mono-num font-bold ${
                            t.status === 'Active' ? 'text-rose-600' : 'text-slate-500'
                          }`}
                        >
                          {t.status} · Desperation {t.desperation}%
                        </span>
                      </div>
                      <p className="text-slate-700">{t.secret}</p>
                      {t.status === 'Active' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => notify(blackmailAction(state, t.id, 'squeeze_monthly'))}
                            className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold font-mono-num cursor-pointer"
                          >
                            Squeeze Cut (+{formatMoney(t.monthlyExtortion)})
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(blackmailAction(state, t.id, 'demand_lump'))}
                            className="h-10 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold font-mono-num cursor-pointer"
                          >
                            Demand Lump Hush ({formatMoney(t.lumpSumValue)})
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Secret Second Life */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <UserX className="w-4 h-4 text-rose-600" />
                <span>Secret Second Life &amp; Double Life Cover</span>
              </div>

              {ch.secretAffair ? (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-rose-950">
                        {ch.secretAffair.name} · {ch.secretAffair.occupation}
                      </div>
                      <div className="text-rose-800 font-mono-num mt-0.5">
                        Passion {ch.secretAffair.passion}% · Suspicion {ch.secretAffair.suspicion}%{' '}
                        {ch.secretAffair.exposed ? '· EXPOSED!' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={ch.secretAffair.exposed}
                      onClick={() => notify(startOrManageSecretAffair(state, 'sneak_date'))}
                      className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-40"
                    >
                      Sneak Rendezvous
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(startOrManageSecretAffair(state, 'gift_silence'))}
                      className="h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                    >
                      Buy Alibi ($2.2k · -28% Susp)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(startOrManageSecretAffair(state, 'end'))}
                      className="h-10 rounded-xl border border-rose-300 bg-white text-rose-800 font-semibold cursor-pointer"
                    >
                      Break It Off Cleanly
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => notify(startOrManageSecretAffair(state, 'start'))}
                  className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Start Secret Double Life Affair
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: OBSIDIAN CIRCLE, BIO-LAB & SCANDALS */}
        {tab === 'cabal' && (
          <div className="space-y-3">
            {/* The Obsidian Circle */}
            <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>The Obsidian Circle (Shadow Cabal)</span>
                </div>
                {!ch.obsidianCircleMember ? (
                  <button
                    type="button"
                    onClick={() => notify(joinObsidianCircle(state, primaryAccId))}
                    className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Pay $50k Initiation ($250k NW or 40% Fame)
                  </button>
                ) : (
                  <span className="text-xs font-mono-num text-emerald-400 font-bold">Council Seat Active</span>
                )}
              </div>

              {ch.obsidianCircleMember && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={riggedTickerId}
                      onChange={(e) => setRiggedTickerId(e.target.value)}
                      className="flex-1 h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                    >
                      {state.marketAssets.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.ticker} — {a.name} ({formatMoney(a.price)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => notify(runObsidianCabalOp(state, 'rig_stock', riggedTickerId))}
                      className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      Rig Insider Pump (+28–48%)
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => notify(runObsidianCabalOp(state, 'flip_policy'))}
                      className="h-10 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                    >
                      Flip National Policy (-4% Tax)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(runObsidianCabalOp(state, 'vanish_rival'))}
                      className="h-10 px-3 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-semibold cursor-pointer"
                    >
                      Blacklist Active Rival Globally
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Black-Market Cybernetics & Immortality */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-sky-600" />
                  <span>Black-Market Bio-Lab &amp; Longevity</span>
                </div>
                <button
                  type="button"
                  onClick={() => notify(takeImmortalitySerum(state, primaryAccId))}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono-num cursor-pointer"
                >
                  Telomere Immortality Serum (-8 Yrs · {formatMoney(195000 + ch.immortalityDoses * 120000)})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {CYBER_IMPLANTS_CATALOG.map((imp) => {
                  const installed = ch.cyberImplants.includes(imp.id);
                  return (
                    <div
                      key={imp.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{imp.name}</span>
                          <span className="font-mono-num">{formatMoney(imp.cost)}</span>
                        </div>
                        <p className="text-slate-600 mt-1">
                          {imp.perk} · {imp.sideEffect}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={installed}
                        onClick={() => notify(installCyberImplant(state, imp.id, primaryAccId))}
                        className="h-10 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer disabled:bg-emerald-600"
                      >
                        {installed ? 'Implant Active' : 'Install Cybernetic'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scandal Factory */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-pink-600" />
                <span>Celebrity Scandal Factory &amp; Rug-Pulls</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => notify(runScandalFactoryOp(state, 'meme_coin_rug'))}
                  className="h-10 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  $APEXMOON Rug-Pull
                </button>
                <button
                  type="button"
                  onClick={() => notify(runScandalFactoryOp(state, 'shady_energy_drink'))}
                  className="h-10 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  Launch HypeJuice
                </button>
                <button
                  type="button"
                  onClick={() => notify(runScandalFactoryOp(state, 'fake_beef'))}
                  className="h-10 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Stage Fake Beef
                </button>
                <button
                  type="button"
                  onClick={() => notify(runScandalFactoryOp(state, 'crash_awards'))}
                  className="h-10 px-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-semibold cursor-pointer"
                >
                  Crash Awards Show
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: HAUNTED ESTATES & CURSED VAULT */}
        {tab === 'haunted' && (
          <div className="space-y-3">
            {hauntedOwned.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="font-bold text-sm text-slate-900">Your Haunted Properties ({hauntedOwned.length})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {hauntedOwned.map((p) => (
                    <div
                      key={p.instanceId}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-indigo-950">{p.name}</div>
                        <div className="text-[11px] text-indigo-800 font-mono-num">
                          Current Appraisal {formatMoney(p.purchasePrice)} · Haunt Lvl {p.hauntLevel ?? 2}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => notify(holdSeanceOrExorcise(state, 'mansion', p.instanceId))}
                        className="h-10 px-3 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-bold shrink-0 cursor-pointer"
                      >
                        Exorcise (2.5x Value)
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900">Foreclosed Haunted Estates</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {HAUNTED_MANSIONS_CATALOG.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{m.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono-num">
                        {m.location} · {formatMoney(m.purchasePrice)} · {m.rooms} rooms
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => notify(buyHauntedMansion(state, m.id, primaryAccId))}
                      className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0 cursor-pointer"
                    >
                      Buy Estate
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900">Cursed Vault Relics</div>
              {ch.cursedArtifacts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {ch.cursedArtifacts.map((art) => (
                    <div
                      key={art.id}
                      className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{art.name}</div>
                        <div className="text-[11px] text-slate-600 font-mono-num">
                          Value {formatMoney(art.currentValue)} · {art.banished ? 'Cleansed' : 'Cursed'}
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        {!art.banished && (
                          <button
                            type="button"
                            onClick={() => notify(holdSeanceOrExorcise(state, 'relic', art.id))}
                            className="h-10 px-3 rounded-xl bg-indigo-700 text-white font-bold cursor-pointer"
                          >
                            Séance (2.4x)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => notify(sellCursedRelic(state, art.id))}
                          className="h-10 px-3 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          Sell
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {CURSED_RELICS_CATALOG.map((rel) => {
                  const owned = ch.cursedArtifacts.some((a) => a.id === rel.id);
                  return (
                    <div
                      key={rel.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{rel.name}</div>
                        <div className="text-[11px] text-slate-600 mt-1">{rel.curseDescription}</div>
                      </div>
                      <button
                        type="button"
                        disabled={owned}
                        onClick={() => notify(buyCursedRelic(state, rel.id, primaryAccId))}
                        className="h-10 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold font-mono-num cursor-pointer disabled:bg-emerald-600"
                      >
                        {owned ? 'In Vault' : `Bid ${formatMoney(rel.purchasePrice)}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
