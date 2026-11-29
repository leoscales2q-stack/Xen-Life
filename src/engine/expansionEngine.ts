import {
  AUCTION_LOTS_POOL,
  CITIZEN_TRIAL_ROUNDS,
  DatingCandidate,
  IMMIGRATION_FEES,
  LEGAL_CASES_BANK,
  VACATION_PACKAGES,
  WEDDING_VENUES,
  WELLNESS_PROCEDURES,
} from '../data/expansionData';
import { COUNTRY_SYSTEMS } from '../data/worldData';
import {
  ActiveCourtroomSession,
  CharacterAppearance,
  CountryId,
  CourtroomObjectionType,
  GameState,
  InteractiveLegalCase,
  WillConfig,
} from '../types/game';
import {
  chargePaymentSource,
  checkAchievements,
  clamp,
  createNewGame,
  creditAccount,
  formatMoney,
  getNetWorth,
  getTotalBankBalances,
  pushLog,
  pushNotification,
  uid,
} from './simulationEngine';

// ---------- 1. LAWYER INTERACTIVE CASE DOCKET & LIVE COURTROOM ----------

const LAWYER_RANKS = [
  { minCases: 0, level: 1, title: 'Trial Associate', pay: 4600 },
  { minCases: 2, level: 2, title: 'Litigation Counsel', pay: 6800 },
  { minCases: 4, level: 3, title: 'Senior Trial Attorney', pay: 9600 },
  { minCases: 7, level: 4, title: 'Managing Law Partner', pay: 14200 },
  { minCases: 10, level: 5, title: 'Supreme Appellate Counsel', pay: 21500 },
];

export function refreshLawyerCases(state: GameState): GameState {
  const existingOpen = (state.activeLegalCases ?? []).filter((c) => c.status === 'open');
  const existingTitles = new Set(existingOpen.map((c) => c.title));
  const pool = LEGAL_CASES_BANK.filter((c) => !existingTitles.has(c.title));
  const picks = (pool.length >= 3 ? pool : LEGAL_CASES_BANK)
    .slice(0, 3)
    .map((tpl) => ({
      ...tpl,
      id: uid('lcase'),
      clues: tpl.clues.map((cl) => ({ ...cl, discovered: false })),
      selectedTheoryIndex: null,
      status: 'open' as const,
    }));

  return {
    ...state,
    activeLegalCases: [...existingOpen, ...picks, ...(state.activeLegalCases ?? []).filter((c) => c.status !== 'open')].slice(0, 10),
    lifeLog: pushLog(state, 'Career', 'Took on fresh legal client briefs at the firm.'),
  };
}

export function investigateLegalClue(
  state: GameState,
  caseId: string,
  clueId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (state.character.energy < 12) {
    return { ok: false, state, error: 'Too fatigued for discovery work — rest or advance a day.' };
  }
  const cases = state.activeLegalCases ?? [];
  const target = cases.find((c) => c.id === caseId);
  if (!target || target.status !== 'open') {
    return { ok: false, state, error: 'Case is not open for discovery.' };
  }

  const clue = clueId
    ? target.clues.find((cl) => cl.id === clueId && !cl.discovered)
    : target.clues.find((cl) => !cl.discovered);

  if (!clue) {
    return { ok: false, state, error: 'All evidence leads for this case have already been uncovered!' };
  }

  const updatedCases = cases.map((c) =>
    c.id !== caseId
      ? c
      : {
          ...c,
          clues: c.clues.map((cl) => (cl.id === clue.id ? { ...cl, discovered: true } : cl)),
        }
  );

  const nextState: GameState = {
    ...state,
    character: {
      ...state.character,
      energy: clamp(state.character.energy - 12, 0, 100),
      skills: {
        ...state.character.skills,
        communication: clamp(state.character.skills.communication + 1, 0, 100),
      },
    },
    activeLegalCases: updatedCases,
    lifeLog: pushLog(state, 'Career', `[${target.docketNo}] ${clue.method}: Uncovered "${clue.title}".`),
  };

  return {
    ok: true,
    state: nextState,
    message: `${clue.method}: Found "${clue.title}"!`,
  };
}

export function selectLegalTheory(state: GameState, caseId: string, theoryIndex: number): GameState {
  return {
    ...state,
    activeLegalCases: (state.activeLegalCases ?? []).map((c) =>
      c.id === caseId ? { ...c, selectedTheoryIndex: theoryIndex } : c
    ),
  };
}

export function settleLegalCase(
  state: GameState,
  caseId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'lawyer') {
    return { ok: false, state, error: 'Requires active Lawyer career.' };
  }
  const target = (state.activeLegalCases ?? []).find((c) => c.id === caseId);
  if (!target || target.status !== 'open') {
    return { ok: false, state, error: 'Case is unavailable.' };
  }

  const discoveredCount = target.clues.filter((cl) => cl.discovered).length;
  const leverageMult = 1 + discoveredCount * 0.12;
  const payout = Math.round(target.settlementOffer * leverageMult);

  let next = creditAccount(state, payout, null, 'Salary', `Out-of-court settlement: ${target.title}`);
  const solvedCount = sc.casesSolved + 1;
  const tier = [...LAWYER_RANKS].reverse().find((r) => solvedCount >= r.minCases) ?? LAWYER_RANKS[0];

  next = {
    ...next,
    activeLegalCases: (next.activeLegalCases ?? []).map((c) =>
      c.id === caseId ? { ...c, status: 'settled' as const } : c
    ),
    specialCareer: {
      ...sc,
      casesSolved: solvedCount,
      wins: (sc.wins ?? 0) + 1,
      reputation: clamp(sc.reputation + 4, 0, 100),
      level: tier.level,
      rankTitle: tier.title,
      monthlyBasePay: tier.pay,
      releases: [
        {
          id: uid('rel'),
          title: `${target.docketNo} Settled`,
          kind: 'Case',
          year: next.economy.year,
          qualityScore: 70 + discoveredCount * 6,
          monthlyRoyalty: 0,
          earningsTotal: payout,
        },
        ...sc.releases,
      ],
    },
    lifeLog: pushLog(next, 'Career', `Settled ${target.title} (${target.docketNo}) for ${formatMoney(payout)} legal fee.`),
  };

  return {
    ok: true,
    state: evaluateChallenges(next),
    message: `Case settled for ${formatMoney(payout)}!`,
  };
}

export function openLawyerCourtroom(
  state: GameState,
  caseId: string
): { ok: boolean; state: GameState; error?: string } {
  const target = (state.activeLegalCases ?? []).find((c) => c.id === caseId);
  if (!target || target.status !== 'open') {
    return { ok: false, state, error: 'Select an open case to take to trial.' };
  }
  const discoveredClues = target.clues.filter((cl) => cl.discovered);
  const theorySolved = target.selectedTheoryIndex === target.correctTheoryIndex;
  const karmaMod = (state.character.karma ?? 50) >= 75 ? 6 : (state.character.karma ?? 50) <= 25 ? -5 : 0;
  const startingFavor = clamp(
    44 + discoveredClues.length * 6 + (theorySolved ? 14 : 0) + karmaMod,
    30,
    88
  );

  const session: ActiveCourtroomSession = {
    mode: 'lawyer',
    caseId: target.id,
    title: target.title,
    docketNo: target.docketNo,
    clientOrPlayerName: target.clientName,
    opposingCounsel: target.opposingCounsel,
    chargeOrClaim: target.summary,
    juryFavor: startingFavor,
    roundIndex: 0,
    rounds: target.testimonyRounds,
    availableClues: discoveredClues,
    theorySolved,
    trialReward: target.trialReward,
    log: [
      `Bailiff: All rise! Case ${target.docketNo} — ${target.title} is now in session.`,
      `Pre-trial prep: ${discoveredClues.length}/4 clues uncovered${theorySolved ? ' · Correct Case Theory Locked (+14% Jury Favor)' : ''}.`,
    ],
    verdict: null,
  };

  return {
    ok: true,
    state: {
      ...state,
      activeTrial: session,
    },
  };
}

// ---------- 2. CITIZEN COURTROOM TRIAL & BAIL (WHEN ARRESTED) ----------

export function postCitizenBail(
  state: GameState,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const left = state.character.prisonMonthsLeft ?? 0;
  if (left <= 0) return { ok: false, state, error: 'You are not currently detained.' };
  const bailCost = Math.max(1200, left * 450);
  const pay = chargePaymentSource(state, bailCost, sourceId, 'Bills', 'Courtroom bail bond posting');
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      prisonMonthsLeft: 0,
      happiness: clamp(pay.state.character.happiness + 10, 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Life', `Posted ${formatMoney(bailCost)} bail and walked out pending clearance.`, true),
  };
  return { ok: true, state: next, message: `Bail posted (${formatMoney(bailCost)}) — you are free!` };
}

