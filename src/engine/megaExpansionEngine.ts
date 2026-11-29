import {
  AIRCRAFT_YACHT_CATALOG,
  BLACK_MARKET_LOTS,
  CAMPUS_CLUBS,
  COLLECTIBLE_VAULT_CATALOG,
  ER_PATIENT_CASES,
  JUDGE_BENCH_CASES,
  PODCAST_TOPICS,
  POLITICAL_BILLS_POOL,
  RACEHORSE_CATALOG,
  SPACE_MISSIONS_POOL,
  STARTUP_PITCHES_POOL,
} from '../data/megaExpansionData';
import {
  chargePaymentSource,
  clamp,
  creditAccount,
  formatMoney,
  getDateLabel,
  getNetWorth,
  pushLog,
  pushNotification,
  uid,
} from './simulationEngine';
import {
  AngelInvestment,
  CollectibleVaultItem,
  CourtCase,
  CreativeRelease,
  GameState,
  OffshoreAccountState,
  OwnedCraft,
  RacehorseAsset,
} from '../types/game';

const MAFIA_RANKS = ['Associate', 'Soldier', 'Caporegime', 'Underboss', 'Godfather'];

// #1 Surgeon ER Triage
export function handleERPatient(
  state: GameState,
  caseIndex: number,
  chosenOptionIndex: number
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'surgeon') return { ok: false, state, message: '', error: 'Surgeon career required.' };
  if (state.character.energy < 14) return { ok: false, state, message: '', error: 'Low energy — rest first.' };

  const patient = ER_PATIENT_CASES[caseIndex % ER_PATIENT_CASES.length];
  const isCorrect = chosenOptionIndex === patient.correctIndex;
  let next: GameState = {
    ...state,
    character: { ...state.character, energy: clamp(state.character.energy - 14, 0, 100) },
  };

  if (isCorrect) {
    next = creditAccount(next, patient.fee, null, 'Salary', `Surgical fee: ${patient.patientName}`);
    const newSolved = sc.casesSolved + 1;
    const nextLvl = clamp(1 + Math.floor(newSolved / 3), 1, 5);
    const ranks = ['Surgical Resident', 'Attending Surgeon', 'Lead Trauma Surgeon', 'Chief of Surgery', 'World-Renowned Pioneer'];
    next.specialCareer = {
      ...sc,
      casesSolved: newSolved,
      level: nextLvl,
      rankTitle: ranks[nextLvl - 1],
      reputation: clamp(sc.reputation + 6, 0, 100),
      monthlyBasePay: Math.round(sc.monthlyBasePay * (nextLvl > sc.level ? 1.18 : 1)),
    };
    next.lifeLog = pushLog(next, 'Career', `Successfully operated on ${patient.patientName} (+${formatMoney(patient.fee)}).`, nextLvl > sc.level);
    return { ok: true, state: next, message: `Operation successful! Earned ${formatMoney(patient.fee)}!` };
  }

  const penalty = 3500;
  const src = state.accounts[0]?.id ?? '';
  const pay = src ? chargePaymentSource(next, penalty, src, 'Bills', `Malpractice settlement: ${patient.patientName}`) : null;
  if (pay?.ok) next = pay.state;
  next.specialCareer = { ...sc, reputation: clamp(sc.reputation - 12, 0, 100) };
  next.lifeLog = pushLog(next, 'Career', `Surgical error on ${patient.patientName} led to ${formatMoney(penalty)} malpractice claim.`);
  return { ok: false, state: next, message: '', error: `Wrong procedure! Malpractice penalty ${formatMoney(penalty)}.` };
}

// #2 Astronaut Space Missions
export function runSpaceMission(
  state: GameState,
  missionId: string,
  chosenFix: string
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'astronaut') return { ok: false, state, message: '', error: 'Astronaut career required.' };
  const mission = SPACE_MISSIONS_POOL.find((m) => m.id === missionId);
  if (!mission) return { ok: false, state, message: '', error: 'Mission not found.' };
  if (sc.level < mission.minLevel) return { ok: false, state, message: '', error: `Requires Astronaut Tier ${mission.minLevel}+.` };
  if (state.character.energy < 20) return { ok: false, state, message: '', error: 'Low energy — rest first.' };

  let next: GameState = {
    ...state,
    character: { ...state.character, energy: clamp(state.character.energy - 20, 0, 100) },
  };
  const success = chosenFix === mission.correctFix;

  if (success) {
    next = creditAccount(next, mission.stipend, null, 'Salary', `Space Mission Stipend: ${mission.title}`);
    const newSolved = sc.casesSolved + 1;
    const nextLvl = clamp(1 + Math.floor(newSolved / 2), 1, 5);
    const ranks = ['Payload Specialist', 'Flight Engineer', 'EVA Mission Specialist', 'Spacecraft Commander', 'Mars Expedition Lead'];
    const missionRelease: CreativeRelease = {
      id: uid('mis'),
      title: mission.title,
      kind: 'Mission',
      year: state.economy.year,
      qualityScore: 95,
      monthlyRoyalty: 0,
      earningsTotal: mission.stipend,
      certification: 'Landmark',
    };
    next.specialCareer = {
      ...sc,
      casesSolved: newSolved,
      level: nextLvl,
      rankTitle: ranks[nextLvl - 1],
      reputation: clamp(sc.reputation + 9, 0, 100),
      monthlyBasePay: Math.round(sc.monthlyBasePay * (nextLvl > sc.level ? 1.15 : 1)),
      releases: [missionRelease, ...sc.releases].slice(0, 20),
    };
    next.character.fame = clamp((next.character.fame ?? 0) + 10, 0, 100);
    next.lifeLog = pushLog(next, 'Career', `Completed ${mission.title} at ${mission.target}! (+${formatMoney(mission.stipend)}, +10% Fame).`, true);
    return { ok: true, state: next, message: `Mission Accomplished! +${formatMoney(mission.stipend)} & +10% Fame!` };
  }

  next.character.health = clamp(next.character.health - 12, 5, 100);
  next.specialCareer = { ...sc, reputation: clamp(sc.reputation - 8, 0, 100) };
  next.lifeLog = pushLog(next, 'Career', `Mission abort on ${mission.title} after emergency handling error (-12 Health).`);
  return { ok: false, state: next, message: '', error: `Abort triggered! Wrong fix — correct action was "${mission.correctFix}".` };
}

// #3 Pro Sports Playoff & Endorsement
export function playSportsPlayoff(
  state: GameState,
  action: 'clutch_play' | 'sneaker_deal' | 'rehab_camp'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'sports') return { ok: false, state, message: '', error: 'Pro Athlete career required.' };
  if (state.character.energy < 15) return { ok: false, state, message: '', error: 'Low energy — rest first.' };

  let next: GameState = { ...state, character: { ...state.character, energy: clamp(state.character.energy - 15, 0, 100) } };
  if (action === 'rehab_camp') {
    next.character.health = clamp(next.character.health + 10, 0, 100);
    next.character.skills = { ...next.character.skills, fitness: clamp(next.character.skills.fitness + 5, 0, 100) };
    return { ok: true, state: next, message: 'Completed sports conditioning (+10 Health, +5 Fitness)!' };
  }

  if (action === 'sneaker_deal') {
    if (sc.reputation < 35) return { ok: false, state, message: '', error: 'Need 35%+ Sports Reputation for a sneaker deal.' };
    const bonus = Math.round(4500 + sc.level * 3200);
    next = creditAccount(next, bonus, null, 'Salary', 'Signature Sneaker Endorsement Bonus');
    next.character.fame = clamp((next.character.fame ?? 0) + 6, 0, 100);
    next.lifeLog = pushLog(next, 'Career', `Signed signature footwear deal (+${formatMoney(bonus)}).`);
    return { ok: true, state: next, message: `Signed endorsement for ${formatMoney(bonus)}!` };
  }

  const winProb = clamp(0.42 + state.character.skills.fitness / 210 + sc.level * 0.05, 0.35, 0.9);
  const won = Math.random() < winProb;
  if (won) {
    const purse = 12000 * sc.level;
    next = creditAccount(next, purse, null, 'Salary', 'Championship Playoff Winner Bonus');
    const wins = (sc.wins ?? 0) + 1;
    const lvl = clamp(1 + Math.floor(wins / 2), 1, 5);
    const ranks = ['Rookie Draftee', 'Starter', 'All-Star', 'MVP Contender', 'Hall of Fame Legend'];
    next.specialCareer = {
      ...sc,
      wins,
      level: lvl,
      rankTitle: ranks[lvl - 1],
      reputation: clamp(sc.reputation + 8, 0, 100),
      monthlyBasePay: Math.round(sc.monthlyBasePay * (lvl > sc.level ? 1.25 : 1)),
    };
    next.character.fame = clamp((next.character.fame ?? 0) + 8, 0, 100);
    next.lifeLog = pushLog(next, 'Career', `Won Playoff Final! (+${formatMoney(purse)}, +8% Fame).`, true);
    return { ok: true, state: next, message: `Championship Win! +${formatMoney(purse)} bonus!` };
  }

  next.specialCareer = { ...sc, losses: (sc.losses ?? 0) + 1 };
  return { ok: true, state: next, message: 'Tough playoff loss — hit training camp to sharpen Fitness!' };
}

