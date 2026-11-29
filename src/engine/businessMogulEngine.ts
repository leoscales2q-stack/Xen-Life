import {
  ActiveLifeEvent,
  BusinessExecutiveState,
  FamilyWealth,
  GameState,
  RelationshipPerson,
} from '../types/game';
import {
  chargePaymentSource,
  creditAccount,
  formatMoney,
  getDateLabel,
  pushLog,
  uid,
} from './simulationEngine';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function initExecutiveBoard(sector = 'AI & Cloud SaaS', companyName = 'Meridian Apex Corp'): BusinessExecutiveState {
  return {
    companyName,
    sector,
    vcStage: 'Seed',
    valuation: 850000,
    stockPrice: 12.4,
    ownershipPct: 68,
    cashReserves: 140000,
    boardConfidence: 76,
    quarterlyRevenue: 92000,
    quarterlyTarget: 110000,
    quartersHit: 0,
    subsidiaries: [],
    lastEarningsNote: 'Seed runway funded. Hit quarterly targets to unlock Series A.',
  };
}

export function performExecutiveMogulAction(
  state: GameState,
  action:
    | 'set_company'
    | 'pitch_vc'
    | 'earnings_call'
    | 'hostile_takeover'
    | 'stock_buyback'
    | 'spinoff_subsidiary'
    | 'lobby_regulators'
    | 'crisis_pr'
    | 'dividend_payout',
  payload?: { name?: string; sector?: string }
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const baseCareer = state.specialCareer;
  if (!baseCareer || baseCareer.id !== 'business_mogul') {
    return { ok: false, state, error: 'Requires Corporate Executive & Venture Mogul track.' };
  }

  let next = { ...state };
  const c = { ...next.character };
  const sc = { ...baseCareer };
  let board: BusinessExecutiveState = next.executiveBoard
    ? { ...next.executiveBoard }
    : initExecutiveBoard(sc.subBranch || 'AI & Cloud SaaS', `${c.lastName} Holdings`);

  const freeOps = ['set_company', 'crisis_pr'];
  if (!freeOps.includes(action) && c.energy < 16) {
    return { ok: false, state, error: 'Low energy — rest or advance a day first.' };
  }

  if (action === 'set_company') {
    if (payload?.name?.trim()) board.companyName = payload.name.trim();
    if (payload?.sector) {
      board.sector = payload.sector;
      sc.subBranch = payload.sector;
    }
    return {
      ok: true,
      state: { ...next, executiveBoard: board, specialCareer: sc },
      message: `Updated executive headquarters: ${board.companyName} (${board.sector}).`,
    };
  }

  if (action === 'pitch_vc') {
    const stages: BusinessExecutiveState['vcStage'][] = [
      'Seed',
      'Series A',
      'Series B',
      'Pre-IPO',
      'Public Titan',
    ];
    const idx = stages.indexOf(board.vcStage);
    if (idx >= stages.length - 1) {
      return { ok: false, state, error: `${board.companyName} is already a Public Titan!` };
    }
    const minQuarters = idx;
    if (board.quartersHit < minQuarters) {
      return {
        ok: false,
        state,
        error: `Beat at least ${minQuarters} quarterly earnings call(s) before pitching ${stages[idx + 1]}.`,
      };
    }

    const pitchScore = c.skills.management * 0.45 + c.skills.finance * 0.35 + board.boardConfidence * 0.25 + Math.random() * 20;
    c.energy = clamp(c.energy - 18, 0, 100);
    if (pitchScore < 52) {
      board.boardConfidence = clamp(board.boardConfidence - 6, 10, 100);
      return {
        ok: false,
        state: { ...next, character: c, executiveBoard: board },
        error: 'Venture committee passed this round — boost Finance/Management or beat earnings!',
      };
    }

    const nextStage = stages[idx + 1];
    const raiseMultipliers = [1, 3.2, 8.5, 22, 65];
    const capitalRaised = Math.round(450000 * raiseMultipliers[idx + 1]);
    const valBoost = Math.round(board.valuation * (2.4 + Math.random() * 0.9));
    const signingCash = Math.round(14000 * (idx + 1));

    board = {
      ...board,
      vcStage: nextStage,
      valuation: valBoost,
      cashReserves: board.cashReserves + capitalRaised,
      ownershipPct: Math.max(12, Math.round((board.ownershipPct - 8) * 10) / 10),
      stockPrice: Math.round(board.stockPrice * 1.48 * 100) / 100,
      quarterlyTarget: Math.round(board.quarterlyTarget * 1.9),
      boardConfidence: clamp(board.boardConfidence + 12, 0, 100),
      lastEarningsNote: `Closed ${nextStage} round (+${formatMoney(capitalRaised)} corporate treasury)!`,
    };
    sc.level = Math.min(5, idx + 2);
    sc.rankTitle = ['Startup CEO', 'Series A Founder', 'VP Managing Director', 'Fortune 500 CEO', 'Global Conglomerate Chair'][sc.level - 1];
    sc.monthlyBasePay = Math.round(6800 * Math.pow(1.65, sc.level - 1));
    sc.reputation = clamp(sc.reputation + 14, 0, 100);
    sc.casesSolved += 1;
    sc.releases = [
      {
        id: uid('deal'),
        title: `${board.companyName} ${nextStage} Financing`,
        kind: 'Deal' as const,
        year: next.economy.year,
        qualityScore: Math.round(pitchScore),
        monthlyRoyalty: Math.round(450 * (idx + 1)),
        earningsTotal: signingCash,
        certification: nextStage === 'Public Titan' ? ('Landmark' as const) : undefined,
      },
      ...sc.releases,
    ].slice(0, 14);

    next = creditAccount(next, signingCash, null, 'Salary', `${nextStage} executive founder bonus`);
    c.fame = clamp((c.fame ?? 0) + 9, 0, 100);
    c.skills = { ...c.skills, finance: clamp(c.skills.finance + 4, 0, 100) };

    return {
      ok: true,
      state: {
        ...next,
        character: c,
        specialCareer: sc,
        executiveBoard: board,
        lifeLog: pushLog(
          next,
          'Career',
          `${board.companyName} closed ${nextStage} at ${formatMoney(valBoost)} valuation (+${formatMoney(signingCash)} bonus)!`,
          true
        ),
      },
      message: `${nextStage} closed at ${formatMoney(valBoost)} valuation!`,
    };
  }

  if (action === 'earnings_call') {
    c.energy = clamp(c.energy - 18, 0, 100);
    const cycleFactor =
      next.economy.cycle === 'Boom' ? 1.18 : next.economy.cycle === 'Expansion' ? 1.08 : next.economy.cycle === 'Slowdown' ? 0.94 : 0.82;
    const subFactor = 1 + board.subsidiaries.length * 0.14;
    const execScore = (c.skills.management * 0.45 + c.skills.communication * 0.35 + c.skills.finance * 0.3) / 100;
    const realizedRev = Math.round(
      board.quarterlyTarget * (0.78 + execScore * 0.38 + Math.random() * 0.16) * cycleFactor * subFactor
    );
    const beat = realizedRev >= board.quarterlyTarget;
    board.quarterlyRevenue = realizedRev;
    board.cashReserves += Math.round(realizedRev * 0.24);

    if (beat) {
      const epsBonus = Math.round(4500 + board.valuation * 0.0028);
      board.quartersHit += 1;
      board.valuation = Math.round(board.valuation * 1.14);
      board.stockPrice = Math.round(board.stockPrice * (1.07 + Math.random() * 0.06) * 100) / 100;
      board.boardConfidence = clamp(board.boardConfidence + 9, 0, 100);
      board.quarterlyTarget = Math.round(board.quarterlyTarget * 1.12);
      board.lastEarningsNote = `Beat consensus (${formatMoney(realizedRev)} rev) — shares rallied!`;
      sc.reputation = clamp(sc.reputation + 7, 0, 100);
      sc.casesSolved += 1;
      c.skills = { ...c.skills, management: clamp(c.skills.management + 3, 0, 100) };
      next = creditAccount(next, epsBonus, null, 'Salary', `Quarterly earnings beat bonus (${board.companyName})`);
      return {
        ok: true,
        state: {
          ...next,
          character: c,
          specialCareer: sc,
          executiveBoard: board,
          lifeLog: pushLog(next, 'Career', `${board.companyName} beat quarterly earnings (+${formatMoney(epsBonus)} executive bonus).`),
        },
        message: `Beat Q-Target! Stock $${board.stockPrice.toFixed(2)} (+${formatMoney(epsBonus)} bonus)!`,
      };
    }

    board.valuation = Math.round(board.valuation * 0.93);
    board.stockPrice = Math.max(1.5, Math.round(board.stockPrice * 0.91 * 100) / 100);
    board.boardConfidence = clamp(board.boardConfidence - 10, 5, 100);
    board.lastEarningsNote = `Missed target (${formatMoney(realizedRev)} vs ${formatMoney(board.quarterlyTarget)}). Board uneasy.`;
    return {
      ok: false,
      state: { ...next, character: c, executiveBoard: board },
      error: `Earnings miss (${formatMoney(realizedRev)}). Stock dipped to $${board.stockPrice.toFixed(2)}.`,
    };
  }

  if (action === 'hostile_takeover') {
    const cost = Math.max(180000, Math.round(board.valuation * 0.25));
    if (board.cashReserves < cost) {
      return {
        ok: false,
        state,
        error: `Corporate treasury needs ${formatMoney(cost)} cash reserves (have ${formatMoney(board.cashReserves)}).`,
      };
    }
    const targetPool = [
      'Aether Data Systems',
      'Vanguard Robotics',
      'Crestline Logistics',
      'Helios Grid Tech',
      'Apex BioDiagnostics',
      'NovaPay Clearing',
    ].filter((t) => !board.subsidiaries.includes(t));
    const subName = targetPool[Math.floor(Math.random() * targetPool.length)] || `AcquireCo ${board.subsidiaries.length + 1}`;
    c.energy = clamp(c.energy - 20, 0, 100);
    board.cashReserves -= cost;
    board.subsidiaries = [...board.subsidiaries, subName];
    board.valuation = Math.round(board.valuation * 1.28);
    board.stockPrice = Math.round(board.stockPrice * 1.1 * 100) / 100;
    board.boardConfidence = clamp(board.boardConfidence + 6, 0, 100);
    board.lastEarningsNote = `Acquired ${subName} into corporate conglomerate!`;
    sc.reputation = clamp(sc.reputation + 8, 0, 100);
    sc.casesSolved += 1;
    sc.releases = [
      {
        id: uid('deal'),
        title: `Acquired ${subName}`,
        kind: 'Deal' as const,
        year: next.economy.year,
        qualityScore: 88,
        monthlyRoyalty: 950,
        earningsTotal: 0,
      },
      ...sc.releases,
    ].slice(0, 14);

    return {
      ok: true,
      state: {
        ...next,
        character: c,
        specialCareer: sc,
        executiveBoard: board,
        lifeLog: pushLog(next, 'Career', `Executed hostile M&A takeover of ${subName} (${formatMoney(cost)} treasury)!`, true),
      },
      message: `Acquired ${subName}! (+$950/mo executive synergy)`,
    };
  }

  if (action === 'stock_buyback') {
    const cost = Math.max(95000, Math.round(board.cashReserves * 0.35));
    if (board.cashReserves < 95000) {
      return { ok: false, state, error: 'Requires at least $95,000 in corporate treasury.' };
    }
    c.energy = clamp(c.energy - 12, 0, 100);
    board.cashReserves -= cost;
    board.stockPrice = Math.round(board.stockPrice * 1.14 * 100) / 100;
    board.ownershipPct = Math.min(95, Math.round((board.ownershipPct + 2.5) * 10) / 10);
    board.boardConfidence = clamp(board.boardConfidence + 8, 0, 100);
    board.lastEarningsNote = `Repurchased ${formatMoney(cost)} in shares — stock jumped to $${board.stockPrice.toFixed(2)}.`;
    return {
      ok: true,
      state: { ...next, character: c, executiveBoard: board },
      message: `Share buyback boosted stock to $${board.stockPrice.toFixed(2)}!`,
    };
  }

  if (action === 'spinoff_subsidiary') {
    if (board.subsidiaries.length === 0) {
      return { ok: false, state, error: 'Acquire at least 1 subsidiary first to spin off!' };
    }
    const spun = board.subsidiaries[0];
    const payout = Math.round(38000 + board.valuation * 0.012);
    c.energy = clamp(c.energy - 16, 0, 100);
    board.subsidiaries = board.subsidiaries.slice(1);
    board.cashReserves += payout * 3;
    next = creditAccount(next, payout, null, 'Business', `Spin-off dividend from ${spun}`);
    return {
      ok: true,
      state: {
        ...next,
        character: c,
        executiveBoard: board,
        lifeLog: pushLog(next, 'Career', `Spun off ${spun} as an independent entity (+${formatMoney(payout)} founder windfall)!`, true),
      },
      message: `Spun off ${spun} (+${formatMoney(payout)} windfall)!`,
    };
  }

  if (action === 'dividend_payout') {
    if (board.cashReserves < 160000) {
      return { ok: false, state, error: 'Treasury needs $160,000+ reserves to declare a special dividend.' };
    }
    const divTotal = Math.round(board.cashReserves * 0.25);
    const personalShare = Math.round(divTotal * (board.ownershipPct / 100));
    c.energy = clamp(c.energy - 12, 0, 100);
    board.cashReserves -= divTotal;
    board.boardConfidence = clamp(board.boardConfidence + 5, 0, 100);
    next = creditAccount(next, personalShare, null, 'Investment', `${board.companyName} special executive dividend`);
    return {
      ok: true,
      state: {
        ...next,
        character: c,
        executiveBoard: board,
        lifeLog: pushLog(next, 'Finance', `Declared ${board.companyName} special dividend — collected ${formatMoney(personalShare)}.`),
      },
      message: `Collected ${formatMoney(personalShare)} special dividend!`,
    };
  }

  if (action === 'lobby_regulators') {
    const cost = 45000;
    if (board.cashReserves < cost) return { ok: false, state, error: 'Requires $45,000 in corporate treasury.' };
    c.energy = clamp(c.energy - 14, 0, 100);
    board.cashReserves -= cost;
    board.valuation = Math.round(board.valuation * 1.11);
    c.karma = clamp((c.karma ?? 50) - 4, 0, 100);
    sc.reputation = clamp(sc.reputation + 5, 0, 100);
    board.lastEarningsNote = 'Secured favorable sector tax incentives and regulatory clearance.';
    return {
      ok: true,
      state: { ...next, character: c, specialCareer: sc, executiveBoard: board },
      message: 'Regulatory relief approved (+11% valuation)!',
    };
  }

  // crisis_pr
  const prCost = 2800;
  const primaryAcc = next.accounts.find((a) => a.isPrimary) || next.accounts[0];
  if (primaryAcc) {
    const res = chargePaymentSource(next, prCost, primaryAcc.id, 'Business', 'Executive Crisis PR Campaign');
    if (!res.ok) return res;
    next = res.state;
  }
  board.boardConfidence = clamp(board.boardConfidence + 18, 0, 100);
  board.lastEarningsNote = 'Hosted reassuring town hall & investor briefing.';
  return {
    ok: true,
    state: { ...next, executiveBoard: board },
    message: 'Board confidence restored (+18%)!',
  };
}

