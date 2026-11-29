import {
  CAMPUS_SOCIETIES,
  CARTEL_CORRIDORS,
  NEMESIS_ORIGINS,
  PRO_SPORTS_FRANCHISES,
  SURVIVAL_CRISES_POOL,
  VIP_PARTY_VENUES,
} from '../data/empireExpansionData';
import {
  ActiveDivorceSession,
  ActiveSurvivalCrisis,
  CountryId,
  GameState,
  ProSportsFranchise,
  RelationshipPerson,
} from '../types/game';
import { getChaos } from './chaosEngine';
import { processShadowOpsMonthlyTick } from './shadowOpsEngine';
import {
  chargePaymentSource,
  creditAccount,
  formatMoney,
  getNetWorth,
  pushLog,
  uid,
} from './simulationEngine';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// 1. Lifelong Rival Nemesis AI
export function nemesisAction(
  state: GameState,
  action: 'spawn' | 'sabotage' | 'truce' | 'ruin',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (action === 'spawn') {
    const pick = NEMESIS_ORIGINS[Math.floor(Math.random() * NEMESIS_ORIGINS.length)];
    return {
      ok: true,
      state: {
        ...state,
        chaos: {
          ...ch,
          nemesis: {
            id: uid('nem'),
            name: pick.name,
            origin: pick.origin,
            hostility: 68,
            wealthTier: pick.wealthTier,
            activePlot: pick.activePlot,
            status: 'Active',
          },
        },
        lifeLog: pushLog(state, 'Social', `${pick.name} (${pick.origin}) declared themselves your lifelong nemesis!`, true),
      },
      message: `${pick.name} is now tracking you as a lifelong Nemesis!`,
    };
  }

  const nem = ch.nemesis;
  if (!nem || nem.status !== 'Active') return { ok: false, state, error: 'No active Nemesis right now.' };

  if (action === 'truce') {
    const res = chargePaymentSource(state, 18000, accountId, 'Social', `Brokered peace settlement with ${nem.name}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...ch, nemesis: { ...nem, hostility: 0, status: 'Allied' } },
      },
      message: `Turned ${nem.name} into a silent ally!`,
    };
  }

  if (action === 'sabotage') {
    const won = Math.random() < 0.65;
    if (!won) {
      return {
        ok: false,
        state: {
          ...state,
          character: { ...state.character, happiness: clamp(state.character.happiness - 10, 0, 100) },
          chaos: { ...ch, nemesis: { ...nem, hostility: clamp(nem.hostility + 15, 0, 100) } },
        },
        error: `${nem.name} countered your sabotage & leaked screenshots!`,
      };
    }
    const loot = 14000;
    const next = creditAccount(state, loot, accountId, 'Social', `Poached client from nemesis ${nem.name}`);
    return {
      ok: true,
      state: {
        ...next,
        chaos: { ...getChaos(next), nemesis: { ...nem, hostility: clamp(nem.hostility + 12, 0, 100) } },
      },
      message: `Sabotaged ${nem.name}'s deal and grabbed ${formatMoney(loot)}!`,
    };
  }

  // ruin
  const res = chargePaymentSource(state, 55000, accountId, 'Social', `Total media & legal takedown against ${nem.name}`);
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      character: { ...res.state.character, fame: clamp((res.state.character.fame ?? 0) + 8, 0, 100) },
      chaos: { ...ch, nemesis: { ...nem, hostility: 0, status: 'Ruined' } },
      lifeLog: pushLog(res.state, 'Social', `Financially & socially ruined lifelong nemesis ${nem.name}!`, true),
    },
    message: `${nem.name} is bankrupted and ruined! (+8% Fame)`,
  };
}

// 2. Fake Your Own Death & Witness Protection
export function fakeOwnDeathAndRelocate(
  state: GameState,
  newFirstName: string,
  newLastName: string,
  newCountry: CountryId,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const cost = 25000;
  const charge = chargePaymentSource(state, cost, accountId, 'Social', 'Staged yacht accident & forged diplomatic passport');
  if (!charge.ok) return { ok: false, state, error: charge.error };

  const payout = Math.round(75000 + Math.random() * 110000);
  let next = creditAccount(charge.state, payout, accountId, 'Social', 'Secret accomplice life-insurance wire');
  const ch = getChaos(next);

  const fName = newFirstName.trim() || 'Julian';
  const lName = newLastName.trim() || 'Vance';

  next = {
    ...next,
    character: {
      ...next.character,
      firstName: fName,
      lastName: lName,
      country: newCountry,
      notoriety: 0,
      isFugitive: false,
      prisonMonthsLeft: 0,
      fame: 0,
    },
    criminalRecord: { offensesCount: 0, arrestsCount: 0, convictionsCount: 0, illegalEarningsTotal: 0 },
    chaos: {
      ...ch,
      fakeDeathCount: (ch.fakeDeathCount ?? 0) + 1,
      loanSharkDebt: 0,
      loanSharkMonthsLeft: 0,
      stalkerThreat: 0,
    },
    lifeLog: pushLog(
      next,
      'Life',
      `Staged your own death! Reborn in ${newCountry.toUpperCase()} as ${fName} ${lName} (+${formatMoney(payout)} insurance payout).`,
      true
    ),
  };

  return {
    ok: true,
    state: next,
    message: `New identity active: ${fName} ${lName} in ${newCountry.toUpperCase()}! Heat wiped & +${formatMoney(payout)}.`,
  };
}