// #4 Music Studio & World Tours
export function releaseMusicOrTour(
  state: GameState,
  action: 'record_album' | 'world_tour' | 'answer_diss',
  genre = 'Pop'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'music') return { ok: false, state, message: '', error: 'Music career required.' };
  if (state.character.energy < 16) return { ok: false, state, message: '', error: 'Low energy — rest first.' };

  let next: GameState = { ...state, character: { ...state.character, energy: clamp(state.character.energy - 16, 0, 100) } };
  if (action === 'answer_diss') {
    next.character.fame = clamp((next.character.fame ?? 0) + 5, 0, 100);
    next.specialCareer = { ...sc, reputation: clamp(sc.reputation + 5, 0, 100) };
    next.lifeLog = pushLog(next, 'Career', 'Dropped viral response track (+5% Fame & Rep).');
    return { ok: true, state: next, message: 'Response track trended #1 (+5% Fame)!' };
  }

  if (action === 'world_tour') {
    if (sc.level < 2 && sc.reputation < 40) return { ok: false, state, message: '', error: 'Reach Tier 2 or 40%+ Reputation to book a stadium tour.' };
    const gate = Math.round(18000 + sc.level * 16000 + (state.character.fame ?? 0) * 350);
    next = creditAccount(next, gate, null, 'Salary', 'World Stadium Tour Ticket & Merch Net');
    next.character.fame = clamp((next.character.fame ?? 0) + 11, 0, 100);
    next.specialCareer = { ...sc, reputation: clamp(sc.reputation + 7, 0, 100) };
    next.lifeLog = pushLog(next, 'Career', `Sold out World Stadium Tour! Grossed ${formatMoney(gate)}.`, true);
    return { ok: true, state: next, message: `World Tour grossed ${formatMoney(gate)}!` };
  }

  const quality = clamp(Math.round(45 + state.character.skills.creativity * 0.5 + Math.random() * 15), 40, 100);
  const advance = Math.round(quality * 85 * sc.level);
  const royalty = Math.round(quality * 16 * sc.level);
  next = creditAccount(next, advance, null, 'Salary', `Studio Album Advance (${genre})`);
  const lvl = clamp(1 + Math.floor((sc.releases.length + 1) / 2), 1, 5);
  const ranks = ['Bedroom Artist', 'Indie Breakthrough', 'Chart Topper', 'Platinum Headliner', 'Global Music Icon'];
  const albumRelease: CreativeRelease = {
    id: uid('alb'),
    title: `${genre} Sessions Vol. ${sc.releases.length + 1}`,
    kind: 'Album',
    year: state.economy.year,
    qualityScore: quality,
    monthlyRoyalty: royalty,
    earningsTotal: advance,
    genre,
    certification: quality >= 85 ? 'Platinum' : quality >= 70 ? 'Gold' : undefined,
  };
  next.specialCareer = {
    ...sc,
    level: lvl,
    rankTitle: ranks[lvl - 1],
    reputation: clamp(sc.reputation + 7, 0, 100),
    releases: [albumRelease, ...sc.releases].slice(0, 20),
  };
  next.lifeLog = pushLog(next, 'Career', `Dropped ${genre} album (${quality}/100 score · +${formatMoney(royalty)}/mo royalties).`, quality >= 85);
  return { ok: true, state: next, message: `Album released (${quality}/100)! +${formatMoney(advance)} advance!` };
}

// #5 Movie & TV Auditions
export function auditionOrFilmRole(
  state: GameState,
  roleKind: 'indie' | 'blockbuster',
  dealType: 'upfront' | 'royalties'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'actor') return { ok: false, state, message: '', error: 'Actor career required.' };
  if (roleKind === 'blockbuster' && sc.level < 2 && sc.reputation < 35) {
    return { ok: false, state, message: '', error: 'Build Tier 2 or 35%+ Reputation in indie roles first.' };
  }
  if (state.character.energy < 15) return { ok: false, state, message: '', error: 'Low energy — rest first.' };

  let next: GameState = { ...state, character: { ...state.character, energy: clamp(state.character.energy - 15, 0, 100) } };
  const quality = clamp(Math.round(48 + state.character.skills.communication * 0.35 + state.character.looks * 0.25 + Math.random() * 15), 40, 100);
  const upfront = roleKind === 'blockbuster' ? (dealType === 'upfront' ? 42000 : 18000) : (dealType === 'upfront' ? 8500 : 4000);
  const royalty = roleKind === 'blockbuster' ? (dealType === 'royalties' ? Math.round(quality * 38) : 650) : (dealType === 'royalties' ? 450 : 120);

  next = creditAccount(next, upfront, null, 'Salary', `Film Role Salary (${roleKind})`);
  const lvl = clamp(1 + Math.floor((sc.releases.length + 1) / 2), 1, 5);
  const ranks = ['Background Extra', 'Supporting Cast', 'Lead Actor', 'A-List Star', 'Academy Legend'];
  const filmRelease: CreativeRelease = {
    id: uid('flm'),
    title: roleKind === 'blockbuster' ? `Apex Protocol ${sc.releases.length + 1}` : 'Glass Harbor',
    kind: 'Film',
    year: state.economy.year,
    qualityScore: quality,
    monthlyRoyalty: royalty,
    earningsTotal: upfront,
    certification: quality >= 85 && roleKind === 'blockbuster' ? 'Blockbuster' : undefined,
  };
  next.specialCareer = {
    ...sc,
    level: lvl,
    rankTitle: ranks[lvl - 1],
    reputation: clamp(sc.reputation + 6, 0, 100),
    releases: [filmRelease, ...sc.releases].slice(0, 20),
  };
  next.character.fame = clamp((next.character.fame ?? 0) + (roleKind === 'blockbuster' ? 9 : 4), 0, 100);
  next.lifeLog = pushLog(next, 'Career', `Starred in ${roleKind} film (${quality}% critics · +${formatMoney(upfront)}).`, roleKind === 'blockbuster');
  return { ok: true, state: next, message: `Filmed ${roleKind} project (${quality}% critic score)!` };
}

// #6 Mafia Syndicate Ranks & Turf Wars
export function runMafiaAction(
  state: GameState,
  action: 'extort_turf' | 'bribe_cops' | 'hunt_rat' | 'promote_rank'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'criminal') return { ok: false, state, message: '', error: 'Underworld career required.' };
  const currentRank = state.mafiaRank ?? MAFIA_RANKS[Math.min(MAFIA_RANKS.length - 1, sc.level - 1)];

  if (action === 'bribe_cops') {
    const src = state.accounts[0]?.id ?? '';
    const pay = chargePaymentSource(state, 4500, src, 'Bills', 'Under-the-table precinct payoff');
    if (!pay.ok) return { ok: false, state, message: '', error: pay.error || 'Need $4,500 cash.' };
    const next: GameState = {
      ...pay.state,
      character: { ...pay.state.character, notoriety: clamp((pay.state.character.notoriety ?? 0) - 25, 0, 100) },
      lifeLog: pushLog(pay.state, 'Life', 'Paid off detectives (-25% Police Heat).'),
    };
    return { ok: true, state: next, message: 'Police Heat reduced by 25%!' };
  }

  if (action === 'promote_rank') {
    const idx = MAFIA_RANKS.indexOf(currentRank);
    if (idx >= MAFIA_RANKS.length - 1) return { ok: false, state, message: '', error: 'You already lead the Family as Godfather!' };
    if (sc.reputation < (idx + 1) * 20) return { ok: false, state, message: '', error: `Need ${(idx + 1) * 20}% Syndicate Rep to advance.` };
    const nextRank = MAFIA_RANKS[idx + 1];
    const next: GameState = {
      ...state,
      mafiaRank: nextRank,
      specialCareer: { ...sc, level: clamp(idx + 2, 1, 5), rankTitle: nextRank },
      lifeLog: pushLog(state, 'Career', `Sworn in as ${nextRank} of the Syndicate!`, true),
    };
    return { ok: true, state: next, message: `Promoted to ${nextRank}!` };
  }

  if (action === 'hunt_rat') {
    const next: GameState = {
      ...state,
      specialCareer: { ...sc, reputation: clamp(sc.reputation + 10, 0, 100) },
      character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) - 10, 0, 100) },
      lifeLog: pushLog(state, 'Career', 'Exposed an FBI informant in the crew (+10% Mafia Rep, -10% Heat).'),
    };
    return { ok: true, state: next, message: 'Rooted out the informant (+10% Syndicate Rep)!' };
  }

  // extort_turf
  const payout = Math.round(3500 + sc.level * 2800 + Math.random() * 2500);
  let next = creditAccount(state, payout, null, 'Business', `Syndicate turf tribute (${currentRank})`);
  next.character = { ...next.character, notoriety: clamp((next.character.notoriety ?? 0) + 8, 0, 100) };
  next.specialCareer = { ...sc, reputation: clamp(sc.reputation + 6, 0, 100) };
  next.lifeLog = pushLog(next, 'Career', `Expanded syndicate turf as ${currentRank} (+${formatMoney(payout)}).`);
  return { ok: true, state: next, message: `Collected ${formatMoney(payout)} turf tribute!` };
}