// ---------- Dating & Relationship Milestone Expansions ----------

export function goOnPlannedDate(
  state: GameState,
  personId: string,
  spot: 'coffee' | 'tapas' | 'gallery' | 'yacht'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const person = state.relationships.find((r) => r.id === personId);
  if (!person || !person.alive) return { ok: false, state, error: 'Partner unavailable.' };

  const venues = {
    coffee: { title: 'Artisan Espresso Walk', cost: 24, aff: 8, hap: 6, mem: 'Shared pour-over coffee & long walk' },
    tapas: { title: 'Candlelit Rooftop Tapas', cost: 95, aff: 14, hap: 10, mem: 'Late-night rooftop tapas over city skyline' },
    gallery: { title: 'Private Art Gallery Opening', cost: 180, aff: 17, hap: 12, mem: 'Explored private modern art showcase together' },
    yacht: { title: 'Sunset Harbor Yacht Charter', cost: 720, aff: 24, hap: 18, mem: 'Sailed the harbor at sunset with champagne' },
  };
  const v = venues[spot];
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const payRes = chargePaymentSource(state, v.cost, primaryAccId, 'Social', `${v.title} with ${person.name}`);
  if (!payRes.ok) return payRes;

  let next = payRes.state;
  const dateLabel = getDateLabel(next.economy);
  next.relationships = next.relationships.map((r) =>
    r.id === personId
      ? {
          ...r,
          affection: clamp(r.affection + v.aff, 0, 100),
          memories: [`${dateLabel}: ${v.mem}`, ...(r.memories ?? [])].slice(0, 10),
        }
      : r
  );
  next.character = { ...next.character, happiness: clamp(next.character.happiness + v.hap, 0, 100) };
  next.lifeLog = pushLog(next, 'Social', `Date night with ${person.name}: ${v.title} (+${v.aff}% bond).`);
  return { ok: true, state: next, message: `${v.title} with ${person.name} (+${v.aff}% bond)!` };
}

