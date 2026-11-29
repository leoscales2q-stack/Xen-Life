import React, { useState } from 'react';
import {
  SPECIAL_CAREER_BRANCHES,
  UNDERWORLD_OPS,
} from '../../data/careersAndEventsData';
import {
  ER_PATIENT_CASES,
  JUDGE_BENCH_CASES,
  POLITICAL_BILLS_POOL,
  SPACE_MISSIONS_POOL,
} from '../../data/megaExpansionData';
import {
  auditionOrFilmRole,
  handleERPatient,
  passPoliticalBill,
  playSportsPlayoff,
  presideJudgeBench,
  releaseMusicOrTour,
  runChefOp,
  runCultOp,
  runEspionageOp,
  runInfluencerOp,
  runMafiaAction,
  runRoyaltyAction,
  runSpaceMission,
} from '../../engine/megaExpansionEngine';
import { FIGHT_OPPONENTS } from '../../data/chaosData';
import {
  clearTitleFight,
  executeDictatorCommand,
  getChaos,
  launderDirtyCashNow,
  orderMafiaHitOrTurf,
  runCultCompoundOp,
  runScandalFactoryOp,
  startTitleFight,
  stepTitleFightRound,
} from '../../engine/chaosEngine';
import {
  initExecutiveBoard,
  performExecutiveMogulAction,
} from '../../engine/businessMogulEngine';
import { formatMoney, performSpecialCareerAction } from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import {
  Building2,
  Clapperboard,
  Crown,
  Flame,
  Gavel,
  Landmark,
  Music2,
  Rocket,
  Shield,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Trophy,
  Users,
  Utensils,
  Video,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const CareerOverhaulsPanel: React.FC<Props> = ({ state, onUpdate, onToast }) => {
  const sc = state.specialCareer;
  const [erIdx, setErIdx] = useState(0);
  const [billIdx, setBillIdx] = useState(0);
  const [benchIdx, setBenchIdx] = useState(0);
  const [creativeTitle, setCreativeTitle] = useState('');
  const [judgeSeverity, setJudgeSeverity] = useState<'lenient' | 'standard' | 'maximum'>('standard');
  const [corpNameDraft, setCorpNameDraft] = useState('');
  const [fightOppIdx, setFightOppIdx] = useState(0);
  const [takeMobFix, setTakeMobFix] = useState(false);

  if (!sc) return null;
  const ch = getChaos(state);
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';

  const notify = (res: { ok: boolean; state: GameState; message?: string; error?: string }) => {
    onUpdate(res.state);
    if (!res.ok) onToast(res.error || 'Action failed', true);
    else if (res.message) onToast(res.message);
  };

  const handleLegacySpecial = (
    action: string,
    payload?: {
      title?: string;
      opId?: string;
      caseId?: string;
      verdict?: 'guilty' | 'not_guilty' | 'dismiss';
      branch?: string;
      severity?: 'lenient' | 'standard' | 'maximum';
    }
  ) => {
    const res = performSpecialCareerAction(state, action, payload);
    if (!res.ok) {
      if (res.state !== state) onUpdate(res.state);
      return onToast(res.error || 'Action failed', true);
    }
    onUpdate(res.state);
    if (payload?.title !== undefined) setCreativeTitle('');
    if (res.message) onToast(res.message);
  };

  // #1 Surgeon ER Triage + Surgical Procedures
  if (sc.id === 'surgeon') {
    const patient = ER_PATIENT_CASES[erIdx % ER_PATIENT_CASES.length];
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Stethoscope className="w-4 h-4 text-rose-600" />
            <span>ER Triage &amp; Operating Room</span>
          </div>
          <span className="text-xs font-mono-num text-emerald-700 font-semibold">
            Cases: {sc.casesSolved} · Fee {formatMoney(patient.fee)}
          </span>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs">
          <div className="font-bold text-slate-900">
            Patient: {patient.patientName} (Age {patient.age})
          </div>
          <div className="text-slate-700">Symptoms: {patient.symptoms}</div>
          <div className="text-sky-800 font-medium">Lab &amp; Imaging: {patient.labClue}</div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {patient.options.map((opt, idx) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                notify(handleERPatient(state, erIdx, idx));
                setErIdx((i) => i + 1);
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              {opt}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => handleLegacySpecial('complex_surgery')}
          className="h-9 w-full rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
        >
          Perform Complex Neuro-Cardiac Bypass ($14.5k Specialty Fee)
        </button>
      </div>
    );
  }

  // #2 Astronaut Space Missions
  if (sc.id === 'astronaut') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Rocket className="w-4 h-4 text-indigo-600" />
            <span>Mission Control &amp; Orbital Expeditions</span>
          </div>
          <button
            type="button"
            onClick={() => handleLegacySpecial('zero_g_sim')}
            className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            Zero-G Centrifuge Sim
          </button>
        </div>
        <div className="space-y-2.5">
          {SPACE_MISSIONS_POOL.map((mis) => (
            <div key={mis.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-slate-900">
                  {mis.title} · {mis.target}
                </div>
                <span className="font-mono-num font-semibold text-emerald-700">
                  Tier {mis.minLevel}+ · {formatMoney(mis.stipend)}
                </span>
              </div>
              <div className="text-rose-700 font-medium">Anomaly: {mis.hazard}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {mis.options.map((fix) => (
                  <button
                    key={fix}
                    type="button"
                    disabled={sc.level < mis.minLevel}
                    onClick={() => notify(runSpaceMission(state, mis.id, fix))}
                    className="h-9 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer disabled:opacity-40"
                  >
                    {fix}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // #3 Pro Sports League & Playoffs
  if (sc.id === 'sports') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-slate-900">
          <span className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600" />
            <span>Pro Sports Locker &amp; Playoff Desk</span>
          </span>
          <span className="text-xs font-mono-num text-slate-600">
            W {sc.wins ?? 0} – L {sc.losses ?? 0}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="sports-league-select" className="font-semibold text-slate-500 shrink-0">
            League:
          </label>
          <select
            id="sports-league-select"
            value={sc.subBranch || 'Premier Football'}
            onChange={(e) => handleLegacySpecial('set_branch', { branch: e.target.value })}
            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 sm:max-w-xs flex-1"
          >
            {SPECIAL_CAREER_BRANCHES.sportsLeagues.map((lg) => (
              <option key={lg} value={lg}>
                {lg}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(playSportsPlayoff(state, 'clutch_play'))}
            className="h-10 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
          >
            Play Playoff Final
          </button>
          <button
            type="button"
            onClick={() => notify(playSportsPlayoff(state, 'sneaker_deal'))}
            className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
          >
            Sneaker Deal (35%+ Rep)
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('negotiate_contract')}
            className="h-10 px-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-semibold cursor-pointer"
          >
            Renegotiate (40+ Rep)
          </button>
          <button
            type="button"
            onClick={() => notify(playSportsPlayoff(state, 'rehab_camp'))}
            className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
          >
            Training &amp; Rehab (+Fit)
          </button>
        </div>

        {/* Boxing / MMA Title Fight Engine */}
        <div className="rounded-xl bg-slate-950 text-white p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-400">Boxing / MMA Championship Bout</span>
            <span className="font-mono-num text-slate-300">Round-by-Round Title Combat</span>
          </div>
          {ch.activeFight ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2 font-mono-num">
                <div className="rounded-lg bg-slate-900 p-2">
                  <div className="text-[11px] text-slate-400">You · Round {ch.activeFight.round}/{ch.activeFight.maxRounds}</div>
                  <div className="font-bold text-emerald-400 tabular-nums">
                    HP {ch.activeFight.playerHp} · Stam {ch.activeFight.playerStamina}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900 p-2">
                  <div className="text-[11px] text-slate-400">{ch.activeFight.opponentName}</div>
                  <div className="font-bold text-rose-400 tabular-nums">
                    HP {ch.activeFight.opponentHp} · Guard {ch.activeFight.opponentGuard}%
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2 space-y-1 max-h-24 overflow-y-auto custom-scroll text-slate-200">
                {ch.activeFight.log.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
              {!ch.activeFight.finished ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    onClick={() => notify(stepTitleFightRound(state, 'hook'))}
                    className="h-9 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  >
                    Power Hook
                  </button>
                  <button
                    type="button"
                    onClick={() => notify(stepTitleFightRound(state, 'body'))}
                    className="h-9 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                  >
                    Body Rip
                  </button>
                  <button
                    type="button"
                    onClick={() => notify(stepTitleFightRound(state, 'takedown'))}
                    className="h-9 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                  >
                    Takedown
                  </button>
                  <button
                    type="button"
                    onClick={() => notify(stepTitleFightRound(state, 'clinch'))}
                    className="h-9 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-semibold cursor-pointer"
                  >
                    Clinch (+Stam)
                  </button>
                  {ch.activeFight.bribeTaken && (
                    <button
                      type="button"
                      onClick={() => notify(stepTitleFightRound(state, 'dive'))}
                      className="h-9 rounded-lg bg-rose-900 hover:bg-rose-800 text-amber-300 font-bold cursor-pointer"
                    >
                      Take Mob Dive
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdate(clearTitleFight(state))}
                  className="w-full h-9 rounded-lg bg-white text-slate-900 font-bold cursor-pointer"
                >
                  Exit Octagon
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={fightOppIdx}
                onChange={(e) => setFightOppIdx(Number(e.target.value))}
                className="flex-1 min-w-[180px] h-9 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold"
              >
                {FIGHT_OPPONENTS.map((opp, idx) => (
                  <option key={opp.name} value={idx}>
                    {opp.name} ({opp.weightClass} · Purse {formatMoney(opp.purse)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setTakeMobFix((v) => !v)}
                className={`h-9 px-2.5 rounded-lg font-semibold cursor-pointer border ${
                  takeMobFix ? 'bg-rose-700 border-rose-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {takeMobFix ? 'Mob Fix: +$35k Dive' : 'Clean Fight'}
              </button>
              <button
                type="button"
                onClick={() => notify(startTitleFight(state, fightOppIdx, takeMobFix))}
                className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
              >
                Enter Ring
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // #4 Unified Music Studio & World Tours
  if (sc.id === 'music') {
    const activeGenre = sc.subBranch || 'Pop';
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
          <Music2 className="w-4 h-4 text-rose-600" />
          <span>Recording Studio, Labels &amp; World Tours</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div>
            <label htmlFor="music-genre-select" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Music Genre
            </label>
            <select
              id="music-genre-select"
              value={activeGenre}
              onChange={(e) => handleLegacySpecial('set_branch', { branch: e.target.value })}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
            >
              {SPECIAL_CAREER_BRANCHES.musicGenres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="music-label-select" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Record Label
            </label>
            <select
              id="music-label-select"
              value={sc.recordLabel || ''}
              onChange={(e) => {
                if (e.target.value) handleLegacySpecial('sign_label', { branch: e.target.value });
              }}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
            >
              <option value="">Independent (No Label)</option>
              {SPECIAL_CAREER_BRANCHES.musicLabels.map((lbl) => (
                <option key={lbl} value={lbl}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
        </div>
        <input
          type="text"
          placeholder="Single, EP, or Music Video title..."
          value={creativeTitle}
          onChange={(e) => setCreativeTitle(e.target.value)}
          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleLegacySpecial('write_single', { title: creativeTitle, branch: activeGenre })}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Drop Single
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('record_ep', { title: creativeTitle, branch: activeGenre })}
            className="h-10 px-3 rounded-xl bg-sky-700 text-white font-semibold cursor-pointer"
          >
            Record EP
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('music_video', { title: creativeTitle, branch: activeGenre })}
            className="h-10 px-3 rounded-xl bg-indigo-600 text-white font-semibold cursor-pointer"
          >
            Music Video
          </button>
          <button
            type="button"
            onClick={() => notify(releaseMusicOrTour(state, 'record_album', activeGenre))}
            className="h-10 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
          >
            Record {activeGenre} Album
          </button>
          <button
            type="button"
            onClick={() => notify(releaseMusicOrTour(state, 'world_tour', activeGenre))}
            className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
          >
            World Stadium Tour
          </button>
          <button
            type="button"
            onClick={() => notify(releaseMusicOrTour(state, 'answer_diss', activeGenre))}
            className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
          >
            Drop Diss Track (+5% Fame)
          </button>
        </div>
      </div>
    );
  }

  // #5 Unified Movie & TV Auditions
  if (sc.id === 'actor') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Clapperboard className="w-4 h-4 text-purple-600" />
            <span>Casting Studio &amp; Box Office Contracts</span>
          </div>
          <button
            type="button"
            onClick={() => handleLegacySpecial('acting_class')}
            className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            Acting Workshop
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="Commercial or TV series project title..."
            value={creativeTitle}
            onChange={(e) => setCreativeTitle(e.target.value)}
            className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="button"
            onClick={() => handleLegacySpecial('audition_commercial', { title: creativeTitle })}
            className="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Commercial Audition
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('audition_series', { title: creativeTitle })}
            className="h-9 px-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
          >
            TV Series Pilot
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(auditionOrFilmRole(state, 'indie', 'upfront'))}
            className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
          >
            Indie Film ($8.5k Upfront)
          </button>
          <button
            type="button"
            onClick={() => notify(auditionOrFilmRole(state, 'indie', 'royalties'))}
            className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
          >
            Indie Film ($4k + Royalties)
          </button>
          <button
            type="button"
            onClick={() => notify(auditionOrFilmRole(state, 'blockbuster', 'upfront'))}
            className="h-10 px-3 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold cursor-pointer"
          >
            Blockbuster ($42k Upfront)
          </button>
          <button
            type="button"
            onClick={() => notify(auditionOrFilmRole(state, 'blockbuster', 'royalties'))}
            className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
          >
            Blockbuster ($18k + Gross Points)
          </button>
        </div>
      </div>
    );
  }

  // #6 Mafia Syndicate & Underworld Operations
  if (sc.id === 'criminal') {
    const rank = state.mafiaRank ?? 'Associate';
    const criminalRecord = state.criminalRecord ?? {
      offensesCount: 0,
      arrestsCount: 0,
      convictionsCount: 0,
      illegalEarningsTotal: 0,
    };
    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-slate-900 text-white p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-400" />
              <span>
                Syndicate Rank: {rank} · Police Heat:{' '}
                <span className="font-mono-num">{state.character.notoriety ?? 0}%</span>
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono-num">
              Ops {criminalRecord.offensesCount} · Arrests {criminalRecord.arrestsCount} · Illicit Total{' '}
              {formatMoney(criminalRecord.illegalEarningsTotal)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleLegacySpecial('lay_low')}
            className="h-8 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
          >
            Lay Low (-18% Heat)
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(runMafiaAction(state, 'extort_turf'))}
            className="h-10 px-2.5 rounded-xl bg-rose-700 text-white font-semibold cursor-pointer"
          >
            Collect Turf Tribute
          </button>
          <button
            type="button"
            onClick={() => notify(runMafiaAction(state, 'hunt_rat'))}
            className="h-10 px-2.5 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Expose Rat (+Rep)
          </button>
          <button
            type="button"
            onClick={() => notify(runMafiaAction(state, 'bribe_cops'))}
            className="h-10 px-2.5 rounded-xl border border-slate-200 text-slate-800 font-semibold cursor-pointer"
          >
            Bribe Precinct ($4.5k)
          </button>
          <button
            type="button"
            onClick={() => notify(runMafiaAction(state, 'promote_rank'))}
            className="h-10 px-2.5 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
          >
            Ascend Family Rank
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-mono-num">
            Dirty Cash: <strong className="text-amber-700">{formatMoney(ch.dirtyCash)}</strong> · Fronts:{' '}
            <strong>{ch.mafiaFronts.length}</strong>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => notify(launderDirtyCashNow(state))}
              className="h-8 px-2.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              Wash Cash
            </button>
            <button
              type="button"
              onClick={() => notify(orderMafiaHitOrTurf(state, 'turf_war'))}
              className="h-8 px-2.5 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer"
            >
              Turf War
            </button>
            <button
              type="button"
              onClick={() => notify(orderMafiaHitOrTurf(state, 'bribe_chief'))}
              className="h-8 px-2.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
            >
              Bribe Chief ($18k)
            </button>
            <button
              type="button"
              onClick={() => notify(orderMafiaHitOrTurf(state, 'order_hit'))}
              className="h-8 px-2.5 rounded-lg border border-rose-300 text-rose-800 font-semibold cursor-pointer"
            >
              Order Hit ($22k)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {UNDERWORLD_OPS.map((op) => {
            const locked = sc.level < op.minLevel;
            return (
              <div key={op.id} className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-rose-700">{op.category}</span>
                    <span className="font-mono-num">
                      Risk {op.riskPct}% · Tier {op.minLevel}+
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-1">{op.title}</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{op.description}</p>
                  <div className="text-xs font-mono-num font-bold text-emerald-700 mt-1.5">
                    {formatMoney(op.payoutMin)} – {formatMoney(op.payoutMax)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => handleLegacySpecial('underworld_op', { opId: op.id })}
                  className="h-8 w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {locked ? `Requires Tier ${op.minLevel}` : 'Execute Operation'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // #7 Royalty & Aristocracy
  if (sc.id === 'royalty') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Crown className="w-4 h-4 text-amber-600" />
            <span>Royal Court · {sc.rankTitle}</span>
          </div>
          <span className="text-xs font-mono-num text-emerald-700 font-semibold">
            Approval {sc.approvalRating ?? 58}%
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(runRoyaltyAction(state, 'decree'))}
            className="h-10 px-3 rounded-xl bg-amber-600 text-white font-bold cursor-pointer"
          >
            Issue Royal Decree
          </button>
          <button
            type="button"
            onClick={() => notify(runRoyaltyAction(state, 'royal_gala'))}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Host State Gala (+$15k)
          </button>
          <button
            type="button"
            onClick={() => notify(runRoyaltyAction(state, 'abdicate'))}
            className="h-10 px-3 rounded-xl border border-rose-300 text-rose-700 font-semibold cursor-pointer"
          >
            Abdicate Throne
          </button>
        </div>
      </div>
    );
  }

  // #12 Unified Creator / Influencer Studio
  if (sc.id === 'influencer') {
    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between text-xs">
          <span className="text-slate-600 flex items-center gap-1.5 font-semibold">
            <Sparkles className="w-4 h-4 text-pink-600" />
            Creator Audience Reach
          </span>
          <strong className="font-mono-num text-slate-900">
            {state.phone.socialFollowers.toLocaleString()} Followers
          </strong>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="Video, challenge, or livestream title..."
            value={creativeTitle}
            onChange={(e) => setCreativeTitle(e.target.value)}
            className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="button"
            onClick={() => handleLegacySpecial('film_video', { title: creativeTitle })}
            className="h-9 px-3.5 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" /> Film Video
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('collab_stream', { title: creativeTitle })}
            className="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Collab Stream
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(runInfluencerOp(state, 'brand_deal'))}
            className="h-10 px-3 rounded-xl bg-pink-600 text-white font-semibold cursor-pointer"
          >
            Sign Brand Sponsor
          </button>
          <button
            type="button"
            onClick={() => notify(runInfluencerOp(state, 'merch_line'))}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Launch Merch Drop
          </button>
          <button
            type="button"
            onClick={() => notify(runInfluencerOp(state, 'clapback'))}
            className="h-10 px-3 rounded-xl border border-slate-200 text-slate-800 font-semibold cursor-pointer"
          >
            Viral Clapback
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={() => notify(runScandalFactoryOp(state, 'meme_coin_rug'))}
            className="h-9 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
          >
            $APEXMOON Rug-Pull
          </button>
          <button
            type="button"
            onClick={() => notify(runScandalFactoryOp(state, 'shady_energy_drink'))}
            className="h-9 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
          >
            HypeJuice Drop
          </button>
          <button
            type="button"
            onClick={() => notify(runScandalFactoryOp(state, 'fake_beef'))}
            className="h-9 px-2.5 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Fake Beef (+10% Fame)
          </button>
          <button
            type="button"
            onClick={() => notify(runScandalFactoryOp(state, 'crash_awards'))}
            className="h-9 px-2.5 rounded-xl bg-pink-600 text-white font-semibold cursor-pointer"
          >
            Crash Awards Show
          </button>
        </div>
      </div>
    );
  }

  // #15 Unified Politician Chambers & Campaigns
  if (sc.id === 'politician') {
    const bill = POLITICAL_BILLS_POOL[billIdx % POLITICAL_BILLS_POOL.length];
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-xl p-2.5 text-xs">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <label htmlFor="party-select" className="font-semibold text-slate-500 shrink-0">
              Party:
            </label>
            <select
              id="party-select"
              value={sc.subBranch || 'Independent Coalition'}
              onChange={(e) => handleLegacySpecial('set_branch', { branch: e.target.value })}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900 flex-1 sm:max-w-xs"
            >
              {SPECIAL_CAREER_BRANCHES.politicalParties.map((pty) => (
                <option key={pty} value={pty}>
                  {pty}
                </option>
              ))}
            </select>
          </div>
          <span className="font-mono-num font-bold text-sky-700 shrink-0">
            Approval Rating: {sc.approvalRating ?? 55}%
          </span>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-sky-700" />
            <span>{bill.title}</span>
          </div>
          <div className="text-slate-600">{bill.summary}</div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              notify(passPoliticalBill(state, billIdx, 'pass'));
              setBillIdx((i) => i + 1);
            }}
            className="h-10 px-3 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
          >
            Pass Floor Bill
          </button>
          <button
            type="button"
            onClick={() => {
              notify(passPoliticalBill(state, billIdx, 'veto'));
              setBillIdx((i) => i + 1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-200 text-slate-800 font-semibold cursor-pointer"
          >
            Veto Bill
          </button>
          <button
            type="button"
            onClick={() => notify(passPoliticalBill(state, billIdx, 'debate'))}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            TV Debate
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('campaign_rally')}
            className="h-10 px-3 rounded-xl bg-sky-700 text-white font-semibold cursor-pointer"
          >
            Hold Rally
          </button>
          <button
            type="button"
            onClick={() => handleLegacySpecial('run_higher_office')}
            className="h-10 px-3 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer col-span-2 sm:col-span-1"
          >
            Higher Office (58%+)
          </button>
        </div>

        {/* Executive / Dictator Power Trip */}
        <div className="rounded-xl bg-slate-950 text-white p-3 space-y-2 text-xs">
          <div className="font-bold text-amber-400">Executive Overreach &amp; Dictator Commands</div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            <button
              type="button"
              onClick={() => notify(executeDictatorCommand(state, 'martial_law'))}
              className="h-9 px-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold cursor-pointer"
            >
              Martial Law
            </button>
            <button
              type="button"
              onClick={() => notify(executeDictatorCommand(state, 'rig_election'))}
              className="h-9 px-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
            >
              Rig Election
            </button>
            <button
              type="button"
              onClick={() => notify(executeDictatorCommand(state, 'self_pardon'))}
              className="h-9 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Self-Pardon
            </button>
            <button
              type="button"
              onClick={() => notify(executeDictatorCommand(state, 'print_trillions'))}
              className="h-9 px-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white font-semibold cursor-pointer"
            >
              Print Trillions
            </button>
            <button
              type="button"
              onClick={() => notify(executeDictatorCommand(state, 'cyber_strike'))}
              className="h-9 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
            >
              Cyberstrike
            </button>
          </div>
        </div>
      </div>
    );
  }

  // #16 Unified Judge Courtroom Trials + Appellate Objection Bench
  if (sc.id === 'judge') {
    const docket = JUDGE_BENCH_CASES[benchIdx % JUDGE_BENCH_CASES.length];
    const courtCases = state.pendingCourtCases ?? [];
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
              <Gavel className="w-4 h-4 text-amber-700" />
              <span>Appellate Objection Ruling · {docket.docketNo}</span>
            </div>
            <span className="text-xs font-mono-num text-slate-600">Trials: {sc.trialsPresided}</span>
          </div>
          <div className="text-xs space-y-1">
            <div className="font-bold text-slate-900">{docket.caseTitle}</div>
            <div className="text-amber-800 font-semibold">Counsel Objection: {docket.objectionType}</div>
            <div className="text-slate-700">{docket.statement}</div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                notify(presideJudgeBench(state, benchIdx, 'Sustained', 'standard'));
                setBenchIdx((i) => i + 1);
              }}
              className="h-9 px-2.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              Sustained (Std)
            </button>
            <button
              type="button"
              onClick={() => {
                notify(presideJudgeBench(state, benchIdx, 'Sustained', 'strict'));
                setBenchIdx((i) => i + 1);
              }}
              className="h-9 px-2.5 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
            >
              Sustained (Strict)
            </button>
            <button
              type="button"
              onClick={() => {
                notify(presideJudgeBench(state, benchIdx, 'Overruled', 'standard'));
                setBenchIdx((i) => i + 1);
              }}
              className="h-9 px-2.5 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
            >
              Overruled (Std)
            </button>
            <button
              type="button"
              onClick={() => {
                notify(presideJudgeBench(state, benchIdx, 'Overruled', 'lenient'));
                setBenchIdx((i) => i + 1);
              }}
              className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold cursor-pointer"
            >
              Overruled (Lenient)
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Gavel className="w-4 h-4 text-amber-600" />
              <span>Live Sentencing Docket ({courtCases.length} Pending)</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="judge-severity-select" className="text-slate-500 font-medium">
                Policy:
              </label>
              <select
                id="judge-severity-select"
                value={judgeSeverity}
                onChange={(e) => setJudgeSeverity(e.target.value as 'lenient' | 'standard' | 'maximum')}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
              >
                <option value="lenient">Lenient</option>
                <option value="standard">Standard</option>
                <option value="maximum">Maximum</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {courtCases.map((kase) => (
              <div key={kase.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono-num font-bold text-slate-700">
                    {kase.docketNo} · {kase.caseType}
                  </span>
                  <span className="font-mono-num font-semibold text-sky-700">Evidence: {kase.evidenceStrength}%</span>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{kase.defendantName}</div>
                  <div className="text-xs font-semibold text-rose-700">{kase.charge}</div>
                </div>
                <div className="text-[11px] space-y-1 text-slate-700">
                  <div>
                    <strong>Prosecution:</strong> {kase.prosecutionSummary}
                  </div>
                  <div>
                    <strong>Defense:</strong> {kase.defenseSummary}
                  </div>
                </div>
                <div className="text-[11px] font-mono-num text-slate-500">
                  Guideline: {formatMoney(kase.recommendedFine)} fine
                  {kase.recommendedYears > 0 ? ` · ${kase.recommendedYears} yrs prison` : ''}
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleLegacySpecial('preside_verdict', {
                        caseId: kase.id,
                        verdict: 'guilty',
                        severity: judgeSeverity,
                      })
                    }
                    className="h-8 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Guilty
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLegacySpecial('preside_verdict', { caseId: kase.id, verdict: 'not_guilty' })}
                    className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Not Guilty
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLegacySpecial('preside_verdict', { caseId: kase.id, verdict: 'dismiss' })}
                    className="h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // #17 Unified PI / Detective / FBI / CIA Operations
  if (['pi', 'detective', 'fbi', 'cia'].includes(sc.id)) {
    const fieldOps: Record<string, { label: string; action: string }[]> = {
      detective: [
        { label: 'Stakeout Suspect', action: 'run_case' },
        { label: 'Lab Forensics Sweep', action: 'run_case' },
        { label: 'Syndicate Takedown (High Risk)', action: 'high_stakes_op' },
      ],
      pi: [
        { label: 'Infidelity Surveillance', action: 'run_case' },
        { label: 'Missing Person Hunt', action: 'run_case' },
        { label: 'Corporate Fraud Audit (High Pay)', action: 'high_stakes_op' },
      ],
      fbi: [
        { label: 'Wiretap Investigation', action: 'run_case' },
        { label: 'Cyber Crime Takedown', action: 'run_case' },
        { label: 'Federal Task Force Raid (High Risk)', action: 'high_stakes_op' },
      ],
      cia: [
        { label: 'Recruit Foreign Asset', action: 'run_case' },
        { label: 'SIGINT Intercept Op', action: 'run_case' },
        { label: 'Black-Ops Extraction (High Risk)', action: 'high_stakes_op' },
      ],
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
          <ShieldAlert className="w-4 h-4 text-sky-700" />
          <span>Covert Dossiers &amp; Field Operations</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(runEspionageOp(state, 'decrypt_dossier'))}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Decrypt Dossier (+4 Tech)
          </button>
          <button
            type="button"
            onClick={() => notify(runEspionageOp(state, 'expose_press'))}
            className="h-10 px-3 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
          >
            Expose Ring (+Rep &amp; Docket)
          </button>
          <button
            type="button"
            onClick={() => notify(runEspionageOp(state, 'sell_intel'))}
            className="h-10 px-3 rounded-xl border border-rose-300 text-rose-700 font-semibold cursor-pointer"
          >
            Sell Leverage (+Cash/+Heat)
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(fieldOps[sc.id] ?? fieldOps.detective).map((op) => (
            <button
              key={op.label}
              type="button"
              onClick={() => handleLegacySpecial(op.action, { title: op.label })}
              className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                op.action === 'high_stakes_op'
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'border border-slate-200 hover:bg-slate-50 text-slate-800'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{op.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // #18 Michelin Chef
  if (sc.id === 'chef') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Utensils className="w-4 h-4 text-amber-600" />
            <span>Michelin Kitchen &amp; Culinary Empire</span>
          </div>
          <span className="text-xs font-mono-num font-bold text-amber-700">
            {state.michelinStars ?? 0} / 3 Stars
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(runChefOp(state, 'tasting_menu'))}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Serve Tasting Menu
          </button>
          <button
            type="button"
            onClick={() => notify(runChefOp(state, 'critic_service'))}
            className="h-10 px-3 rounded-xl bg-amber-600 text-white font-bold cursor-pointer"
          >
            Host Michelin Critic
          </button>
          <button
            type="button"
            onClick={() => notify(runChefOp(state, 'cookbook'))}
            className="h-10 px-3 rounded-xl border border-slate-200 text-slate-800 font-semibold cursor-pointer"
          >
            Publish Cookbook
          </button>
        </div>
      </div>
    );
  }

  // #19 Secret Society Leader
  if (sc.id === 'cult') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Users className="w-4 h-4 text-violet-700" />
            <span>Secret Lodge &amp; Initiates</span>
          </div>
          <span className="text-xs font-mono-num font-bold text-violet-700">
            {state.cultFollowers ?? 12} Members
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(runCultOp(state, 'recruit'))}
            className="h-10 px-3 rounded-xl bg-violet-700 text-white font-semibold cursor-pointer"
          >
            Recruit Initiates
          </button>
          <button
            type="button"
            onClick={() => notify(runCultOp(state, 'ceremony'))}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Midnight Ceremony
          </button>
          <button
            type="button"
            onClick={() => notify(runCultOp(state, 'tithe'))}
            className="h-10 px-3 rounded-xl border border-slate-200 text-slate-800 font-semibold cursor-pointer"
          >
            Collect Lodge Dues
          </button>
          <button
            type="button"
            onClick={() => notify(runCultCompoundOp(state, 'celeb_whale', primaryAccId))}
            className="h-10 px-3 rounded-xl bg-amber-600 text-white font-bold cursor-pointer"
          >
            Recruit Celebrity Whale
          </button>
          <button
            type="button"
            onClick={() => notify(runCultCompoundOp(state, 'buy_island', primaryAccId))}
            disabled={ch.privateIslandOwned}
            className="h-10 px-3 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
          >
            {ch.privateIslandOwned ? 'Sanctuary Island Owned' : 'Buy Island ($1.8M)'}
          </button>
          <button
            type="button"
            onClick={() => notify(runCultCompoundOp(state, 'flee_island', primaryAccId))}
            className="h-10 px-3 rounded-xl bg-rose-700 text-white font-bold cursor-pointer"
          >
            Flee to Island (0% Heat)
          </button>
        </div>
      </div>
    );
  }

  // #20 Corporate Executive & Venture Mogul
  if (sc.id === 'business_mogul') {
    const board =
      state.executiveBoard ??
      initExecutiveBoard(sc.subBranch || 'AI & Cloud SaaS', `${state.character.lastName} Ventures`);
    const stages = ['Seed', 'Series A', 'Series B', 'Pre-IPO', 'Public Titan'] as const;
    const stageIdx = stages.indexOf(board.vcStage);
    const sectors = SPECIAL_CAREER_BRANCHES.businessSectors ?? [
      'AI & Cloud SaaS',
      'Fintech & Payments',
      'Clean Energy Grid',
      'Global Logistics',
      'Consumer Luxury',
    ];

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Building2 className="w-4 h-4 text-sky-600" />
            <span>{board.companyName} · Executive Boardroom</span>
          </div>
          <span className="text-xs font-mono-num font-bold text-emerald-700">
            {board.vcStage} · Stock ${board.stockPrice.toFixed(2)} · {board.ownershipPct}% Equity
          </span>
        </div>

        {/* Company Rename + Sector Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <input
            type="text"
            placeholder={`Rename ${board.companyName}...`}
            value={corpNameDraft}
            onChange={(e) => setCorpNameDraft(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
          />
          <select
            value={board.sector}
            onChange={(e) => notify(performExecutiveMogulAction(state, 'set_company', { sector: e.target.value }))}
            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
          >
            {sectors.map((sec) => (
              <option key={sec} value={sec}>{sec}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!corpNameDraft.trim()) return;
              notify(performExecutiveMogulAction(state, 'set_company', { name: corpNameDraft }));
              setCorpNameDraft('');
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
          >
            Update HQ Identity
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[10px] text-slate-500">Valuation</div>
            <div className="text-sm font-bold text-slate-900">{formatMoney(board.valuation)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[10px] text-slate-500">Corp Treasury</div>
            <div className="text-sm font-bold text-emerald-700">{formatMoney(board.cashReserves)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[10px] text-slate-500">Board Confidence</div>
            <div className="text-sm font-bold text-sky-700">{board.boardConfidence}%</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-[10px] text-slate-500">Q-Beats / Target</div>
            <div className="text-sm font-bold text-slate-900">
              {board.quartersHit} · {formatMoney(board.quarterlyTarget)}
            </div>
          </div>
        </div>

        {/* VC Round Progress */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs">
          <div className="flex justify-between items-center font-semibold text-slate-700">
            <span>Capital Stage ({stageIdx + 1}/5)</span>
            <span className="font-mono-num text-slate-500">{board.lastEarningsNote}</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {stages.map((st, idx) => (
              <div
                key={st}
                className={`h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                  idx <= stageIdx ? 'bg-slate-900 text-white' : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                {st}
              </div>
            ))}
          </div>
        </div>

        {board.subsidiaries.length > 0 && (
          <div className="text-xs text-slate-600">
            <strong>Owned Subsidiaries:</strong> {board.subsidiaries.join(', ')}
          </div>
        )}

        {/* Executive Actions Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'earnings_call'))}
            className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
          >
            Quarterly Earnings Call
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'pitch_vc'))}
            className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
          >
            Pitch Next VC Round
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'hostile_takeover'))}
            className="h-10 px-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-semibold cursor-pointer"
          >
            Hostile M&amp;A Takeover
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'dividend_payout'))}
            className="h-10 px-3 rounded-xl border border-emerald-200 text-emerald-800 hover:bg-emerald-50 font-semibold cursor-pointer"
          >
            Special Dividend
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'stock_buyback'))}
            className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
          >
            Share Buyback
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'spinoff_subsidiary'))}
            className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
          >
            Spin-Off Subsidiary
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'lobby_regulators'))}
            className="h-10 px-3 rounded-xl border border-amber-200 text-amber-800 hover:bg-amber-50 font-semibold cursor-pointer"
          >
            Lobby Regulators
          </button>
          <button
            type="button"
            onClick={() => notify(performExecutiveMogulAction(state, 'crisis_pr'))}
            className="h-10 px-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
          >
            Crisis PR ($2.8k)
          </button>
        </div>
      </div>
    );
  }

  return null;
};