// #7 Royalty & Aristocracy
export function runRoyaltyAction(
  state: GameState,
  action: 'decree' | 'royal_gala' | 'abdicate'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'royalty') return { ok: false, state, message: '', error: 'Royalty status required.' };

  if (action === 'abdicate') {
    const next: GameState = {
      ...state,
      specialCareer: null,
      character: { ...state.character, royalTitle: undefined, happiness: clamp(state.character.happiness + 10, 0, 100) },
      lifeLog: pushLog(state, 'Life', 'Abdicated royal duties to live as a private citizen.', true),
    };
    return { ok: true, state: next, message: 'You have abdicated the royal house.' };
  }

  if (action === 'royal_gala') {
    let next = creditAccount(state, 15000, null, 'Social', 'Royal Sovereign Gala Treasury Grant');
    next.character = { ...next.character, fame: clamp((next.character.fame ?? 0) + 8, 0, 100) };
    next.specialCareer = { ...sc, approvalRating: clamp((sc.approvalRating ?? 65) + 7, 0, 100), reputation: clamp(sc.reputation + 5, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', 'Hosted Royal Gala (+7% Public Approval, +8% Fame).');
    return { ok: true, state: next, message: 'Royal Gala boosted public approval!' };
  }

  // decree
  const nextLvl = clamp(sc.level + (sc.approvalRating ?? 60) >= 75 && sc.level < 5 ? sc.level + 1 : sc.level, 1, 5);
  const titles = ['Baron / Baroness', 'Earl / Countess', 'Duke / Duchess', 'Crown Heir', 'Reigning Monarch'];
  const next: GameState = {
    ...state,
    character: { ...state.character, royalTitle: titles[nextLvl - 1] },
    specialCareer: {
      ...sc,
      level: nextLvl,
      rankTitle: titles[nextLvl - 1],
      approvalRating: clamp((sc.approvalRating ?? 65) + 4, 0, 100),
      casesSolved: sc.casesSolved + 1,
    },
    lifeLog: pushLog(state, 'Career', `Issued Royal Civic Decree as ${titles[nextLvl - 1]}.`),
  };
  return { ok: true, state: next, message: `Royal decree enacted (${titles[nextLvl - 1]})!` };
}

// #15 Politician Campaigns & Passing Laws
export function passPoliticalBill(
  state: GameState,
  billIndex: number,
  action: 'pass' | 'veto' | 'debate'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'politician') return { ok: false, state, message: '', error: 'Politician career required.' };
  const bill = POLITICAL_BILLS_POOL[billIndex % POLITICAL_BILLS_POOL.length];

  if (action === 'debate') {
    const win = state.character.skills.communication + Math.random() * 25 >= 55;
    const next: GameState = {
      ...state,
      specialCareer: {
        ...sc,
        approvalRating: clamp((sc.approvalRating ?? 55) + (win ? 8 : -4), 0, 100),
        reputation: clamp(sc.reputation + (win ? 6 : -2), 0, 100),
      },
      lifeLog: pushLog(state, 'Career', `${win ? 'Won' : 'Lost'} televised policy debate (${win ? '+8%' : '-4%'} Approval).`),
    };
    return { ok: true, state: next, message: win ? 'Won televised debate (+8% Approval)!' : 'Tough debate (-4% Approval).' };
  }

  if (action === 'veto') {
    const next: GameState = {
      ...state,
      specialCareer: { ...sc, approvalRating: clamp((sc.approvalRating ?? 55) + 2, 0, 100) },
      lifeLog: pushLog(state, 'Career', `Vetoed "${bill.title}".`),
    };
    return { ok: true, state: next, message: `Vetoed ${bill.title}.` };
  }

  const nextSolved = sc.casesSolved + 1;
  const lvl = clamp(1 + Math.floor(nextSolved / 2), 1, 5);
  const ranks = ['City Council Member', 'Mayor', 'State Governor', 'Senator', 'President / Prime Minister'];
  const next: GameState = {
    ...state,
    economy: {
      ...state.economy,
      rulingPolicy: bill.policyResult,
      incomeTaxRateEffective: clamp(state.economy.incomeTaxRateEffective + bill.taxDelta, 0.05, 0.55),
    },
    specialCareer: {
      ...sc,
      casesSolved: nextSolved,
      level: lvl,
      rankTitle: ranks[lvl - 1],
      approvalRating: clamp((sc.approvalRating ?? 55) + bill.approvalDelta, 0, 100),
      reputation: clamp(sc.reputation + 5, 0, 100),
    },
    lifeLog: pushLog(state, 'Career', `Signed "${bill.title}" into law (National Policy -> ${bill.policyResult}).`, true),
  };
  return { ok: true, state: next, message: `Enacted ${bill.title}! National Policy is now ${bill.policyResult}.` };
}

// #16 Judge Bench Overhaul
export function presideJudgeBench(
  state: GameState,
  docketIndex: number,
  ruling: 'Sustained' | 'Overruled',
  sentenceType: 'lenient' | 'standard' | 'strict'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'judge') return { ok: false, state, message: '', error: 'Judge career required.' };
  const docket = JUDGE_BENCH_CASES[docketIndex % JUDGE_BENCH_CASES.length];
  const accurate = ruling === docket.correctRuling;
  const stipend = accurate ? 2400 : 800;

  let next = creditAccount(state, stipend, null, 'Salary', `Judicial Bench Docket ${docket.docketNo}`);
  const presided = sc.trialsPresided + 1;
  const lvl = clamp(1 + Math.floor(presided / 3), 1, 5);
  const ranks = ['Magistrate Judge', 'District Judge', 'Appellate Judge', 'Circuit Chief Judge', 'Supreme Court Justice'];
  next.specialCareer = {
    ...sc,
    trialsPresided: presided,
    level: lvl,
    rankTitle: ranks[lvl - 1],
    reputation: clamp(sc.reputation + (accurate ? 6 : -5), 0, 100),
  };
  next.lifeLog = pushLog(
    next,
    'Career',
    `Presided over ${docket.caseTitle}: Ruled "${ruling}" (${accurate ? 'Correct' : 'Overturned on appeal'}), delivered ${sentenceType} sentence.`
  );
  return {
    ok: true,
    state: next,
    message: accurate ? `Sound ruling (${ruling})! +${formatMoney(stipend)} bench fee.` : `Ruling appealed (should be ${docket.correctRuling}).`,
  };
}

// #17 PI / Intelligence Espionage
export function runEspionageOp(
  state: GameState,
  choice: 'expose_press' | 'sell_intel' | 'decrypt_dossier'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || !['pi', 'detective', 'fbi', 'cia'].includes(sc.id)) {
    return { ok: false, state, message: '', error: 'Law/Intelligence career required.' };
  }
  if (choice === 'decrypt_dossier') {
    const next: GameState = {
      ...state,
      character: { ...state.character, skills: { ...state.character.skills, tech: clamp(state.character.skills.tech + 4, 0, 100) } },
      specialCareer: { ...sc, casesSolved: sc.casesSolved + 1, reputation: clamp(sc.reputation + 5, 0, 100) },
      lifeLog: pushLog(state, 'Career', 'Decrypted intercepted syndicate dossier (+4 Tech, +5% Rep).'),
    };
    return { ok: true, state: next, message: 'Dossier decrypted! (+4 Tech, +5% Rep)' };
  }

  if (choice === 'sell_intel') {
    const cash = 8500 * sc.level;
    let next = creditAccount(state, cash, null, 'Business', 'Off-book intelligence leverage');
    next.character = { ...next.character, notoriety: clamp((next.character.notoriety ?? 0) + 14, 0, 100) };
    next.lifeLog = pushLog(next, 'Career', `Sold confidential file for ${formatMoney(cash)} (+14% Heat).`);
    return { ok: true, state: next, message: `Sold leverage for ${formatMoney(cash)} (+14% Heat)!` };
  }

  const reward = 4200 * sc.level;
  let next = creditAccount(state, reward, null, 'Salary', 'Whistleblower & Investigation Commendation');
  const docketCase: CourtCase = {
    id: uid('case'),
    docketNo: `FED-${Math.floor(1000 + Math.random() * 8999)}`,
    defendantName: `${['Victor', 'Helena', 'Marcus', 'Dorian'][Math.floor(Math.random() * 4)]} ${['Vane', 'Kovac', 'Sterling', 'Cross'][Math.floor(Math.random() * 4)]}`,
    charge: 'Racketeering & Syndicate Fraud (Intel Referral)',
    caseType: 'Federal',
    evidenceStrength: clamp(72 + sc.level * 5, 60, 96),
    prosecutionSummary: `Field investigation by ${sc.rankTitle} uncovered encrypted ledger transfers and witness wiretaps.`,
    defenseSummary: 'Defense challenges chain of custody on seized offshore drives.',
    recommendedFine: 45000,
    recommendedYears: 8,
  };
  next.character = { ...next.character, fame: clamp((next.character.fame ?? 0) + 6, 0, 100) };
  next.specialCareer = { ...sc, casesSolved: sc.casesSolved + 1, reputation: clamp(sc.reputation + 9, 0, 100) };
  next.pendingCourtCases = [docketCase, ...(next.pendingCourtCases ?? [])].slice(0, 8);
  next.lifeLog = pushLog(next, 'Career', `Exposed corruption ring publicly (+9% Rep, +${formatMoney(reward)}) & filed federal docket ${docketCase.docketNo}.`);
  return { ok: true, state: next, message: `Exposed target! Docket ${docketCase.docketNo} referred to court (+${formatMoney(reward)})!` };
}

// #18 Executive Chef & Michelin Empire
export function runChefOp(
  state: GameState,
  action: 'tasting_menu' | 'critic_service' | 'cookbook'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'chef') return { ok: false, state, message: '', error: 'Executive Chef career required.' };
  const stars = state.michelinStars ?? 0;

  if (action === 'cookbook') {
    const rev = 6000 + stars * 8500;
    let next = creditAccount(state, rev, null, 'Salary', 'Culinary Cookbook Publishing Advance');
    next.character.fame = clamp((next.character.fame ?? 0) + 6, 0, 100);
    next.lifeLog = pushLog(next, 'Career', `Published signature cookbook (+${formatMoney(rev)}).`);
    return { ok: true, state: next, message: `Cookbook published (+${formatMoney(rev)})!` };
  }

  if (action === 'critic_service') {
    const score = state.character.skills.creativity + Math.random() * 30;
    if (score >= 65 && stars < 3) {
      const newStars = stars + 1;
      const next: GameState = {
        ...state,
        michelinStars: newStars,
        specialCareer: { ...sc, level: clamp(newStars + 1, 1, 5), reputation: clamp(sc.reputation + 14, 0, 100), monthlyBasePay: Math.round(sc.monthlyBasePay * 1.28) },
        character: { ...state.character, fame: clamp((state.character.fame ?? 0) + 10, 0, 100) },
        lifeLog: pushLog(state, 'Career', `Earned Michelin Star #${newStars}!`, true),
      };
      return { ok: true, state: next, message: `Awarded Michelin Star #${newStars}!` };
    }
    const next: GameState = { ...state, specialCareer: { ...sc, reputation: clamp(sc.reputation + 4, 0, 100) } };
    return { ok: true, state: next, message: 'Food critic praised service (+4% Rep)!' };
  }

  const tip = 2200 + stars * 1400;
  let next = creditAccount(state, tip, null, 'Salary', 'Chef Tasting Menu Service');
  next.character.skills = { ...next.character.skills, creativity: clamp(next.character.skills.creativity + 3, 0, 100) };
  return { ok: true, state: next, message: `Served tasting menu (+${formatMoney(tip)}, +3 Creativity)!` };
}