// 3. Interactive Divorce Court & Asset Hiding
export function startDivorceCourt(
  state: GameState,
  spouseId: string,
  lawyerTier: 'public' | 'shark' | 'celebrity',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const spouse = state.relationships.find((r) => r.id === spouseId && (r.role === 'Spouse' || r.role === 'Partner'));
  if (!spouse) return { ok: false, state, error: 'Select a valid spouse or partner.' };
  const fee = lawyerTier === 'celebrity' ? 35000 : lawyerTier === 'shark' ? 9500 : 0;
  let next = state;
  if (fee > 0) {
    const res = chargePaymentSource(state, fee, accountId, 'Social', `Retained ${lawyerTier} divorce counsel`);
    if (!res.ok) return { ok: false, state, error: res.error };
    next = res.state;
  }

  const nw = Math.max(0, getNetWorth(next));
  const session: ActiveDivorceSession = {
    spouseId: spouse.id,
    spouseName: spouse.name,
    maritalAssets: Math.round(nw * (spouse.hasPrenup ? 0.15 : 0.5)),
    hiddenOffshorePct: 0,
    lawyerTier,
    custodyEdge: lawyerTier === 'celebrity' ? 75 : lawyerTier === 'shark' ? 58 : 40,
    stage: 1,
    log: [`Divorce proceedings filed against ${spouse.name}. Contested pot: ${formatMoney(Math.round(nw * (spouse.hasPrenup ? 0.15 : 0.5)))}.`],
  };

  return {
    ok: true,
    state: { ...next, chaos: { ...getChaos(next), activeDivorce: session } },
    message: `Divorce docket opened vs ${spouse.name}!`,
  };
}

export function stepDivorceCourt(
  state: GameState,
  tactic: 'hide_assets' | 'custody_push' | 'smear' | 'settle',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const d = ch.activeDivorce;
  if (!d || d.finished) return { ok: false, state, error: 'No active divorce case.' };
  const nd: ActiveDivorceSession = { ...d, log: [...d.log] };

  if (tactic === 'hide_assets') {
    const caught = Math.random() < (d.lawyerTier === 'public' ? 0.42 : 0.18);
    if (caught) {
      nd.custodyEdge = clamp(nd.custodyEdge - 25, 0, 100);
      nd.maritalAssets = Math.round(nd.maritalAssets * 1.25);
      nd.log.push('Forensic accountant traced your shell transfer — judge penalized your share!');
    } else {
      nd.hiddenOffshorePct = Math.min(80, nd.hiddenOffshorePct + 30);
      nd.maritalAssets = Math.round(nd.maritalAssets * 0.72);
      nd.log.push(`Moved 30% into Cayman shell trust! Contested pot dropped to ${formatMoney(nd.maritalAssets)}.`);
    }
  } else if (tactic === 'custody_push') {
    nd.custodyEdge = clamp(nd.custodyEdge + 20, 0, 100);
    nd.log.push('Presented ironclad nanny logs & financial stability dossier (+20 Custody Edge).');
  } else if (tactic === 'smear') {
    nd.maritalAssets = Math.round(nd.maritalAssets * 0.8);
    nd.log.push('Counsel dropped embarrassing bar tabs into court discovery (-20% spouse claim).');
  }

  if (tactic !== 'settle' && nd.stage < 3) {
    nd.stage += 1;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeDivorce: nd } },
      message: nd.log[nd.log.length - 1],
    };
  }

  // Final Decree
  nd.finished = true;
  const edgeFactor = Math.max(0.25, 1 - nd.custodyEdge / 140);
  const settlementOwed = Math.round(nd.maritalAssets * edgeFactor);
  let next = state;
  if (settlementOwed > 0) {
    const res = chargePaymentSource(next, Math.min(settlementOwed, Math.max(0, state.accounts[0]?.balance ?? 0)), accountId, 'Social', `Divorce decree payout to ${nd.spouseName}`);
    if (res.ok) next = res.state;
  }

  const spouseRec = next.relationships.find((r) => r.id === nd.spouseId);
  next = {
    ...next,
    relationships: next.relationships.filter((r) => r.id !== nd.spouseId),
    exRelationships: spouseRec
      ? [
          {
            id: spouseRec.id,
            name: spouseRec.name,
            wasSpouse: spouseRec.role === 'Spouse',
            occupation: spouseRec.occupation,
            wealthTier: spouseRec.wealthTier,
            endedYear: next.economy.year,
            affection: spouseRec.affection,
          },
          ...(next.exRelationships ?? []),
        ]
      : next.exRelationships,
    chaos: { ...getChaos(next), activeDivorce: nd },
    lifeLog: pushLog(next, 'Social', `Divorce from ${nd.spouseName} finalized. Settlement paid: ${formatMoney(settlementOwed)}.`, true),
  };

  return {
    ok: true,
    state: next,
    message: `Divorce finalized! Settlement: ${formatMoney(settlementOwed)}`,
  };
}

export function clearDivorceCourt(state: GameState): GameState {
  return { ...state, chaos: { ...getChaos(state), activeDivorce: null } };
}

