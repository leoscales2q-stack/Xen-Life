import React, { useState } from 'react';
import {
  CAMPUS_SOCIETIES,
  CARTEL_CORRIDORS,
  PRO_SPORTS_FRANCHISES,
  VIP_PARTY_VENUES,
} from '../../data/empireExpansionData';
import { getChaos } from '../../engine/chaosEngine';
import {
  buyCryoOrClone,
  buyProSportsFranchise,
  campusDramaOp,
  cartelPipelineOp,
  fakeOwnDeathAndRelocate,
  hostWildVipParty,
  loanSharkOp,
  manageSportsFranchise,
  mediaEmpireOp,
  nemesisAction,
  securityDetailOp,
  spaceColonizerOp,
  triggerOrStepCrisis,
} from '../../engine/empireExpansionEngine';
import { formatMoney } from '../../engine/simulationEngine';
import { CountryId, GameState } from '../../types/game';
import {
  AlertTriangle,
  Flame,
  GraduationCap,
  Newspaper,
  PartyPopper,
  Rocket,
  Shield,
  Ship,
  Skull,
  Snowflake,
  Swords,
  Trophy,
  UserCheck,
} from 'lucide-react';

export type EmpireTabId = 'nemesis' | 'sports_media' | 'cartel_sharks' | 'mars_party' | 'crisis';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: EmpireTabId;
}

const COUNTRIES: { id: CountryId; label: string }[] = [
  { id: 'us', label: 'United States' },
  { id: 'uk', label: 'United Kingdom' },
  { id: 'ca', label: 'Canada' },
  { id: 'au', label: 'Australia' },
  { id: 'de', label: 'Germany' },
  { id: 'fr', label: 'France' },
  { id: 'jp', label: 'Japan' },
  { id: 'sg', label: 'Singapore' },
];