// #19 Secret Society / Movement Leader
export function runCultOp(
  state: GameState,
  action: 'recruit' | 'ceremony' | 'tithe'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'cult') return { ok: false, state, message: '', error: 'Secret Society career required.' };
  const followers = state.cultFollowers ?? 12;

  if (action === 'recruit') {
    const gained = Math.round(15 + state.character.skills.communication * 0.6);
    const nextTotal = followers + gained;
    const next: GameState = {
      ...state,
      cultFollowers: nextTotal,
      specialCareer: { ...sc, level: clamp(1 + Math.floor(nextTotal / 120), 1, 5), reputation: clamp(sc.reputation + 5, 0, 100) },
    };
    return { ok: true, state: next, message: `Initiated ${gained} new members (${nextTotal} total)!` };
  }

  if (action === 'tithe') {
    const total = Math.round(followers * 45);
    let next = creditAccount(state, total, null, 'Social', `Society membership dues (${followers} members)`);
    next.character.notoriety = clamp((next.character.notoriety ?? 0) + 6, 0, 100);
    next.lifeLog = pushLog(next, 'Finance', `Collected ${formatMoney(total)} in society dues.`);
    return { ok: true, state: next, message: `Collected ${formatMoney(total)} in dues!` };
  }

  const next: GameState = {
    ...state,
    character: { ...state.character, happiness: clamp(state.character.happiness + 6, 0, 100) },
    specialCareer: { ...sc, reputation: clamp(sc.reputation + 8, 0, 100) },
  };
  return { ok: true, state: next, message: 'Held midnight lodge ceremony (+8% Rep)!' };
}

// #12 Influencer Brand Deals & Cancel Wars
export function runInfluencerOp(
  state: GameState,
  action: 'brand_deal' | 'merch_line' | 'clapback'
): { ok: boolean; state: GameState; message: string; error?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'influencer') return { ok: false, state, message: '', error: 'Influencer career required.' };
  if (action === 'clapback') {
    const viral = Math.random() < 0.65;
    const next: GameState = {
      ...state,
      phone: { ...state.phone, socialFollowers: state.phone.socialFollowers + (viral ? 12000 : -2000) },
      character: { ...state.character, fame: clamp((state.character.fame ?? 0) + (viral ? 8 : -5), 0, 100) },
    };
    return { ok: true, state: next, message: viral ? 'Clapback went viral (+12,000 followers)!' : 'Backlash hit (-2,000 followers).' };
  }
  const payout = action === 'merch_line' ? 9500 * sc.level : 3800 * sc.level;
  let next = creditAccount(state, payout, null, 'Salary', action === 'merch_line' ? 'Creator Merch Drop' : 'Sponsored Brand Campaign');
  next.phone = { ...next.phone, socialFollowers: next.phone.socialFollowers + 4500 };
  next.lifeLog = pushLog(next, 'Career', `Creator ${action === 'merch_line' ? 'merch drop' : 'brand deal'} earned ${formatMoney(payout)}.`);
  return { ok: true, state: next, message: `Earned ${formatMoney(payout)} & +4,500 followers!` };
}

// #8 Angel Investing ("Shark" Mode)
export function investStartupAngel(
  state: GameState,
  pitchId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const pitch = STARTUP_PITCHES_POOL.find((p) => p.id === pitchId);
  if (!pitch) return { ok: false, state, error: 'Pitch not found.' };
  const pay = chargePaymentSource(state, pitch.askAmount, sourceId, 'Investment', `Angel Investment: ${pitch.startupName}`);
  if (!pay.ok) return pay;

  const entry: AngelInvestment = {
    id: uid('ang'),
    startupName: pitch.startupName,
    sector: pitch.sector,
    investedAmount: pitch.askAmount,
    equityPct: pitch.equityOfferedPct,
    valuation: pitch.valuation,
    riskTier: pitch.riskTier,
    status: 'Active',
  };

  const next: GameState = {
    ...pay.state,
    angelInvestments: [entry, ...(pay.state.angelInvestments ?? [])],
    lifeLog: pushLog(pay.state, 'Market', `Invested ${formatMoney(pitch.askAmount)} in ${pitch.startupName} for ${pitch.equityOfferedPct}% equity.`),
  };
  return { ok: true, state: next, message: `Backed ${pitch.startupName} (${pitch.equityOfferedPct}% equity)!` };
}

// #9 Offshore Accounts & Black Market
export function offshoreBankOp(
  state: GameState,
  action: 'deposit' | 'withdraw',
  amount: number,
  jurisdiction: OffshoreAccountState['jurisdiction'],
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (amount <= 0) return { ok: false, state, error: 'Enter a valid amount.' };
  const cur: OffshoreAccountState = state.offshoreAccount ?? { balance: 0, jurisdiction, auditHeat: 0 };

  if (action === 'deposit') {
    const pay = chargePaymentSource(state, amount, sourceId, 'Banking', `Wire to ${jurisdiction} Offshore Vault`);
    if (!pay.ok) return pay;
    const next: GameState = {
      ...pay.state,
      offshoreAccount: { balance: cur.balance + amount, jurisdiction, auditHeat: clamp(cur.auditHeat + 8, 0, 100) },
      lifeLog: pushLog(pay.state, 'Finance', `Transferred ${formatMoney(amount)} to ${jurisdiction} offshore vault.`),
    };
    return { ok: true, state: next, message: `Wired ${formatMoney(amount)} offshore (${jurisdiction}).` };
  }

  if (amount > cur.balance) return { ok: false, state, error: 'Insufficient offshore funds.' };
  let next = creditAccount(state, amount, null, 'Banking', `Repatriated from ${cur.jurisdiction} vault`);
  next = {
    ...next,
    offshoreAccount: { ...cur, balance: cur.balance - amount },
    lifeLog: pushLog(next, 'Finance', `Repatriated ${formatMoney(amount)} from ${cur.jurisdiction}.`),
  };
  return { ok: true, state: next, message: `Withdrew ${formatMoney(amount)} back to primary bank.` };
}

export function blackMarketBid(
  state: GameState,
  lotId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const lot = BLACK_MARKET_LOTS.find((l) => l.id === lotId);
  if (!lot) return { ok: false, state, error: 'Lot not found.' };
  const pay = chargePaymentSource(state, lot.price, sourceId, 'Shopping', `Underground Lot: ${lot.name}`);
  if (!pay.ok) return pay;

  if (Math.random() * 100 < lot.stingRiskPct) {
    const next: GameState = {
      ...pay.state,
      character: { ...pay.state.character, notoriety: clamp((pay.state.character.notoriety ?? 0) + 18, 0, 100) },
      lifeLog: pushLog(pay.state, 'Life', `Interpol sting seized ${lot.name} (+18% Police Heat)!`),
    };
    return { ok: false, state: next, error: `Sting operation! Lost ${formatMoney(lot.price)} and gained +18% Heat!` };
  }

  const item: CollectibleVaultItem = {
    id: uid('col'),
    name: lot.name,
    category: lot.category,
    purchasePrice: lot.price,
    currentValue: lot.estimatedStreetValue,
    loanedToMuseum: false,
    isContraband: true,
  };
  const next: GameState = {
    ...pay.state,
    collectiblesVault: [item, ...(pay.state.collectiblesVault ?? [])],
    lifeLog: pushLog(pay.state, 'Market', `Acquired ${lot.name} (Est. street value ${formatMoney(lot.estimatedStreetValue)}).`),
  };
  return { ok: true, state: next, message: `Secured ${lot.name} in Museum Vault!` };
}

export function forgeFugitiveIdentity(
  state: GameState,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (!state.character.isFugitive && (state.character.notoriety ?? 0) < 20) {
    return { ok: false, state, error: 'You do not currently need an identity wipe.' };
  }
  const cost = 8500;
  const pay = chargePaymentSource(state, cost, sourceId, 'Shopping', 'Forged passport & biometric scrub');
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      isFugitive: false,
      notoriety: clamp((pay.state.character.notoriety ?? 0) - 45, 0, 100),
      happiness: clamp(pay.state.character.happiness + 8, 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Life', `Purchased forged passport & clean identity papers (${formatMoney(cost)}). Warrant status cleared.`, true),
  };
  return { ok: true, state: next, message: 'New forged passport secured! Fugitive warrant cleared & Police Heat -45%.' };
}

export function retainerTaxCpa(
  state: GameState,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const cur = state.offshoreAccount;
  if (!cur || cur.balance <= 0) {
    return { ok: false, state, error: 'Open & fund an offshore vault first.' };
  }
  const cost = 2400;
  const pay = chargePaymentSource(state, cost, sourceId, 'Bills', 'Offshore tax compliance CPA retainer');
  if (!pay.ok) return pay;

  const nextHeat = clamp(cur.auditHeat - 35, 0, 100);
  const next: GameState = {
    ...pay.state,
    offshoreAccount: { ...cur, auditHeat: nextHeat },
    lifeLog: pushLog(pay.state, 'Finance', `Retained international tax counsel — reduced IRS audit heat to ${nextHeat}%.`),
  };
  return { ok: true, state: next, message: `Audit Heat reduced to ${nextHeat}%!` };
}