// 4. Pro Sports Franchise Ownership
export function buyProSportsFranchise(
  state: GameState,
  franchiseId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (ch.ownedTeam) return { ok: false, state, error: `You already own ${ch.ownedTeam.name}.` };
  const def = PRO_SPORTS_FRANCHISES.find((f) => f.id === franchiseId);
  if (!def) return { ok: false, state, error: 'Franchise unavailable.' };

  const res = chargePaymentSource(state, def.cost, accountId, 'Business', `Acquired ${def.name} (${def.league})`);
  if (!res.ok) return { ok: false, state, error: res.error };

  const team: ProSportsFranchise = {
    id: def.id,
    name: def.name,
    league: def.league,
    valuation: def.cost,
    starRating: def.starRating,
    wins: 0,
    losses: 0,
    titlesWon: 0,
  };
  return {
    ok: true,
    state: {
      ...res.state,
      chaos: { ...ch, ownedTeam: team },
      lifeLog: pushLog(res.state, 'Career', `Bought majority control of ${def.name} for ${formatMoney(def.cost)}!`, true),
    },
    message: `Welcome to the Owner's Box! Acquired ${def.name}!`,
  };
}

export function manageSportsFranchise(
  state: GameState,
  op: 'draft_star' | 'play_season' | 'rig_refs' | 'sell_team',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const team = ch.ownedTeam;
  if (!team) return { ok: false, state, error: 'You do not own a sports franchise.' };

  if (op === 'sell_team') {
    const next = creditAccount(state, team.valuation, accountId, 'Business', `Sold ${team.name} franchise`);
    return {
      ok: true,
      state: { ...next, chaos: { ...getChaos(next), ownedTeam: null } },
      message: `Sold ${team.name} for ${formatMoney(team.valuation)}!`,
    };
  }

  if (op === 'draft_star') {
    const res = chargePaymentSource(state, 450000, accountId, 'Business', `${team.name} generational draft pick bonus`);
    if (!res.ok) return { ok: false, state, error: res.error };
    const updated: ProSportsFranchise = {
      ...team,
      starRating: Math.min(99, team.starRating + 6),
      valuation: Math.round(team.valuation * 1.12),
    };
    return {
      ok: true,
      state: { ...res.state, chaos: { ...ch, ownedTeam: updated } },
      message: `Drafted franchise wonderkid! Rating ${updated.starRating} · Val ${formatMoney(updated.valuation)}!`,
    };
  }

  if (op === 'rig_refs') {
    const res = chargePaymentSource(state, 180000, accountId, 'Social', 'Discreet playoff referee hospitality');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...ch, ownedTeam: { ...team, riggedRefs: true } },
      },
      message: 'Playoff officials compromised for next season simulation!',
    };
  }

  // play_season
  const winPower = team.starRating + (team.riggedRefs ? 16 : 0) + Math.random() * 18;
  const champWon = winPower >= 95;
  const wins = champWon ? 15 : Math.max(4, Math.min(13, Math.round(winPower / 7)));
  const losses = 17 - wins;
  const tvRevenue = Math.round(team.valuation * (champWon ? 0.14 : 0.06));
  const next = creditAccount(state, tvRevenue, accountId, 'Business', `${team.name} season broadcast & ticket profit`);
  const nextTeam: ProSportsFranchise = {
    ...team,
    wins: team.wins + wins,
    losses: team.losses + losses,
    titlesWon: team.titlesWon + (champWon ? 1 : 0),
    valuation: Math.round(team.valuation * (champWon ? 1.18 : 1.04)),
    riggedRefs: false,
  };
  return {
    ok: true,
    state: {
      ...next,
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + (champWon ? 12 : 3), 0, 100) },
      chaos: { ...getChaos(next), ownedTeam: nextTeam },
      lifeLog: champWon
        ? pushLog(next, 'Career', `${team.name} won the ${team.league} Championship! (+${formatMoney(tvRevenue)})`, true)
        : next.lifeLog,
    },
    message: champWon
      ? `CHAMPIONS! ${team.name} went ${wins}-${losses} & netted ${formatMoney(tvRevenue)}!`
      : `Finished ${wins}-${losses}. Franchise dividend +${formatMoney(tvRevenue)}.`,
  };
}

// 5. Wall Street Activist Short Reports & Meme Short Squeezes
export function runActivistShortOrSqueeze(
  state: GameState,
  assetId: string,
  mode: 'short_report' | 'meme_squeeze',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return { ok: false, state, error: 'Ticker not found.' };
  const cost = mode === 'short_report' ? 15000 : 12000;
  const res = chargePaymentSource(
    state,
    cost,
    accountId,
    'Investment',
    mode === 'short_report' ? `Published activist short dossier on ${asset.ticker}` : `Seeded retail rally on ${asset.ticker}`
  );
  if (!res.ok) return { ok: false, state, error: res.error };

  const factor = mode === 'short_report' ? 0.68 : 1.55;
  const nextPrice = Math.max(0.25, Math.round(asset.price * factor * 100) / 100);
  let next: GameState = {
    ...res.state,
    marketAssets: res.state.marketAssets.map((m) =>
      m.id === asset.id
        ? { ...m, previousPrice: m.price, price: nextPrice, history: [...m.history.slice(-19), nextPrice] }
        : m
    ),
    economy: {
      ...res.state.economy,
      marketNewsHeadline:
        mode === 'short_report'
          ? `Activist report slams ${asset.ticker} accounting — shares plunge -32%!`
          : `Retail traders ignite violent short squeeze on ${asset.ticker} (+55%)!`,
    },
    lifeLog: pushLog(
      res.state,
      'Market',
      `${mode === 'short_report' ? 'Short Report' : 'Meme Squeeze'} moved ${asset.ticker} to ${formatMoney(nextPrice, 2)}!`
    ),
  };

  // Liquidate wiped-out short positions if meme squeeze spikes >50% against open shorts
  if (mode === 'meme_squeeze' && (next.shortPositions ?? []).some((s) => s.assetId === asset.id)) {
    next = {
      ...next,
      character: { ...next.character, happiness: clamp(next.character.happiness - 6, 0, 100) },
    };
  }

  return {
    ok: true,
    state: next,
    message:
      mode === 'short_report'
        ? `Short report tanked ${asset.ticker} -32% to ${formatMoney(nextPrice, 2)}!`
        : `Meme Squeeze sent ${asset.ticker} surging +55% to ${formatMoney(nextPrice, 2)}!`,
  };
}