export function startCitizenTrial(
  state: GameState,
  retainerTier: 'public' | 'private' | 'elite',
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const left = state.character.prisonMonthsLeft ?? 0;
  if (left <= 0) return { ok: false, state, error: 'No active criminal sentence to contest.' };

  const tierMap = {
    public: { fee: 0, bonus: 38, label: 'Court-Appointed Public Defender' },
    private: { fee: 3500, bonus: 52, label: 'Private Defense Attorney' },
    elite: { fee: 12000, bonus: 65, label: 'Elite Constitutional Defense Firm' },
  };
  const chosen = tierMap[retainerTier];
  let next = state;
  if (chosen.fee > 0) {
    const pay = chargePaymentSource(state, chosen.fee, sourceId, 'Bills', `Legal defense retainer: ${chosen.label}`);
    if (!pay.ok) return pay;
    next = pay.state;
  }

  const karmaMod = (next.character.karma ?? 50) >= 75 ? 7 : (next.character.karma ?? 50) <= 25 ? -6 : 0;
  const session: ActiveCourtroomSession = {
    mode: 'citizen',
    caseId: uid('ctrial'),
    title: 'State Appellate & Innocence Hearing',
    docketNo: `DEF-${Math.floor(1000 + Math.random() * 8999)}`,
    clientOrPlayerName: `${next.character.firstName} ${next.character.lastName}`,
    opposingCounsel: 'District Attorney General',
    chargeOrClaim: next.criminalRecord?.lastCrimeSummary || 'Contested Felony Conviction Appeal',
    retainerTier,
    juryFavor: clamp(chosen.bonus + karmaMod, 25, 85),
    roundIndex: 0,
    rounds: CITIZEN_TRIAL_ROUNDS,
    availableClues: [],
    theorySolved: false,
    trialReward: 0,
    log: [
      `Retained ${chosen.label}. Jury initial sympathy: ${chosen.bonus}%.`,
      'Challenge improper prosecution testimony with sharp objections!',
    ],
    verdict: null,
  };

  return {
    ok: true,
    state: {
      ...next,
      activeTrial: session,
    },
  };
}

export function submitCourtroomAction(
  state: GameState,
  objectionChoice: CourtroomObjectionType,
  presentedClueId?: string
): GameState {
  const trial = state.activeTrial;
  if (!trial || trial.verdict) return state;

  const beat = trial.rounds[trial.roundIndex];
  if (!beat) return state;

  let favor = trial.juryFavor;
  const roundLogs: string[] = [];

  if (objectionChoice === beat.correctObjection) {
    favor += 14;
    roundLogs.push(`SUSTAINED! "${objectionChoice}" was spot-on (+14% Jury Favor). ${beat.explanation}`);
  } else {
    favor -= 9;
    roundLogs.push(`OVERRULED! Judge rejected "${objectionChoice}" (Expected ${beat.correctObjection}, -9% Jury Favor).`);
  }

  if (presentedClueId) {
    const clueObj = trial.availableClues.find((cl) => cl.id === presentedClueId);
    if (clueObj) {
      if (beat.bestClueId && presentedClueId === beat.bestClueId) {
        favor += 16;
        roundLogs.push(`SMOKING GUN! Presented "${clueObj.title}" — jury gasped! (+16% Jury Favor).`);
      } else {
        favor += 4;
        roundLogs.push(`Entered "${clueObj.title}" into exhibit record (+4% Jury Favor).`);
      }
    }
  }

  favor = clamp(favor, 0, 100);
  const nextRoundIdx = trial.roundIndex + 1;
  const finished = nextRoundIdx >= trial.rounds.length;
  const verdict: 'won' | 'lost' | null = finished ? (favor >= 60 ? 'won' : 'lost') : null;

  let updatedTrial: ActiveCourtroomSession = {
    ...trial,
    juryFavor: favor,
    roundIndex: finished ? trial.roundIndex : nextRoundIdx,
    log: [...trial.log, ...roundLogs],
    verdict,
  };

  let next: GameState = { ...state, activeTrial: updatedTrial };

  if (verdict) {
    if (trial.mode === 'lawyer') {
      const sc = next.specialCareer;
      if (verdict === 'won') {
        const bonus = trial.theorySolved ? Math.round(trial.trialReward * 0.25) : 0;
        const payout = trial.trialReward + bonus;
        next = creditAccount(next, payout, null, 'Salary', `Courtroom Trial Victory: ${trial.title}`);
        updatedTrial = {
          ...updatedTrial,
          log: [...updatedTrial.log, `VERDICT: VICTORY! Jury awarded client relief. Your fee: ${formatMoney(payout)}.`],
        };
        const solvedCount = (sc?.casesSolved ?? 0) + 1;
        const tier = [...LAWYER_RANKS].reverse().find((r) => solvedCount >= r.minCases) ?? LAWYER_RANKS[0];
        next = {
          ...next,
          activeTrial: updatedTrial,
          activeLegalCases: (next.activeLegalCases ?? []).map((c) =>
            c.id === trial.caseId ? { ...c, status: 'won' as const } : c
          ),
          specialCareer: sc
            ? {
                ...sc,
                casesSolved: solvedCount,
                wins: (sc.wins ?? 0) + 1,
                reputation: clamp(sc.reputation + 9, 0, 100),
                level: tier.level,
                rankTitle: tier.title,
                monthlyBasePay: tier.pay,
                releases: [
                  {
                    id: uid('rel'),
                    title: `${trial.docketNo} Verdict Won`,
                    kind: 'Case',
                    year: next.economy.year,
                    qualityScore: favor,
                    monthlyRoyalty: 0,
                    earningsTotal: payout,
                    certification: favor >= 85 ? 'Landmark' : undefined,
                  },
                  ...sc.releases,
                ],
              }
            : sc,
          character: {
            ...next.character,
            happiness: clamp(next.character.happiness + 8, 0, 100),
            fame: clamp((next.character.fame ?? 0) + 4, 0, 100),
          },
          lifeLog: pushLog(next, 'Career', `WON Jury Trial: ${trial.title} (${trial.docketNo})! Earned ${formatMoney(payout)}.`, true),
        };
      } else {
        updatedTrial = {
          ...updatedTrial,
          log: [...updatedTrial.log, 'VERDICT: DEFEAT. Jury sided with opposing counsel. (-4% Reputation)'],
        };
        next = {
          ...next,
          activeTrial: updatedTrial,
          activeLegalCases: (next.activeLegalCases ?? []).map((c) =>
            c.id === trial.caseId ? { ...c, status: 'lost' as const } : c
          ),
          specialCareer: sc
            ? {
                ...sc,
                losses: (sc.losses ?? 0) + 1,
                reputation: clamp(sc.reputation - 4, 0, 100),
              }
            : sc,
          lifeLog: pushLog(next, 'Career', `Lost courtroom verdict on ${trial.title} (${trial.docketNo}).`),
        };
      }
    } else {
      // Citizen trial verdict
      if (verdict === 'won') {
        updatedTrial = {
          ...updatedTrial,
          log: [...updatedTrial.log, 'VERDICT: NOT GUILTY / OVERTURNED! Your record is cleared and sentence vacated!'],
        };
        next = {
          ...next,
          activeTrial: updatedTrial,
          character: {
            ...next.character,
            prisonMonthsLeft: 0,
            notoriety: clamp((next.character.notoriety ?? 0) - 20, 0, 100),
            happiness: clamp(next.character.happiness + 18, 0, 100),
          },
          lifeLog: pushLog(next, 'Life', 'WON courtroom appeal! Conviction vacated and walked free.', true),
        };
      } else {
        updatedTrial = {
          ...updatedTrial,
          log: [...updatedTrial.log, 'VERDICT: APPEAL DENIED. Remaining prison sentence upheld.'],
        };
        next = {
          ...next,
          activeTrial: updatedTrial,
          character: {
            ...next.character,
            happiness: clamp(next.character.happiness - 6, 0, 100),
          },
          lifeLog: pushLog(next, 'Life', 'Lost courtroom trial appeal; serving remainder of sentence.'),
        };
      }
    }
  }

  return checkAchievements(evaluateChallenges(next));
}

export function closeCourtroomTrial(state: GameState): GameState {
  return { ...state, activeTrial: null };
}

// ---------- 3. EXTENDED PRISON ACTIVITIES ----------

export function performExtendedPrisonAction(
  state: GameState,
  action: 'prison_job' | 'yard_workout' | 'library_study' | 'parole_hearing'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const left = state.character.prisonMonthsLeft ?? 0;
  if (left <= 0) return { ok: false, state, error: 'You are not incarcerated.' };
  if (state.character.energy < 12) return { ok: false, state, error: 'Low energy — rest or advance a day.' };

  const c = { ...state.character, energy: clamp(state.character.energy - 12, 0, 100) };
  let next: GameState = { ...state, character: c };

  if (action === 'prison_job') {
    next = creditAccount(next, 95, null, 'Salary', 'Correctional facility workshop stipend');
    next = {
      ...next,
      lifeLog: pushLog(next, 'Life', 'Worked prison laundry/workshop shift (+$95).'),
    };
    return { ok: true, state: next, message: 'Earned $95 prison workshop pay!' };
  }

  if (action === 'yard_workout') {
    c.health = clamp(c.health + 3, 0, 100);
    c.skills = { ...c.skills, fitness: clamp(c.skills.fitness + 4, 0, 100) };
    next = { ...next, character: c, lifeLog: pushLog(next, 'Life', 'Trained on the prison yard bars (+4 Fitness, +3 Health).') };
    return { ok: true, state: next, message: '+4 Fitness, +3 Health!' };
  }

  if (action === 'library_study') {
    c.intelligence = clamp(c.intelligence + 3, 0, 100);
    c.skills = {
      ...c.skills,
      finance: clamp(c.skills.finance + 2, 0, 100),
      communication: clamp(c.skills.communication + 2, 0, 100),
    };
    next = { ...next, character: c, lifeLog: pushLog(next, 'Life', 'Studied law & finance books in prison library (+3 Smarts).') };
    return { ok: true, state: next, message: '+3 Smarts, +2 Finance & Communication!' };
  }

  // parole hearing
  const karmaBonus = ((c.karma ?? 50) - 50) * 0.0025;
  const chance = clamp(0.28 + (c.intelligence / 300) + (left <= 4 ? 0.2 : 0) + karmaBonus, 0.16, 0.78);
  if (Math.random() < chance) {
    c.prisonMonthsLeft = 0;
    c.happiness = clamp(c.happiness + 16, 0, 100);
    next = { ...next, character: c, lifeLog: pushLog(next, 'Life', 'Parole Board granted early release!', true) };
    return { ok: true, state: next, message: 'Parole granted — you are free!' };
  }

  return { ok: false, state: { ...next, lifeLog: pushLog(next, 'Life', 'Parole Board deferred release for now.') }, error: 'Parole denied this hearing — keep improving behavior.' };
}

