import {
  CAR_PERFORMANCE_MODS,
  CURSED_RELICS_CATALOG,
  CYBER_IMPLANTS_CATALOG,
  FIGHT_OPPONENTS,
  HAUNTED_MANSIONS_CATALOG,
  HEIST_CREW_SPECIALISTS,
  HEIST_TARGETS,
  MAFIA_FRONT_CATALOG,
  PHONE_DRAMA_TEMPLATES,
  PI_BLACKMAIL_LEADS,
  PRISON_CRAFT_RECIPES,
  STREET_RIVAL_DRIVERS,
  TRIVIA_LADDER_QUESTIONS,
  TRIVIA_PRIZES,
} from '../data/chaosData';
import {
  ActiveFightSession,
  ActiveHeistSession,
  ActiveRealityShow,
  ActiveStreetRace,
  ActiveTriviaSession,
  BlackmailTarget,
  ChaosState,
  GameState,
  OwnedProperty,
  OwnedVehicle,
  PhoneMessage,
} from '../types/game';
import {
  chargePaymentSource,
  creditAccount,
  formatMoney,
  getDateLabel,
  getNetWorth,
  pushLog,
  uid,
} from './simulationEngine';

import { processEmpireMonthlyTick } from './empireExpansionEngine';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function defaultChaosState(): ChaosState {
  return {
    dirtyCash: 0,
    casinoHeat: 0,
    mafiaFronts: [],
    prisonCraftedItems: [],
    prisonTunnelProgress: 0,
    prisonGang: null,
    dictatorMode: false,
    blackmailTargets: [],
    secretAffair: null,
    cyberImplants: [],
    immortalityDoses: 0,
    privateIslandOwned: false,
    obsidianCircleMember: false,
    riggedTickerId: null,
    cursedArtifacts: [],
    activeHeist: null,
    activeFight: null,
    activeStreetRace: null,
    activeRealityShow: null,
    activeTrivia: null,
    nemesis: null,
    fakeDeathCount: 0,
    activeDivorce: null,
    ownedTeam: null,
    loanSharkDebt: 0,
    loanSharkMonthsLeft: 0,
    mediaNetworkName: null,
    mediaPropagandaPower: 0,
    cryoVaultPurchased: false,
    cloneHeirName: null,
    cartelRoutes: [],
    bodyguardLevel: 0,
    stalkerThreat: 0,
    panicRoomInstalled: false,
    campusSociety: null,
    dormStartupValue: 0,
    marsDomes: 0,
    marsSovereign: false,
    activeCrisis: null,
    hostileTakeovers: [],
    zeroDayExploitsReady: 0,
    darkWebHackLoot: 0,
    micronationDeclared: false,
    micronationName: null,
    micronationZeroTax: false,
    passportsSold: 0,
    pacInfluence: 0,
    activeImpeachment: null,
    artForgeriesPulled: 0,
    conclaveRank: 0,
    doomsdayBunkers: 0,
    agiOnline: false,
    agiAlignment: 72,
    defenseContractorLicensed: false,
    armsContractsDone: 0,
    activeDeepSeaDive: null,
    salvageTotalHaul: 0,
    designerHeirTuned: false,
    chapter11ScamsCount: 0,
    spywareTargets: [],
    spywareIntercepts: [],
    billionaireChatLog: [],
    activeRansom: null,
  };
}

export function getChaos(state: GameState): ChaosState {
  return { ...defaultChaosState(), ...(state.chaos ?? {}) };
}

// 1. Casino Underground: Crash, Card Counting, Backroom Poker
export function settleCasinoCrash(
  state: GameState,
  wager: number,
  cashedOutAt: number | null,
  accountId: string,
  countingCards = false
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (ch.casinoBannedYear && ch.casinoBannedYear >= state.economy.year) {
    return { ok: false, state, error: `Pit bosses banned you from high-limit tables for ${state.economy.year}!` };
  }
  const charge = chargePaymentSource(state, wager, accountId, 'Social', 'Casino Crash high-roller buy-in');
  if (!charge.ok) return { ok: false, state, error: charge.error };

  let next = charge.state;
  let nextHeat = clamp(ch.casinoHeat + (countingCards ? 22 : 4), 0, 100);
  let bannedYear = ch.casinoBannedYear;
  let extraMsg = '';

  if (nextHeat >= 100) {
    nextHeat = 0;
    bannedYear = state.economy.year;
    extraMsg = ' Security caught your edge play & banned you for the year!';
  }

  if (cashedOutAt && cashedOutAt > 1) {
    const payout = Math.round(wager * cashedOutAt);
    next = creditAccount(next, payout, accountId, 'Social', `Crash cashout @ ${cashedOutAt.toFixed(2)}x`);
    return {
      ok: true,
      state: {
        ...next,
        chaos: { ...getChaos(next), casinoHeat: nextHeat, casinoBannedYear: bannedYear },
      },
      message: `Cashed out @ ${cashedOutAt.toFixed(2)}x for ${formatMoney(payout)}!${extraMsg}`,
    };
  }

  return {
    ok: true,
    state: {
      ...next,
      chaos: { ...getChaos(next), casinoHeat: nextHeat, casinoBannedYear: bannedYear },
    },
    message: `Rocket crashed! Lost ${formatMoney(wager)}.${extraMsg}`,
  };
}

export function bumpCardCountingHeat(state: GameState): { banned: boolean; state: GameState } {
  const ch = getChaos(state);
  const nextHeat = ch.casinoHeat + 18;
  if (nextHeat >= 100) {
    return {
      banned: true,
      state: {
        ...state,
        chaos: { ...ch, casinoHeat: 0, casinoBannedYear: state.economy.year },
        lifeLog: pushLog(state, 'Social', 'Casino pit security caught you counting cards and escorted you out for the year.'),
      },
    };
  }
  return {
    banned: false,
    state: { ...state, chaos: { ...ch, casinoHeat: nextHeat } },
  };
}

export function settleBackroomPoker(
  state: GameState,
  netDelta: number,
  accountId: string,
  summary: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  let next = state;
  if (netDelta > 0) {
    next = creditAccount(next, netDelta, accountId, 'Social', `VIP Backroom Poker win: ${summary}`);
  } else if (netDelta < 0) {
    const res = chargePaymentSource(next, Math.abs(netDelta), accountId, 'Social', `VIP Backroom Poker loss`);
    if (!res.ok) return { ok: false, state, error: res.error };
    next = res.state;
  }
  return {
    ok: true,
    state: {
      ...next,
      lifeLog: pushLog(next, 'Social', `VIP Poker: ${summary} (${netDelta >= 0 ? '+' : '-'}${formatMoney(Math.abs(netDelta))})`),
    },
    message: `${summary} (${netDelta >= 0 ? '+' : '-'}${formatMoney(Math.abs(netDelta))})`,
  };
}

// 2. Multi-Step Vault Heists
export function startVaultHeist(
  state: GameState,
  targetId: string,
  crewIds: string[]
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if ((state.character.prisonMonthsLeft ?? 0) > 0) {
    return { ok: false, state, error: 'Cannot run outside vault heists while incarcerated.' };
  }
  const target = HEIST_TARGETS.find((t) => t.id === targetId) || HEIST_TARGETS[0];
  const ch = getChaos(state);
  if (ch.activeHeist && !ch.activeHeist.finished) {
    return { ok: false, state, error: 'Finish your active heist operation first.' };
  }
  const crew = HEIST_CREW_SPECIALISTS.filter((c) => crewIds.includes(c.id));
  if (crew.length === 0) {
    return { ok: false, state, error: 'Recruit at least 1 crew specialist.' };
  }

  const session: ActiveHeistSession = {
    id: uid('heist'),
    targetName: target.name,
    crewNames: crew.map((c) => c.name),
    stage: 1,
    potValue: target.basePot,
    heatAccumulated: target.difficulty * 8,
    log: [`Assembled ${crew.length}-person crew for ${target.name} (Est. Vault ${formatMoney(target.basePot)}).`],
  };

  return {
    ok: true,
    state: { ...state, chaos: { ...ch, activeHeist: session } },
    message: `Heist initiated: ${target.name}`,
  };
}