// 6. Loan Sharks & Debt Enforcers
export function loanSharkOp(
  state: GameState,
  op: 'borrow_15k' | 'borrow_75k' | 'repay_full' | 'courier_run',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const currentDebt = ch.loanSharkDebt ?? 0;

  if (op === 'borrow_15k' || op === 'borrow_75k') {
    const principal = op === 'borrow_75k' ? 75000 : 15000;
    const dueWithVig = Math.round(principal * 1.35);
    const next = creditAccount(state, principal, accountId, 'Loan', 'Underground Loan Shark cash wire');
    return {
      ok: true,
      state: {
        ...next,
        chaos: {
          ...getChaos(next),
          loanSharkDebt: currentDebt + dueWithVig,
          loanSharkMonthsLeft: 3,
        },
      },
      message: `Received ${formatMoney(principal)} cash! Owe ${formatMoney(currentDebt + dueWithVig)} in 3 months or enforcers visit.`,
    };
  }

  if (op === 'courier_run') {
    if (currentDebt <= 0) return { ok: false, state, error: 'No active Loan Shark debt to work off.' };
    const caught = Math.random() < 0.22;
    if (caught) {
      return {
        ok: false,
        state: {
          ...state,
          character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) + 18, 0, 100) },
        },
        error: 'Police patrol swept your courier drop! Debt unchanged & +18% Heat.',
      };
    }
    const shaved = Math.min(currentDebt, 18000);
    return {
      ok: true,
      state: {
        ...state,
        chaos: { ...ch, loanSharkDebt: currentDebt - shaved },
      },
      message: `Completed risky courier drop — shaved ${formatMoney(shaved)} off shark debt!`,
    };
  }

  // repay_full
  if (currentDebt <= 0) return { ok: false, state, error: 'Loan Shark balance is $0.' };
  const res = chargePaymentSource(state, currentDebt, accountId, 'Loan', 'Paid off Loan Shark principal + vig');
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      chaos: { ...ch, loanSharkDebt: 0, loanSharkMonthsLeft: 0 },
    },
    message: `Paid off Loan Shark (${formatMoney(currentDebt)}) — kneecaps safe!`,
  };
}

// 7. Media Empire & Propaganda Control
export function mediaEmpireOp(
  state: GameState,
  op: 'buy_network' | 'smear_rivals' | 'pump_approval' | 'bury_scandal',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'buy_network') {
    if (ch.mediaNetworkName) return { ok: false, state, error: `Already own ${ch.mediaNetworkName}.` };
    const cost = 750000;
    const res = chargePaymentSource(state, cost, accountId, 'Business', 'Acquired Meridian 24/7 Cable & Chatter News Network');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...ch, mediaNetworkName: 'Apex News Network (ANN)', mediaPropagandaPower: 65 },
        lifeLog: pushLog(res.state, 'Career', 'Acquired Apex News Network (ANN) for media & narrative control!', true),
      },
      message: 'Bought Apex News Network ($750k)! Control the narrative!',
    };
  }

  if (!ch.mediaNetworkName) return { ok: false, state, error: 'Buy Apex News Network ($750k) first.' };

  if (op === 'smear_rivals') {
    return {
      ok: true,
      state: {
        ...state,
        rivals: (state.rivals ?? []).map((r) => ({ ...r, skillLevel: Math.max(10, r.skillLevel - 15) })),
        character: { ...state.character, fame: clamp((state.character.fame ?? 0) + 6, 0, 100) },
      },
      message: 'Prime-time smear broadcast hammered rivals (-15 Rival Skill, +6% Fame)!',
    };
  }

  if (op === 'pump_approval') {
    const sc = state.specialCareer;
    return {
      ok: true,
      state: {
        ...state,
        specialCareer: sc ? { ...sc, approvalRating: clamp((sc.approvalRating ?? 55) + 14, 0, 100) } : sc,
        phone: { ...state.phone, socialFollowers: state.phone.socialFollowers + 45000 },
      },
      message: 'Propaganda blitz lifted public approval (+14%) & +45k Chatter followers!',
    };
  }

  // bury_scandal
  return {
    ok: true,
    state: {
      ...state,
      character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) - 24, 0, 100) },
    },
    message: 'Killed unfavorable press cycles — Police/Public Heat dropped 24%!',
  };
}