export function performRelationshipMilestone(
  state: GameState,
  personId: string,
  milestone: 'move_in' | 'propose_ring' | 'counseling' | 'anniversary',
  ringTier?: 'silver' | 'solitaire' | 'heirloom'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const person = state.relationships.find((r) => r.id === personId);
  if (!person || !person.alive) return { ok: false, state, error: 'Relationship not found.' };
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  let next = { ...state };
  const dateLabel = getDateLabel(next.economy);

  if (milestone === 'move_in') {
    if (person.livingTogether) return { ok: false, state, error: 'Already living together!' };
    if (person.affection < 70) return { ok: false, state, error: 'Build bond to 70%+ before moving in together.' };
    next.relationships = next.relationships.map((r) =>
      r.id === personId
        ? {
            ...r,
            livingTogether: true,
            relationshipStage: r.role === 'Spouse' ? 'Married' : 'Live-In',
            affection: clamp(r.affection + 12, 0, 100),
            memories: [`${dateLabel}: Moved in together`, ...(r.memories ?? [])].slice(0, 10),
          }
        : r
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 12, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Moved in together with ${person.name}!`, true);
    return { ok: true, state: next, message: `You and ${person.name} moved in together!` };
  }

  if (milestone === 'propose_ring') {
    if (person.role === 'Spouse') return { ok: false, state, error: 'Already married!' };
    if (person.affection < 75) return { ok: false, state, error: 'Build bond to 75%+ before proposing!' };
    const rings = {
      silver: { name: '1.0ct Platinum Solitaire', cost: 1400, boost: 12 },
      solitaire: { name: '2.2ct Cushion Diamond', cost: 5200, boost: 18 },
      heirloom: { name: '4.0ct Royal Sapphire Halo', cost: 18500, boost: 25 },
    };
    const r = rings[ringTier ?? 'silver'];
    const payRes = chargePaymentSource(next, r.cost, primaryAccId, 'Social', `Engagement Ring (${r.name})`);
    if (!payRes.ok) return payRes;
    next = payRes.state;
    next.relationships = next.relationships.map((p) =>
      p.id === personId
        ? {
            ...p,
            relationshipStage: 'Engaged',
            engagementRing: r.name,
            affection: clamp(p.affection + r.boost, 0, 100),
            memories: [`${dateLabel}: Said YES! (${r.name})`, ...(p.memories ?? [])].slice(0, 10),
          }
        : p
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 20, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Proposed to ${person.name} with a ${r.name} — they said YES!`, true);
    return { ok: true, state: next, message: `Engaged to ${person.name} (${r.name})!` };
  }

  if (milestone === 'counseling') {
    const payRes = chargePaymentSource(next, 240, primaryAccId, 'Social', `Couples therapy with ${person.name}`);
    if (!payRes.ok) return payRes;
    next = payRes.state;
    next.relationships = next.relationships.map((p) =>
      p.id === personId
        ? {
            ...p,
            affection: clamp(p.affection + 16, 0, 100),
            memories: [`${dateLabel}: Completed couples communication session`, ...(p.memories ?? [])].slice(0, 10),
          }
        : p
    );
    next.character = {
      ...next.character,
      happiness: clamp(next.character.happiness + 8, 0, 100),
      stress: clamp((next.character.stress ?? 20) - 10, 0, 100),
    };
    return { ok: true, state: next, message: `Therapy strengthened your bond with ${person.name} (+16%)!` };
  }

  // anniversary
  const payRes = chargePaymentSource(next, 320, primaryAccId, 'Social', `Anniversary celebration with ${person.name}`);
  if (!payRes.ok) return payRes;
  next = payRes.state;
  next.relationships = next.relationships.map((p) =>
    p.id === personId
      ? {
          ...p,
          anniversaryYear: next.economy.year,
          affection: clamp(p.affection + 15, 0, 100),
          memories: [`${dateLabel}: Celebrated special anniversary together`, ...(p.memories ?? [])].slice(0, 10),
        }
      : p
  );
  next.character = { ...next.character, happiness: clamp(next.character.happiness + 14, 0, 100) };
  return { ok: true, state: next, message: `Celebrated an unforgettable anniversary with ${person.name}!` };
}