export function stepVaultHeist(
  state: GameState,
  tactic: 'stealth' | 'force' | 'betray' | 'split'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const heist = ch.activeHeist;
  if (!heist || heist.finished) {
    return { ok: false, state, error: 'No active heist in progress.' };
  }

  const nextH: ActiveHeistSession = { ...heist, log: [...heist.log] };
  const techBonus = state.character.skills.tech * 0.28 + (ch.cyberImplants.includes('titanium_reflex') ? 15 : 0);
  const fitBonus = state.character.skills.fitness * 0.25;

  if (nextH.stage <= 3) {
    const isStealth = tactic === 'stealth';
    const failChance = isStealth
      ? Math.max(8, 28 - techBonus * 0.5 + nextH.heatAccumulated * 0.2)
      : Math.max(12, 34 - fitBonus * 0.5 + nextH.heatAccumulated * 0.25);

    if (Math.random() * 100 < failChance) {
      if (nextH.stage === 3 || Math.random() < 0.55) {
        // Busted!
        const months = 14 + Math.floor(Math.random() * 22);
        nextH.finished = true;
        nextH.busted = true;
        nextH.log.push(`SWAT perimeter closed in during stage ${nextH.stage}! Arrested for ${months} months.`);
        return {
          ok: false,
          state: {
            ...state,
            character: {
              ...state.character,
              prisonMonthsLeft: (state.character.prisonMonthsLeft ?? 0) + months,
              notoriety: clamp((state.character.notoriety ?? 0) + 25, 0, 100),
            },
            chaos: { ...ch, activeHeist: nextH },
            lifeLog: pushLog(state, 'Career', `Heist busted at ${nextH.targetName}! Sentenced to ${months} months.`, true),
          },
          error: `Busted at ${nextH.targetName}! Sentenced to ${months} months.`,
        };
      }
      nextH.heatAccumulated += 18;
      nextH.potValue = Math.round(nextH.potValue * 0.85);
      nextH.log.push(`Tripped secondary sensor in Stage ${nextH.stage} — lost time & 15% loot!`);
    } else {
      const stageBoost = isStealth ? 1.15 : 1.28;
      nextH.potValue = Math.round(nextH.potValue * stageBoost);
      nextH.heatAccumulated += isStealth ? 6 : 15;
      const stageNames = ['Perimeter Breach', 'Main Vault Crack', 'Chopper / Tunnel Getaway'];
      nextH.log.push(`Cleared ${stageNames[nextH.stage - 1]} (${isStealth ? 'Silent' : 'Heavy Force'})! Pot now ${formatMoney(nextH.potValue)}.`);
    }
    nextH.stage += 1;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeHeist: nextH } },
      message: nextH.log[nextH.log.length - 1],
    };
  }

  // Stage 4: Split vs Betray
  nextH.finished = true;
  if (tactic === 'betray') {
    const betrayedClean = Math.random() * 100 < 58 + state.character.skills.fitness * 0.25;
    if (!betrayedClean) {
      const salvaged = Math.round(nextH.potValue * 0.35);
      nextH.log.push(`Crew returned fire during double-cross! Escaped bruised (-22 HP) with ${formatMoney(salvaged)} dirty cash.`);
      return {
        ok: true,
        state: {
          ...state,
          character: {
            ...state.character,
            health: clamp(state.character.health - 22, 5, 100),
            karma: clamp((state.character.karma ?? 50) - 18, 0, 100),
            notoriety: clamp((state.character.notoriety ?? 0) + 20, 0, 100),
          },
          chaos: { ...ch, dirtyCash: ch.dirtyCash + salvaged, activeHeist: nextH },
          lifeLog: pushLog(state, 'Career', `Betrayed heist crew at ${nextH.targetName}, escaped wounded with ${formatMoney(salvaged)}.`, true),
        },
        message: `Double-cross firefight! Took ${formatMoney(salvaged)} dirty cash (-22 HP).`,
      };
    }
    nextH.log.push(`Double-crossed your crew cleanly! Kept 100% (${formatMoney(nextH.potValue)}) dirty cash.`);
    return {
      ok: true,
      state: {
        ...state,
        character: {
          ...state.character,
          karma: clamp((state.character.karma ?? 50) - 22, 0, 100),
          notoriety: clamp((state.character.notoriety ?? 0) + 16, 0, 100),
        },
        chaos: { ...ch, dirtyCash: ch.dirtyCash + nextH.potValue, activeHeist: nextH },
        lifeLog: pushLog(state, 'Career', `Pulled off ${nextH.targetName} heist and betrayed crew for ${formatMoney(nextH.potValue)}!`, true),
      },
      message: `Kept 100% (${formatMoney(nextH.potValue)} dirty cash)! Launder it via Mafia Fronts.`,
    };
  }

  const playerCut = Math.round(nextH.potValue * Math.max(0.48, 1 - nextH.crewNames.length * 0.12));
  nextH.log.push(`Split cleanly with crew — pocketed ${formatMoney(playerCut)} dirty cash!`);
  return {
    ok: true,
    state: {
      ...state,
      character: {
        ...state.character,
        notoriety: clamp((state.character.notoriety ?? 0) + 10, 0, 100),
      },
      chaos: { ...ch, dirtyCash: ch.dirtyCash + playerCut, activeHeist: nextH },
      lifeLog: pushLog(state, 'Career', `Completed ${nextH.targetName} heist! Net cut ${formatMoney(playerCut)} dirty cash.`, true),
    },
    message: `Heist cleared! +${formatMoney(playerCut)} dirty cash.`,
  };
}

export function clearFinishedHeist(state: GameState): GameState {
  const ch = getChaos(state);
  return { ...state, chaos: { ...ch, activeHeist: null } };
}

// 3. Street Racing & Pink-Slip Car Mods
export function installVehicleMod(
  state: GameState,
  vehicleInstanceId: string,
  modId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const car = state.ownedVehicles.find((v) => v.instanceId === vehicleInstanceId);
  const mod = CAR_PERFORMANCE_MODS.find((m) => m.id === modId);
  if (!car || !mod) return { ok: false, state, error: 'Vehicle or mod unavailable.' };
  if ((car.installedMods ?? []).includes(modId)) {
    return { ok: false, state, error: `${mod.name} is already installed on ${car.model}.` };
  }

  const res = chargePaymentSource(state, mod.cost, accountId, 'Vehicle', `Installed ${mod.name} on ${car.model}`);
  if (!res.ok) return { ok: false, state, error: res.error };

  const updatedCars = res.state.ownedVehicles.map((v) =>
    v.instanceId === vehicleInstanceId
      ? {
          ...v,
          horsepower: (v.horsepower ?? 140) + mod.hpBoost,
          topSpeedMph: (v.topSpeedMph ?? 115) + mod.speedBoost,
          tuningLevel: Math.min(4, (v.tuningLevel ?? 0) + 1),
          installedMods: [...(v.installedMods ?? []), modId],
        }
      : v
  );

  return {
    ok: true,
    state: { ...res.state, ownedVehicles: updatedCars },
    message: `Installed ${mod.name} on ${car.model} (+${mod.hpBoost} HP)!`,
  };
}

export function startStreetRaceDuel(
  state: GameState,
  vehicleInstanceId: string,
  rivalIdx: number,
  pinkSlip: boolean
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const car = state.ownedVehicles.find((v) => v.instanceId === vehicleInstanceId);
  if (!car) return { ok: false, state, error: 'Select a vehicle from your garage first.' };
  if (car.condition < 25) return { ok: false, state, error: `${car.model} needs repairs before racing.` };
  const rival = STREET_RIVAL_DRIVERS[rivalIdx % STREET_RIVAL_DRIVERS.length];
  const ch = getChaos(state);

  const race: ActiveStreetRace = {
    vehicleInstanceId,
    rivalName: rival.name,
    rivalCarModel: rival.carModel,
    rivalCarHp: rival.carHp,
    rivalCarPrice: rival.carPrice,
    pinkSlip,
    stakeCash: rival.stake,
    turn: 1,
    playerLead: 0,
    nitroUsed: false,
    log: [
      `${car.model} (${car.horsepower ?? 160} HP) vs ${rival.name}'s ${rival.carModel} (${rival.carHp} HP) · ${
        pinkSlip ? 'PINK SLIP FOR KEEPS!' : `Purse ${formatMoney(rival.stake)}`
      }`,
    ],
  };
  return {
    ok: true,
    state: { ...state, chaos: { ...ch, activeStreetRace: race } },
    message: `Staged on the starting line against ${rival.name}!`,
  };
}

export function stepStreetRaceDuel(
  state: GameState,
  move: 'launch' | 'nitrous' | 'draft' | 'dodge'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const race = ch.activeStreetRace;
  if (!race || race.finished) return { ok: false, state, error: 'No active street race.' };

  const car = state.ownedVehicles.find((v) => v.instanceId === race.vehicleInstanceId);
  if (!car) return { ok: false, state, error: 'Race vehicle missing.' };

  const nextRace: ActiveStreetRace = { ...race, log: [...race.log] };
  const playerHp = car.horsepower ?? 160;
  const hpEdge = (playerHp - race.rivalCarHp) / 45;
  let delta = hpEdge;

  if (move === 'nitrous') {
    const hasNos = (car.installedMods ?? []).includes('nitrous');
    if (nextRace.nitroUsed) return { ok: false, state, error: 'Nitrous bottle already spent this race!' };
    nextRace.nitroUsed = true;
    delta += hasNos ? 14 : 6;
    nextRace.log.push(`Hit ${hasNos ? 'Dual-Stage NOS' : 'Boost'}! Surged forward.`);
  } else if (move === 'launch') {
    delta += Math.random() * 10 - 2;
    nextRace.log.push('Redline gear shift — held crisp throttle.');
  } else if (move === 'draft') {
    delta += 5 + Math.random() * 6;
    nextRace.log.push('Tucked into rival slipstream and snapped past on exit.');
  } else {
    const armored = (car.installedMods ?? []).includes('armored_chassis');
    delta += armored ? 9 : 4;
    nextRace.log.push('Dodged police roadblock flare & kept racing line clean.');
  }

  delta -= Math.random() * 9 - 2; // rival pushback
  nextRace.playerLead = clamp(Math.round(nextRace.playerLead + delta), -35, 35);

  if (nextRace.turn < 3) {
    nextRace.turn += 1;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeStreetRace: nextRace } },
      message: nextRace.log[nextRace.log.length - 1],
    };
  }

  // Finish Race
  const won = nextRace.playerLead >= 0;
  nextRace.finished = true;
  nextRace.won = won;
  let nextState = state;
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';

  if (won) {
    nextRace.log.push(`CHECKERED FLAG! Beat ${nextRace.rivalName} by ${Math.max(1, nextRace.playerLead)} lengths!`);
    nextState = {
      ...nextState,
      ownedVehicles: nextState.ownedVehicles.map((v) =>
        v.instanceId === car.instanceId
          ? { ...v, racesWon: (v.racesWon ?? 0) + 1, condition: Math.max(15, v.condition - 8), mileage: v.mileage + 25 }
          : v
      ),
    };
    if (nextRace.pinkSlip) {
      const wonCar: OwnedVehicle = {
        id: `pink_${Date.now()}`,
        brand: 'Pink-Slip Exotic',
        model: nextRace.rivalCarModel,
        category: 'Luxury',
        horsepower: nextRace.rivalCarHp,
        topSpeedMph: 198,
        zeroToSixtySec: 2.9,
        reliability: 82,
        seats: 2,
        bodyType: 'supercar',
        colorHex: '#ef4444',
        price: nextRace.rivalCarPrice,
        fuelType: 'Petrol',
        monthlyFuelCost: 420,
        monthlyInsurance: 390,
        monthlyMaintenance: 240,
        annualLicenseFee: 450,
        prestige: 9,
        instanceId: uid('veh'),
        mileage: 4200,
        condition: 90,
        tuningLevel: 1,
        racesWon: 1,
        installedMods: ['twin_turbo'],
      };
      nextState = {
        ...nextState,
        ownedVehicles: [...nextState.ownedVehicles, wonCar],
        lifeLog: pushLog(nextState, 'Career', `Won ${nextRace.rivalName}'s ${nextRace.rivalCarModel} in a Pink-Slip street duel!`, true),
      };
    } else {
      nextState = creditAccount(nextState, nextRace.stakeCash, primaryAccId, 'Social', `Street Race purse vs ${nextRace.rivalName}`);
    }
    return {
      ok: true,
      state: { ...nextState, chaos: { ...getChaos(nextState), activeStreetRace: nextRace } },
      message: nextRace.pinkSlip
        ? `Won ${nextRace.rivalCarModel} Pink Slip!`
        : `Won ${formatMoney(nextRace.stakeCash)} street race purse!`,
    };
  }

  // Lost race
  nextRace.log.push(`Lost by ${Math.abs(nextRace.playerLead)} lengths to ${nextRace.rivalName}!`);
  if (nextRace.pinkSlip) {
    nextState = {
      ...nextState,
      ownedVehicles: nextState.ownedVehicles.filter((v) => v.instanceId !== car.instanceId),
      lifeLog: pushLog(nextState, 'Career', `Lost ${car.model} pink slip to ${nextRace.rivalName}.`, true),
    };
  } else {
    const res = chargePaymentSource(nextState, Math.min(nextRace.stakeCash, 5000), primaryAccId, 'Social', `Street race stake loss`);
    if (res.ok) nextState = res.state;
  }
  return {
    ok: false,
    state: { ...nextState, chaos: { ...getChaos(nextState), activeStreetRace: nextRace } },
    error: nextRace.pinkSlip ? `Lost ${car.model}'s Pink Slip!` : `Lost street race vs ${nextRace.rivalName}.`,
  };
}