// 8. Cryogenic Resurrection & Secret Clones
export function buyCryoOrClone(
  state: GameState,
  op: 'cryo_freeze' | 'grow_clone',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'cryo_freeze') {
    if (ch.cryoVaultPurchased) return { ok: false, state, error: 'Cryogenic Revival Pod already reserved.' };
    const res = chargePaymentSource(state, 1200000, accountId, 'Shopping', 'Reserved Quantum Cryo-Revival Vault');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: { ...res.state, chaos: { ...ch, cryoVaultPurchased: true } },
      message: 'Cryogenic Revival Contract active — you can thaw back to age 28 on death!',
    };
  }

  if (ch.cloneHeirName) return { ok: false, state, error: `Secret clone ${ch.cloneHeirName} already gestating.` };
  const res = chargePaymentSource(state, 850000, accountId, 'Shopping', 'Black-Site Genetic Clone Lineage Protocol');
  if (!res.ok) return { ok: false, state, error: res.error };
  const cloneName = `${state.character.firstName} II`;
  return {
    ok: true,
    state: { ...res.state, chaos: { ...ch, cloneHeirName: cloneName } },
    message: `Secret genetic clone ${cloneName} ready in black-site vault!`,
  };
}

export function resurrectViaCryoOrClone(
  state: GameState,
  mode: 'cryo' | 'clone'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (mode === 'cryo' && !ch.cryoVaultPurchased) return { ok: false, state, error: 'No Cryo Vault contract.' };
  if (mode === 'clone' && !ch.cloneHeirName) return { ok: false, state, error: 'No genetic clone available.' };

  const newFirst = mode === 'clone' ? ch.cloneHeirName || `${state.character.firstName} II` : state.character.firstName;
  return {
    ok: true,
    state: {
      ...state,
      character: {
        ...state.character,
        firstName: newFirst,
        isAlive: true,
        age: mode === 'clone' ? 21 : 28,
        lifeStage: 'Young Adult',
        health: 100,
        energy: 100,
        happiness: 80,
        causeOfDeath: undefined,
        endOfLifeRibbon: undefined,
      },
      economy: { ...state.economy, year: state.economy.year + (mode === 'cryo' ? 35 : 18) },
      chaos: {
        ...ch,
        cryoVaultPurchased: mode === 'cryo' ? false : ch.cryoVaultPurchased,
        cloneHeirName: mode === 'clone' ? null : ch.cloneHeirName,
      },
      lifeLog: pushLog(
        state,
        'Life',
        mode === 'cryo'
          ? 'Thawed cleanly from Quantum Cryo-Vault 35 years later — second life begun!'
          : `Awoke as genetic clone ${newFirst} to reclaim the family empire!`,
        true
      ),
    },
    message: mode === 'cryo' ? 'Thawed from Cryo-Vault at age 28!' : `Activated genetic clone ${newFirst}!`,
  };
}

// 9. Cartel Smuggling Pipelines
export function cartelPipelineOp(
  state: GameState,
  op: 'open_route' | 'run_shipment' | 'bribe_customs',
  corridorId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const routes = ch.cartelRoutes ?? [];

  if (op === 'open_route') {
    const def = CARTEL_CORRIDORS.find((c) => c.id === corridorId);
    if (!def) return { ok: false, state, error: 'Corridor not found.' };
    if (routes.some((r) => r.id === def.id)) return { ok: false, state, error: 'Route already established.' };
    const res = chargePaymentSource(state, def.cost, accountId, 'Business', `Opened smuggling corridor: ${def.name}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: {
          ...ch,
          cartelRoutes: [...routes, { id: def.id, name: def.name, corridor: def.corridor, cargoValue: def.cargoValue, riskPct: def.riskPct }],
        },
      },
      message: `Opened ${def.name} (${def.corridor})!`,
    };
  }

  const route = routes.find((r) => r.id === corridorId);
  if (!route) return { ok: false, state, error: 'Open this smuggling route first.' };

  if (op === 'bribe_customs') {
    const res = chargePaymentSource(state, 16000, accountId, 'Social', `Bribed customs port masters for ${route.corridor}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: {
          ...ch,
          cartelRoutes: routes.map((r) => (r.id === route.id ? { ...r, riskPct: Math.max(4, r.riskPct - 12) } : r)),
        },
      },
      message: `Customs looked away — ${route.name} interception risk down 12%!`,
    };
  }

  // run_shipment
  const busted = Math.random() * 100 < route.riskPct;
  if (busted) {
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) + 22, 0, 100) },
      },
      error: `Coast Guard seized cargo along ${route.corridor}! (+22% Police Heat)`,
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      chaos: { ...ch, dirtyCash: ch.dirtyCash + route.cargoValue },
    },
    message: `Shipment cleared ${route.corridor}! +${formatMoney(route.cargoValue)} dirty cash.`,
  };
}