export function reconcileWithEx(
  state: GameState,
  exId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ex = (state.exRelationships ?? []).find((e) => e.id === exId);
  if (!ex) return { ok: false, state, error: 'Ex-partner record not found.' };
  const dateLabel = getDateLabel(state.economy);
  const restored: RelationshipPerson = {
    id: uid('rel'),
    name: ex.name,
    role: 'Partner',
    age: state.character.age,
    affection: clamp(ex.affection + 25, 45, 78),
    wealthTier: ex.wealthTier as FamilyWealth,
    occupation: ex.occupation,
    alive: true,
    relationshipStage: 'Dating',
    memories: [`${dateLabel}: Rekindled romance after parting ways in ${ex.endedYear}`],
  };

  return {
    ok: true,
    state: {
      ...state,
      relationships: [restored, ...state.relationships],
      exRelationships: (state.exRelationships ?? []).filter((e) => e.id !== exId),
      character: { ...state.character, happiness: clamp(state.character.happiness + 9, 0, 100) },
      lifeLog: pushLog(state, 'Social', `Reconciled and started dating ${ex.name} again!`),
    },
    message: `Reconciled with ${ex.name}!`,
  };
}

// ---------- Rich Dynamic Random Events Pool ----------

export function buildExpandedRandomEvent(state: GameState): ActiveLifeEvent {
  const c = state.character;
  const age = c.age;

  if (age < 6) {
    const childEvts: ActiveLifeEvent[] = [
      {
        id: uid('evt'),
        title: 'Living Room Discovery',
        category: 'Life',
        prompt: 'You spotted wooden puzzle blocks alongside colorful storybooks on the rug.',
        choices: [
          { id: 'c1', label: 'Master the shape blocks', description: '+4 Smarts, +3 Happy', outcomeText: 'You stacked an entire castle and solved every puzzle!', intelligenceDelta: 4, happinessDelta: 3 },
          { id: 'c2', label: 'Chase bubbles in the yard', description: '+4 Health, +5 Happy', outcomeText: 'Fresh air and laughter wore you right out.', healthDelta: 4, happinessDelta: 5 },
        ],
      },
      {
        id: uid('evt'),
        title: 'Pediatric Wellness Sticker',
        category: 'Health',
        prompt: 'It is checkup day at the neighborhood clinic, and the doctor offered a choice of treats.',
        choices: [
          { id: 'c1', label: 'Brave the checkup smile', description: '+5 Health, +3 Karma', outcomeText: 'The nurse gave you two gold stars for bravery.', healthDelta: 5, karmaDelta: 3 },
          { id: 'c2', label: 'Ask endless curious questions', description: '+4 Smarts, +2 Communication', outcomeText: 'The doctor loved how observant you already are.', intelligenceDelta: 4, skillBoost: { key: 'communication', amount: 2 } },
        ],
      },
    ];
    return childEvts[Math.floor(Math.random() * childEvts.length)];
  }

  if (age < 18) {
    const teenEvts: ActiveLifeEvent[] = [
      {
        id: uid('evt'),
        title: 'Regional Hack & Pitch Fair',
        category: 'Career',
        prompt: 'Your school is hosting a weekend innovation showcase with cash grants for winning teams.',
        choices: [
          { id: 'c1', label: 'Build & demo a prototype', description: '+$180 grant, +4 Tech, +3 Smarts', outcomeText: 'Judges loved your pitch and handed you a $180 youth prize!', cashDelta: 180, skillBoost: { key: 'tech', amount: 4 }, intelligenceDelta: 3 },
          { id: 'c2', label: 'Run the social promo booth', description: '+5 Communication, +6 Happy', outcomeText: 'Everyone at school knew your booth by the end of lunch.', skillBoost: { key: 'communication', amount: 5 }, happinessDelta: 6 },
        ],
      },
      {
        id: uid('evt'),
        title: 'Varsity Tryouts & Weekend Concert',
        category: 'Social',
        prompt: 'Tryouts for the school athletics squad fall on the exact afternoon of your friend group hangout.',
        choices: [
          { id: 'c1', label: 'Push hard at tryouts', description: '+5 Fitness, +4 Health', outcomeText: 'Coaches praised your stamina and speed.', skillBoost: { key: 'fitness', amount: 5 }, healthDelta: 4 },
          { id: 'c2', label: 'Head to the concert with friends', description: '+8 Happy, +3 Creativity', outcomeText: 'Unforgettable afternoon singing front row with friends.', happinessDelta: 8, skillBoost: { key: 'creativity', amount: 3 } },
        ],
      },
    ];
    return teenEvts[Math.floor(Math.random() * teenEvts.length)];
  }

  const partner = state.relationships.find((r) => r.alive && (r.role === 'Partner' || r.role === 'Spouse'));
  const hasPortfolio = state.portfolio.length > 0;
  const hasCareer = !!state.job || !!state.specialCareer;

  const pool: ActiveLifeEvent[] = [
    {
      id: uid('evt'),
      title: 'Flash Market Volatility Alert',
      category: 'Economy',
      isUrgent: true,
      subContext: hasPortfolio ? 'Active Portfolio Exposure' : 'Macro Opportunity',
      prompt: 'Central bank comments triggered sharp intraday swings across tech equities and crypto tokens.',
      choices: [
        { id: 'c1', label: 'Hedge & rebalance defensively', description: '+4 Finance, -$180 advisory fee', outcomeText: 'Disciplined rebalancing shielded your capital and sharpened market instincts.', cashDelta: -180, skillBoost: { key: 'finance', amount: 4 }, stressDelta: -5 },
        { id: 'c2', label: 'Scalp the afternoon rebound', description: 'High risk: +$950 or -$520', outcomeText: Math.random() < 0.56 ? 'Timed the bounce cleanly for a $950 trading profit!' : 'Stop-loss triggered on a fakeout (-$520).', cashDelta: Math.random() < 0.56 ? 950 : -520, stressDelta: 6 },
      ],
    },
    {
      id: uid('evt'),
      title: 'Executive Headhunter Call',
      category: 'Career',
      subContext: hasCareer ? 'Career Crossroads' : 'Talent Market',
      prompt: 'A boutique recruiter wants to put your name forward for a fast-track leadership panel this Friday.',
      choices: [
        { id: 'c1', label: 'Hire interview coach ($140)', description: '-$140, +5 Management, +3 Communication', outcomeText: 'Panelists were thoroughly impressed by your executive presence.', cashDelta: -140, skillBoost: { key: 'management', amount: 5 }, happinessDelta: 5 },
        { id: 'c2', label: 'Freelance side audit instead', description: '+$620 fee, -6 Energy', outcomeText: 'You turned down the recruiter and billed a crisp $620 consulting day.', cashDelta: 620, energyDelta: -6 },
      ],
    },
    {
      id: uid('evt'),
      title: 'Suspicious Wire Transfer Prompt',
      category: 'Finance',
      isUrgent: true,
      prompt: 'An urgent text claims your primary debit card is locked overseas and asks for a one-time security code.',
      choices: [
        { id: 'c1', label: 'Freeze & report phishing', description: '+4 Tech, +3 Smarts', outcomeText: 'Cyber fraud team neutralized the spoofed domain immediately.', skillBoost: { key: 'tech', amount: 4 }, intelligenceDelta: 3 },
        { id: 'c2', label: 'Confirm the prompt hastily', description: '-$580 fraud loss, +10 Stress', outcomeText: 'Fraudsters siphoned $580 before your bank halted transfers.', cashDelta: -580, stressDelta: 10, happinessDelta: -7 },
      ],
    },
    {
      id: uid('evt'),
      title: 'City Charity Gala & Auction',
      category: 'Social',
      prompt: 'Civic leaders invited you to an evening black-tie fundraiser supporting urban youth clinics.',
      choices: [
        { id: 'c1', label: 'Sponsor a VIP table ($450)', description: '-$450, +9 Karma, +5 Fame, +4 Looks', outcomeText: 'Press photographers captured your generous pledge on the main stage.', cashDelta: -450, karmaDelta: 9, fameDelta: 5, looksDelta: 4, happinessDelta: 8 },
        { id: 'c2', label: 'Volunteer backstage coordination', description: '+5 Management, +5 Karma', outcomeText: 'You kept the entire auction running smoothly on zero budget.', skillBoost: { key: 'management', amount: 5 }, karmaDelta: 5 },
      ],
    },
    {
      id: uid('evt'),
      title: 'Deep Burnout Warning',
      category: 'Health',
      prompt: 'Late nights and back-to-back obligations have caught up with your sleep and posture.',
      choices: [
        { id: 'c1', label: 'Book thermal spa weekend ($340)', description: '-$340, +10 Health, -15 Stress, +10 Happy', outcomeText: 'Saunas and deep sleep reset your entire nervous system.', cashDelta: -340, healthDelta: 10, stressDelta: -15, happinessDelta: 10 },
        { id: 'c2', label: 'Power through with double espresso', description: '+$410 overtime, -6 Health, +9 Stress', outcomeText: 'You cleared the backlog at a real cost to your recovery.', cashDelta: 410, healthDelta: -6, stressDelta: 9, happinessDelta: -5 },
      ],
    },
    {
      id: uid('evt'),
      title: 'Neighborhood Angel Pitch Night',
      category: 'Finance',
      prompt: 'An old college friend pitched their AI micro-logistics prototype over coffee and offered an early micro-ticket.',
      choices: [
        { id: 'c1', label: 'Write a $1,200 micro-check', description: '55% chance at $3,600 return or wipeout', outcomeText: Math.random() < 0.55 ? 'A seed fund bought out your early note for $3,600!' : 'Hardware delays forced the startup to wind down (-$1,200).', cashDelta: Math.random() < 0.55 ? 2400 : -1200, skillBoost: { key: 'finance', amount: 3 } },
        { id: 'c2', label: 'Offer free strategy advice', description: '+4 Management, +5 Karma', outcomeText: 'Your friend avoided a costly supply-chain mistake thanks to you.', skillBoost: { key: 'management', amount: 4 }, karmaDelta: 5 },
      ],
    },
    {
      id: uid('evt'),
      title: 'Viral Street Interview Clip',
      category: 'Social',
      prompt: 'A street creator shoved a microphone in front of you downtown asking for your boldest life advice.',
      choices: [
        { id: 'c1', label: 'Deliver a sharp, witty take', description: '+6 Fame, +3,500 Followers, +5 Happy', outcomeText: 'The clip racked up 400k views overnight across Chatter!', fameDelta: 6, followersDelta: 3500, happinessDelta: 5 },
        { id: 'c2', label: 'Politely duck out on camera', description: '+2 Karma, stay low profile', outcomeText: 'You kept your privacy intact and went about your afternoon.', karmaDelta: 2, stressDelta: -3 },
      ],
    },
    {
      id: uid('evt'),
      title: 'Unclaimed Tax Credit Discovery',
      category: 'Finance',
      prompt: 'An automated audit review uncovered an unfiled deduction credit from prior years.',
      choices: [
        { id: 'c1', label: 'Submit verified refund filing', description: '+$740 refund deposited', outcomeText: 'The treasury approved your filing and wired $740!', cashDelta: 740, happinessDelta: 6 },
        { id: 'c2', label: 'Donate credit to local school fund', description: '+10 Karma, +6 Happy', outcomeText: 'Local teachers sent a handwritten thank-you card.', karmaDelta: 10, happinessDelta: 6 },
      ],
    },
  ];

  if (partner) {
    pool.push({
      id: uid('evt'),
      title: `Surprise Evening with ${partner.name}`,
      category: 'Social',
      subContext: `Partner Bond ${partner.affection}%`,
      prompt: `${partner.name} spontaneously cleared tonight’s calendar and asked what kind of evening sounds best.`,
      choices: [
        { id: 'c1', label: 'Sunset skyline dinner ($160)', description: '-$160, +12 Affection, +11 Happy', outcomeText: `You and ${partner.name} talked for hours under the city lights.`, cashDelta: -160, affectionDelta: 12, happinessDelta: 11 },
        { id: 'c2', label: 'Cook homemade dinner & stargaze', description: '+9 Affection, +8 Happy', outcomeText: 'Simple, warm, and deeply memorable.', affectionDelta: 9, happinessDelta: 8 },
      ],
    });
  }

  if (state.specialCareer?.id === 'business_mogul') {
    pool.push({
      id: uid('evt'),
      title: 'Activist Shareholder Rumor',
      category: 'Career',
      isUrgent: true,
      subContext: 'Boardroom Alert',
      prompt: 'Financial press reported an activist hedge fund quietly buying a 4% stake ahead of next quarter.',
      choices: [
        { id: 'c1', label: 'Host investor transparency call', description: '+5 Management, +3 Fame', outcomeText: 'Institutional funds backed your strategic roadmap.', skillBoost: { key: 'management', amount: 5 }, fameDelta: 3 },
        { id: 'c2', label: 'Cut executive perks temporarily', description: '+$1,200 cash saved, +4 Karma', outcomeText: 'Shareholders cheered your cost discipline.', cashDelta: 1200, karmaDelta: 4 },
      ],
    });
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