export function clearStreetRace(state: GameState): GameState {
  return { ...state, chaos: { ...getChaos(state), activeStreetRace: null } };
}

// 4. Mafia Fronts & Money Laundering
export function buyMafiaFront(
  state: GameState,
  frontId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const def = MAFIA_FRONT_CATALOG.find((f) => f.id === frontId);
  if (!def) return { ok: false, state, error: 'Front business not found.' };
  const ch = getChaos(state);
  if (ch.mafiaFronts.some((f) => f.id === frontId)) {
    return { ok: false, state, error: `Already own ${def.name}.` };
  }
  const res = chargePaymentSource(state, def.cost, accountId, 'Business', `Acquired mafia front: ${def.name}`);
  if (!res.ok) return { ok: false, state, error: res.error };

  return {
    ok: true,
    state: {
      ...res.state,
      chaos: { ...ch, mafiaFronts: [...ch.mafiaFronts, def] },
      lifeLog: pushLog(res.state, 'Career', `Bought ${def.name} to launder illicit proceeds.`),
    },
    message: `Acquired ${def.name} (washes ${formatMoney(def.launderRateMonthly)}/mo)!`,
  };
}

export function launderDirtyCashNow(state: GameState): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (ch.dirtyCash <= 0) return { ok: false, state, error: 'No dirty cash to launder.' };
  if (ch.mafiaFronts.length === 0) {
    return { ok: false, state, error: 'Buy a Mafia Front business first (Car Wash, Nightclub, etc.).' };
  }
  const cap = ch.mafiaFronts.reduce((s, f) => s + f.launderRateMonthly, 0);
  const washAmt = Math.min(ch.dirtyCash, cap);
  const fee = Math.round(washAmt * 0.14);
  const cleanPayout = washAmt - fee;
  const next = creditAccount(state, cleanPayout, null, 'Business', `Laundered cash through ${ch.mafiaFronts[0].name}`);
  return {
    ok: true,
    state: {
      ...next,
      chaos: { ...ch, dirtyCash: Math.max(0, ch.dirtyCash - washAmt) },
    },
    message: `Laundered ${formatMoney(washAmt)} → +${formatMoney(cleanPayout)} clean bank cash!`,
  };
}

export function orderMafiaHitOrTurf(
  state: GameState,
  op: 'turf_war' | 'order_hit' | 'bribe_chief'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'bribe_chief') {
    const res = chargePaymentSource(state, 18000, state.accounts[0]?.id || '', 'Social', 'Bribed Police Chief');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        character: { ...res.state.character, notoriety: clamp((res.state.character.notoriety ?? 0) - 42, 0, 100) },
      },
      message: 'Police Chief paid off — Police Heat dropped 42%!',
    };
  }
  if (op === 'turf_war') {
    const win = Math.random() < 0.68;
    if (!win) {
      return {
        ok: false,
        state: {
          ...state,
          character: {
            ...state.character,
            health: clamp(state.character.health - 24, 5, 100),
            notoriety: clamp((state.character.notoriety ?? 0) + 14, 0, 100),
          },
        },
        error: 'Rival syndicate ambushed your crew in the turf war (-24 HP)!',
      };
    }
    const loot = Math.round(28000 + Math.random() * 35000);
    return {
      ok: true,
      state: {
        ...state,
        character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) + 12, 0, 100) },
        chaos: { ...ch, dirtyCash: ch.dirtyCash + loot },
        lifeLog: pushLog(state, 'Career', `Won downtown turf war! Seized ${formatMoney(loot)} dirty cash.`),
      },
      message: `Seized new syndicate block (+${formatMoney(loot)} dirty cash)!`,
    };
  }
  // order_hit on active rival
  const activeRivals = (state.rivals ?? []).filter((r) => r.status === 'Active');
  if (activeRivals.length === 0) return { ok: false, state, error: 'No active rivals to target.' };
  const target = activeRivals[0];
  const res = chargePaymentSource(state, 22000, state.accounts[0]?.id || '', 'Social', `Syndicate contract against ${target.name}`);
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      character: {
        ...res.state.character,
        karma: clamp((res.state.character.karma ?? 50) - 25, 0, 100),
        notoriety: clamp((res.state.character.notoriety ?? 0) + 18, 0, 100),
      },
      rivals: (res.state.rivals ?? []).map((r) => (r.id === target.id ? { ...r, status: 'Outperformed' } : r)),
      lifeLog: pushLog(res.state, 'Career', `Rival ${target.name} mysteriously vanished after a syndicate contract.`, true),
    },
    message: `Contract executed — ${target.name} is permanently out of your way.`,
  };
}

// 5. Interactive Prison Crafting, Gang & Escape
export function craftPrisonContraband(
  state: GameState,
  itemId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const item = PRISON_CRAFT_RECIPES.find((r) => r.id === itemId);
  if (!item) return { ok: false, state, error: 'Recipe missing.' };
  if (ch.prisonCraftedItems.includes(itemId)) {
    return { ok: false, state, error: `Already hiding ${item.name} in your cell.` };
  }
  const caught = Math.random() < 0.18;
  if (caught) {
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, prisonMonthsLeft: (state.character.prisonMonthsLeft ?? 0) + 3 },
      },
      error: `Cell search caught your contraband! +3 months added.`,
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      chaos: { ...ch, prisonCraftedItems: [...ch.prisonCraftedItems, itemId] },
    },
    message: `Crafted & hid ${item.name}!`,
  };
}

export function advancePrisonTunnelOrRiot(
  state: GameState,
  mode: 'dig_tunnel' | 'start_riot' | 'breakout_run',
  gangId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (gangId) {
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, prisonGang: gangId } },
      message: `Swore blood oath to ${gangId}!`,
    };
  }
  if (mode === 'dig_tunnel') {
    const boost = 28 + (ch.prisonGang === 'North Block Ghosts' ? 14 : 0) + (ch.prisonCraftedItems.includes('craft_keycard') ? 15 : 0);
    const nextProg = clamp(ch.prisonTunnelProgress + boost, 0, 100);
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, prisonTunnelProgress: nextProg } },
      message: `Carved behind the cell sink — Tunnel ${nextProg}% complete!`,
    };
  }
  if (mode === 'start_riot') {
    const shiv = ch.prisonCraftedItems.includes('craft_shiv');
    const win = Math.random() < (shiv ? 0.72 : 0.45);
    if (!win) {
      return {
        ok: false,
        state: {
          ...state,
          character: {
            ...state.character,
            health: clamp(state.character.health - 28, 5, 100),
            prisonMonthsLeft: (state.character.prisonMonthsLeft ?? 0) + 6,
          },
        },
        error: 'Riot squad crushed the cellblock uprising (-28 HP, +6 months)!',
      };
    }
    return {
      ok: true,
      state: {
        ...state,
        chaos: { ...ch, prisonTunnelProgress: clamp(ch.prisonTunnelProgress + 45, 0, 100) },
      },
      message: 'Cellblock riot distracted guards! Tunnel boosted +45%!',
    };
  }

  // breakout_run
  const odds =
    0.25 +
    (ch.prisonTunnelProgress / 100) * 0.48 +
    (ch.prisonCraftedItems.includes('craft_burner') ? 0.2 : 0);
  if (Math.random() < odds) {
    return {
      ok: true,
      state: {
        ...state,
        character: {
          ...state.character,
          prisonMonthsLeft: 0,
          isFugitive: true,
          notoriety: clamp((state.character.notoriety ?? 0) + 30, 0, 100),
        },
        chaos: { ...ch, prisonTunnelProgress: 0, prisonCraftedItems: [] },
        lifeLog: pushLog(state, 'Career', 'Escaped maximum-security prison through the cell tunnel! Now on the run.', true),
      },
      message: 'FREEDOM! Escaped through the tunnel — watch your fugitive heat!',
    };
  }
  return {
    ok: false,
    state: {
      ...state,
      character: { ...state.character, prisonMonthsLeft: (state.character.prisonMonthsLeft ?? 0) + 12 },
      chaos: { ...ch, prisonTunnelProgress: Math.max(0, ch.prisonTunnelProgress - 40) },
    },
    error: 'Searchlight spotted you at the perimeter fence! +12 months sentence.',
  };
}