// ---------- 4. MILITARY COMMAND CAREER ----------

const MILITARY_RANKS = [
  { minOps: 0, level: 1, title: 'Private First Class', pay: 3200 },
  { minOps: 2, level: 2, title: 'Staff Sergeant', pay: 4600 },
  { minOps: 5, level: 3, title: 'Captain / Flight Lead', pay: 6800 },
  { minOps: 8, level: 4, title: 'Lieutenant Colonel', pay: 9400 },
  { minOps: 12, level: 5, title: 'Four-Star General', pay: 14500 },
];

export function performMilitaryAction(
  state: GameState,
  action: 'drill' | 'deploy' | 'officer_commission' | 'gi_benefit'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'military') return { ok: false, state, error: 'Requires Military service track.' };
  if (state.character.energy < 15) return { ok: false, state, error: 'Low energy — rest first.' };

  const c = { ...state.character, energy: clamp(state.character.energy - 15, 0, 100) };
  let next: GameState = { ...state, character: c };

  if (action === 'drill') {
    c.skills = {
      ...c.skills,
      fitness: clamp(c.skills.fitness + 4, 0, 100),
      tech: clamp(c.skills.tech + 2, 0, 100),
    };
    const nextSc = { ...sc, reputation: clamp(sc.reputation + 4, 0, 100) };
    return {
      ok: true,
      state: { ...next, character: c, specialCareer: nextSc, lifeLog: pushLog(next, 'Career', 'Completed tactical field exercise (+4 Fitness, +2 Tech).') },
      message: 'Tactical drill complete (+4 Fitness, +4 Rep)!',
    };
  }

  if (action === 'gi_benefit') {
    c.intelligence = clamp(c.intelligence + 3, 0, 100);
    next = creditAccount(next, 1800, null, 'Salary', 'Armed Forces Tuition Assistance Grant');
    return {
      ok: true,
      state: { ...next, character: c, lifeLog: pushLog(next, 'Career', 'Claimed $1,800 GI Education Tuition Stipend.') },
      message: 'Received $1,800 GI Education Grant!',
    };
  }

  if (action === 'officer_commission') {
    if (sc.level >= 3) return { ok: false, state, error: 'Already commissioned as Officer or higher!' };
    if (c.skills.fitness < 45 || c.intelligence < 55) {
      return { ok: false, state, error: 'Officer Candidate School requires 45+ Fitness and 55+ Smarts.' };
    }
    const nextSc = {
      ...sc,
      level: 3,
      rankTitle: MILITARY_RANKS[2].title,
      monthlyBasePay: MILITARY_RANKS[2].pay,
      reputation: clamp(sc.reputation + 12, 0, 100),
    };
    return {
      ok: true,
      state: { ...next, specialCareer: nextSc, lifeLog: pushLog(next, 'Career', `Commissioned as ${nextSc.rankTitle}!`, true) },
      message: `Promoted to ${nextSc.rankTitle}!`,
    };
  }

  // Deploy mission
  const ops = sc.casesSolved + 1;
  const hazardBonus = Math.round(3200 + sc.level * 1400 + Math.random() * 2500);
  const injuryRoll = Math.random() < 0.14;
  if (injuryRoll) {
    c.health = clamp(c.health - 12, 10, 100);
  }
  const rank = [...MILITARY_RANKS].reverse().find((r) => ops >= r.minOps) ?? MILITARY_RANKS[0];
  next = creditAccount(next, hazardBonus, null, 'Salary', `Peacekeeping / Command Deployment Bonus`);
  const nextSc = {
    ...sc,
    casesSolved: ops,
    level: Math.max(sc.level, rank.level),
    rankTitle: sc.level > rank.level ? sc.rankTitle : rank.title,
    monthlyBasePay: Math.max(sc.monthlyBasePay, rank.pay),
    reputation: clamp(sc.reputation + 8, 0, 100),
    awards: Math.random() < 0.3 ? (sc.awards ?? 0) + 1 : sc.awards ?? 0,
    releases: [
      {
        id: uid('rel'),
        title: `${sc.subBranch || 'Joint Task'} Tour #${ops}`,
        kind: 'Mission' as const,
        year: next.economy.year,
        qualityScore: 80 + Math.floor(Math.random() * 20),
        monthlyRoyalty: 0,
        earningsTotal: hazardBonus,
      },
      ...sc.releases,
    ],
  };

  return {
    ok: true,
    state: {
      ...next,
      character: c,
      specialCareer: nextSc,
      lifeLog: pushLog(next, 'Career', `Completed military tour (+${formatMoney(hazardBonus)})${injuryRoll ? ' despite minor field injury' : ''}.`),
    },
    message: `Deployment complete (+${formatMoney(hazardBonus)})!`,
  };
}

// ---------- 5. WILLS & GENERATIONAL SUCCESSION ----------

export function updateWillConfig(state: GameState, config: WillConfig): GameState {
  const sum = config.spousePct + config.childrenPct + config.charityPct;
  const normalized: WillConfig =
    sum === 100
      ? config
      : {
          spousePct: Math.round((config.spousePct / Math.max(1, sum)) * 100),
          childrenPct: Math.round((config.childrenPct / Math.max(1, sum)) * 100),
          charityPct: 0,
        };
  if (sum !== 100) {
    normalized.charityPct = Math.max(0, 100 - normalized.spousePct - normalized.childrenPct);
  }
  return {
    ...state,
    will: normalized,
    lifeLog: pushLog(state, 'Finance', `Updated Last Will: Spouse ${normalized.spousePct}% · Children ${normalized.childrenPct}% · Charity ${normalized.charityPct}%.`),
  };
}

export function continueAsChild(
  state: GameState,
  childId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const child = state.relationships.find((r) => r.id === childId && r.role === 'Child' && r.alive);
  if (!child) return { ok: false, state, error: 'Select a living child to inherit the dynasty.' };

  const netWorth = getNetWorth(state);
  const liquidCash = getTotalBankBalances(state);
  const will = state.will ?? { spousePct: 50, childrenPct: 50, charityPct: 0 };
  const livingChildrenCount = Math.max(1, state.relationships.filter((r) => r.role === 'Child' && r.alive).length);
  const hasSpouse = state.relationships.some((r) => r.role === 'Spouse' && r.alive);

  const effectiveChildPct = hasSpouse ? will.childrenPct / 100 : (will.spousePct + will.childrenPct) / 100;
  const grossEstate = Math.max(0, liquidCash);
  const taxableEstate = Math.max(0, netWorth - 250000);
  const estateTax = Math.round(taxableEstate * 0.12);
  const inheritedCash = Math.max(500, Math.round((grossEstate - estateTax * 0.4) * (effectiveChildPct / livingChildrenCount)));

  const firstName = child.name.split(' ')[0] || 'Jordan';
  const lastName = state.character.lastName;
  const heirloomAge: 0 | 14 | 18 = child.age >= 18 ? 18 : child.age >= 14 ? 14 : 0;

  let next = createNewGame({
    firstName,
    lastName,
    gender: state.character.gender,
    startingAge: heirloomAge,
    familyWealth: netWorth >= 500000 ? 'Affluent' : netWorth >= 80000 ? 'Middle Class' : 'Working Class',
    country: state.character.country ?? 'uk',
    appearance: {
      ...state.character.appearance,
      wardrobe: 'casual',
    },
    traits: state.character.traits,
    birthMonth: state.character.birthMonth,
    birthDay: state.character.birthDay,
  });

  const heirAge = Math.max(18, child.age);
  next = {
    ...next,
    character: {
      ...next.character,
      age: heirAge,
      lifeStage: heirAge < 30 ? 'Young Adult' : 'Adult',
      generation: (state.character.generation ?? 1) + 1,
      inheritedFrom: `${state.character.firstName} ${state.character.lastName}`,
    },
    accounts: next.accounts.map((a, idx) => (idx === 0 ? { ...a, balance: inheritedCash } : a)),
    ownedProperties: state.ownedProperties.map((p) => ({ ...p })),
    ownedVehicles: state.ownedVehicles.map((v) => ({ ...v })),
    ownedCrafts: (state.ownedCrafts ?? []).map((c) => ({ ...c })),
    collectiblesVault: (state.collectiblesVault ?? []).map((c) => ({ ...c })),
    charityFoundation: state.charityFoundation ? { ...state.charityFoundation } : null,
    dynastyHistory: [
      ...(state.dynastyHistory ?? []),
      ...(state.dynastyHistory?.some((d) => d.generation === (state.character.generation ?? 1))
        ? []
        : [
            {
              generation: state.character.generation ?? 1,
              fullName: `${state.character.firstName} ${state.character.lastName}`,
              ageAtEnd: state.character.age,
              careerSummary: state.specialCareer?.rankTitle || state.job?.title || 'Private Citizen',
              netWorthAtEnd: netWorth,
              ribbonTitle: state.character.endOfLifeRibbon?.title,
            },
          ]),
    ],
    businesses: state.businesses.map((b) => ({ ...b })),
    completedChallenges: [...(state.completedChallenges ?? [])],
    unlockedAchievements: [...state.unlockedAchievements],
    lifeLog: [
      {
        id: uid('log'),
        day: 1,
        age: heirAge,
        dateLabel: `Gen ${(state.character.generation ?? 1) + 1}`,
        category: 'Life',
        text: `Inherited ${formatMoney(inheritedCash)} cash${state.ownedProperties.length > 0 ? `, ${state.ownedProperties.length} properties` : ''}${state.businesses.length > 0 ? `, and ${state.businesses.length} businesses` : ''} from ${state.character.firstName} ${state.character.lastName} (after ${formatMoney(estateTax)} estate tax).`,
        isMajor: true,
      },
      ...next.lifeLog,
    ],
  };

  return {
    ok: true,
    state: evaluateChallenges(next),
    message: `Generation ${next.character.generation}: Continuing as ${firstName} ${lastName} with ${formatMoney(inheritedCash)}!`,
  };
}