// 10. High-Fame Stalkers & Bodyguard Detail
export function securityDetailOp(
  state: GameState,
  op: 'hire_guard' | 'panic_room' | 'confront_stalker',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'hire_guard') {
    const cur = ch.bodyguardLevel ?? 0;
    if (cur >= 3) return { ok: false, state, error: 'Max Tier 3 Tactical Spec-Ops Detail active.' };
    const cost = (cur + 1) * 28000;
    const res = chargePaymentSource(state, cost, accountId, 'Shopping', `Upgraded Tactical Bodyguard Squad to Tier ${cur + 1}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...ch, bodyguardLevel: cur + 1, stalkerThreat: Math.max(0, (ch.stalkerThreat ?? 20) - 25) },
      },
      message: `Tactical Bodyguard Squad upgraded to Tier ${cur + 1}!`,
    };
  }
  if (op === 'panic_room') {
    if (ch.panicRoomInstalled) return { ok: false, state, error: 'Steel Panic Room already built.' };
    const res = chargePaymentSource(state, 65000, accountId, 'Property', 'Installed biometric penthouse panic bunker');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: { ...res.state, chaos: { ...ch, panicRoomInstalled: true, stalkerThreat: 0 } },
      message: 'Steel Panic Room active — stalker threat neutralized!',
    };
  }

  // confront_stalker
  const guardEdge = (ch.bodyguardLevel ?? 0) * 22;
  const win = Math.random() * 100 < 52 + guardEdge;
  if (!win) {
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, health: clamp(state.character.health - 15, 5, 100) },
      },
      error: 'Obsessed stalker ambushed you outside your lobby (-15 HP)!',
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      chaos: { ...ch, stalkerThreat: 0 },
      character: { ...state.character, happiness: clamp(state.character.happiness + 6, 0, 100) },
    },
    message: 'Security intercepted the stalker & secured a lifetime restraining order!',
  };
}

// 11. Wild VIP House Parties
export function hostWildVipParty(
  state: GameState,
  venueId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const venue = VIP_PARTY_VENUES.find((v) => v.id === venueId);
  if (!venue) return { ok: false, state, error: 'Venue unavailable.' };
  const res = chargePaymentSource(state, venue.cost, accountId, 'Social', `Hosted ${venue.name}`);
  if (!res.ok) return { ok: false, state, error: res.error };

  const raided = Math.random() * 100 < venue.raidChancePct;
  if (raided) {
    return {
      ok: true,
      state: {
        ...res.state,
        character: {
          ...res.state.character,
          fame: clamp((res.state.character.fame ?? 0) + Math.round(venue.cloutGain / 2), 0, 100),
          notoriety: clamp((res.state.character.notoriety ?? 0) + 12, 0, 100),
        },
        phone: { ...res.state.phone, socialFollowers: res.state.phone.socialFollowers + Math.round(venue.followersGain / 2) },
        lifeLog: pushLog(res.state, 'Social', `${venue.name} got shut down by cops — viral chaos everywhere!`, true),
      },
      message: `${venue.name} got raided! (+12% Heat, +${Math.round(venue.followersGain / 2).toLocaleString()} followers)`,
    };
  }

  return {
    ok: true,
    state: {
      ...res.state,
      character: {
        ...res.state.character,
        fame: clamp((res.state.character.fame ?? 0) + venue.cloutGain, 0, 100),
        happiness: clamp(res.state.character.happiness + 14, 0, 100),
      },
      phone: { ...res.state.phone, socialFollowers: res.state.phone.socialFollowers + venue.followersGain },
      lifeLog: pushLog(res.state, 'Social', `Hosted legendary ${venue.name} with A-list celebrities!`),
    },
    message: `Legendary ${venue.name}! +${venue.cloutGain}% Fame & +${venue.followersGain.toLocaleString()} followers!`,
  };
}

// 12. Family Dynasty Drama (Half-Sibling, Rebel Kid Bailout, Arranged Match, Trust Fund)
export function familyDynastyOp(
  state: GameState,
  op: 'long_lost_sibling' | 'bail_rebel_kid' | 'arranged_match' | 'trust_fund',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (op === 'long_lost_sibling') {
    const sib: RelationshipPerson = {
      id: uid('rel'),
      name: 'Sterling Mercer',
      role: 'Sibling',
      age: Math.max(18, state.character.age - 3),
      affection: 42,
      wealthTier: 'Affluent',
      occupation: 'Private Equity Heir',
      alive: true,
      memories: ['Showed up unannounced claiming shared dynasty bloodline'],
    };
    return {
      ok: true,
      state: {
        ...state,
        relationships: [...state.relationships, sib],
        lifeLog: pushLog(state, 'Social', 'A long-lost half-sibling (Sterling Mercer) appeared to join the family dynasty!', true),
      },
      message: 'Half-sibling Sterling Mercer surfaced and joined your Family circle!',
    };
  }

  if (op === 'bail_rebel_kid') {
    const res = chargePaymentSource(state, 9500, accountId, 'Social', 'Posted rebel child jail bail & PR cleanup');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        relationships: res.state.relationships.map((r) =>
          r.role === 'Child' ? { ...r, affection: clamp(r.affection + 15, 0, 100) } : r
        ),
      },
      message: 'Bailed out your reckless child (+15 Child Bond)!',
    };
  }

  if (op === 'arranged_match') {
    const spouse: RelationshipPerson = {
      id: uid('rel'),
      name: 'Lady Vivienne Kensington',
      role: 'Spouse',
      age: Math.max(21, state.character.age),
      affection: 55,
      wealthTier: 'Affluent',
      occupation: 'Sovereign Estate Heiress',
      alive: true,
      relationshipStage: 'Married',
      livingTogether: true,
      hasPrenup: true,
      memories: ['Billionaire dynasty merger wedding'],
    };
    const next = creditAccount(state, 250000, accountId, 'Social', 'Dynasty marriage dowry & merger capital');
    return {
      ok: true,
      state: {
        ...next,
        relationships: [...next.relationships, spouse],
        lifeLog: pushLog(next, 'Social', 'Entered an ultra-wealthy arranged dynasty marriage (+$250,000 dowry)!', true),
      },
      message: 'Dynasty Marriage finalized with Lady Vivienne Kensington (+$250k)!',
    };
  }

  // trust_fund
  const res = chargePaymentSource(state, 50000, accountId, 'Social', 'Endowed multi-generation Family Trust');
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      relationships: res.state.relationships.map((r) =>
        r.role === 'Child' || r.role === 'Spouse' ? { ...r, affection: clamp(r.affection + 18, 0, 100) } : r
      ),
    },
    message: 'Endowed $50k Dynasty Trust — boosted family loyalty (+18 Bond)!',
  };
}

// 13. Campus Frat, Dorm Startups & Exam Cheating Drama
export function campusDramaOp(
  state: GameState,
  op: 'join_frat' | 'cheat_finals' | 'dorm_startup',
  societyId?: string,
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'join_frat') {
    const pick = CAMPUS_SOCIETIES.find((s) => s.id === societyId) || CAMPUS_SOCIETIES[0];
    return {
      ok: true,
      state: {
        ...state,
        character: {
          ...state.character,
          skills: { ...state.character.skills, communication: clamp(state.character.skills.communication + 6, 0, 100) },
          fame: clamp((state.character.fame ?? 0) + 5, 0, 100),
        },
        chaos: { ...ch, campusSociety: pick.id },
      },
      message: `Initiated into ${pick.id}! (${pick.perk})`,
    };
  }

  if (op === 'cheat_finals') {
    const caught = Math.random() < 0.28;
    if (caught) {
      return {
        ok: false,
        state: {
          ...state,
          character: {
            ...state.character,
            grades: Math.max(30, (state.character.grades ?? 75) - 25),
            karma: clamp((state.character.karma ?? 50) - 12, 0, 100),
          },
        },
        error: 'Proctor caught your hidden smartwatch notes (-25% Grades)!',
      };
    }
    return {
      ok: true,
      state: {
        ...state,
        character: { ...state.character, grades: clamp((state.character.grades ?? 75) + 18, 0, 100) },
      },
      message: 'Aced the finals covertly (+18% Grades)!',
    };
  }

  // dorm_startup
  const res = chargePaymentSource(state, 1500, accountId || state.accounts[0]?.id || '', 'Business', 'Seeded viral campus dorm-room app');
  if (!res.ok) return { ok: false, state, error: res.error };
  const viralExit = Math.round(14000 + Math.random() * 65000);
  const credited = creditAccount(res.state, viralExit, accountId || state.accounts[0]?.id || '', 'Business', 'Dorm startup angel acqui-hire payout');
  return {
    ok: true,
    state: {
      ...credited,
      chaos: { ...getChaos(credited), dormStartupValue: (ch.dormStartupValue ?? 0) + viralExit },
      character: {
        ...credited.character,
        skills: { ...credited.character.skills, tech: clamp(credited.character.skills.tech + 8, 0, 100) },
      },
    },
    message: `Dorm app went campus-viral and sold for ${formatMoney(viralExit)}!`,
  };
}

// 14. Private Space Race & Mars Colony Claims
export function spaceColonizerOp(
  state: GameState,
  op: 'fund_rocket' | 'build_mars_dome' | 'declare_sovereignty',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'fund_rocket') {
    const res = chargePaymentSource(state, 650000, accountId, 'Business', 'Funded private heavy-lift orbital rocket launch');
    if (!res.ok) return { ok: false, state, error: res.error };
    const contractPay = 980000;
    const credited = creditAccount(res.state, contractPay, accountId, 'Business', 'Satellite constellation payload delivery');
    return {
      ok: true,
      state: {
        ...credited,
        character: { ...credited.character, fame: clamp((credited.character.fame ?? 0) + 10, 0, 100) },
      },
      message: `Rocket booster landed cleanly! Payload payout ${formatMoney(contractPay)} (+$330k profit)!`,
    };
  }

  if (op === 'build_mars_dome') {
    const res = chargePaymentSource(state, 2200000, accountId, 'Property', 'Constructed pressurized Mars Mining & Habitat Dome');
    if (!res.ok) return { ok: false, state, error: res.error };
    const domes = (ch.marsDomes ?? 0) + 1;
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...ch, marsDomes: domes },
        lifeLog: pushLog(res.state, 'Achievement', `Constructed Mars Mining Dome #${domes} in Valles Marineris!`, true),
      },
      message: `Mars Mining Dome #${domes} operational (yields $95k/mo helium & minerals)!`,
    };
  }

  // declare_sovereignty
  if ((ch.marsDomes ?? 0) < 1) return { ok: false, state, error: 'Build at least 1 Mars Habitat Dome first!' };
  return {
    ok: true,
    state: {
      ...state,
      character: { ...state.character, notoriety: 0, isFugitive: false, fame: 100 },
      chaos: { ...ch, marsSovereign: true },
      lifeLog: pushLog(state, 'Achievement', 'Declared Independent Martian Sovereignty — untouchable by Earth taxes & warrants!', true),
    },
    message: 'Mars Sovereign Status declared! 100% Fame & Earth warrants void!',
  };
}