// 6. Boxing / MMA Title Fight Engine
export function startTitleFight(
  state: GameState,
  opponentIdx: number,
  takeMobFix: boolean
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const opp = FIGHT_OPPONENTS[opponentIdx % FIGHT_OPPONENTS.length];
  const ch = getChaos(state);
  let next = state;
  const bribeAmount = 35000;
  if (takeMobFix) {
    next = { ...next, chaos: { ...ch, dirtyCash: ch.dirtyCash + bribeAmount } };
  }
  const fight: ActiveFightSession = {
    opponentName: opp.name,
    opponentStyle: opp.style,
    weightClass: opp.weightClass,
    round: 1,
    maxRounds: 3,
    playerHp: 100 + (ch.cyberImplants.includes('titanium_reflex') ? 25 : 0),
    playerStamina: 100,
    opponentHp: opp.baseHp,
    opponentGuard: 55,
    purse: opp.purse,
    bribeTaken: takeMobFix,
    bribeAmount,
    log: [
      `Bell rings! ${opp.weightClass} vs ${opp.name} (${opp.style}) · Purse ${formatMoney(opp.purse)}.${
        takeMobFix ? ' [MOB FIX: Take a dive in Round 2!]' : ''
      }`,
    ],
  };
  return {
    ok: true,
    state: { ...next, chaos: { ...getChaos(next), activeFight: fight } },
    message: `Entered the octagon against ${opp.name}!`,
  };
}

export function stepTitleFightRound(
  state: GameState,
  strike: 'hook' | 'body' | 'takedown' | 'clinch' | 'dive'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const f = ch.activeFight;
  if (!f || f.finished) return { ok: false, state, error: 'No active fight.' };

  const nf: ActiveFightSession = { ...f, log: [...f.log] };
  const fitBonus = state.character.skills.fitness * 0.25 + (ch.cyberImplants.includes('titanium_reflex') ? 14 : 0);

  if (strike === 'dive') {
    nf.finished = true;
    nf.result = 'fixed_dive';
    nf.log.push(`Hit the canvas dramatically in Round ${nf.round}. Mob fix honored — kept ${formatMoney(nf.bribeAmount)} dirty cash!`);
    return {
      ok: true,
      state: {
        ...state,
        character: { ...state.character, karma: clamp((state.character.karma ?? 50) - 10, 0, 100) },
        chaos: { ...ch, activeFight: nf },
        lifeLog: pushLog(state, 'Career', `Threw title bout against ${nf.opponentName} for ${formatMoney(nf.bribeAmount)} mob bribe.`),
      },
      message: 'Went down clean in the fix — mob wired your cut!',
    };
  }

  let dmgToOpp = 0;
  let stamCost = 18;
  if (strike === 'hook') {
    dmgToOpp = Math.round(22 + fitBonus + Math.random() * 14);
    stamCost = 25;
    nf.log.push(`Round ${nf.round}: Thunderous Power Hook landed for ${dmgToOpp} dmg!`);
  } else if (strike === 'body') {
    dmgToOpp = Math.round(16 + fitBonus * 0.8 + Math.random() * 10);
    nf.opponentGuard = Math.max(10, nf.opponentGuard - 20);
    nf.log.push(`Round ${nf.round}: Crushing body shots broke ${nf.opponentName}'s guard!`);
  } else if (strike === 'takedown') {
    dmgToOpp = Math.round(18 + fitBonus * 0.9 + Math.random() * 12);
    stamCost = 22;
    nf.log.push(`Round ${nf.round}: Explosive double-leg takedown & ground-and-pound (${dmgToOpp} dmg)!`);
  } else {
    stamCost = -26;
    dmgToOpp = 6;
    nf.log.push(`Round ${nf.round}: Clinched on the cage and recovered stamina!`);
  }

  nf.playerStamina = clamp(nf.playerStamina - stamCost, 10, 100);
  nf.opponentHp = Math.max(0, nf.opponentHp - dmgToOpp);

  if (nf.opponentHp <= 0) {
    nf.finished = true;
    nf.result = 'win_ko';
    nf.log.push(`KNOCKOUT VICTORY! Ref waves off ${nf.opponentName} in Round ${nf.round}!`);
    let next = creditAccount(state, nf.purse, null, 'Salary', `Title fight KO purse vs ${nf.opponentName}`);
    next = {
      ...next,
      character: {
        ...next.character,
        fame: clamp((next.character.fame ?? 0) + 12, 0, 100),
        skills: { ...next.character.skills, fitness: clamp(next.character.skills.fitness + 3, 0, 100) },
      },
      chaos: { ...getChaos(next), activeFight: nf },
      lifeLog: pushLog(next, 'Career', `KO'd ${nf.opponentName} in Round ${nf.round} for ${formatMoney(nf.purse)}!`, true),
    };
    return { ok: true, state: next, message: `KNOCKOUT! Won ${formatMoney(nf.purse)}!` };
  }

  // Opponent counter
  const oppDmg = Math.round(14 + Math.random() * 16 - (strike === 'clinch' ? 7 : 0));
  nf.playerHp = Math.max(0, nf.playerHp - Math.max(4, oppDmg));
  nf.log.push(`${nf.opponentName} countered for ${Math.max(4, oppDmg)} dmg!`);

  if (nf.playerHp <= 0 || (nf.round >= nf.maxRounds && nf.playerHp < nf.opponentHp)) {
    nf.finished = true;
    nf.result = 'loss';
    nf.log.push(`Stopped in Round ${nf.round}. Tough loss.`);
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, health: clamp(state.character.health - 12, 10, 100) },
        chaos: { ...ch, activeFight: nf },
      },
      error: `Lost bout against ${nf.opponentName}.`,
    };
  }

  if (nf.round >= nf.maxRounds) {
    nf.finished = true;
    nf.result = 'win_dec';
    nf.log.push(`UNANIMOUS DECISION WIN! Collected ${formatMoney(nf.purse)}!`);
    let next = creditAccount(state, nf.purse, null, 'Salary', `Title fight decision win vs ${nf.opponentName}`);
    next = {
      ...next,
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 8, 0, 100) },
      chaos: { ...getChaos(next), activeFight: nf },
    };
    return { ok: true, state: next, message: `Decision Victory! +${formatMoney(nf.purse)}!` };
  }

  nf.round += 1;
  return { ok: true, state: { ...state, chaos: { ...ch, activeFight: nf } }, message: `Advancing to Round ${nf.round}` };
}

export function clearTitleFight(state: GameState): GameState {
  return { ...state, chaos: { ...getChaos(state), activeFight: null } };
}

// 7. Dictator / President Power Trip
export function executeDictatorCommand(
  state: GameState,
  cmd: 'martial_law' | 'rig_election' | 'self_pardon' | 'print_trillions' | 'cyber_strike'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const sc = state.specialCareer;
  if (!sc || sc.id !== 'politician') {
    return { ok: false, state, error: 'Requires Politics special career.' };
  }
  const ch = getChaos(state);
  let next = state;

  if (cmd === 'self_pardon') {
    return {
      ok: true,
      state: {
        ...next,
        character: { ...next.character, notoriety: 0, isFugitive: false, prisonMonthsLeft: 0 },
        criminalRecord: { offensesCount: 0, arrestsCount: 0, convictionsCount: 0, illegalEarningsTotal: 0 },
        lifeLog: pushLog(next, 'Career', 'Issued blanket Presidential Self-Pardon wiping all criminal records.', true),
      },
      message: 'Signed Presidential Self-Pardon — criminal record & heat wiped clean!',
    };
  }
  if (cmd === 'martial_law') {
    return {
      ok: true,
      state: {
        ...next,
        specialCareer: { ...sc, approvalRating: clamp((sc.approvalRating ?? 55) - 18, 0, 100), rankTitle: 'Supreme Executive' },
        chaos: { ...ch, dictatorMode: true },
        lifeLog: pushLog(next, 'Career', 'Declared nationwide Martial Law and suspended opposition assemblies!', true),
      },
      message: 'Martial Law enacted! Opposition crushed (-18% approval).',
    };
  }
  if (cmd === 'rig_election') {
    return {
      ok: true,
      state: {
        ...next,
        specialCareer: { ...sc, approvalRating: 88, level: 5, rankTitle: 'Supreme Leader' },
        economy: { ...next.economy, nextElectionYear: next.economy.year + 8 },
        lifeLog: pushLog(next, 'Career', 'Rigged ballot counts for an 88% landslide and 8-year term extension.', true),
      },
      message: 'Won 88% "Landslide"! Extended executive term by 8 years.',
    };
  }
  if (cmd === 'print_trillions') {
    const loot = 350000;
    next = creditAccount(next, loot, null, 'Salary', 'Sovereign Monetary Stimulus Executive Allocation');
    return {
      ok: true,
      state: {
        ...next,
        economy: {
          ...next.economy,
          inflationRate: clamp(next.economy.inflationRate + 0.045, 0.01, 0.35),
          marketNewsHeadline: 'Central Bank prints emergency trillions — inflation surges while treasury insiders cash in!',
        },
        lifeLog: pushLog(next, 'Market', `Printed sovereign stimulus: +${formatMoney(loot)} allocated, inflation spiked +4.5%.`, true),
      },
      message: `Printed Trillions! Pocketed ${formatMoney(loot)} executive slush fund (Inflation +4.5%).`,
    };
  }
  // cyber_strike
  const slush = 120000;
  return {
    ok: true,
    state: {
      ...next,
      chaos: { ...ch, dirtyCash: ch.dirtyCash + slush },
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 6, 0, 100) },
      lifeLog: pushLog(next, 'Career', 'Authorized covert cyber-raid siphoning $120k into black-budget reserves.'),
    },
    message: `Covert cyberstrike succeeded (+${formatMoney(slush)} black-budget dirty cash)!`,
  };
}