// #11 Campus Clubs, Fraternities & Varsity
export function joinCampusClub(state: GameState, clubId: string): { ok: boolean; state: GameState; error?: string; message?: string } {
  const club = CAMPUS_CLUBS.find((c) => c.id === clubId);
  if (!club) return { ok: false, state, error: 'Club not found.' };
  if (!state.character.enrolledDegree) return { ok: false, state, error: 'Must be currently enrolled in school or university.' };
  const existing = state.character.campusClubs ?? [];
  if (existing.includes(club.id)) return { ok: false, state, error: `Already a member of ${club.name}.` };

  const next: GameState = {
    ...state,
    character: {
      ...state.character,
      campusClubs: [...existing, club.id],
      happiness: clamp(state.character.happiness + 5, 0, 100),
      skills: {
        ...state.character.skills,
        [club.skillKey]: clamp(state.character.skills[club.skillKey] + 6, 0, 100),
      },
    },
    lifeLog: pushLog(state, 'Social', `Joined ${club.name} (${club.perk}).`),
  };
  return { ok: true, state: next, message: `Joined ${club.name}! (${club.perk})` };
}

// #13 Prison Gangs, Contraband & Escape
export function prisonGangOrEscape(
  state: GameState,
  action: 'join_gang' | 'hustle_commissary' | 'bribe_guard' | 'attempt_escape',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if ((state.character.prisonMonthsLeft ?? 0) <= 0) {
    return { ok: false, state, error: 'Only available while serving a sentence.' };
  }
  if (action === 'bribe_guard') {
    const pay = chargePaymentSource(state, 3000, sourceId, 'Bills', 'Prison guard contraband/parole favor');
    if (!pay.ok) return pay;
    const next: GameState = {
      ...pay.state,
      character: { ...pay.state.character, prisonMonthsLeft: Math.max(0, (pay.state.character.prisonMonthsLeft ?? 1) - 6) },
      lifeLog: pushLog(pay.state, 'Life', 'Bribed correctional guard (-6 months off sentence).'),
    };
    return { ok: true, state: next, message: 'Sentence reduced by 6 months!' };
  }
  if (action === 'hustle_commissary') {
    let next = creditAccount(state, 420, null, 'Business', 'Prison yard commissary hustle');
    next.character.happiness = clamp(next.character.happiness + 4, 0, 100);
    return { ok: true, state: next, message: 'Hustled commissary goods (+$420)!' };
  }
  if (action === 'join_gang') {
    const next: GameState = {
      ...state,
      character: {
        ...state.character,
        skills: { ...state.character.skills, fitness: clamp(state.character.skills.fitness + 5, 0, 100) },
        notoriety: clamp((state.character.notoriety ?? 0) + 10, 0, 100),
      },
      lifeLog: pushLog(state, 'Life', 'Joined prison yard syndicate (+5 Fitness, +10% Heat).'),
    };
    return { ok: true, state: next, message: 'Joined prison syndicate (+5 Fitness)!' };
  }

  // attempt_escape
  const odds = clamp(0.22 + state.character.skills.fitness / 220 + state.character.intelligence / 260, 0.2, 0.72);
  if (Math.random() < odds) {
    const next: GameState = {
      ...state,
      character: {
        ...state.character,
        prisonMonthsLeft: 0,
        isFugitive: true,
        notoriety: clamp((state.character.notoriety ?? 0) + 30, 0, 100),
      },
      lifeLog: pushLog(state, 'Life', 'ESCAPED PRISON! Now living on the run as a fugitive.', true),
    };
    return { ok: true, state: next, message: 'Escape succeeded! You are now a fugitive—lay low or emigrate!' };
  }

  const next: GameState = {
    ...state,
    character: {
      ...state.character,
      prisonMonthsLeft: (state.character.prisonMonthsLeft ?? 0) + 12,
      health: clamp(state.character.health - 12, 5, 100),
    },
    lifeLog: pushLog(state, 'Life', 'Failed prison escape attempt (+12 months added to sentence).'),
  };
  return { ok: false, state: next, error: 'Caught near perimeter fence! +12 months added to sentence.' };
}

// #20 Childhood Allowance, Chores & Schoolyard Drama
export function childhoodAction(
  state: GameState,
  action: 'chores' | 'ask_allowance' | 'stand_up_bully' | 'field_trip'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (state.character.age > 17) return { ok: false, state, error: 'Childhood activities are for ages 5–17.' };
  if (action === 'chores') {
    const pay = state.character.familyWealth === 'Affluent' ? 45 : state.character.familyWealth === 'Middle Class' ? 25 : 12;
    let next = creditAccount(state, pay, null, 'Social', 'Completed household chores');
    next.character.happiness = clamp(next.character.happiness + 3, 0, 100);
    return { ok: true, state: next, message: `Did chores and earned ${formatMoney(pay)}!` };
  }
  if (action === 'ask_allowance') {
    const boost = state.character.familyWealth === 'Affluent' ? 85 : 35;
    let next = creditAccount(state, boost, null, 'Social', 'Parents pocket money / allowance');
    return { ok: true, state: next, message: `Parents gave you ${formatMoney(boost)} allowance!` };
  }
  if (action === 'stand_up_bully') {
    const won = state.character.skills.fitness + Math.random() * 40 >= 45;
    const next: GameState = {
      ...state,
      character: {
        ...state.character,
        happiness: clamp(state.character.happiness + (won ? 8 : -5), 0, 100),
        skills: { ...state.character.skills, fitness: clamp(state.character.skills.fitness + 4, 0, 100) },
      },
      lifeLog: pushLog(state, 'Social', won ? 'Stood up to a schoolyard bully and earned respect!' : 'Scuffled with schoolyard bully (-5 Happy).'),
    };
    return { ok: true, state: next, message: won ? 'Stood up to bully and gained respect!' : 'Got bruised, but stood your ground (+4 Fitness).' };
  }
  const next: GameState = {
    ...state,
    character: {
      ...state.character,
      intelligence: clamp(state.character.intelligence + 3, 0, 100),
      happiness: clamp(state.character.happiness + 6, 0, 100),
    },
  };
  return { ok: true, state: next, message: 'School field trip boosted Smarts (+3) & Happiness (+6)!' };
}

// Toddler Milestones (Ages 0–4)
export function toddlerAction(
  state: GameState,
  action: 'first_steps' | 'finger_paint' | 'pediatric_check' | 'bedtime_story'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (state.character.age > 4) return { ok: false, state, error: 'Toddler milestones are for ages 0–4.' };
  if (state.character.energy < 10) return { ok: false, state, error: 'Nap time first — advance a day!' };

  const c = { ...state.character, energy: clamp(state.character.energy - 10, 0, 100) };
  let msg = '';
  let logMsg = '';
  if (action === 'first_steps') {
    c.health = clamp(c.health + 4, 0, 100);
    c.happiness = clamp(c.happiness + 5, 0, 100);
    c.skills = { ...c.skills, fitness: clamp(c.skills.fitness + 4, 0, 100) };
    msg = 'Practiced walking across the nursery (+4 Fitness, +4 Health)!';
    logMsg = 'Practiced early steps and balance in the nursery (+4 Fitness).';
  } else if (action === 'finger_paint') {
    c.happiness = clamp(c.happiness + 7, 0, 100);
    c.skills = { ...c.skills, creativity: clamp(c.skills.creativity + 5, 0, 100) };
    msg = 'Painted colorful murals (+5 Creativity, +7 Happy)!';
    logMsg = 'Created bright finger-paint artwork (+5 Creativity).';
  } else if (action === 'pediatric_check') {
    c.health = clamp(c.health + 7, 0, 100);
    msg = 'Pediatric checkup went great (+7 Health)!';
    logMsg = 'Passed routine pediatric checkup with flying colors (+7 Health).';
  } else {
    c.intelligence = clamp(c.intelligence + 4, 0, 100);
    c.happiness = clamp(c.happiness + 4, 0, 100);
    c.skills = { ...c.skills, communication: clamp(c.skills.communication + 3, 0, 100) };
    msg = 'Bedtime picture book (+4 Smarts, +3 Communication)!';
    logMsg = 'Learned new words during bedtime story hour (+4 Smarts).';
  }

  return {
    ok: true,
    state: {
      ...state,
      character: c,
      lifeLog: pushLog(state, 'Life', logMsg),
    },
    message: msg,
  };
}

// Expanded Relationship Drama & Support Actions
export function relationshipDramaAction(
  state: GameState,
  personId: string,
  action: 'spread_rumor' | 'apologize' | 'lend_money',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const rel = state.relationships.find((r) => r.id === personId && r.alive && r.role !== 'Pet');
  if (!rel) return { ok: false, state, error: 'Relationship not found.' };

  let next = state;
  if (action === 'lend_money') {
    const loanAmt = 150;
    const pay = chargePaymentSource(state, loanAmt, sourceId, 'Social', `Lent ${formatMoney(loanAmt)} to ${rel.name}`);
    if (!pay.ok) return pay;
    next = pay.state;
    next = {
      ...next,
      character: {
        ...next.character,
        karma: clamp((next.character.karma ?? 50) + 6, 0, 100),
        happiness: clamp(next.character.happiness + 4, 0, 100),
      },
      relationships: next.relationships.map((r) =>
        r.id === personId ? { ...r, affection: clamp(r.affection + 14, 0, 100) } : r
      ),
      phone: next.phone.ownedPhone
        ? {
            ...next.phone,
            messages: [
              {
                id: uid('msg'),
                senderName: rel.name,
                senderRole: rel.role,
                text: `Thank you so much for spotting me ${formatMoney(loanAmt)}! Really appreciate having you in my corner.`,
                timeLabel: getDateLabel(next.economy),
                read: false,
              },
              ...next.phone.messages,
            ].slice(0, 35),
          }
        : next.phone,
      lifeLog: pushLog(next, 'Social', `Lent ${formatMoney(loanAmt)} to ${rel.name} (+14% Affection, +6 Karma).`),
    };
    return { ok: true, state: next, message: `Lent ${formatMoney(loanAmt)} to ${rel.name} (+14% Affection)!` };
  }

  if (action === 'apologize') {
    next = {
      ...next,
      character: {
        ...next.character,
        karma: clamp((next.character.karma ?? 50) + 4, 0, 100),
        happiness: clamp(next.character.happiness + 2, 0, 100),
      },
      relationships: next.relationships.map((r) =>
        r.id === personId ? { ...r, affection: clamp(r.affection + 11, 0, 100) } : r
      ),
      phone: next.phone.ownedPhone
        ? {
            ...next.phone,
            messages: [
              {
                id: uid('msg'),
                senderName: rel.name,
                senderRole: rel.role,
                text: 'I really appreciate you owning up to that. Water under the bridge.',
                timeLabel: getDateLabel(next.economy),
                read: false,
              },
              ...next.phone.messages,
            ].slice(0, 35),
          }
        : next.phone,
      lifeLog: pushLog(next, 'Social', `Cleared the air and apologized sincerely to ${rel.name} (+11% Affection).`),
    };
    return { ok: true, state: next, message: `Made amends with ${rel.name} (+11% Affection)!` };
  }

  // spread_rumor
  next = {
    ...next,
    character: {
      ...next.character,
      karma: clamp((next.character.karma ?? 50) - 8, 0, 100),
      notoriety: clamp((next.character.notoriety ?? 0) + 4, 0, 100),
    },
    relationships: next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection - 22, 0, 100) } : r
    ),
    phone: next.phone.ownedPhone
      ? {
          ...next.phone,
          messages: [
            {
              id: uid('msg'),
              senderName: rel.name,
              senderRole: rel.role,
              text: 'Wait—did you really tell people that about me?! Unbelievable.',
              timeLabel: getDateLabel(next.economy),
              read: false,
            },
            ...next.phone.messages,
          ].slice(0, 35),
        }
      : next.phone,
    lifeLog: pushLog(next, 'Social', `Started petty drama & rumors about ${rel.name} (-22% Affection, -8 Karma).`),
  };
  return { ok: true, state: next, message: `Spread rumor about ${rel.name} (-22% Affection, -8 Karma).` };
}