// 15. Interactive Survival & Crisis Encounters
export function triggerOrStepCrisis(
  state: GameState,
  action: 'start' | 'brace' | 'heroic' | 'eject' | 'clear'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (action === 'clear') {
    return { ok: true, state: { ...state, chaos: { ...ch, activeCrisis: null } } };
  }

  if (action === 'start') {
    const pick = SURVIVAL_CRISES_POOL[Math.floor(Math.random() * SURVIVAL_CRISES_POOL.length)];
    const crisis: ActiveSurvivalCrisis = {
      id: pick.id,
      title: pick.title,
      situation: pick.situation,
      stage: 1,
      survivalScore: 50,
      log: [pick.situation],
    };
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeCrisis: crisis } },
      message: `EMERGENCY: ${pick.title}`,
    };
  }

  const cr = ch.activeCrisis;
  if (!cr || cr.finished) return { ok: false, state, error: 'No active crisis.' };
  const ncr: ActiveSurvivalCrisis = { ...cr, log: [...cr.log] };

  if (action === 'brace') {
    ncr.survivalScore += 18;
    ncr.log.push(`Stage ${ncr.stage}: Secured emergency harness & stabilized pressure (+18 Survival).`);
  } else if (action === 'heroic') {
    const lucky = Math.random() < 0.72;
    ncr.survivalScore += lucky ? 28 : -12;
    ncr.log.push(
      lucky
        ? `Stage ${ncr.stage}: Pulled off heroic manual override (+28 Survival)!`
        : `Stage ${ncr.stage}: Manual override sparked — took heavy smoke inhalation (-12 Survival)!`
    );
  } else {
    ncr.survivalScore += 22;
    ncr.log.push(`Stage ${ncr.stage}: Triggered emergency pod ejection sequence (+22 Survival)!`);
  }

  if (ncr.stage < 3) {
    ncr.stage += 1;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeCrisis: ncr } },
      message: ncr.log[ncr.log.length - 1],
    };
  }

  const survived = ncr.survivalScore >= 65;
  ncr.finished = true;
  ncr.survived = survived;
  ncr.log.push(survived ? 'RESCUE TEAM ARRIVED! You walked away alive (+12% Fame)!' : 'Critical injury during impact (-35 HP)!');

  return {
    ok: survived,
    state: {
      ...state,
      character: {
        ...state.character,
        health: clamp(state.character.health - (survived ? 6 : 35), 5, 100),
        fame: clamp((state.character.fame ?? 0) + (survived ? 12 : 0), 0, 100),
      },
      chaos: { ...ch, activeCrisis: ncr },
      lifeLog: pushLog(state, 'Life', `Survived ${ncr.title} (${survived ? 'Heroic Escape' : 'Injured'}).`, true),
    },
    message: survived ? `Survived ${ncr.title}! (+12% Fame)` : undefined,
    error: !survived ? `Barely survived ${ncr.title} (-35 HP)!` : undefined,
  };
}