// 8. Reality TV & High-Stakes Millionaire Trivia
export function startRealityShow(state: GameState, format: 'Survival' | 'Dating'): GameState {
  const ch = getChaos(state);
  const show: ActiveRealityShow = {
    showName: format === 'Survival' ? 'Apex Island: Cutthroat' : 'Diamond Mansion Singles',
    format,
    episode: 1,
    allianceStrength: 55,
    viewerFavor: 55 + Math.round((state.character.looks + state.character.skills.communication) / 10),
    prizePool: format === 'Survival' ? 850000 : 450000,
    castRival: format === 'Survival' ? 'Bryce Sterling' : 'Serena Vance',
    log: [`Cast on Season 9 of ${format === 'Survival' ? 'Apex Island: Cutthroat' : 'Diamond Mansion Singles'}!`],
  };
  return { ...state, chaos: { ...ch, activeRealityShow: show } };
}

export function stepRealityShow(
  state: GameState,
  play: 'alliance' | 'backstab' | 'immunity'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const show = ch.activeRealityShow;
  if (!show || show.finished) return { ok: false, state, error: 'No active reality TV season.' };

  const ns: ActiveRealityShow = { ...show, log: [...show.log] };
  if (play === 'alliance') {
    ns.allianceStrength = clamp(ns.allianceStrength + 18, 0, 100);
    ns.viewerFavor = clamp(ns.viewerFavor + 8, 0, 100);
    ns.log.push(`Ep ${ns.episode}: Locked in secret final-two alliance pact.`);
  } else if (play === 'backstab') {
    ns.allianceStrength = clamp(ns.allianceStrength - 12, 0, 100);
    ns.viewerFavor = clamp(ns.viewerFavor + 22, 0, 100);
    ns.log.push(`Ep ${ns.episode}: Blindsided ${ns.castRival} at tribal council — ratings exploded!`);
  } else {
    ns.allianceStrength = clamp(ns.allianceStrength + 10, 0, 100);
    ns.viewerFavor = clamp(ns.viewerFavor + 14, 0, 100);
    ns.log.push(`Ep ${ns.episode}: Won clutch physical immunity challenge!`);
  }

  if (ns.episode < 4) {
    ns.episode += 1;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeRealityShow: ns } },
      message: ns.log[ns.log.length - 1],
    };
  }

  // Finale Vote
  const score = ns.allianceStrength * 0.5 + ns.viewerFavor * 0.5 + Math.random() * 25;
  const won = score >= 68;
  ns.finished = true;
  ns.won = won;
  if (won) {
    ns.log.push(`SEASON CHAMPION! Won ${formatMoney(ns.prizePool)} grand prize & instant celebrity status!`);
    let next = creditAccount(state, ns.prizePool, null, 'Social', `${ns.showName} Grand Prize`);
    next = {
      ...next,
      character: {
        ...next.character,
        fame: clamp((next.character.fame ?? 0) + 28, 0, 100),
        happiness: clamp(next.character.happiness + 18, 0, 100),
      },
      phone: { ...next.phone, socialFollowers: next.phone.socialFollowers + 185000 },
      chaos: { ...getChaos(next), activeRealityShow: ns },
      lifeLog: pushLog(next, 'Social', `Won ${ns.showName} Reality TV Finale for ${formatMoney(ns.prizePool)}!`, true),
    };
    return { ok: true, state: next, message: `WON ${ns.showName}! +${formatMoney(ns.prizePool)} & +185k followers!` };
  }

  ns.log.push(`Voted out at the finale! Still gained +45k Chatter followers from viral clips.`);
  return {
    ok: true,
    state: {
      ...state,
      character: { ...state.character, fame: clamp((state.character.fame ?? 0) + 10, 0, 100) },
      phone: { ...state.phone, socialFollowers: state.phone.socialFollowers + 45000 },
      chaos: { ...ch, activeRealityShow: ns },
    },
    message: 'Runner-up at Finale! +45k followers & +10% Fame.',
  };
}

export function clearRealityShow(state: GameState): GameState {
  return { ...state, chaos: { ...getChaos(state), activeRealityShow: null } };
}

export function startTriviaLadder(state: GameState): GameState {
  const ch = getChaos(state);
  const shuffled = [...TRIVIA_LADDER_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 7);
  const session: ActiveTriviaSession = {
    step: 0,
    currentPot: 0,
    usedFiftyFifty: false,
    hiddenIndices: [],
    questionIds: shuffled.map((q) => q.id),
  };
  return { ...state, chaos: { ...ch, activeTrivia: session } };
}

export function useTriviaFiftyFifty(state: GameState): GameState {
  const ch = getChaos(state);
  const t = ch.activeTrivia;
  if (!t || t.usedFiftyFifty || t.finished) return state;
  const q = TRIVIA_LADDER_QUESTIONS.find((item) => item.id === t.questionIds[t.step]);
  if (!q) return state;
  const wrong = [0, 1, 2, 3].filter((idx) => idx !== q.correctIndex).sort(() => Math.random() - 0.5).slice(0, 2);
  return {
    ...state,
    chaos: { ...ch, activeTrivia: { ...t, usedFiftyFifty: true, hiddenIndices: wrong } },
  };
}

export function answerTriviaLadder(
  state: GameState,
  choiceIdx: number
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const t = ch.activeTrivia;
  if (!t || t.finished) return { ok: false, state, error: 'No active trivia game.' };
  const q = TRIVIA_LADDER_QUESTIONS.find((item) => item.id === t.questionIds[t.step]);
  if (!q) return { ok: false, state, error: 'Question not found.' };

  if (choiceIdx !== q.correctIndex) {
    return {
      ok: false,
      state: {
        ...state,
        chaos: { ...ch, activeTrivia: { ...t, currentPot: 0, finished: true } },
      },
      error: `Wrong answer! Pot wiped to $0 (Correct: ${q.options[q.correctIndex]}).`,
    };
  }

  const nextPot = TRIVIA_PRIZES[t.step] ?? 1000000;
  if (t.step >= 6) {
    let next = creditAccount(state, nextPot, null, 'Social', 'Millionaire Trivia Grand Champion!');
    next = {
      ...next,
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 15, 0, 100) },
      chaos: { ...getChaos(next), activeTrivia: { ...t, currentPot: nextPot, finished: true, wonGrand: true } },
      lifeLog: pushLog(next, 'Social', `Won $1,000,000 on High-Stakes Trivia!`, true),
    };
    return { ok: true, state: next, message: `MILLIONAIRE! Won ${formatMoney(nextPot)}!` };
  }

  return {
    ok: true,
    state: {
      ...state,
      chaos: { ...ch, activeTrivia: { ...t, step: t.step + 1, currentPot: nextPot, hiddenIndices: [] } },
    },
    message: `Correct! Banked ${formatMoney(nextPot)} — keep playing or Walk Away!`,
  };
}

export function walkAwayTrivia(state: GameState): { ok: boolean; state: GameState; message?: string } {
  const ch = getChaos(state);
  const t = ch.activeTrivia;
  if (!t || t.finished || t.currentPot <= 0) {
    return { ok: true, state: { ...state, chaos: { ...ch, activeTrivia: null } } };
  }
  const pot = t.currentPot;
  const next = creditAccount(state, pot, null, 'Social', 'Trivia Ladder cashout');
  return {
    ok: true,
    state: {
      ...next,
      chaos: { ...getChaos(next), activeTrivia: { ...t, finished: true } },
    },
    message: `Walked away smart with ${formatMoney(pot)}!`,
  };
}

export function clearTrivia(state: GameState): GameState {
  return { ...state, chaos: { ...getChaos(state), activeTrivia: null } };
}

// 9. PIs, Blackmail & Secret Second Life / Affair
export function hirePrivateInvestigator(
  state: GameState,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const fee = 3500;
  const res = chargePaymentSource(state, fee, accountId, 'Social', 'Retained Private Investigator for blackmail dossier');
  if (!res.ok) return { ok: false, state, error: res.error };

  const ch = getChaos(res.state);
  const available = PI_BLACKMAIL_LEADS.filter((lead) => !ch.blackmailTargets.some((t) => t.name === lead.name));
  const pick = available[Math.floor(Math.random() * available.length)] || {
    ...PI_BLACKMAIL_LEADS[Math.floor(Math.random() * PI_BLACKMAIL_LEADS.length)],
    name: `Exec #${Math.floor(100 + Math.random() * 900)}`,
  };

  const target: BlackmailTarget = {
    id: uid('bm'),
    name: pick.name,
    role: pick.role,
    secret: pick.secret,
    monthlyExtortion: pick.monthlyExtortion,
    lumpSumValue: pick.lumpSumValue,
    desperation: 25,
    status: 'Active',
  };

  return {
    ok: true,
    state: {
      ...res.state,
      chaos: { ...ch, blackmailTargets: [target, ...ch.blackmailTargets] },
    },
    message: `PI uncovered dirt on ${target.name} (${target.role})!`,
  };
}