// #21 Mental Health, Burnout & Retreats
export function mentalHealthAction(
  state: GameState,
  action: 'journal' | 'meditation_retreat' | 'sabbatical',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'journal') {
    const next: GameState = {
      ...state,
      character: {
        ...state.character,
        stress: clamp((state.character.stress ?? 20) - 12, 0, 100),
        happiness: clamp(state.character.happiness + 4, 0, 100),
      },
    };
    return { ok: true, state: next, message: 'Mindful journaling lowered Stress (-12%)!' };
  }

  const cost = action === 'meditation_retreat' ? 650 : 1800;
  const pay = chargePaymentSource(state, cost, sourceId, 'Shopping', action === 'meditation_retreat' ? 'Mountain Meditation Retreat' : 'Executive Wellness Sabbatical');
  if (!pay.ok) return pay;

  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      stress: clamp((pay.state.character.stress ?? 20) - (action === 'sabbatical' ? 50 : 30), 0, 100),
      burnout: clamp((pay.state.character.burnout ?? 10) - (action === 'sabbatical' ? 45 : 22), 0, 100),
      energy: 100,
      happiness: clamp(pay.state.character.happiness + 12, 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Life', `Attended ${action === 'sabbatical' ? 'wellness sabbatical' : 'meditation retreat'} (Stress & Burnout reset).`),
  };
  return { ok: true, state: next, message: 'Mental clarity restored (100% Energy, Stress cleared)!' };
}

// #22 Thoroughbred Racing & Breeding
export function horseDerbyOrBreed(
  state: GameState,
  action: 'buy' | 'race' | 'breed',
  horseOrCatalogId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'buy') {
    const spec = RACEHORSE_CATALOG.find((h) => h.id === horseOrCatalogId);
    if (!spec) return { ok: false, state, error: 'Horse not found.' };
    const pay = chargePaymentSource(state, spec.price, sourceId, 'Shopping', `Bought Thoroughbred: ${spec.name}`);
    if (!pay.ok) return pay;
    const asset: RacehorseAsset = {
      id: uid('hrs'),
      name: spec.name,
      breed: spec.breed,
      age: 3,
      speedStat: spec.speedStat,
      staminaStat: spec.staminaStat,
      wins: 0,
      value: spec.price,
      monthlyUpkeep: spec.monthlyUpkeep,
    };
    const next: GameState = {
      ...pay.state,
      racehorses: [asset, ...(pay.state.racehorses ?? [])],
      lifeLog: pushLog(pay.state, 'Market', `Acquired racehorse ${spec.name} (${spec.breed}) for ${formatMoney(spec.price)}.`),
    };
    return { ok: true, state: next, message: `Purchased ${spec.name}!` };
  }

  const horse = (state.racehorses ?? []).find((h) => h.id === horseOrCatalogId);
  if (!horse) return { ok: false, state, error: 'Racehorse not found.' };

  if (action === 'breed') {
    const pay = chargePaymentSource(state, 4500, sourceId, 'Shopping', `Thoroughbred breeding fee: ${horse.name}`);
    if (!pay.ok) return pay;
    const foal: RacehorseAsset = {
      id: uid('hrs'),
      name: `${horse.name} Jr.`,
      breed: horse.breed,
      age: 1,
      speedStat: clamp(horse.speedStat + Math.round(Math.random() * 8 - 2), 65, 99),
      staminaStat: clamp(horse.staminaStat + Math.round(Math.random() * 8 - 2), 65, 99),
      wins: 0,
      value: Math.round(horse.value * 0.75),
      monthlyUpkeep: 550,
    };
    const next: GameState = {
      ...pay.state,
      racehorses: [...(pay.state.racehorses ?? []), foal],
      lifeLog: pushLog(pay.state, 'Social', `Bred new foal ${foal.name} (Speed ${foal.speedStat})!`),
    };
    return { ok: true, state: next, message: `Foal ${foal.name} born (Speed ${foal.speedStat})!` };
  }

  // Derby race
  const pay = chargePaymentSource(state, 1000, sourceId, 'Shopping', `Derby Entry: ${horse.name}`);
  if (!pay.ok) return pay;
  const winProb = clamp(0.28 + (horse.speedStat + horse.staminaStat - 130) * 0.01, 0.25, 0.82);
  if (Math.random() < winProb) {
    const purse = Math.round(6500 + horse.speedStat * 140);
    let next = creditAccount(pay.state, purse, null, 'Business', `Derby 1st Place Purse: ${horse.name}`);
    next.racehorses = (next.racehorses ?? []).map((h) =>
      h.id === horse.id ? { ...h, wins: h.wins + 1, value: Math.round(h.value * 1.12) } : h
    );
    next.lifeLog = pushLog(next, 'Market', `${horse.name} WON the Championship Derby (+${formatMoney(purse)})!`, true);
    return { ok: true, state: next, message: `${horse.name} won 1st place (+${formatMoney(purse)})!` };
  }
  return { ok: true, state: pay.state, message: `${horse.name} placed 3rd in the Derby.` };
}

// #23 Superyachts, Private Jets & Crew
export function buyJetOrYacht(
  state: GameState,
  action: 'buy' | 'toggle_crew' | 'vip_party',
  craftId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'buy') {
    const item = AIRCRAFT_YACHT_CATALOG.find((c) => c.id === craftId);
    if (!item) return { ok: false, state, error: 'Craft not found.' };
    const pay = chargePaymentSource(state, item.price, sourceId, 'Shopping', `Purchased ${item.name}`);
    if (!pay.ok) return pay;
    const owned: OwnedCraft = { ...item, id: uid('crf'), hasCrew: false };
    const next: GameState = {
      ...pay.state,
      ownedCrafts: [owned, ...(pay.state.ownedCrafts ?? [])],
      character: { ...pay.state.character, fame: clamp((pay.state.character.fame ?? 0) + 10, 0, 100) },
      lifeLog: pushLog(pay.state, 'Market', `Acquired ${item.kind} "${item.name}" for ${formatMoney(item.price)}!`, true),
    };
    return { ok: true, state: next, message: `Acquired ${item.name}!` };
  }

  const craft = (state.ownedCrafts ?? []).find((c) => c.id === craftId);
  if (!craft) return { ok: false, state, error: 'Asset not found.' };

  if (action === 'toggle_crew') {
    const next: GameState = {
      ...state,
      ownedCrafts: (state.ownedCrafts ?? []).map((c) => (c.id === craftId ? { ...c, hasCrew: !c.hasCrew } : c)),
    };
    return { ok: true, state: next, message: craft.hasCrew ? 'Released flight/marine crew.' : 'Hired full-time Captain & Crew!' };
  }

  const pay = chargePaymentSource(state, 6500, sourceId, 'Social', `VIP Gala Party aboard ${craft.name}`);
  if (!pay.ok) return pay;
  const next: GameState = {
    ...pay.state,
    character: {
      ...pay.state.character,
      fame: clamp((pay.state.character.fame ?? 0) + 7, 0, 100),
      happiness: clamp(pay.state.character.happiness + 10, 0, 100),
    },
    lifeLog: pushLog(pay.state, 'Social', `Hosted A-List VIP party aboard ${craft.name} (+7% Fame, +10 Happy).`),
  };
  return { ok: true, state: next, message: `VIP party aboard ${craft.name} went viral (+7% Fame)!` };
}