// Monthly tick processor for Empire systems (Mars dome revenue, Loan Shark timers, Nemesis plots, Stalkers)
export function processEmpireMonthlyTick(state: GameState): GameState {
  let next = state;
  const ch = getChaos(next);

  // Mars Dome helium/mining income
  if ((ch.marsDomes ?? 0) > 0) {
    const marsRev = (ch.marsDomes ?? 0) * 95000;
    next = creditAccount(next, marsRev, null, 'Business', `Mars Colony Dome #1-${ch.marsDomes} mineral yield`);
  }

  // Loan Shark countdown & enforcer escalation
  if ((ch.loanSharkDebt ?? 0) > 0) {
    const left = (ch.loanSharkMonthsLeft ?? 1) - 1;
    if (left <= 0) {
      // Enforcers collect or break kneecaps
      const penalty = Math.round((ch.loanSharkDebt ?? 0) * 1.15);
      next = {
        ...next,
        character: {
          ...next.character,
          health: clamp(next.character.health - 24, 5, 100),
          happiness: clamp(next.character.happiness - 18, 0, 100),
        },
        chaos: {
          ...getChaos(next),
          loanSharkDebt: penalty,
          loanSharkMonthsLeft: 2,
        },
        lifeLog: pushLog(next, 'Life', `Loan Shark enforcers ambushed you over overdue debt (-24 HP)! Balance grew to ${formatMoney(penalty)}.`, true),
      };
    } else {
      next = {
        ...next,
        chaos: { ...getChaos(next), loanSharkMonthsLeft: left },
      };
    }
  }

  // High-fame stalker pressure
  if ((next.character.fame ?? 0) >= 50 && !getChaos(next).panicRoomInstalled && Math.random() < 0.25) {
    const nextThreat = clamp((getChaos(next).stalkerThreat ?? 10) + 15 - (getChaos(next).bodyguardLevel ?? 0) * 5, 0, 100);
    next = {
      ...next,
      chaos: { ...getChaos(next), stalkerThreat: nextThreat },
    };
  }

  return processShadowOpsMonthlyTick(next);
}