export function blackmailAction(
  state: GameState,
  targetId: string,
  action: 'demand_lump' | 'squeeze_monthly'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const tgt = ch.blackmailTargets.find((t) => t.id === targetId && t.status === 'Active');
  if (!tgt) return { ok: false, state, error: 'Target no longer active.' };

  if (action === 'demand_lump') {
    const snaps = Math.random() * 100 < tgt.desperation * 0.45;
    if (snaps) {
      return {
        ok: false,
        state: {
          ...state,
          character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) + 18, 0, 100) },
          chaos: {
            ...ch,
            blackmailTargets: ch.blackmailTargets.map((t) => (t.id === targetId ? { ...t, status: 'Exposed' } : t)),
          },
          lifeLog: pushLog(state, 'Social', `${tgt.name} snapped and reported your extortion plot to federal agents!`, true),
        },
        error: `${tgt.name} snapped and went to the feds (+18% Police Heat)!`,
      };
    }
    const next = creditAccount(state, tgt.lumpSumValue, null, 'Social', `Blackmail hush settlement from ${tgt.name}`);
    return {
      ok: true,
      state: {
        ...next,
        character: { ...next.character, karma: clamp((next.character.karma ?? 50) - 10, 0, 100) },
        chaos: {
          ...getChaos(next),
          blackmailTargets: ch.blackmailTargets.map((t) => (t.id === targetId ? { ...t, status: 'Settled' } : t)),
        },
      },
      message: `Collected ${formatMoney(tgt.lumpSumValue)} lump-sum hush money!`,
    };
  }

  // squeeze_monthly
  const next = creditAccount(state, tgt.monthlyExtortion, null, 'Social', `Extortion tribute from ${tgt.name}`);
  return {
    ok: true,
    state: {
      ...next,
      character: { ...next.character, karma: clamp((next.character.karma ?? 50) - 5, 0, 100) },
      chaos: {
        ...getChaos(next),
        blackmailTargets: ch.blackmailTargets.map((t) =>
          t.id === targetId ? { ...t, desperation: clamp(t.desperation + 18, 0, 100) } : t
        ),
      },
    },
    message: `Collected ${formatMoney(tgt.monthlyExtortion)}! Desperation rising.`,
  };
}

export function startOrManageSecretAffair(
  state: GameState,
  action: 'start' | 'sneak_date' | 'gift_silence' | 'end'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (action === 'start') {
    if (ch.secretAffair && !ch.secretAffair.exposed) {
      return { ok: false, state, error: 'You already have an active secret affair!' };
    }
    const names = ['Camille Laurent', 'Dante Mercer', 'Sienna Brooks', 'Julian Kross'];
    const occs = ['Art Curator', 'F1 Test Driver', 'Fashion Editor', 'Hedge Fund Analyst'];
    const idx = Math.floor(Math.random() * names.length);
    return {
      ok: true,
      state: {
        ...state,
        chaos: {
          ...ch,
          secretAffair: {
            id: uid('aff'),
            name: names[idx],
            occupation: occs[idx],
            passion: 72,
            suspicion: 15,
            exposed: false,
          },
        },
        lifeLog: pushLog(state, 'Social', `Started a secret double life with ${names[idx]}.`),
      },
      message: `Started secret affair with ${names[idx]} (${occs[idx]})!`,
    };
  }

  const aff = ch.secretAffair;
  if (!aff) return { ok: false, state, error: 'No secret affair active.' };

  if (action === 'end') {
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, secretAffair: null } },
      message: `Quietly ended double life with ${aff.name}.`,
    };
  }

  if (action === 'gift_silence') {
    const res = chargePaymentSource(state, 2200, state.accounts[0]?.id || '', 'Social', `Discreet luxury getaway alibi`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...ch, secretAffair: { ...aff, suspicion: clamp(aff.suspicion - 28, 0, 100) } },
      },
      message: 'Alibi & gifts cooled suspicion (-28%)!',
    };
  }

  // sneak_date
  const nextSusp = clamp(aff.suspicion + 22, 0, 100);
  if (nextSusp >= 95) {
    // Exposed to spouse/partner!
    const spouse = state.relationships.find((r) => r.role === 'Spouse' || r.role === 'Partner');
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, happiness: clamp(state.character.happiness - 18, 0, 100) },
        relationships: spouse
          ? state.relationships.map((r) =>
              r.id === spouse.id ? { ...r, affection: clamp(r.affection - 55, 0, 100) } : r
            )
          : state.relationships,
        chaos: { ...ch, secretAffair: { ...aff, suspicion: 100, exposed: true } },
        lifeLog: pushLog(state, 'Social', `Your secret affair with ${aff.name} got exposed in messy screenshots!`, true),
      },
      error: spouse
        ? `CAUGHT! ${spouse.name} discovered your secret affair (-55 Affection)!`
        : 'CAUGHT! Paparazzi exposed your double life!',
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      character: { ...state.character, happiness: clamp(state.character.happiness + 8, 0, 100) },
      chaos: { ...ch, secretAffair: { ...aff, passion: clamp(aff.passion + 12, 0, 100), suspicion: nextSusp } },
    },
    message: `Secret rendezvous with ${aff.name} (+8 Happy, Suspicion ${nextSusp}%)!`,
  };
}

// 10. Celebrity Scandal Factory & Rug-Pulls
export function runScandalFactoryOp(
  state: GameState,
  op: 'meme_coin_rug' | 'shady_energy_drink' | 'fake_beef' | 'crash_awards'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const fameBonus = 1 + (state.character.fame ?? 0) / 80;
  if (op === 'meme_coin_rug') {
    const haul = Math.round((45000 + Math.random() * 90000) * fameBonus);
    const secBust = Math.random() < 0.25;
    let next = creditAccount(state, haul, null, 'Social', 'Launched $APEXMOON Meme Coin liquidity pull');
    next = {
      ...next,
      character: {
        ...next.character,
        karma: clamp((next.character.karma ?? 50) - 22, 0, 100),
        fame: clamp((next.character.fame ?? 0) + 12, 0, 100),
        notoriety: clamp((next.character.notoriety ?? 0) + (secBust ? 28 : 14), 0, 100),
      },
      lifeLog: pushLog(next, 'Social', `Pulled liquidity on $APEXMOON meme coin for ${formatMoney(haul)}! Fans furious.`, true),
    };
    return {
      ok: true,
      state: next,
      message: `$APEXMOON Rug-Pull netted ${formatMoney(haul)}! ${secBust ? 'SEC investigation opened!' : 'Fans raging online!'}`,
    };
  }
  if (op === 'shady_energy_drink') {
    const haul = Math.round(28000 * fameBonus);
    const next = creditAccount(state, haul, null, 'Business', 'HypeJuice unregulated energy drink launch');
    return {
      ok: true,
      state: {
        ...next,
        character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 8, 0, 100) },
        phone: { ...next.phone, socialFollowers: next.phone.socialFollowers + 65000 },
      },
      message: `HypeJuice sold out (+${formatMoney(haul)}, +65k followers)!`,
    };
  }
  if (op === 'fake_beef') {
    return {
      ok: true,
      state: {
        ...state,
        character: {
          ...state.character,
          fame: clamp((state.character.fame ?? 0) + 10, 0, 100),
          happiness: clamp(state.character.happiness + 5, 0, 100),
        },
        phone: { ...state.phone, socialFollowers: state.phone.socialFollowers + 48000 },
        lifeLog: pushLog(state, 'Social', 'Staged viral celebrity feud on Chatter for massive clout.'),
      },
      message: 'Fake beef went #1 trending (+48k followers, +10% Fame)!',
    };
  }
  // crash_awards
  return {
    ok: true,
    state: {
      ...state,
      character: {
        ...state.character,
        fame: clamp((state.character.fame ?? 0) + 16, 0, 100),
        notoriety: clamp((state.character.notoriety ?? 0) + 6, 0, 100),
      },
      lifeLog: pushLog(state, 'Social', 'Grabbed the mic at the live Starlight Awards in an unhinged viral moment!', true),
    },
    message: 'Crashed the live Awards broadcast! (+16% Fame)',
  };
}

// 11. Black-Market Cybernetics & Immortality Serums
export function installCyberImplant(
  state: GameState,
  implantId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const imp = CYBER_IMPLANTS_CATALOG.find((i) => i.id === implantId);
  if (!imp) return { ok: false, state, error: 'Implant not found.' };
  const ch = getChaos(state);
  if (ch.cyberImplants.includes(implantId)) {
    return { ok: false, state, error: `${imp.name} already installed.` };
  }

  const charge = chargePaymentSource(state, imp.cost, accountId, 'Shopping', `Underground Bio-Lab: ${imp.name}`);
  if (!charge.ok) return { ok: false, state, error: charge.error };

  const c = { ...charge.state.character };
  const sk = { ...c.skills };
  if (implantId === 'neural_quant') {
    c.intelligence = clamp(c.intelligence + 14, 0, 100);
    sk.finance = clamp(sk.finance + 12, 0, 100);
    sk.tech = clamp(sk.tech + 12, 0, 100);
    c.stress = clamp((c.stress ?? 15) + 6, 0, 100);
  } else if (implantId === 'titanium_reflex') {
    sk.fitness = clamp(sk.fitness + 16, 0, 100);
    c.looks = clamp(c.looks + 10, 0, 100);
    c.karma = clamp((c.karma ?? 50) - 3, 0, 100);
  } else if (implantId === 'vocal_synth') {
    sk.communication = clamp(sk.communication + 15, 0, 100);
    c.fame = clamp((c.fame ?? 0) + 12, 0, 100);
  } else if (implantId === 'adrenal_overclock') {
    c.energy = 100;
    c.health = clamp(c.health + 10, 0, 100);
    c.stress = clamp((c.stress ?? 15) + 5, 0, 100);
  }
  c.skills = sk;

  return {
    ok: true,
    state: {
      ...charge.state,
      character: c,
      chaos: { ...ch, cyberImplants: [...ch.cyberImplants, implantId] },
      lifeLog: pushLog(charge.state, 'Life', `Installed black-market cybernetic: ${imp.name}.`, true),
    },
    message: `Installed ${imp.name}!`,
  };
}