// ---------- 6. WEDDINGS, PRENUP DIVORCE, CHILD SUPPORT, NETWORKING & PET TRICKS ----------

export function marryWithVenue(
  state: GameState,
  personId: string,
  venueId: string,
  withPrenup: boolean,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const partner = state.relationships.find((r) => r.id === personId && r.role === 'Partner' && r.alive);
  if (!partner) return { ok: false, state, error: 'Partner not eligible for marriage.' };
  const venue = WEDDING_VENUES.find((v) => v.id === venueId) ?? WEDDING_VENUES[0];
  const prenupFee = withPrenup ? 650 : 0;
  const pay = chargePaymentSource(state, venue.cost + prenupFee, sourceId, 'Social', `Wedding: ${venue.name}${withPrenup ? ' + Prenup' : ''}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      happiness: clamp(pay.state.character.happiness + venue.happinessBoost, 0, 100),
    },
    relationships: pay.state.relationships.map((r) =>
      r.id === personId
        ? {
            ...r,
            role: 'Spouse',
            affection: clamp(r.affection + 15, 0, 100),
            hasPrenup: withPrenup,
          }
        : r
    ),
    lifeLog: pushLog(
      pay.state,
      'Social',
      `Married ${partner.name} at ${venue.name}!${withPrenup ? ' (Prenuptial agreement signed).' : ''}`,
      true
    ),
  };
  return { ok: true, state: next, message: `Married ${partner.name} at ${venue.name}!` };
}

export function divorceWithSettlement(
  state: GameState,
  personId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const spouse = state.relationships.find((r) => r.id === personId && r.role === 'Spouse');
  if (!spouse) return { ok: false, state, error: 'Spouse not found.' };

  let next = state;
  let splitCost = 0;
  if (!spouse.hasPrenup) {
    const liquid = Math.max(0, getTotalBankBalances(state));
    splitCost = Math.round(liquid * 0.35);
    if (splitCost > 0 && next.accounts[0]) {
      const pRes = chargePaymentSource(next, Math.min(splitCost, next.accounts[0].balance), next.accounts[0].id, 'Social', `Divorce settlement to ${spouse.name}`);
      if (pRes.ok) next = pRes.state;
    }
  }

  next = {
    ...next,
    character: { ...next.character, happiness: clamp(next.character.happiness - 14, 0, 100) },
    relationships: next.relationships.filter((r) => r.id !== personId),
    lifeLog: pushLog(
      next,
      'Social',
      spouse.hasPrenup
        ? `Divorced ${spouse.name} — Prenup shielded your personal assets!`
        : `Divorced ${spouse.name} — Asset division cost ${formatMoney(splitCost)}.`,
      true
    ),
  };

  return {
    ok: true,
    state: next,
    message: spouse.hasPrenup ? 'Divorced cleanly under Prenup!' : `Divorced — settled ${formatMoney(splitCost)}.`,
  };
}

export function supportChildAction(
  state: GameState,
  childId: string,
  action: 'pay_tuition' | 'youth_camp' | 'career_launch',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const child = state.relationships.find((r) => r.id === childId && r.role === 'Child' && r.alive);
  if (!child) return { ok: false, state, error: 'Child not found.' };

  const cfg =
    action === 'pay_tuition'
      ? { cost: 1200, label: 'Private Academy Tuition', occ: child.age >= 18 ? 'Honors University Scholar' : 'Honors Student', boost: 10 }
      : action === 'youth_camp'
      ? { cost: 350, label: 'Sports & Arts Camp', occ: child.occupation, boost: 8 }
      : { cost: 2500, label: 'Graduate Career Launch Fund', occ: 'Corporate Associate', boost: 12 };

  if (action === 'career_launch' && child.age < 18) {
    return { ok: false, state, error: 'Child must be 18+ for career launch support.' };
  }

  const pay = chargePaymentSource(state, cfg.cost, sourceId, 'Social', `${cfg.label} for ${child.name}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    relationships: pay.state.relationships.map((r) =>
      r.id === childId
        ? { ...r, affection: clamp(r.affection + cfg.boost, 0, 100), occupation: cfg.occ }
        : r
    ),
    lifeLog: pushLog(pay.state, 'Social', `Sponsored ${cfg.label} for ${child.name} (${formatMoney(cfg.cost)}).`),
  };

  return { ok: true, state: next, message: `Supported ${child.name} (${cfg.label})!` };
}

export function networkRelationshipAction(
  state: GameState,
  personId: string,
  action: 'job_referral' | 'emergency_loan'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const person = state.relationships.find((r) => r.id === personId && r.alive);
  if (!person) return { ok: false, state, error: 'Contact unavailable.' };
  if (person.affection < 60) {
    return { ok: false, state, error: `Requires 60%+ relationship bond with ${person.name}.` };
  }

  if (action === 'job_referral') {
    let next = { ...state };
    if (next.job) {
      next.job = { ...next.job, performance: clamp(next.job.performance + 10, 0, 100) };
    }
    next.character = {
      ...next.character,
      skills: { ...next.character.skills, communication: clamp(next.character.skills.communication + 2, 0, 100) },
    };
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection - 4, 0, 100) } : r
    );
    next.lifeLog = pushLog(next, 'Career', `${person.name} wrote a strong professional endorsement (+10% Performance).`);
    return { ok: true, state: next, message: `${person.name} boosted your career standing!` };
  }

  const loanAmt = 600;
  let next = creditAccount(state, loanAmt, null, 'Social', `Friendly cash boost from ${person.name}`);
  next = {
    ...next,
    relationships: next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection - 8, 0, 100) } : r
    ),
    lifeLog: pushLog(next, 'Social', `Borrowed ${formatMoney(loanAmt)} from ${person.name}.`),
  };
  return { ok: true, state: next, message: `Received ${formatMoney(loanAmt)} from ${person.name}!` };
}

const PET_TRICKS = ['Sit & Stay', 'Roll Over', 'High Five', 'Speak on Cue', 'Agility Course'];

export function trainPetTrick(
  state: GameState,
  petId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const pet = state.relationships.find((r) => r.id === petId && r.role === 'Pet' && r.alive);
  if (!pet) return { ok: false, state, error: 'Pet unavailable.' };
  const learned = pet.tricksLearned ?? [];
  const nextTrick = PET_TRICKS.find((t) => !learned.includes(t));

  const next: GameState = {
    ...state,
    character: { ...state.character, happiness: clamp(state.character.happiness + 4, 0, 100) },
    relationships: state.relationships.map((r) =>
      r.id === petId
        ? {
            ...r,
            obedience: clamp((r.obedience ?? 25) + 18, 0, 100),
            affection: clamp(r.affection + 6, 0, 100),
            tricksLearned: nextTrick ? [...learned, nextTrick] : learned,
          }
        : r
    ),
    lifeLog: pushLog(
      state,
      'Social',
      nextTrick ? `Trained ${pet.name} a new trick: "${nextTrick}"!` : `Practiced obedience drills with ${pet.name}.`
    ),
  };
  return {
    ok: true,
    state: next,
    message: nextTrick ? `${pet.name} mastered "${nextTrick}"!` : `${pet.name} obedience improved!`,
  };
}

// ---------- 7. BUSINESS OPS & REAL ESTATE MANAGER ----------