export const EmpireWarRoomView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab = 'nemesis',
}) => {
  const [tab, setTab] = useState<EmpireTabId>(initialTab);
  const [aliasFirst, setAliasFirst] = useState('Sebastian');
  const [aliasLast, setAliasLast] = useState('Sterling');
  const [aliasCountry, setAliasCountry] = useState<CountryId>('sg');

  const ch = getChaos(state);
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';

  const notify = (res: { ok: boolean; state: GameState; message?: string; error?: string }) => {
    onUpdate(res.state);
    if (!res.ok) onToast(res.error || 'Action failed', true);
    else if (res.message) onToast(res.message);
  };

  const TABS: { id: EmpireTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'nemesis', label: 'Nemesis & Cryo', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'sports_media', label: 'Sports & Media', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'cartel_sharks', label: 'Cartel & Sharks', icon: <Ship className="w-3.5 h-3.5" /> },
    { id: 'mars_party', label: 'Mars, Party & Campus', icon: <Rocket className="w-3.5 h-3.5" /> },
    { id: 'crisis', label: 'Survival Crises', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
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

      <div className="bg-slate-900 text-white rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num shrink-0">
        <div>
          <span className="text-slate-400">Shark Debt: </span>
          <strong className={(ch.loanSharkDebt ?? 0) > 0 ? 'text-rose-400 tabular-nums' : 'text-emerald-300 tabular-nums'}>
            {formatMoney(ch.loanSharkDebt ?? 0)}
          </strong>
          {(ch.loanSharkDebt ?? 0) > 0 && (
            <span className="text-rose-300"> ({ch.loanSharkMonthsLeft ?? 0}m left)</span>
          )}
        </div>
        <div>
          <span className="text-slate-400">Guards: </span>
          <strong className="text-sky-300">Tier {ch.bodyguardLevel ?? 0}/3</strong>
          <span className="text-slate-400 ml-3">Stalker Threat: </span>
          <strong className="text-amber-300 tabular-nums">{ch.stalkerThreat ?? 0}%</strong>
        </div>
        <div>
          <span className="text-slate-400">Mars Domes: </span>
          <strong className="text-emerald-300 tabular-nums">{ch.marsDomes ?? 0}</strong>
          {ch.cryoVaultPurchased && <span className="text-sky-300 ml-2">· Cryo Active</span>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {/* TAB 1: NEMESIS AI, FAKE DEATH & CRYO/CLONES */}
        {tab === 'nemesis' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Swords className="w-4 h-4 text-rose-600" />
                  <span>Lifelong Rival Nemesis AI</span>
                </div>
                {(!ch.nemesis || ch.nemesis.status !== 'Active') && (
                  <button
                    type="button"
                    onClick={() => notify(nemesisAction(state, 'spawn', primaryAccId))}
                    className="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Attract New Nemesis
                  </button>
                )}
              </div>

              {ch.nemesis ? (
                <div className="rounded-xl bg-slate-950 text-white p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{ch.nemesis.name}</div>
                      <div className="text-slate-400">
                        {ch.nemesis.origin} · {ch.nemesis.wealthTier}
                      </div>
                    </div>
                    <span className="font-mono-num font-bold text-rose-400 tabular-nums">
                      {ch.nemesis.status} · Hostility {ch.nemesis.hostility}%
                    </span>
                  </div>
                  <div className="text-slate-300">Active Plot: {ch.nemesis.activePlot}</div>
                  {ch.nemesis.status === 'Active' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => notify(nemesisAction(state, 'sabotage', primaryAccId))}
                        className="h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                      >
                        Sabotage &amp; Poach ($14k Gain)
                      </button>
                      <button
                        type="button"
                        onClick={() => notify(nemesisAction(state, 'truce', primaryAccId))}
                        className="h-10 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-semibold cursor-pointer"
                      >
                        Broker Truce ($18k)
                      </button>
                      <button
                        type="button"
                        onClick={() => notify(nemesisAction(state, 'ruin', primaryAccId))}
                        className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                      >
                        Total Ruin ($55k · +8% Fame)
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600">
                  Spawn a bitter rival to clash in corporate sabotage, media leaks, or permanent takedowns.
                </div>
              )}
            </div>

            {/* Witness Protection & Fake Own Death */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Skull className="w-4 h-4 text-slate-800" />
                  <span>Fake Your Own Death &amp; Witness Protection</span>
                </div>
                <span className="text-xs font-mono-num text-slate-500">
                  Swaps: {ch.fakeDeathCount ?? 0} · Cost $25k
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Stage a disappearance, pocket an insurance wire via your accomplice, wipe police heat/shark debts, and start fresh under a new name abroad.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <input
                  type="text"
                  value={aliasFirst}
                  onChange={(e) => setAliasFirst(e.target.value)}
                  placeholder="New First Name"
                  className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50"
                />
                <input
                  type="text"
                  value={aliasLast}
                  onChange={(e) => setAliasLast(e.target.value)}
                  placeholder="New Last Name"
                  className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50"
                />
                <select
                  value={aliasCountry}
                  onChange={(e) => setAliasCountry(e.target.value as CountryId)}
                  className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    notify(fakeOwnDeathAndRelocate(state, aliasFirst, aliasLast, aliasCountry, primaryAccId))
                  }
                  className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  Stage Death ($25k)
                </button>
              </div>
            </div>

            {/* Cryogenic Revival & Genetic Clone */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-sky-600" />
                <span>Cryogenic Resurrection &amp; Secret Clone Lineage</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  disabled={Boolean(ch.cryoVaultPurchased)}
                  onClick={() => notify(buyCryoOrClone(state, 'cryo_freeze', primaryAccId))}
                  className="h-12 px-4 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold cursor-pointer disabled:bg-emerald-600"
                >
                  {ch.cryoVaultPurchased ? 'Cryo-Vault Contract Reserved' : 'Reserve Quantum Cryo-Vault ($1.2M)'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(ch.cloneHeirName)}
                  onClick={() => notify(buyCryoOrClone(state, 'grow_clone', primaryAccId))}
                  className="h-12 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer disabled:bg-emerald-600"
                >
                  {ch.cloneHeirName ? `Secret Clone Ready: ${ch.cloneHeirName}` : 'Grow Secret Genetic Clone ($850k)'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRO SPORTS TEAM OWNERSHIP & MEDIA EMPIRE */}
        {tab === 'sports_media' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-600" />
                  <span>Pro Sports Franchise Ownership</span>
                </div>
                {ch.ownedTeam && (
                  <span className="text-xs font-mono-num font-bold text-emerald-700">
                    Val {formatMoney(ch.ownedTeam.valuation)} · {ch.ownedTeam.titlesWon} Titles
                  </span>
                )}
              </div>

              {ch.ownedTeam ? (
                <div className="rounded-xl bg-slate-950 text-white p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{ch.ownedTeam.name}</div>
                      <div className="text-slate-400">
                        {ch.ownedTeam.league} · Star Rating {ch.ownedTeam.starRating}/99
                      </div>
                    </div>
                    <div className="font-mono-num text-amber-300 font-bold">
                      Record: {ch.ownedTeam.wins}W – {ch.ownedTeam.losses}L
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => notify(manageSportsFranchise(state, 'play_season', primaryAccId))}
                      className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      Simulate Season
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(manageSportsFranchise(state, 'draft_star', primaryAccId))}
                      className="h-10 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                    >
                      Draft Star ($450k)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(manageSportsFranchise(state, 'rig_refs', primaryAccId))}
                      className="h-10 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-semibold cursor-pointer"
                    >
                      Bribe Refs ($180k)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(manageSportsFranchise(state, 'sell_team', primaryAccId))}
                      className="h-10 rounded-xl bg-white text-slate-900 font-bold cursor-pointer"
                    >
                      Sell Franchise
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {PRO_SPORTS_FRANCHISES.map((f) => (
                    <div key={f.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div>
                        <div className="font-bold text-slate-900">{f.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {f.league} · Rating {f.starRating}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => notify(buyProSportsFranchise(state, f.id, primaryAccId))}
                        className="h-10 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold font-mono-num cursor-pointer"
                      >
                        Buy {formatMoney(f.cost)}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Media Network & Propaganda */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-sky-700" />
                  <span>Media Empire &amp; Propaganda Control</span>
                </div>
                {ch.mediaNetworkName && (
                  <span className="text-xs font-bold text-emerald-700">{ch.mediaNetworkName}</span>
                )}
              </div>
              {!ch.mediaNetworkName ? (
                <button
                  type="button"
                  onClick={() => notify(mediaEmpireOp(state, 'buy_network', primaryAccId))}
                  className="w-full h-11 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Acquire Apex News Network ($750,000)
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => notify(mediaEmpireOp(state, 'smear_rivals', primaryAccId))}
                    className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  >
                    Smear Rivals (-25 Power)
                  </button>
                  <button
                    type="button"
                    onClick={() => notify(mediaEmpireOp(state, 'pump_approval', primaryAccId))}
                    className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    Propaganda Blitz (+14% App)
                  </button>
                  <button
                    type="button"
                    onClick={() => notify(mediaEmpireOp(state, 'bury_scandal', primaryAccId))}
                    className="h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                  >
                    Kill Press Cycle (-24% Heat)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CARTEL PIPELINES, LOAN SHARKS & BODYGUARD SECURITY */}
        {tab === 'cartel_sharks' && (
          <div className="space-y-3">
            {/* Cartel Smuggling */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Ship className="w-4 h-4 text-rose-700" />
                <span>International Cartel Smuggling Pipelines</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {CARTEL_CORRIDORS.map((cor) => {
                  const owned = (ch.cartelRoutes ?? []).find((r) => r.id === cor.id);
                  return (
                    <div key={cor.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{cor.name}</div>
                        <div className="text-[11px] text-slate-600">{cor.corridor}</div>
                        <div className="text-[11px] font-mono-num text-emerald-700 mt-1">
                          Cargo {formatMoney(cor.cargoValue)} · Risk {(owned ?? cor).riskPct}%
                        </div>
                      </div>
                      {!owned ? (
                        <button
                          type="button"
                          onClick={() => notify(cartelPipelineOp(state, 'open_route', cor.id, primaryAccId))}
                          className="h-10 rounded-xl bg-slate-900 text-white font-bold font-mono-num cursor-pointer"
                        >
                          Open ({formatMoney(cor.cost)})
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => notify(cartelPipelineOp(state, 'run_shipment', cor.id, primaryAccId))}
                            className="h-10 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            Ship Cargo
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(cartelPipelineOp(state, 'bribe_customs', cor.id, primaryAccId))}
                            className="h-10 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold cursor-pointer"
                          >
                            Bribe ($16k)
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Loan Sharks & Debt Enforcers */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-600" />
                  <span>Underground Loan Sharks</span>
                </div>
                <span className="text-xs font-mono-num font-bold text-rose-700">
                  Due: {formatMoney(ch.loanSharkDebt ?? 0)}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => notify(loanSharkOp(state, 'borrow_15k', primaryAccId))}
                  className="h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  Borrow $15k
                </button>
                <button
                  type="button"
                  onClick={() => notify(loanSharkOp(state, 'borrow_75k', primaryAccId))}
                  className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  Borrow $75k
                </button>
                <button
                  type="button"
                  onClick={() => notify(loanSharkOp(state, 'courier_run', primaryAccId))}
                  className="h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Work Off Debt (-$18k)
                </button>
                <button
                  type="button"
                  onClick={() => notify(loanSharkOp(state, 'repay_full', primaryAccId))}
                  className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Pay Full Debt
                </button>
              </div>
            </div>

            {/* Stalkers & Tactical Bodyguards */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-sky-700" />
                  <span>Stalker Defense &amp; Tactical Bodyguards</span>
                </div>
                <span className="text-xs font-mono-num text-slate-600">
                  Threat {ch.stalkerThreat ?? 0}% · Squad Tier {ch.bodyguardLevel ?? 0}/3
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => notify(securityDetailOp(state, 'hire_guard', primaryAccId))}
                  className="h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  Upgrade Guards (Tier {(ch.bodyguardLevel ?? 0) + 1})
                </button>
                <button
                  type="button"
                  disabled={Boolean(ch.panicRoomInstalled)}
                  onClick={() => notify(securityDetailOp(state, 'panic_room', primaryAccId))}
                  className="h-10 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold cursor-pointer disabled:bg-emerald-600"
                >
                  {ch.panicRoomInstalled ? 'Panic Room Installed' : 'Install Panic Room ($65k)'}
                </button>
                <button
                  type="button"
                  onClick={() => notify(securityDetailOp(state, 'confront_stalker', primaryAccId))}
                  className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  Intercept Stalker
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: MARS COLONY, VIP PARTIES & CAMPUS FRAT */}
        {tab === 'mars_party' && (
          <div className="space-y-3">
            {/* Space & Mars Colonizer */}
            <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-amber-400" />
                  <span>Private Space Race &amp; Mars Colony</span>
                </div>
                <span className="text-xs font-mono-num text-emerald-400">
                  Domes: {ch.marsDomes ?? 0} {ch.marsSovereign ? '· SOVEREIGN MARTIAN NATION' : ''}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => notify(spaceColonizerOp(state, 'fund_rocket', primaryAccId))}
                  className="h-11 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                >
                  Launch Orbital Rocket ($650k → $980k)
                </button>
                <button
                  type="button"
                  onClick={() => notify(spaceColonizerOp(state, 'build_mars_dome', primaryAccId))}
                  className="h-11 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  Build Mars Dome ($2.2M · +$95k/mo)
                </button>
                <button
                  type="button"
                  disabled={Boolean(ch.marsSovereign)}
                  onClick={() => notify(spaceColonizerOp(state, 'declare_sovereignty', primaryAccId))}
                  className="h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:bg-emerald-600"
                >
                  {ch.marsSovereign ? 'Martian Sovereignty Active' : 'Declare Mars Sovereignty'}
                </button>
              </div>
            </div>

            {/* Wild VIP House Parties */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <PartyPopper className="w-4 h-4 text-pink-600" />
                <span>Wild VIP Parties &amp; Celebrity Afterparties</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {VIP_PARTY_VENUES.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{v.name}</div>
                      <div className="text-[11px] text-slate-500">
                        +{v.cloutGain}% Fame · +{v.followersGain.toLocaleString()} followers · {v.raidChancePct}% raid risk
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => notify(hostWildVipParty(state, v.id, primaryAccId))}
                      className="h-10 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold font-mono-num cursor-pointer"
                    >
                      Host ({formatMoney(v.cost)})
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Campus Frat, Exam Cheating & Dorm Startup */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-600" />
                  <span>Campus Secret Societies &amp; Dorm Startups</span>
                </div>
                {ch.campusSociety && (
                  <span className="text-xs font-bold text-indigo-700">{ch.campusSociety}</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {CAMPUS_SOCIETIES.map((soc) => (
                  <button
                    key={soc.id}
                    type="button"
                    onClick={() => notify(campusDramaOp(state, 'join_frat', soc.id, primaryAccId))}
                    className={`h-11 px-3 rounded-xl border text-left cursor-pointer ${
                      ch.campusSociety === soc.id
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                    }`}
                  >
                    <div className="font-bold">{soc.id}</div>
                    <div className={`text-[10px] ${ch.campusSociety === soc.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                      {soc.perk}
                    </div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => notify(campusDramaOp(state, 'cheat_finals', undefined, primaryAccId))}
                  className="h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  Cheat on Finals (+18% Grades / Expulsion Risk)
                </button>
                <button
                  type="button"
                  onClick={() => notify(campusDramaOp(state, 'dorm_startup', undefined, primaryAccId))}
                  className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Launch Dorm Room App ($1.5k → Angel Acqui-Hire!)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: INTERACTIVE SURVIVAL & CRISIS ENCOUNTERS */}
        {tab === 'crisis' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Interactive Survival &amp; Crisis Encounters</span>
              </div>
              <span className="text-xs font-mono-num text-slate-500">3-Stage High-Stakes Rescue</span>
            </div>

            {ch.activeCrisis ? (
              <div className="rounded-xl bg-slate-950 text-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm text-rose-400">{ch.activeCrisis.title}</div>
                  <div className="text-xs font-mono-num text-amber-300 tabular-nums">
                    Stage {ch.activeCrisis.stage}/3 · Survival Odds {ch.activeCrisis.survivalScore}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900 p-3 space-y-1 text-xs text-slate-200">
                  {ch.activeCrisis.log.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
                {!ch.activeCrisis.finished ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => notify(triggerOrStepCrisis(state, 'brace'))}
                      className="h-10 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                    >
                      Stabilize &amp; Brace (+18)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(triggerOrStepCrisis(state, 'heroic'))}
                      className="h-10 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                    >
                      Heroic Override (+28 / Risk)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(triggerOrStepCrisis(state, 'eject'))}
                      className="h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                    >
                      Emergency Pod Eject (+22)
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => notify(triggerOrStepCrisis(state, 'clear'))}
                    className="w-full h-10 rounded-xl bg-white text-slate-900 text-xs font-bold cursor-pointer"
                  >
                    Debrief &amp; Close Incident
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600">
                  Trigger an unscripted transatlantic jet fire, rogue wave yacht capsizing, or VIP gala hostage crisis and fight through 3 survival decisions.
                </p>
                <button
                  type="button"
                  onClick={() => notify(triggerOrStepCrisis(state, 'start'))}
                  className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Trigger Random Survival Emergency
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