export function takeImmortalitySerum(
  state: GameState,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const cost = 195000 + ch.immortalityDoses * 120000;
  const charge = chargePaymentSource(state, cost, accountId, 'Shopping', 'Experimental Telomere Immortality Serum');
  if (!charge.ok) return { ok: false, state, error: charge.error };

  const newAge = Math.max(21, charge.state.character.age - 8);
  return {
    ok: true,
    state: {
      ...charge.state,
      character: {
        ...charge.state.character,
        age: newAge,
        health: 100,
        looks: clamp(charge.state.character.looks + 14, 0, 100),
        energy: 100,
      },
      chaos: { ...ch, immortalityDoses: ch.immortalityDoses + 1 },
      lifeLog: pushLog(charge.state, 'Life', `Injected Telomere Immortality Serum — biological age reversed to ${newAge}!`, true),
    },
    message: `Youth restored! Biological age dropped 8 years to ${newAge} (100% HP)!`,
  };
}

// 12. Cult Celebrity Whales & Private Island Compound
export function runCultCompoundOp(
  state: GameState,
  op: 'celeb_whale' | 'buy_island' | 'flee_island',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'buy_island') {
    if (ch.privateIslandOwned) return { ok: false, state, error: 'You already own your untouchable Private Island.' };
    const charge = chargePaymentSource(state, 1800000, accountId, 'Property', 'Purchased sovereign Private Sanctuary Island');
    if (!charge.ok) return { ok: false, state, error: charge.error };
    return {
      ok: true,
      state: {
        ...charge.state,
        chaos: { ...ch, privateIslandOwned: true },
        lifeLog: pushLog(charge.state, 'Market', 'Purchased Sovereign Private Sanctuary Island outside extradition treaties!', true),
      },
      message: 'Private Island Sanctuary acquired — immune to extradition!',
    };
  }
  if (op === 'flee_island') {
    if (!ch.privateIslandOwned) return { ok: false, state, error: 'Buy the Private Island Sanctuary ($1.8M) first!' };
    return {
      ok: true,
      state: {
        ...state,
        character: { ...state.character, notoriety: 0, isFugitive: false, prisonMonthsLeft: 0 },
        lifeLog: pushLog(state, 'Career', 'Escaped to Private Island Sanctuary — authorities forced to drop warrant.', true),
      },
      message: 'Fled to Private Island! Heat reset to 0%.',
    };
  }
  // celeb_whale
  const payout = Math.round(65000 + Math.random() * 140000);
  const next = creditAccount(state, payout, accountId, 'Social', 'Converted celebrity initiate signed over estate assets');
  return {
    ok: true,
    state: {
      ...next,
      cultFollowers: (next.cultFollowers ?? 12) + 85,
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 8, 0, 100) },
      lifeLog: pushLog(next, 'Career', `Converted wealthy celebrity patron into the Order (+${formatMoney(payout)})!`, true),
    },
    message: `Celebrity Whale donated ${formatMoney(payout)} & brought 85 followers!`,
  };
}

// 13. Secret Society: The Obsidian Circle
export function joinObsidianCircle(
  state: GameState,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (ch.obsidianCircleMember) return { ok: false, state, error: 'Already initiated into The Obsidian Circle.' };
  const nw = getNetWorth(state);
  if (nw < 250000 && (state.character.fame ?? 0) < 40) {
    return { ok: false, state, error: 'Obsidian Circle requires $250k+ Net Worth or 40%+ Fame for invitation.' };
  }
  const res = chargePaymentSource(state, 50000, accountId, 'Social', 'The Obsidian Circle initiation tribute');
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      chaos: { ...ch, obsidianCircleMember: true },
      lifeLog: pushLog(res.state, 'Social', 'Initiated by candlelight into The Obsidian Circle Shadow Cabal.', true),
    },
    message: 'Welcome to The Obsidian Circle — insider rigging unlocked!',
  };
}

export function runObsidianCabalOp(
  state: GameState,
  op: 'rig_stock' | 'flip_policy' | 'vanish_rival',
  tickerId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (!ch.obsidianCircleMember) return { ok: false, state, error: 'Join The Obsidian Circle first.' };

  if (op === 'rig_stock') {
    const asset = state.marketAssets.find((a) => a.id === tickerId) || state.marketAssets[0];
    if (!asset) return { ok: false, state, error: 'No ticker selected.' };
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, riggedTickerId: asset.id } },
      message: `Cabal locked insider pump on ${asset.ticker} — guaranteed +28% to +48% jump next day/month!`,
    };
  }

  if (op === 'flip_policy') {
    const nextPolicy = state.economy.rulingPolicy === 'Stimulus' ? 'Growth' : 'Stimulus';
    return {
      ok: true,
      state: {
        ...state,
        economy: {
          ...state.economy,
          rulingPolicy: nextPolicy,
          incomeTaxRateEffective: Math.max(0.08, state.economy.incomeTaxRateEffective - 0.04),
          marketNewsHeadline: `Shadow Cabal summit pushes ${nextPolicy} tax cuts through Parliament.`,
        },
      },
      message: `Shifted national policy to ${nextPolicy} & shaved 4% off income taxes!`,
    };
  }

  // vanish_rival
  const active = (state.rivals ?? []).filter((r) => r.status === 'Active');
  if (active.length === 0) return { ok: false, state, error: 'No active rivals on your docket.' };
  const tgt = active[0];
  return {
    ok: true,
    state: {
      ...state,
      rivals: (state.rivals ?? []).map((r) => (r.id === tgt.id ? { ...r, status: 'Outperformed' } : r)),
    },
    message: `The Obsidian Circle blacklisted ${tgt.name} globally.`,
  };
}

// 14. Unhinged Phone Drama & Anonymous Extortion
export function triggerPhoneDramaText(state: GameState): GameState {
  const tpl = PHONE_DRAMA_TEMPLATES[Math.floor(Math.random() * PHONE_DRAMA_TEMPLATES.length)];
  const msg: PhoneMessage = {
    id: uid('msg'),
    senderName: tpl.senderName,
    senderRole: tpl.senderRole,
    text: tpl.text,
    timeLabel: getDateLabel(state.economy),
    read: false,
    tone: 'tease',
    dramaId: tpl.id,
    dramaChoices: tpl.choices,
  };
  return {
    ...state,
    phone: {
      ...state.phone,
      messages: [msg, ...state.phone.messages].slice(0, 45),
      notifications: [
        {
          id: uid('notif'),
          app: 'messages' as const,
          title: `Drama Alert: ${tpl.senderName}`,
          body: tpl.text,
          severity: 'warning' as const,
          timeLabel: getDateLabel(state.economy),
          day: state.economy.totalDays,
          read: false,
        },
        ...state.phone.notifications,
      ].slice(0, 30),
    },
  };
}