export function performAdvancedBusinessOp(
  state: GameState,
  bizId: string,
  op: 'product_launch' | 'pr_campaign' | 'take_public_ipo',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };

  if (op === 'product_launch') {
    return launchBusinessProduct(state, bizId, `${biz.industry} Flagship v${(biz.products?.length ?? 0) + 1}`, 'Flagship', sourceId);
  }

  if (op === 'pr_campaign') {
    return runBusinessMarketingCampaign(state, bizId, 'Social', sourceId);
  }

  // IPO
  if (biz.isPublicIPO) return { ok: false, state, error: `${biz.name} is already publicly traded!` };
  if (biz.level < 3 && biz.valuation < 150000) {
    return { ok: false, state, error: 'Requires Level 3+ or $150,000+ valuation to take public via IPO.' };
  }
  const ticker = biz.name.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'MRDN';
  const ipoProceeds = Math.round(biz.valuation * 0.45);
  const newVal = Math.round(biz.valuation * 1.38);
  const initSharePrice = Math.max(15, Math.round((newVal / 10000) * 100) / 100);
  let next = creditAccount(state, ipoProceeds, null, 'Business', `IPO Capital Raise (${ticker}): ${biz.name}`);
  next = {
    ...next,
    businesses: next.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            isPublicIPO: true,
            stockTicker: ticker,
            valuation: newVal,
            reputation: clamp(b.reputation + 15, 0, 100),
            sharePrice: initSharePrice,
            shareHistory: [Math.round(initSharePrice * 0.92 * 100) / 100, initSharePrice],
            dividendYieldPct: 2.8,
          }
        : b
    ),
    character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 12, 0, 100) },
    lifeLog: pushLog(next, 'Career', `Took ${biz.name} ($${ticker}) PUBLIC via IPO! Raised ${formatMoney(ipoProceeds)}.`, true),
  };
  return { ok: true, state: evaluateChallenges(next), message: `IPO Listed ($${ticker} @ $${initSharePrice.toFixed(2)})! Raised ${formatMoney(ipoProceeds)}!` };
}

export function launchBusinessProduct(
  state: GameState,
  bizId: string,
  productName: string,
  tier: 'MVP' | 'Flagship' | 'Enterprise',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };

  const cfg =
    tier === 'MVP'
      ? { cost: 2500, baseBoost: 650, rep: 5, valMult: 1.09 }
      : tier === 'Flagship'
      ? { cost: 6500, baseBoost: 1650, rep: 9, valMult: 1.18 }
      : { cost: 14000, baseBoost: 3600, rep: 14, valMult: 1.28 };

  const pay = chargePaymentSource(state, cfg.cost, sourceId, 'Business', `${tier} R&D Launch (${biz.name}): ${productName}`);
  if (!pay.ok) return pay;

  const skillBonus = Math.round(
    (pay.state.character.skills.tech + pay.state.character.skills.creativity + pay.state.character.skills.management) / 6
  );
  const quality = clamp(52 + skillBonus + Math.floor(Math.random() * 14), 50, 100);
  const monthlyBoost = Math.round(cfg.baseBoost * (0.85 + quality / 140));
  const cleanName = productName.trim() || `${biz.industry} ${tier} Release`;

  const next: GameState = {
    ...pay.state,
    businesses: pay.state.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            monthlyRevenue: b.monthlyRevenue + monthlyBoost,
            valuation: Math.round(b.valuation * cfg.valMult),
            reputation: clamp(b.reputation + cfg.rep, 0, 100),
            products: [
              {
                id: uid('prod'),
                name: cleanName,
                tier,
                monthlyBoost,
                quality,
                launchedYear: pay.state.economy.year,
              },
              ...(b.products ?? []),
            ],
          }
        : b
    ),
    lifeLog: pushLog(
      pay.state,
      'Career',
      `Launched ${tier} product "${cleanName}" at ${biz.name} (Quality ${quality}%, +${formatMoney(monthlyBoost)}/mo)!`,
      tier !== 'MVP'
    ),
  };
  return {
    ok: true,
    state: evaluateChallenges(next),
    message: `Launched "${cleanName}" (${quality}% Quality, +${formatMoney(monthlyBoost)}/mo)!`,
  };
}

export function setBusinessWageTier(
  state: GameState,
  bizId: string,
  tier: 'Frugal' | 'Competitive' | 'Generous'
): GameState {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return state;
  const moraleShift = tier === 'Generous' ? 6 : tier === 'Frugal' ? -6 : 1;
  return {
    ...state,
    businesses: state.businesses.map((b) =>
      b.id === bizId
        ? { ...b, wageTier: tier, morale: clamp((b.morale ?? 76) + moraleShift, 10, 100) }
        : b
    ),
    lifeLog: pushLog(state, 'Career', `Set ${biz.name} compensation policy to ${tier} tier.`),
  };
}

export function runTeamMoraleRetreat(
  state: GameState,
  bizId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };
  const cost = 900 + biz.employees * 180;
  const pay = chargePaymentSource(state, cost, sourceId, 'Business', `Executive Team Retreat: ${biz.name}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    businesses: pay.state.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            morale: clamp((b.morale ?? 76) + 18, 10, 100),
            reputation: clamp(b.reputation + 4, 0, 100),
          }
        : b
    ),
    lifeLog: pushLog(pay.state, 'Career', `Hosted team summit for ${biz.name} (+18% Staff Morale).`),
  };
  return { ok: true, state: next, message: `Team summit energized ${biz.name} (+18% Morale)!` };
}

export function runBusinessMarketingCampaign(
  state: GameState,
  bizId: string,
  campaignType: 'Social' | 'Billboard' | 'Global',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };

  const cfg =
    campaignType === 'Social'
      ? { cost: 2200, months: 3, rep: 8, label: 'Social Blitz (+22% rev, 3m)' }
      : campaignType === 'Billboard'
      ? { cost: 5200, months: 5, rep: 14, label: 'Metro Billboard Takeover (5m)' }
      : { cost: 11500, months: 8, rep: 20, label: 'Global Brand Campaign (8m)' };

  const pay = chargePaymentSource(state, cfg.cost, sourceId, 'Business', `${cfg.label}: ${biz.name}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    businesses: pay.state.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            activeCampaign: cfg.label,
            campaignMonthsLeft: (b.campaignMonthsLeft ?? 0) + cfg.months,
            reputation: clamp(b.reputation + cfg.rep, 0, 100),
            monthlyRevenue: Math.round(b.monthlyRevenue * 1.12),
          }
        : b
    ),
    character: {
      ...pay.state.character,
      fame: clamp((pay.state.character.fame ?? 0) + (campaignType === 'Global' ? 5 : 2), 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Career', `Launched ${cfg.label} for ${biz.name} (+${cfg.rep} Rep).`),
  };
  return { ok: true, state: next, message: `Campaign live for ${cfg.months} months (+${cfg.rep} Rep)!` };
}

export function expandBusinessBranch(
  state: GameState,
  bizId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };
  const branches = biz.branches ?? 1;
  const cost = Math.round(16000 * Math.pow(1.4, branches - 1));
  const pay = chargePaymentSource(state, cost, sourceId, 'Business', `Opened Branch #${branches + 1}: ${biz.name}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    businesses: pay.state.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            branches: branches + 1,
            employees: b.employees + 2,
            valuation: Math.round(b.valuation * 1.26),
            reputation: clamp(b.reputation + 6, 0, 100),
          }
        : b
    ),
    lifeLog: pushLog(pay.state, 'Career', `Opened Branch #${branches + 1} for ${biz.name} (+2 Staff, +26% Valuation)!`, true),
  };
  return { ok: true, state: evaluateChallenges(next), message: `Branch #${branches + 1} opened!` };
}

export function pitchB2BContract(
  state: GameState,
  bizId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };
  if (state.character.energy < 16) return { ok: false, state, error: 'Too fatigued to pitch enterprise buyers — rest first.' };

  const c = state.character;
  const pitchScore = c.skills.management * 0.4 + c.skills.communication * 0.4 + biz.reputation * 0.35 + Math.random() * 25;
  const won = pitchScore >= 52;
  const energyState: GameState = {
    ...state,
    character: {
      ...c,
      energy: clamp(c.energy - 16, 0, 100),
      skills: {
        ...c.skills,
        management: clamp(c.skills.management + 1, 0, 100),
        communication: clamp(c.skills.communication + 1, 0, 100),
      },
    },
  };

  if (!won) {
    return {
      ok: false,
      state: {
        ...energyState,
        lifeLog: pushLog(energyState, 'Career', `Enterprise contract pitch for ${biz.name} passed to a competitor.`),
      },
      error: 'Client passed this round — boost Reputation or Management & Communication skills!',
    };
  }

  const payout = Math.round(3200 + biz.level * 1800 + (biz.branches ?? 1) * 1400 + Math.random() * 2600);
  let next = creditAccount(energyState, payout, null, 'Business', `B2B Enterprise Contract: ${biz.name}`);
  next = {
    ...next,
    businesses: next.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            contractsCompleted: (b.contractsCompleted ?? 0) + 1,
            reputation: clamp(b.reputation + 5, 0, 100),
            valuation: Math.round(b.valuation * 1.05),
          }
        : b
    ),
    lifeLog: pushLog(next, 'Career', `Closed enterprise B2B contract for ${biz.name} (+${formatMoney(payout)})!`),
  };
  return { ok: true, state: evaluateChallenges(next), message: `Signed B2B contract for ${formatMoney(payout)}!` };
}