// #24 Charity Foundation & Philanthropy Galas
export function charityFoundationOp(
  state: GameState,
  action: 'found' | 'donate' | 'build_landmark' | 'host_gala',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'found') {
    if (state.charityFoundation) return { ok: false, state, error: 'Foundation already active.' };
    const pay = chargePaymentSource(state, 25000, sourceId, 'Social', 'Endow Family Philanthropy Foundation');
    if (!pay.ok) return pay;
    const next: GameState = {
      ...pay.state,
      charityFoundation: {
        name: `${state.character.lastName} Global Foundation`,
        endowment: 25000,
        landmarksBuilt: 0,
        galasHosted: 0,
        karmaGenerated: 15,
      },
      character: { ...pay.state.character, karma: clamp((pay.state.character.karma ?? 50) + 15, 0, 100) },
      lifeLog: pushLog(pay.state, 'Achievement', `Founded the ${state.character.lastName} Global Foundation!`, true),
    };
    return { ok: true, state: next, message: `Founded ${state.character.lastName} Global Foundation!` };
  }

  const f = state.charityFoundation;
  if (!f) return { ok: false, state, error: 'Found a charity first ($25,000).' };

  if (action === 'donate') {
    const pay = chargePaymentSource(state, 10000, sourceId, 'Social', `Endowment contribution: ${f.name}`);
    if (!pay.ok) return pay;
    const next: GameState = {
      ...pay.state,
      charityFoundation: { ...f, endowment: f.endowment + 10000, karmaGenerated: f.karmaGenerated + 8 },
      character: { ...pay.state.character, karma: clamp((pay.state.character.karma ?? 50) + 8, 0, 100), fame: clamp((pay.state.character.fame ?? 0) + 3, 0, 100) },
    };
    return { ok: true, state: next, message: 'Donated $10,000 to foundation (+8 Karma)!' };
  }

  if (action === 'build_landmark') {
    const pay = chargePaymentSource(state, 50000, sourceId, 'Social', `Sponsor ${state.character.lastName} Memorial Hospital Wing`);
    if (!pay.ok) return pay;
    const next: GameState = {
      ...pay.state,
      charityFoundation: { ...f, landmarksBuilt: f.landmarksBuilt + 1, karmaGenerated: f.karmaGenerated + 20 },
      character: { ...pay.state.character, karma: clamp((pay.state.character.karma ?? 50) + 20, 0, 100), fame: clamp((pay.state.character.fame ?? 0) + 8, 0, 100) },
      lifeLog: pushLog(pay.state, 'Achievement', `Built ${state.character.lastName} Memorial Hospital Wing (+20 Karma, +8% Fame)!`, true),
    };
    return { ok: true, state: next, message: 'Hospital wing dedicated in your family name!' };
  }

  // host_gala
  let next = creditAccount(state, 28000, null, 'Social', `Black-tie Charity Gala pledges (${f.name})`);
  next.charityFoundation = { ...f, endowment: f.endowment + 28000, galasHosted: f.galasHosted + 1, karmaGenerated: f.karmaGenerated + 10 };
  next.character = { ...next.character, fame: clamp((next.character.fame ?? 0) + 5, 0, 100) };
  return { ok: true, state: next, message: 'Charity Gala raised $28,000 in pledges!' };
}

// #25 Phone Cyber Terminal & Crypto Mining
export function runCyberTerminalOp(
  state: GameState,
  action: 'buy_miner' | 'audit_contract' | 'launch_token',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'buy_miner') {
    const pay = chargePaymentSource(state, 1800, sourceId, 'Shopping', 'GPU Crypto Mining Rig');
    if (!pay.ok) return pay;
    const next: GameState = {
      ...pay.state,
      cyberMiners: (pay.state.cyberMiners ?? 0) + 1,
      lifeLog: pushLog(pay.state, 'Market', 'Installed Crypto Mining Rig (+$320/mo coin yield, higher power draw).'),
    };
    return { ok: true, state: next, message: 'Mining rig online (+$320/mo estimated)!' };
  }

  if (action === 'audit_contract') {
    if (state.character.skills.tech < 30) return { ok: false, state, error: 'Requires Tech Skill 30+ to audit smart contracts.' };
    const bounty = Math.round(900 + state.character.skills.tech * 28);
    let next = creditAccount(state, bounty, null, 'Salary', 'Smart Contract Bug Bounty');
    next.character.skills = { ...next.character.skills, tech: clamp(next.character.skills.tech + 3, 0, 100) };
    return { ok: true, state: next, message: `Smart contract audit bounty paid ${formatMoney(bounty)}!` };
  }

  // launch_token
  const pay = chargePaymentSource(state, 2500, sourceId, 'Investment', 'Deploy Decentralized Token Liquidity');
  if (!pay.ok) return pay;
  if (Math.random() < 0.55) {
    const profit = Math.round(6500 + Math.random() * 14000);
    const next = creditAccount(pay.state, profit, null, 'Investment', 'Token launch market gain');
    return { ok: true, state: next, message: `Token surged on DEX! Cashed out ${formatMoney(profit)}!` };
  }
  const next: GameState = {
    ...pay.state,
    character: { ...pay.state.character, notoriety: clamp((pay.state.character.notoriety ?? 0) + 10, 0, 100) },
  };
  return { ok: false, state: next, error: 'Token liquidity drained by bots — lost $2,500.' };
}

// #26 Probate Court & Inheritance Disputes
export function resolveProbateDispute(
  state: GameState,
  action: 'contest' | 'settle'
): { ok: boolean; state: GameState; message: string } {
  const dispute = state.pendingProbate;
  if (!dispute) return { ok: false, state, message: 'No active probate dispute.' };

  if (action === 'settle') {
    const share = Math.round(dispute.contestedAmount * 0.4);
    let next = creditAccount(state, share, null, 'Social', `Probate estate settlement (${dispute.deceasedName})`);
    next.pendingProbate = null;
    next.lifeLog = pushLog(next, 'Finance', `Settled probate dispute for ${formatMoney(share)}.`);
    return { ok: true, state: next, message: `Settled estate dispute for ${formatMoney(share)}.` };
  }

  const karmaProb = ((state.character.karma ?? 50) - 50) * 0.002;
  const winOdds = clamp(0.42 + state.character.intelligence / 220 + ((state.character.licenses ?? []).includes('bar_exam') ? 0.2 : 0) + karmaProb, 0.3, 0.9);
  const won = Math.random() < winOdds;
  let next = state;
  if (won) {
    next = creditAccount(next, dispute.contestedAmount, null, 'Social', `Probate Court Verdict (${dispute.deceasedName})`);
    next.pendingProbate = null;
    next.lifeLog = pushLog(next, 'Finance', `WON probate dispute against ${dispute.rivalClaimant} (+${formatMoney(dispute.contestedAmount)})!`, true);
    return { ok: true, state: next, message: `Won probate court! Awarded ${formatMoney(dispute.contestedAmount)}!` };
  }

  next = { ...next, pendingProbate: null, lifeLog: pushLog(next, 'Finance', `Lost probate court challenge against ${dispute.rivalClaimant}.`) };
  return { ok: false, state: next, message: 'Probate court ruled in favor of the other claimant.' };
}

// #27 Podcast & Media Empire
export function podcastAction(
  state: GameState,
  action: 'launch' | 'record' | 'syndicate',
  topicIndex = 0
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'launch') {
    if (state.podcast) return { ok: false, state, error: 'Podcast already launched.' };
    const next: GameState = {
      ...state,
      podcast: {
        showName: `${state.character.firstName} Unfiltered`,
        episodes: 1,
        subscribers: 1200,
        monthlySponsorPay: 350,
        controversyScore: 10,
        syndicated: false,
      },
      lifeLog: pushLog(state, 'Career', `Launched "${state.character.firstName} Unfiltered" Podcast!`),
    };
    return { ok: true, state: next, message: `Launched "${state.character.firstName} Unfiltered" Podcast!` };
  }

  const pod = state.podcast;
  if (!pod) return { ok: false, state, error: 'Launch your podcast first.' };

  if (action === 'syndicate') {
    if (pod.subscribers < 25000) return { ok: false, state, error: 'Requires 25,000+ subscribers to sell syndication rights.' };
    if (pod.syndicated) return { ok: false, state, error: 'Already syndicated!' };
    let next = creditAccount(state, 45000, null, 'Business', `Podcast Network Syndication: ${pod.showName}`);
    next.podcast = { ...pod, syndicated: true, monthlySponsorPay: Math.round(pod.monthlySponsorPay * 1.8) };
    next.lifeLog = pushLog(next, 'Career', `Sold syndication rights for ${pod.showName} (+$45,000)!`, true);
    return { ok: true, state: next, message: 'Syndication deal signed (+$45,000)!' };
  }

  const topic = PODCAST_TOPICS[topicIndex % PODCAST_TOPICS.length];
  const subGain = Math.round((topic.safe ? 2400 : 5800) + state.character.skills.communication * 75);
  const newSubs = pod.subscribers + subGain;
  const epPay = Math.round(250 + newSubs * 0.04);
  let next = creditAccount(state, epPay, null, 'Salary', `Podcast Episode #${pod.episodes + 1} Ad Read`);
  next.podcast = {
    ...pod,
    episodes: pod.episodes + 1,
    subscribers: newSubs,
    monthlySponsorPay: Math.round(350 + newSubs * 0.06),
    controversyScore: clamp(pod.controversyScore + (topic.safe ? 0 : 12), 0, 100),
  };
  next.character.fame = clamp((next.character.fame ?? 0) + 3, 0, 100);
  return { ok: true, state: next, message: `Recorded Episode #${pod.episodes + 1} (+${subGain.toLocaleString()} subs, +${formatMoney(epPay)})!` };
}

// #28 Rare Collections & Museum Vault
export function collectibleVaultOp(
  state: GameState,
  action: 'buy' | 'toggle_loan' | 'sell',
  idOrCatalogId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (action === 'buy') {
    const item = COLLECTIBLE_VAULT_CATALOG.find((c) => c.id === idOrCatalogId);
    if (!item) return { ok: false, state, error: 'Collectible not found.' };
    const pay = chargePaymentSource(state, item.price, sourceId, 'Shopping', `Vault Collectible: ${item.name}`);
    if (!pay.ok) return pay;
    const entry: CollectibleVaultItem = {
      id: uid('col'),
      name: item.name,
      category: item.category,
      purchasePrice: item.price,
      currentValue: item.price,
      loanedToMuseum: false,
    };
    const next: GameState = {
      ...pay.state,
      collectiblesVault: [entry, ...(pay.state.collectiblesVault ?? [])],
      lifeLog: pushLog(pay.state, 'Market', `Added ${item.name} to Museum Vault (${formatMoney(item.price)}).`),
    };
    return { ok: true, state: next, message: `Stored ${item.name} in Museum Vault!` };
  }

  const col = (state.collectiblesVault ?? []).find((c) => c.id === idOrCatalogId);
  if (!col) return { ok: false, state, error: 'Item not found in vault.' };

  if (action === 'toggle_loan') {
    const nextLoan = !col.loanedToMuseum;
    const next: GameState = {
      ...state,
      collectiblesVault: (state.collectiblesVault ?? []).map((c) =>
        c.id === col.id ? { ...c, loanedToMuseum: nextLoan } : c
      ),
      character: { ...state.character, fame: clamp((state.character.fame ?? 0) + (nextLoan ? 4 : 0), 0, 100) },
    };
    return { ok: true, state: next, message: nextLoan ? `Loaned ${col.name} to National Museum (+Fame & fees)!` : `Returned ${col.name} to private vault.` };
  }

  let next = creditAccount(state, col.currentValue, null, 'Investment', `Sold Collectible: ${col.name}`);
  next.collectiblesVault = (next.collectiblesVault ?? []).filter((c) => c.id !== col.id);
  return { ok: true, state: next, message: `Sold ${col.name} for ${formatMoney(col.currentValue)}!` };
}