export function resolvePhoneDramaChoice(
  state: GameState,
  messageId: string,
  choiceId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const msg = state.phone.messages.find((m) => m.id === messageId);
  if (!msg || !msg.dramaChoices) return { ok: false, state, error: 'Drama prompt expired.' };
  const picked = msg.dramaChoices.find((c) => c.id === choiceId);
  if (!picked) return { ok: false, state, error: 'Invalid reply.' };

  let next = state;
  let toastMsg = 'Replied to drama text!';

  if (choiceId === 'pay_hush') {
    const res = chargePaymentSource(next, 12000, accountId, 'Social', 'Anonymous extortion hush payment');
    if (!res.ok) return { ok: false, state, error: res.error };
    next = res.state;
    toastMsg = 'Paid $12,000 hush money — photos deleted.';
  } else if (choiceId === 'bluff_threat') {
    const bluffWorks = Math.random() < 0.65;
    next = {
      ...next,
      character: {
        ...next.character,
        fame: clamp((next.character.fame ?? 0) + (bluffWorks ? 2 : -4), 0, 100),
        happiness: clamp(next.character.happiness + (bluffWorks ? 6 : -8), 0, 100),
      },
    };
    toastMsg = bluffWorks ? 'Bluff worked — blackmailer vanished!' : 'They posted a blurry teaser (-4% Fame)!';
  } else if (choiceId === 'leak_first') {
    next = {
      ...next,
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + 12, 0, 100) },
      phone: { ...next.phone, socialFollowers: next.phone.socialFollowers + 42000 },
    };
    toastMsg = 'Leaked it yourself and stole the narrative (+12% Fame, +42k followers)!';
  } else if (choiceId === 'take_tip') {
    next = creditAccount(next, 8500, accountId, 'Investment', 'Encrypted insider merger tip scalp');
    next = { ...next, character: { ...next.character, notoriety: clamp((next.character.notoriety ?? 0) + 8, 0, 100) } };
    toastMsg = 'Acted on encrypted tip (+$8,500, +8% Heat)!';
  } else if (choiceId === 'sell_sec') {
    next = creditAccount(next, 4000, accountId, 'Salary', 'Whistleblower reward from SEC');
    next = { ...next, character: { ...next.character, karma: clamp((next.character.karma ?? 50) + 10, 0, 100) } };
    toastMsg = 'Reported to SEC (+$4,000 whistleblower award, +10 Karma)!';
  } else if (choiceId === 'roast_block') {
    next = { ...next, character: { ...next.character, happiness: clamp(next.character.happiness + 7, 0, 100) } };
    toastMsg = 'Roasted your ex and blocked their number (+7 Happy)!';
  } else if (choiceId === 'meet_secret') {
    next = {
      ...next,
      character: { ...next.character, karma: clamp((next.character.karma ?? 50) - 6, 0, 100), happiness: clamp(next.character.happiness + 5, 0, 100) },
    };
    toastMsg = 'Met up secretly in a dark booth... dangerous sparks.';
  } else if (choiceId === 'join_pump') {
    const res = chargePaymentSource(next, 5000, accountId, 'Investment', '$MOONRUG insider pool');
    if (!res.ok) return { ok: false, state, error: res.error };
    next = creditAccount(res.state, 16500, accountId, 'Investment', '$MOONRUG early exit pump');
    next = { ...next, character: { ...next.character, karma: clamp((next.character.karma ?? 50) - 10, 0, 100) } };
    toastMsg = 'Dumped $MOONRUG cleanly (+$11,500 net profit)!';
  } else if (choiceId === 'expose_chat') {
    next = {
      ...next,
      character: { ...next.character, karma: clamp((next.character.karma ?? 50) + 8, 0, 100), fame: clamp((next.character.fame ?? 0) + 7, 0, 100) },
      phone: { ...next.phone, socialFollowers: next.phone.socialFollowers + 32000 },
    };
    toastMsg = 'Exposed crypto scammers on Chatter (+32k followers)!';
  }

  return {
    ok: true,
    state: {
      ...next,
      phone: {
        ...next.phone,
        messages: next.phone.messages.map((m) =>
          m.id === messageId ? { ...m, dramaChoices: undefined, dramaResolvedLabel: picked.label, read: true } : m
        ),
      },
    },
    message: toastMsg,
  };
}

// 15. Haunted Estates & Cursed Relics
export function buyHauntedMansion(
  state: GameState,
  mansionId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const def = HAUNTED_MANSIONS_CATALOG.find((m) => m.id === mansionId);
  if (!def) return { ok: false, state, error: 'Haunted listing unavailable.' };
  const charge = chargePaymentSource(state, def.purchasePrice, accountId, 'Property', `Purchased haunted property: ${def.name}`);
  if (!charge.ok) return { ok: false, state, error: charge.error };

  const prop: OwnedProperty = {
    ...def,
    instanceId: uid('prop'),
    isPrimaryResidence: false,
    isRentedOut: false,
    tenantRentMonthly: def.monthlyRentValue,
    renovationLevel: 0,
    furnishingScore: 40,
    condition: 68,
    hasManager: false,
    isHaunted: true,
    hauntLevel: def.hauntLevel,
  };

  return {
    ok: true,
    state: {
      ...charge.state,
      ownedProperties: [...charge.state.ownedProperties, prop],
      lifeLog: pushLog(charge.state, 'Market', `Bought discounted haunted estate: ${def.name}!`, true),
    },
    message: `Acquired ${def.name}! Exorcise spirits to 2.5x its resale value!`,
  };
}

export function buyCursedRelic(
  state: GameState,
  relicId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const def = CURSED_RELICS_CATALOG.find((r) => r.id === relicId);
  if (!def) return { ok: false, state, error: 'Relic sold.' };
  const ch = getChaos(state);
  if (ch.cursedArtifacts.some((a) => a.id === relicId)) {
    return { ok: false, state, error: `Already own ${def.name}.` };
  }
  const res = chargePaymentSource(state, def.purchasePrice, accountId, 'Shopping', `Bought cursed relic: ${def.name}`);
  if (!res.ok) return { ok: false, state, error: res.error };

  return {
    ok: true,
    state: {
      ...res.state,
      chaos: {
        ...ch,
        cursedArtifacts: [
          ...ch.cursedArtifacts,
          { ...def, currentValue: def.purchasePrice, banished: false },
        ],
      },
    },
    message: `Bought ${def.name}! Hold a séance to cleanse & double value.`,
  };
}

export function holdSeanceOrExorcise(
  state: GameState,
  kind: 'mansion' | 'relic',
  targetId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (kind === 'mansion') {
    const prop = state.ownedProperties.find((p) => p.instanceId === targetId && p.isHaunted);
    if (!prop) return { ok: false, state, error: 'Haunted property not found.' };
    const clean = Math.random() < 0.72;
    if (!clean) {
      return {
        ok: false,
        state: {
          ...state,
          character: {
            ...state.character,
            happiness: clamp(state.character.happiness - 14, 0, 100),
            stress: clamp((state.character.stress ?? 15) + 16, 0, 100),
          },
        },
        error: `Séance backfired at ${prop.name}! Poltergeist shattered chandeliers (-14 Happy).`,
      };
    }
    const newPrice = Math.round(prop.purchasePrice * 2.5);
    return {
      ok: true,
      state: {
        ...state,
        ownedProperties: state.ownedProperties.map((p) =>
          p.instanceId === targetId
            ? {
                ...p,
                name: p.name.replace(' (Haunted)', ' (Cleansed)').replace(' (Cursed)', ' (Restored)'),
                purchasePrice: newPrice,
                isHaunted: false,
                hauntLevel: 0,
              }
            : p
        ),
        lifeLog: pushLog(state, 'Market', `Exorcised spirits at ${prop.name}! Appraisal surged to ${formatMoney(newPrice)}!`, true),
      },
      message: `Exorcism succeeded! Appraisal surged to ${formatMoney(newPrice)}!`,
    };
  }

  // relic
  const relic = ch.cursedArtifacts.find((a) => a.id === targetId && !a.banished);
  if (!relic) return { ok: false, state, error: 'Relic already cleansed.' };
  const success = Math.random() < 0.74;
  if (!success) {
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, health: clamp(state.character.health - 9, 5, 100), stress: clamp((state.character.stress ?? 15) + 12, 0, 100) },
      },
      error: `The spirit inside ${relic.name} lashed out (-9 HP, +12 Stress)!`,
    };
  }
  const newVal = Math.round(relic.purchasePrice * 2.4);
  return {
    ok: true,
    state: {
      ...state,
      chaos: {
        ...ch,
        cursedArtifacts: ch.cursedArtifacts.map((a) =>
          a.id === targetId ? { ...a, banished: true, currentValue: newVal } : a
        ),
      },
    },
    message: `Banished curse on ${relic.name}! Collectible value now ${formatMoney(newVal)}.`,
  };
}

export function sellCursedRelic(
  state: GameState,
  relicId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const relic = ch.cursedArtifacts.find((a) => a.id === relicId);
  if (!relic) return { ok: false, state, error: 'Relic not found.' };
  const next = creditAccount(state, relic.currentValue, null, 'Social', `Sold collector relic: ${relic.name}`);
  return {
    ok: true,
    state: {
      ...next,
      chaos: { ...getChaos(next), cursedArtifacts: ch.cursedArtifacts.filter((a) => a.id !== relicId) },
    },
    message: `Sold ${relic.name} for ${formatMoney(relic.currentValue)}!`,
  };
}

// Monthly tick integration (laundering, extortion, rigged stock pump, organic drama)
export function processChaosMonthlyTick(state: GameState): GameState {
  let next = state;
  const ch = getChaos(next);

  // Auto launder dirty cash via mafia fronts
  if (ch.dirtyCash > 0 && ch.mafiaFronts.length > 0) {
    const cap = ch.mafiaFronts.reduce((s, f) => s + f.launderRateMonthly, 0);
    const wash = Math.min(ch.dirtyCash, cap);
    const clean = Math.round(wash * 0.88);
    next = creditAccount(next, clean, null, 'Business', 'Monthly Mafia Front cash laundering');
    next = {
      ...next,
      chaos: { ...getChaos(next), dirtyCash: Math.max(0, ch.dirtyCash - wash) },
    };
  }

  // Monthly extortion payouts
  const activeBm = ch.blackmailTargets.filter((t) => t.status === 'Active');
  if (activeBm.length > 0) {
    const sum = activeBm.reduce((s, t) => s + t.monthlyExtortion, 0);
    next = creditAccount(next, sum, null, 'Social', `Monthly hush money (${activeBm.length} targets)`);
  }

  // Rigged Obsidian Circle stock boost
  if (ch.riggedTickerId) {
    const pump = 1.28 + Math.random() * 0.2;
    next = {
      ...next,
      marketAssets: next.marketAssets.map((a) =>
        a.id === ch.riggedTickerId
          ? {
              ...a,
              previousPrice: a.price,
              price: Math.round(a.price * pump * 100) / 100,
              history: [...a.history.slice(-24), Math.round(a.price * pump * 100) / 100],
            }
          : a
      ),
      chaos: { ...getChaos(next), riggedTickerId: null },
    };
  }

  // Cool casino heat slowly
  if (ch.casinoHeat > 0) {
    next = {
      ...next,
      chaos: { ...getChaos(next), casinoHeat: Math.max(0, getChaos(next).casinoHeat - 10) },
    };
  }

  // Occasional unhinged phone drama text for age 16+
  if (next.character.age >= 16 && Math.random() < 0.14) {
    next = triggerPhoneDramaText(next);
  }

  return processEmpireMonthlyTick(next);
}