export function acquireCompetitor(
  state: GameState,
  bizId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };
  const cost = Math.max(24000, Math.round(biz.valuation * 0.42));
  const pay = chargePaymentSource(state, cost, sourceId, 'Business', `M&A Competitor Acquisition (${biz.name})`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    businesses: pay.state.businesses.map((b) =>
      b.id === bizId
        ? {
            ...b,
            employees: b.employees + 3,
            branches: (b.branches ?? 1) + 1,
            valuation: Math.round(b.valuation * 1.34),
            monthlyRevenue: Math.round(b.monthlyRevenue * 1.24),
            reputation: clamp(b.reputation + 10, 0, 100),
          }
        : b
    ),
    lifeLog: pushLog(pay.state, 'Career', `${biz.name} acquired a regional competitor for ${formatMoney(cost)} (+1 Branch, +34% Valuation)!`, true),
  };
  return { ok: true, state: evaluateChallenges(next), message: `Acquired competitor! Added +1 Branch & +34% Valuation!` };
}

export function togglePropertyManager(state: GameState, instanceId: string): GameState {
  const target = state.ownedProperties.find((p) => p.instanceId === instanceId);
  if (!target) return state;
  const nextVal = !target.hasManager;
  return {
    ...state,
    ownedProperties: state.ownedProperties.map((p) =>
      p.instanceId === instanceId ? { ...p, hasManager: nextVal } : p
    ),
    lifeLog: pushLog(state, 'Market', `${nextVal ? 'Hired' : 'Removed'} Property Manager for ${target.name}.`),
  };
}

// ---------- 8. VEHICLE GARAGE, TUNING & RACING ----------

export function repairVehicle(
  state: GameState,
  instanceId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const veh = state.ownedVehicles.find((v) => v.instanceId === instanceId);
  if (!veh) return { ok: false, state, error: 'Vehicle not found.' };
  if (veh.condition >= 98) return { ok: false, state, error: 'Vehicle is already in mint condition.' };
  const cost = Math.max(180, Math.round((100 - veh.condition) * 28));
  const pay = chargePaymentSource(state, cost, sourceId, 'Vehicle', `Mechanical overhaul: ${veh.model}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    ownedVehicles: pay.state.ownedVehicles.map((v) =>
      v.instanceId === instanceId ? { ...v, condition: 100 } : v
    ),
    lifeLog: pushLog(pay.state, 'Market', `Restored ${veh.model} to 100% condition for ${formatMoney(cost)}.`),
  };
  return { ok: true, state: next, message: `${veh.model} restored to 100% condition!` };
}

export function tuneVehicle(
  state: GameState,
  instanceId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const veh = state.ownedVehicles.find((v) => v.instanceId === instanceId);
  if (!veh) return { ok: false, state, error: 'Vehicle not found.' };
  const lvl = veh.tuningLevel ?? 0;
  if (lvl >= 3) return { ok: false, state, error: 'Max Stage 3 Performance Tune already installed.' };

  const cost = (lvl + 1) * 2200;
  const pay = chargePaymentSource(state, cost, sourceId, 'Vehicle', `Stage ${lvl + 1} ECU & Aero Tune: ${veh.model}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    ownedVehicles: pay.state.ownedVehicles.map((v) =>
      v.instanceId === instanceId
        ? {
            ...v,
            tuningLevel: lvl + 1,
            horsepower: Math.round((v.horsepower ?? 150) * 1.16),
            topSpeedMph: Math.round((v.topSpeedMph ?? 120) + 12),
            zeroToSixtySec: Math.max(1.8, Math.round(((v.zeroToSixtySec ?? 7.5) - 0.6) * 10) / 10),
          }
        : v
    ),
    lifeLog: pushLog(pay.state, 'Market', `Installed Stage ${lvl + 1} Performance Tune on ${veh.model}.`),
  };
  return { ok: true, state: next, message: `Stage ${lvl + 1} Tune installed (+16% HP, +12 mph)!` };
}

export function competeVehicleRace(
  state: GameState,
  instanceId: string,
  mode: 'track_day' | 'street_race',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const veh = state.ownedVehicles.find((v) => v.instanceId === instanceId);
  if (!veh) return { ok: false, state, error: 'Vehicle not found.' };
  if (veh.condition < 30) return { ok: false, state, error: 'Vehicle condition too low (<30%). Repair it first!' };
  if (state.character.energy < 15) return { ok: false, state, error: 'Low energy — rest first.' };

  const entryFee = mode === 'track_day' ? 250 : 500;
  const pay = chargePaymentSource(state, entryFee, sourceId, 'Vehicle', `${mode === 'track_day' ? 'Circuit Track Day' : 'Underground Street Race'}: ${veh.model}`);
  if (!pay.ok) return pay;

  let next = pay.state;
  const hp = veh.horsepower ?? 150;
  const zeroSixty = veh.zeroToSixtySec ?? 7.5;
  const winOdds = clamp(0.35 + hp / 1200 + (10 - zeroSixty) * 0.04 + (veh.tuningLevel ?? 0) * 0.07, 0.25, 0.88);
  const won = Math.random() < winOdds;

  next.ownedVehicles = next.ownedVehicles.map((v) =>
    v.instanceId === instanceId
      ? {
          ...v,
          condition: clamp(v.condition - (mode === 'track_day' ? 5 : 9), 10, 100),
          mileage: v.mileage + 35,
          racesWon: won ? (v.racesWon ?? 0) + 1 : v.racesWon ?? 0,
        }
      : v
  );
  next.character = {
    ...next.character,
    energy: clamp(next.character.energy - 15, 0, 100),
    happiness: clamp(next.character.happiness + (won ? 9 : 2), 0, 100),
  };

  if (won) {
    const purse = mode === 'track_day' ? Math.round(950 + hp * 2.5) : Math.round(2400 + hp * 4.5);
    next = creditAccount(next, purse, null, 'Vehicle', `1st Place Purse (${veh.model})`);
    next = {
      ...next,
      lifeLog: pushLog(next, 'Market', `WON ${mode === 'track_day' ? 'Track Day' : 'Street Race'} in ${veh.model}! Purse: ${formatMoney(purse)}.`),
    };
    return { ok: true, state: evaluateChallenges(next), message: `1st Place! Won ${formatMoney(purse)}!` };
  }

  if (mode === 'street_race' && Math.random() < 0.22) {
    next = {
      ...next,
      character: { ...next.character, notoriety: clamp((next.character.notoriety ?? 0) + 12, 0, 100) },
      lifeLog: pushLog(next, 'Market', `Lost street race in ${veh.model} and drew police attention (+12% Heat).`),
    };
    return { ok: false, state: next, error: 'Placed 3rd and flagged by traffic patrol (+12% Heat).' };
  }

  return { ok: true, state: { ...next, lifeLog: pushLog(next, 'Market', `Competed at track in ${veh.model} (Finished P3).`) }, message: 'Finished P3 — tune or upgrade for more speed!' };
}

// ---------- 9. CASINO, LOTTERY, AUCTIONS & PAWN SHOP ----------

function maybeTriggerGamblingAddiction(state: GameState): GameState {
  const existing = state.character.addictions ?? [];
  if (existing.includes('Gambling Compulsion') || Math.random() > 0.09) return state;
  return {
    ...state,
    character: {
      ...state.character,
      addictions: [...existing, 'Gambling Compulsion'],
    },
    phone: {
      ...state.phone,
      notifications: pushNotification(state, 'fitpulse', 'Wellness Alert: Gambling Compulsion', 'Frequent high-stakes wagering triggered a Gambling Compulsion. Visit Rehab in Wellness.', {
        category: 'Health',
        severity: 'warning',
      }),
    },
    lifeLog: pushLog(state, 'Life', 'Developed Gambling Compulsion — inpatient Rehab recommended in Wellness.', true),
  };
}

export function playBlackjackResult(
  state: GameState,
  wager: number,
  payoutMultiplier: 0 | 1 | 2 | 2.5,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const pay = chargePaymentSource(state, wager, sourceId, 'Social', `Casino Blackjack wager`);
  if (!pay.ok) return pay;

  let next = maybeTriggerGamblingAddiction(pay.state);
  const returned = Math.round(wager * payoutMultiplier);
  if (returned > 0) {
    next = creditAccount(next, returned, null, 'Social', `Blackjack payout (${payoutMultiplier}x)`);
  }
  const net = returned - wager;
  next = {
    ...next,
    character: { ...next.character, happiness: clamp(next.character.happiness + (net > 0 ? 5 : net < 0 ? -3 : 0), 0, 100) },
    lifeLog: pushLog(next, 'Finance', `Blackjack hand: Wagered ${formatMoney(wager)}, collected ${formatMoney(returned)}.`),
  };

  return {
    ok: true,
    state: next,
    message: net > 0 ? `Won +${formatMoney(net)} net!` : net === 0 ? 'Push — stake returned.' : `House won ${formatMoney(wager)}.`,
  };
}