// #10 Natural Disasters, #8 Angel Exits, #21 Burnout, #28 Vault Appreciation, #26 Probate Hook
export function processMegaExpansionMonthlyAndAnnual(prev: GameState, next: GameState): GameState {
  const newYear = next.economy.year > prev.economy.year;
  const newMonth = next.economy.month !== prev.economy.month || newYear;
  let s = next;

  if (newMonth) {
    // Cyber miners yield + power draw
    const miners = s.cyberMiners ?? 0;
    if (miners > 0 && !s.utilities.electricityDisconnected) {
      s = creditAccount(s, miners * 320, null, 'Investment', `Crypto mining rig payout (${miners} rigs)`);
    }
    // Podcast monthly sponsor payout
    if (s.podcast && s.podcast.monthlySponsorPay > 0) {
      s = creditAccount(s, s.podcast.monthlySponsorPay, null, 'Salary', `Podcast sponsor payout (${s.podcast.showName})`);
    }
    // Collectibles loaned to museum monthly fee
    const loaned = (s.collectiblesVault ?? []).filter((c) => c.loanedToMuseum);
    if (loaned.length > 0) {
      const fee = loaned.reduce((acc, c) => acc + Math.round(c.currentValue * 0.006), 0);
      s = creditAccount(s, fee, null, 'Investment', `Museum exhibition loan fees (${loaned.length} items)`);
    }
    // Crafts & Racehorses upkeep
    const craftUpkeep = (s.ownedCrafts ?? []).reduce((sum, c) => sum + c.monthlyUpkeep + (c.hasCrew ? 3500 : 0), 0);
    const horseUpkeep = (s.racehorses ?? []).reduce((sum, h) => sum + h.monthlyUpkeep, 0);
    const totalUpkeep = craftUpkeep + horseUpkeep;
    if (totalUpkeep > 0 && s.accounts[0]) {
      const res = chargePaymentSource(s, totalUpkeep, s.accounts[0].id, 'Bills', 'Jets/Yachts & Stables monthly upkeep');
      if (res.ok) s = res.state;
    }
    // Stress & Burnout tracking
    const stressGain = (s.job ? 2 : 0) + (s.loans.length > 1 ? 2 : 0) + (s.character.isFugitive ? 5 : 0);
    const stress = clamp((s.character.stress ?? 15) + stressGain - 2, 0, 100);
    const burnout = stress >= 75 ? clamp((s.character.burnout ?? 0) + 6, 0, 100) : clamp((s.character.burnout ?? 0) - 3, 0, 100);
    s = {
      ...s,
      character: { ...s.character, stress, burnout },
    };
  }

  if (newYear) {
    // #28 Vault collectible appreciation (+7%–14%/yr)
    if ((s.collectiblesVault ?? []).length > 0) {
      s = {
        ...s,
        collectiblesVault: (s.collectiblesVault ?? []).map((c) => ({
          ...c,
          currentValue: Math.round(c.currentValue * (1.07 + Math.random() * 0.07)),
        })),
      };
    }

    // #8 Angel Investing annual exit checks
    if ((s.angelInvestments ?? []).some((a) => a.status === 'Active')) {
      const updated: AngelInvestment[] = [];
      for (const inv of s.angelInvestments ?? []) {
        if (inv.status !== 'Active') {
          updated.push(inv);
          continue;
        }
        const roll = Math.random();
        if (roll < 0.24) {
          const mult = inv.riskTier === 'High' ? 6.5 : inv.riskTier === 'Medium' ? 3.8 : 2.6;
          const payout = Math.round(inv.investedAmount * mult);
          s = creditAccount(s, payout, null, 'Investment', `Angel Exit Payout: ${inv.startupName} (${mult}x)`);
          s = { ...s, lifeLog: pushLog(s, 'Market', `${inv.startupName} was acquired! Your angel stake exited for ${formatMoney(payout)}!`, true) };
          updated.push({ ...inv, status: 'Exited', exitPayout: payout });
        } else if (roll > 0.88) {
          s = { ...s, lifeLog: pushLog(s, 'Market', `Startup ${inv.startupName} shut down (angel stake written off).`) };
          updated.push({ ...inv, status: 'Failed', exitPayout: 0 });
        } else {
          updated.push({ ...inv, valuation: Math.round(inv.valuation * 1.18) });
        }
      }
      s = { ...s, angelInvestments: updated };
    }

    // #9 Offshore Vault Annual Tax Rebate & IRS Audit Check
    if (s.offshoreAccount && s.offshoreAccount.balance >= 20000) {
      const offshore = s.offshoreAccount;
      const shelterRate = Math.min(0.25, offshore.balance / 500000);
      const estimatedAnnualIncome = (s.job?.annualSalary ?? 0) + (s.specialCareer?.monthlyBasePay ?? 0) * 12;
      const annualTaxEst = estimatedAnnualIncome * s.economy.incomeTaxRateEffective;
      const savedTax = Math.round(annualTaxEst * shelterRate);
      let nextHeat = clamp(offshore.auditHeat + (savedTax > 0 ? 7 : 3), 0, 100);
      if (savedTax >= 300) {
        s = creditAccount(s, savedTax, null, 'Tax', `Offshore tax shelter optimization (${offshore.jurisdiction})`);
        s = {
          ...s,
          lifeLog: pushLog(s, 'Finance', `Offshore ${offshore.jurisdiction} trust sheltered ${formatMoney(savedTax)} in annual taxes (+7% Audit Heat).`),
        };
      }
      if (nextHeat >= 55 && Math.random() < nextHeat / 145) {
        const penalty = Math.round(offshore.balance * 0.08);
        nextHeat = clamp(nextHeat - 25, 0, 100);
        s = {
          ...s,
          offshoreAccount: { ...offshore, balance: Math.max(0, offshore.balance - penalty), auditHeat: nextHeat },
          character: { ...s.character, karma: clamp((s.character.karma ?? 50) - 5, 0, 100) },
          lifeLog: pushLog(s, 'Finance', `IRS Offshore Audit levied an ${formatMoney(penalty)} compliance penalty on your ${offshore.jurisdiction} vault!`, true),
        };
      } else {
        s = { ...s, offshoreAccount: { ...offshore, auditHeat: nextHeat } };
      }
    }

    // #10 Natural Disasters (18% annual chance)
    if (s.character.age >= 18 && s.lastDisasterYear !== s.economy.year && Math.random() < 0.18) {
      const disasters = ['Regional Hurricane', 'Grid Cyber-Blackout', 'Coastal Flood'];
      const dName = disasters[Math.floor(Math.random() * disasters.length)];
      const insured = s.utilities.subscriptions.homeInsurance;
      const damage = insured ? 450 : 6200;
      if (s.accounts[0]) {
        const pay = chargePaymentSource(s, damage, s.accounts[0].id, 'Bills', `${dName} emergency deductible`);
        if (pay.ok) s = pay.state;
      }
      const notifs = pushNotification(s, 'news', `Crisis Alert: ${dName}`, insured ? `Home Insurance covered repairs ($450 deductible).` : `Uninsured storm damage cost ${formatMoney(damage)}.`);
      s = {
        ...s,
        phone: { ...s.phone, notifications: notifs },
        lastDisasterYear: s.economy.year,
        lifeLog: pushLog(s, 'Life', `${dName} struck region (${insured ? 'Insured $450 deductible' : `${formatMoney(damage)} uninsured loss`}).`, !insured),
      };
    }

    // #26 Probate dispute trigger if relative passed away or age 35+ rare relative inheritance
    if (!s.pendingProbate && s.character.age >= 28 && Math.random() < 0.08) {
      s = {
        ...s,
        pendingProbate: {
          id: uid('prb'),
          deceasedName: 'Great-Uncle Arthur',
          relationship: 'Extended Family',
          contestedAmount: 38000,
          rivalClaimant: 'Cousin Julian',
          summary: 'A handwritten codicil splits a $38,000 trust unevenly—contest in Probate Court or settle now.',
        },
        lifeLog: pushLog(s, 'Finance', 'Notice: Family inheritance codicil entered Probate Court.'),
      };
    }

    // #14 Dynasty History snapshot if character died this year
    if (prev.character.isAlive && !s.character.isAlive) {
      const gen = s.character.generation ?? 1;
      const existing = s.dynastyHistory ?? [];
      if (!existing.some((d) => d.generation === gen && d.fullName === `${s.character.firstName} ${s.character.lastName}`)) {
        s = {
          ...s,
          dynastyHistory: [
            ...existing,
            {
              generation: gen,
              fullName: `${s.character.firstName} ${s.character.lastName}`,
              ageAtEnd: s.character.age,
              careerSummary: s.specialCareer?.rankTitle || s.job?.title || 'Private Citizen',
              netWorthAtEnd: getNetWorth(s),
              ribbonTitle: s.character.endOfLifeRibbon?.title,
            },
          ],
        };
      }
    }
  }

  return s;
}