export function playRouletteSpin(
  state: GameState,
  wager: number,
  betType: 'red' | 'black' | 'green',
  sourceId: string
): { ok: boolean; state: GameState; rolledNumber?: number; rolledColor?: 'red' | 'black' | 'green'; error?: string; message?: string } {
  const pay = chargePaymentSource(state, wager, sourceId, 'Social', `Casino Roulette spin (${betType})`);
  if (!pay.ok) return pay;

  const num = Math.floor(Math.random() * 37); // 0..36
  const redNums = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const color: 'red' | 'black' | 'green' = num === 0 ? 'green' : redNums.has(num) ? 'red' : 'black';

  let next = maybeTriggerGamblingAddiction(pay.state);
  let wonAmt = 0;
  if (color === betType) {
    wonAmt = betType === 'green' ? wager * 36 : wager * 2;
    next = creditAccount(next, wonAmt, null, 'Social', `Roulette win #${num} (${color})`);
  }

  next = {
    ...next,
    lifeLog: pushLog(next, 'Finance', `Roulette landed on ${num} (${color}) — ${wonAmt > 0 ? `won ${formatMoney(wonAmt)}` : 'lost stake'}.`),
  };

  return {
    ok: true,
    state: next,
    rolledNumber: num,
    rolledColor: color,
    message: wonAmt > 0 ? `Landed ${num} (${color})! Won ${formatMoney(wonAmt)}!` : `Landed ${num} (${color}) — better luck next spin.`,
  };
}

export function buyLotteryTicket(
  state: GameState,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const cost = 25;
  const pay = chargePaymentSource(state, cost, sourceId, 'Social', 'Meridian Mega Lotto Ticket');
  if (!pay.ok) return pay;

  let next = pay.state;
  const roll = Math.random();
  let prize = 0;
  if (roll < 0.002) prize = 1_500_000;
  else if (roll < 0.025) prize = 4500;
  else if (roll < 0.14) prize = 120;

  if (prize > 0) {
    next = creditAccount(next, prize, null, 'Social', `Mega Lotto Prize Winner!`);
    next = {
      ...next,
      character: { ...next.character, happiness: clamp(next.character.happiness + (prize >= 1000 ? 25 : 5), 0, 100) },
      lifeLog: pushLog(next, 'Finance', `Mega Lotto WIN: ${formatMoney(prize)}!`, prize >= 4000),
    };
    return { ok: true, state: next, message: `LOTTO WIN! Collected ${formatMoney(prize)}!` };
  }

  return { ok: true, state: next, message: 'No matching numbers on this ticket ($25).' };
}

export function bidAuctionLot(
  state: GameState,
  lotId: string,
  bidAmount: number,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const pool = state.auctionLots && state.auctionLots.length > 0 ? state.auctionLots : AUCTION_LOTS_POOL;
  const lot = pool.find((l) => l.id === lotId);
  if (!lot) return { ok: false, state, error: 'Lot already sold.' };
  if (bidAmount < lot.openingBid) return { ok: false, state, error: `Minimum bid is ${formatMoney(lot.openingBid)}.` };

  const pay = chargePaymentSource(state, bidAmount, sourceId, 'Shopping', `Estate Auction Win: ${lot.name}`);
  if (!pay.ok) return pay;

  const newItem = {
    id: lot.id,
    name: lot.name,
    brand: lot.brand,
    category: lot.category,
    price: lot.estimatedValue,
    quality: lot.quality,
    happinessBoost: lot.happinessBoost,
    looksBoost: lot.looksBoost,
    description: lot.description,
    instanceId: uid('item'),
    condition: 100,
    purchasedDay: pay.state.economy.totalDays,
  };

  const remaining = pool.filter((l) => l.id !== lotId);
  const next: GameState = {
    ...pay.state,
    auctionLots: remaining,
    inventory: [newItem, ...pay.state.inventory],
    character: {
      ...pay.state.character,
      happiness: clamp(pay.state.character.happiness + lot.happinessBoost, 0, 100),
      looks: clamp(pay.state.character.looks + lot.looksBoost, 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Finance', `Won Estate Auction "${lot.name}" for ${formatMoney(bidAmount)} (Est. ${formatMoney(lot.estimatedValue)}).`, true),
  };
  return { ok: true, state: next, message: `Won "${lot.name}" at auction for ${formatMoney(bidAmount)}!` };
}

export function pawnShopItem(
  state: GameState,
  instanceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const item = state.inventory.find((i) => i.instanceId === instanceId);
  if (!item) return { ok: false, state, error: 'Item not found.' };
  const pawnCash = Math.round(item.price * 0.48);
  let next = creditAccount(state, pawnCash, null, 'Shopping', `Pawn Shop instant cash: ${item.name}`);
  next = {
    ...next,
    inventory: next.inventory.filter((i) => i.instanceId !== instanceId),
    lifeLog: pushLog(next, 'Finance', `Pawned ${item.name} for ${formatMoney(pawnCash)} instant cash.`),
  };
  return { ok: true, state: next, message: `Pawned ${item.name} for ${formatMoney(pawnCash)}!` };
}

// ---------- 10. TRAVEL, EMIGRATION, WELLNESS, WARDROBE, RIVALS & PHONE OS ----------

export function bookVacation(
  state: GameState,
  packageId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const pkg = VACATION_PACKAGES.find((v) => v.id === packageId);
  if (!pkg) return { ok: false, state, error: 'Package not found.' };
  const pay = chargePaymentSource(state, pkg.cost, sourceId, 'Social', `Vacation: ${pkg.destination}`);
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      happiness: clamp(pay.state.character.happiness + pkg.happinessBoost, 0, 100),
      health: clamp(pay.state.character.health + pkg.healthBoost, 0, 100),
      looks: clamp(pay.state.character.looks + pkg.looksBoost, 0, 100),
      energy: clamp(pay.state.character.energy + 25, 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Life', `Traveled to ${pkg.destination} (+${pkg.happinessBoost} Happy, +${pkg.healthBoost} Health).`),
  };
  return { ok: true, state: next, message: `Returned refreshed from ${pkg.destination}!` };
}

export function emigrateToCountry(
  state: GameState,
  targetCountry: CountryId,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (state.character.age < 18) return { ok: false, state, error: 'Must be 18+ to emigrate independently.' };
  if (state.character.country === targetCountry) return { ok: false, state, error: 'You already reside here.' };
  if ((state.character.prisonMonthsLeft ?? 0) > 0) return { ok: false, state, error: 'Cannot emigrate while serving sentence.' };

  const fee = IMMIGRATION_FEES[targetCountry]?.visaFee ?? 2500;
  const sys = COUNTRY_SYSTEMS[targetCountry];
  if (!sys) return { ok: false, state, error: 'Country unavailable.' };

  const pay = chargePaymentSource(state, fee, sourceId, 'Bills', `Visa & Relocation to ${sys.name}`);
  if (!pay.ok) return pay;

  const duals = Array.from(new Set([...(pay.state.character.dualCitizenship ?? []), targetCountry]));
  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      country: targetCountry,
      dualCitizenship: duals,
      happiness: clamp(pay.state.character.happiness + 8, 0, 100),
    },
    economy: {
      ...pay.state.economy,
      incomeTaxRateEffective: sys.incomeTaxRate,
      salesTaxRate: sys.salesTaxRate,
      capitalGainsTaxRate: sys.capitalGainsTaxRate,
    },
    lifeLog: pushLog(pay.state, 'Life', `Emigrated to ${sys.name}! Tax rate updated to ${Math.round(sys.incomeTaxRate * 100)}%.`, true),
  };
  return { ok: true, state: evaluateChallenges(next), message: `Relocated to ${sys.name}! (${sys.taxSummary})` };
}

export function performWellnessProcedure(
  state: GameState,
  procId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const proc = WELLNESS_PROCEDURES.find((p) => p.id === procId);
  if (!proc) return { ok: false, state, error: 'Procedure unavailable.' };
  const pay = chargePaymentSource(state, proc.cost, sourceId, 'Bills', `Clinic: ${proc.name}`);
  if (!pay.ok) return pay;

  const c = { ...pay.state.character };
  c.health = clamp(c.health + proc.healthDelta, 0, 100);
  c.happiness = clamp(c.happiness + proc.happinessDelta, 0, 100);
  c.looks = clamp(c.looks + proc.looksDelta, 0, 100);
  if (proc.clearsAddiction) {
    c.addictions = [];
  }

  const next: GameState = {
    ...pay.state,
    character: c,
    lifeLog: pushLog(
      pay.state,
      'Life',
      proc.clearsAddiction
        ? `Completed ${proc.name} and cured all addictions!`
        : `Completed ${proc.name} (+${proc.healthDelta} Health, +${proc.looksDelta} Looks).`,
      !!proc.clearsAddiction
    ),
  };
  return {
    ok: true,
    state: next,
    message: proc.clearsAddiction ? 'Rehab complete — addictions cured!' : `${proc.name} complete!`,
  };
}

export function equipWardrobe(
  state: GameState,
  wardrobe: NonNullable<CharacterAppearance['wardrobe']>
): GameState {
  const looksBonus = wardrobe === 'luxury' || wardrobe === 'suit' ? 2 : 0;
  return {
    ...state,
    character: {
      ...state.character,
      looks: clamp(state.character.looks + looksBonus, 0, 100),
      appearance: {
        ...state.character.appearance,
        wardrobe,
      },
    },
    lifeLog: pushLog(state, 'Life', `Changed wardrobe style to ${wardrobe.toUpperCase()}.`),
  };
}

export function interactWithRival(
  state: GameState,
  rivalId: string,
  action: 'outperform' | 'truce' | 'challenge'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const rivals = state.rivals ?? [];
  const rival = rivals.find((r) => r.id === rivalId);
  if (!rival) return { ok: false, state, error: 'Rival not found.' };
  if (state.character.energy < 12) return { ok: false, state, error: 'Low energy — rest first.' };

  const c = { ...state.character, energy: clamp(state.character.energy - 12, 0, 100) };
  let next: GameState = { ...state, character: c };

  if (action === 'truce') {
    next.rivals = rivals.map((r) => (r.id === rivalId ? { ...r, status: 'Truce', hostility: 10 } : r));
    c.happiness = clamp(c.happiness + 4, 0, 100);
    next.lifeLog = pushLog(next, 'Social', `Called a professional truce with rival ${rival.name}.`);
    return { ok: true, state: next, message: `Reached a truce with ${rival.name}.` };
  }

  const playerScore = (c.intelligence + c.skills.communication + c.skills.management) / 3 + Math.random() * 25;
  const won = playerScore >= rival.skillLevel;
  if (won) {
    next.rivals = rivals.map((r) => (r.id === rivalId ? { ...r, status: 'Outperformed', hostility: 20 } : r));
    if (next.job) next.job = { ...next.job, performance: clamp(next.job.performance + 12, 0, 100) };
    if (next.specialCareer) next.specialCareer = { ...next.specialCareer, reputation: clamp(next.specialCareer.reputation + 8, 0, 100) };
    next.lifeLog = pushLog(next, 'Career', `Outshined rival ${rival.name} in front of leadership (+12% Perf / +8% Rep)!`);
    return { ok: true, state: next, message: `Outperformed ${rival.name}!` };
  }

  c.happiness = clamp(c.happiness - 6, 0, 100);
  next.rivals = rivals.map((r) => (r.id === rivalId ? { ...r, hostility: clamp(r.hostility + 15, 0, 100) } : r));
  return { ok: false, state: next, error: `${rival.name} edged ahead this round — build your skills!` };
}

export function swipeDatingApp(
  state: GameState,
  candidate: DatingCandidate,
  decision: 'like' | 'pass' | 'superlike'
): { ok: boolean; state: GameState; matched: boolean; message: string } {
  if (decision === 'pass') {
    return { ok: true, state, matched: false, message: `Passed on ${candidate.name}.` };
  }
  const already = state.relationships.some((r) => r.name === candidate.name);
  if (already) {
    return { ok: true, state, matched: false, message: `${candidate.name} is already in your circle.` };
  }

  const isSuper = decision === 'superlike';
  const matchRoll = isSuper || Math.random() < clamp((state.character.looks + candidate.compatibility) / 165, 0.45, 0.94);
  if (!matchRoll) {
    return { ok: true, state, matched: false, message: `Sent a like to ${candidate.name} — awaiting reply.` };
  }

  const newPartner = {
    id: uid('rel'),
    name: candidate.name,
    role: 'Partner' as const,
    age: Math.max(18, state.character.age + candidate.ageOffset),
    affection: isSuper ? 78 : 72,
    wealthTier: candidate.wealthTier,
    occupation: candidate.occupation,
    alive: true,
    interests: candidate.interests,
    relationshipStage: 'Dating' as const,
    memories: [`Matched on SwipeMatch${isSuper ? ' via Super Like' : ''}`],
  };

  const next: GameState = {
    ...state,
    relationships: [newPartner, ...state.relationships],
    character: { ...state.character, happiness: clamp(state.character.happiness + (isSuper ? 8 : 6), 0, 100) },
    lifeLog: pushLog(state, 'Social', `Matched on SwipeMatch with ${candidate.name} (${candidate.occupation})!`),
  };

  return { ok: true, state: next, matched: true, message: `It's a Match with ${candidate.name}! Added to Relationships.` };
}

export function runSwiftRideDriverShift(state: GameState): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (state.ownedVehicles.length === 0) {
    return { ok: false, state, error: 'Requires owning a vehicle in your Garage to drive SwiftRide.' };
  }
  if (state.character.energy < 16) {
    return { ok: false, state, error: 'Low energy — rest first.' };
  }

  const bestCar = [...state.ownedVehicles].sort((a, b) => (b.prestige ?? 1) - (a.prestige ?? 1))[0];
  const payout = Math.round(65 + (bestCar.prestige ?? 3) * 18 + (bestCar.reliability ?? 80) * 0.4 + Math.random() * 45);
  let next = creditAccount(state, payout, null, 'Salary', `SwiftRide Driver Shift (${bestCar.model})`);
  next = {
    ...next,
    character: { ...next.character, energy: clamp(next.character.energy - 16, 0, 100) },
    ownedVehicles: next.ownedVehicles.map((v) =>
      v.instanceId === bestCar.instanceId
        ? { ...v, mileage: v.mileage + 42, condition: clamp(v.condition - 1.5, 10, 100) }
        : v
    ),
    lifeLog: pushLog(next, 'Career', `Drove SwiftRide VIP passengers in ${bestCar.model} (+${formatMoney(payout)}).`),
  };

  return { ok: true, state: next, message: `Earned ${formatMoney(payout)} driving ${bestCar.model}!` };
}

export function handleEmailScamAction(
  state: GameState,
  emailId: string,
  action: 'report' | 'click'
): { ok: boolean; state: GameState; message: string } {
  const email = state.phone.emails.find((e) => e.id === emailId);
  if (!email || email.scamHandled) return { ok: false, state, message: 'Email already handled.' };

  if (action === 'report') {
    const next: GameState = {
      ...state,
      character: {
        ...state.character,
        intelligence: clamp(state.character.intelligence + 2, 0, 100),
        skills: { ...state.character.skills, tech: clamp(state.character.skills.tech + 3, 0, 100) },
      },
      phone: {
        ...state.phone,
        emails: state.phone.emails.map((e) => (e.id === emailId ? { ...e, scamHandled: true, read: true } : e)),
      },
      lifeLog: pushLog(state, 'Finance', 'Reported phishing attempt to cyber-security (+3 Tech, +2 Smarts).'),
    };
    return { ok: true, state: next, message: 'Phishing reported! (+3 Tech, +2 Smarts)' };
  }

  // Click scam link -> fraud loss!
  const loss = Math.min(850, Math.max(75, Math.round(getTotalBankBalances(state) * 0.08)));
  let next = state;
  if (next.accounts[0] && next.accounts[0].balance >= loss) {
    const res = chargePaymentSource(next, loss, next.accounts[0].id, 'Banking', 'Unauthorized phishing debit');
    if (res.ok) next = res.state;
  }
  next = {
    ...next,
    character: { ...next.character, happiness: clamp(next.character.happiness - 8, 0, 100) },
    phone: {
      ...next.phone,
      emails: next.phone.emails.map((e) => (e.id === emailId ? { ...e, scamHandled: true, read: true } : e)),
    },
    lifeLog: pushLog(next, 'Finance', `Fell for phishing email and lost ${formatMoney(loss)}!`),
  };
  return { ok: false, state: next, message: `Phishing scam drained ${formatMoney(loss)}!` };
}

// ---------- 11. LIFE CHALLENGES EVALUATOR ----------

export function evaluateChallenges(state: GameState): GameState {
  const done = new Set(state.completedChallenges ?? []);
  const newly: string[] = [];
  const nw = getNetWorth(state);
  const c = state.character;

  const grant = (id: string) => {
    if (!done.has(id)) {
      done.add(id);
      newly.push(id);
    }
  };

  if (nw >= 2_500_000 && (c.familyWealth === 'Struggling' || c.familyWealth === 'Working Class')) {
    grant('ch_rags_to_riches');
  }
  if (
    state.businesses.some((b) => b.valuation >= 250_000) &&
    !['Bachelor Degree', 'Master Degree', 'Doctorate'].includes(c.education)
  ) {
    grant('ch_no_degree_tycoon');
  }
  if (
    (state.specialCareer && (state.specialCareer.id === 'lawyer' || state.specialCareer.id === 'judge') && (state.specialCareer.casesSolved >= 3 || state.specialCareer.trialsPresided >= 3 || state.specialCareer.level >= 4))
  ) {
    grant('ch_master_litigator');
  }
  if ((c.dualCitizenship?.length ?? 1) >= 2) {
    grant('ch_global_nomad');
  }
  if (state.relationships.filter((r) => r.role === 'Child' && r.alive).length >= 2 && nw >= 500_000) {
    grant('ch_dynasty');
  }
  if (state.ownedVehicles.reduce((s, v) => s + (v.racesWon ?? 0), 0) >= 3) {
    grant('ch_track_king');
  }
  if ((c.fame ?? 0) >= 75 && state.phone.socialFollowers >= 100_000) {
    grant('ch_celebrity');
  }
  if (state.creditProfile.score >= 820 && state.pendingBills.length === 0) {
    grant('ch_clean_slate');
  }

  if (newly.length === 0) return state;

  let next = { ...state, completedChallenges: Array.from(done) };
  for (const cid of newly) {
    next = {
      ...next,
      lifeLog: pushLog(next, 'Achievement', `Completed Life Challenge: ${cid.replace('ch_', '').replace(/_/g, ' ').toUpperCase()}!`, true),
    };
  }
  return next;
}
