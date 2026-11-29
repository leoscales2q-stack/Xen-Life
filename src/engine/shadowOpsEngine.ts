import {
  ART_FORGERY_TARGETS,
  BILLIONAIRE_GC_SEED,
  CONCLAVE_RANKS,
  RANSOM_SCENARIOS,
  SHIPWRECK_SITES,
  SPYWARE_DM_TEMPLATES,
} from '../data/shadowOpsData';
import {
  ActiveDeepSeaDive,
  ActiveImpeachmentSession,
  ActiveRansomCrisis,
  GameState,
  SpywareIntercept,
} from '../types/game';
import { getChaos } from './chaosEngine';
import {
  chargePaymentSource,
  creditAccount,
  formatMoney,
  getDateLabel,
  pushLog,
  uid,
} from './simulationEngine';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// 1. Hostile Corporate Takeovers & Proxy Wars
export function hostileTakeoverOp(
  state: GameState,
  assetId: string,
  op: 'acquire_control' | 'asset_strip' | 'fend_raider',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const owned = ch.hostileTakeovers ?? [];
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return { ok: false, state, error: 'Public ticker not found.' };

  if (op === 'acquire_control') {
    if (owned.includes(asset.id)) return { ok: false, state, error: `Already hold 51%+ control of ${asset.ticker}.` };
    const cost = Math.max(120000, Math.round(asset.price * 2200));
    const res = chargePaymentSource(state, cost, accountId, 'Investment', `Hostile 51% tender offer on ${asset.ticker}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), hostileTakeovers: [...owned, asset.id] },
        character: { ...res.state.character, fame: clamp((res.state.character.fame ?? 0) + 7, 0, 100) },
        lifeLog: pushLog(res.state, 'Market', `Completed 51% Hostile Takeover of ${asset.name} (${asset.ticker})!`, true),
      },
      message: `Seized 51% board control of ${asset.ticker} for ${formatMoney(cost)}!`,
    };
  }

  if (op === 'asset_strip') {
    if (!owned.includes(asset.id)) return { ok: false, state, error: `Acquire 51% of ${asset.ticker} first.` };
    const payout = Math.max(185000, Math.round(asset.price * 2900));
    const credited = creditAccount(state, payout, accountId, 'Investment', `Stripped & sold ${asset.ticker} IP & real estate`);
    return {
      ok: true,
      state: {
        ...credited,
        marketAssets: credited.marketAssets.map((m) =>
          m.id === asset.id ? { ...m, previousPrice: m.price, price: Math.max(1, Math.round(m.price * 0.65 * 100) / 100) } : m
        ),
        chaos: { ...getChaos(credited), hostileTakeovers: owned.filter((id) => id !== asset.id) },
        character: { ...credited.character, karma: clamp((credited.character.karma ?? 50) - 8, 0, 100) },
      },
      message: `Asset-stripped ${asset.ticker} for ${formatMoney(payout)} cash!`,
    };
  }

  // fend_raider
  const res = chargePaymentSource(state, 45000, accountId, 'Business', 'Poison pill proxy war defense');
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      character: { ...res.state.character, fame: clamp((res.state.character.fame ?? 0) + 4, 0, 100) },
    },
    message: `Repelled activist board raiders on ${asset.ticker} (+4% Fame)!`,
  };
}

// 2. Zero-Day Cyber Lab & Dark-Web Hacks
export function cyberLabOp(
  state: GameState,
  op: 'build_zeroday' | 'breach_corp' | 'drain_darknet',
  targetAssetId?: string,
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const acc = accountId || state.accounts[0]?.id || '';
  const exploits = ch.zeroDayExploitsReady ?? 0;

  if (op === 'build_zeroday') {
    const res = chargePaymentSource(state, 18000, acc, 'Business', 'Compiled Zero-Day Kernel Exploit');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), zeroDayExploitsReady: exploits + 1 },
        character: {
          ...res.state.character,
          skills: { ...res.state.character.skills, tech: clamp(res.state.character.skills.tech + 4, 0, 100) },
        },
      },
      message: `Zero-Day exploit ready (${exploits + 1} armed)! (+4 Tech)`,
    };
  }

  if (op === 'breach_corp') {
    if (exploits <= 0) return { ok: false, state, error: 'Compile a Zero-Day Exploit ($18k) first.' };
    const asset = state.marketAssets.find((a) => a.id === targetAssetId) || state.marketAssets[0];
    if (!asset) return { ok: false, state, error: 'No corporate target.' };
    const crashedPrice = Math.max(0.5, Math.round(asset.price * 0.72 * 100) / 100);
    const ransomCut = 62000;
    const busted = Math.random() < 0.22;
    return {
      ok: true,
      state: {
        ...state,
        marketAssets: state.marketAssets.map((m) =>
          m.id === asset.id
            ? { ...m, previousPrice: m.price, price: crashedPrice, history: [...m.history.slice(-19), crashedPrice] }
            : m
        ),
        chaos: {
          ...ch,
          zeroDayExploitsReady: exploits - 1,
          dirtyCash: ch.dirtyCash + ransomCut,
          darkWebHackLoot: (ch.darkWebHackLoot ?? 0) + ransomCut,
        },
        character: {
          ...state.character,
          notoriety: clamp((state.character.notoriety ?? 0) + (busted ? 24 : 8), 0, 100),
        },
        economy: {
          ...state.economy,
          marketNewsHeadline: `BREAKING: Massive Zero-Day leak hits ${asset.ticker} servers — stock plunges -28%!`,
        },
        lifeLog: pushLog(state, 'Market', `Zero-Day breach crashed ${asset.ticker} -28% & netted ${formatMoney(ransomCut)} dirty cash.`, true),
      },
      message: `Breached ${asset.ticker} (-28% stock drop) & grabbed ${formatMoney(ransomCut)} dirty crypto!`,
    };
  }

  // drain_darknet
  if (state.character.skills.tech < 25) {
    return { ok: false, state, error: 'Need Tech skill 25+ to infiltrate darknet mixers.' };
  }
  const loot = Math.round(24000 + Math.random() * 55000);
  const heatHit = Math.random() < 0.25 ? 18 : 6;
  return {
    ok: true,
    state: {
      ...state,
      chaos: { ...ch, dirtyCash: ch.dirtyCash + loot, darkWebHackLoot: (ch.darkWebHackLoot ?? 0) + loot },
      character: { ...state.character, notoriety: clamp((state.character.notoriety ?? 0) + heatHit, 0, 100) },
    },
    message: `Syphoned ${formatMoney(loot)} dirty crypto from rogue darknet escrow (+${heatHit}% Heat)!`,
  };
}

// 3. Micronation & Golden Passport Sovereignty
export function micronationOp(
  state: GameState,
  op: 'declare_nation' | 'toggle_zero_tax' | 'sell_passport',
  nationName?: string,
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const acc = accountId || state.accounts[0]?.id || '';

  if (op === 'declare_nation') {
    if (ch.micronationDeclared) return { ok: false, state, error: `Already ruling ${ch.micronationName}.` };
    if (!ch.privateIslandOwned) return { ok: false, state, error: 'Buy a Private Island in Shadow Cabal first ($15M).' };
    const res = chargePaymentSource(state, 1500000, acc, 'Property', 'Filed UN Sovereign Sea-Territory Micronation Charter');
    if (!res.ok) return { ok: false, state, error: res.error };
    const title = (nationName || '').trim() || 'Principality of New Meridian';
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), micronationDeclared: true, micronationName: title, micronationZeroTax: true },
        lifeLog: pushLog(res.state, 'Achievement', `Founded recognized Sovereign Micronation: ${title}!`, true),
      },
      message: `${title} recognized as a Sovereign Tax-Haven Nation!`,
    };
  }

  if (!ch.micronationDeclared) return { ok: false, state, error: 'Declare your Micronation first.' };

  if (op === 'toggle_zero_tax') {
    const nextZero = !ch.micronationZeroTax;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, micronationZeroTax: nextZero } },
      message: nextZero ? '0% Sovereign Tax Haven policy active!' : 'Standard micronation treasury tax restored.',
    };
  }

  // sell_passport
  const fee = 450000;
  const credited = creditAccount(state, fee, acc, 'Business', `Issued Golden Diplomatic Passport (${ch.micronationName})`);
  return {
    ok: true,
    state: {
      ...credited,
      chaos: { ...getChaos(credited), passportsSold: (ch.passportsSold ?? 0) + 1 },
      character: { ...credited.character, notoriety: clamp((credited.character.notoriety ?? 0) + 8, 0, 100) },
    },
    message: `Sold Sovereign Diplomatic Passport for ${formatMoney(fee)}!`,
  };
}

// 4. Black-Ops Politics, Dark-Money PAC & Impeachment Hearings
export function blackOpsPoliticsOp(
  state: GameState,
  op: 'fund_pac' | 'leak_tape' | 'tax_loophole' | 'start_impeachment' | 'step_impeachment' | 'clear_impeachment',
  tactic?: 'deflect' | 'bribe_senator' | 'counter_leak',
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const acc = accountId || state.accounts[0]?.id || '';

  if (op === 'clear_impeachment') {
    return { ok: true, state: { ...state, chaos: { ...ch, activeImpeachment: null } } };
  }

  if (op === 'fund_pac') {
    const res = chargePaymentSource(state, 80000, acc, 'Social', 'Wired Dark-Money Super PAC War Chest');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: { ...res.state, chaos: { ...getChaos(res.state), pacInfluence: (ch.pacInfluence ?? 0) + 25 } },
      message: 'Super PAC funded (+25 Political Influence)!',
    };
  }

  if (op === 'leak_tape') {
    const res = chargePaymentSource(state, 45000, acc, 'Social', 'Dropped opponent hot-mic scandal tape');
    if (!res.ok) return { ok: false, state, error: res.error };
    const sc = res.state.specialCareer;
    return {
      ok: true,
      state: {
        ...res.state,
        specialCareer: sc ? { ...sc, approvalRating: clamp((sc.approvalRating ?? 55) + 16, 0, 100) } : sc,
        character: { ...res.state.character, fame: clamp((res.state.character.fame ?? 0) + 7, 0, 100) },
      },
      message: 'Hot-mic scandal leaked — Rival approval collapsed (+16% your Approval, +7% Fame)!',
    };
  }

  if (op === 'tax_loophole') {
    if ((ch.pacInfluence ?? 0) < 25) return { ok: false, state, error: 'Need 25+ PAC Influence to pass custom tax bill.' };
    return {
      ok: true,
      state: {
        ...state,
        chaos: { ...ch, pacInfluence: (ch.pacInfluence ?? 25) - 25 },
        economy: { ...state.economy, incomeTaxRateEffective: Math.max(0.05, state.economy.incomeTaxRateEffective - 0.06) },
        lifeLog: pushLog(state, 'Finance', 'Passed Billionaire Capital Gains Loophole via dark-money lobby (-6% tax rate)!', true),
      },
      message: 'Passed Billionaire Tax Loophole (-6% Effective Tax Rate)!',
    };
  }

  if (op === 'start_impeachment') {
    const session: ActiveImpeachmentSession = {
      charge: 'Dark-Money Lobbying & Offshore Bribery Inquiry',
      senateFavor: 50 + Math.min(20, Math.floor((ch.pacInfluence ?? 0) / 3)),
      round: 1,
      log: ['Senate Judiciary Committee opened televised impeachment & contempt hearings.'],
    };
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeImpeachment: session } },
      message: 'Senate Hearing summoned — defend your seat!',
    };
  }

  const imp = ch.activeImpeachment;
  if (!imp || imp.finished) return { ok: false, state, error: 'No active impeachment trial.' };
  const nimp: ActiveImpeachmentSession = { ...imp, log: [...imp.log] };
  let next = state;

  if (tactic === 'bribe_senator') {
    const res = chargePaymentSource(next, 60000, acc, 'Social', 'Quiet PAC committee chair donation');
    if (!res.ok) return { ok: false, state, error: res.error };
    next = res.state;
    nimp.senateFavor = clamp(nimp.senateFavor + 24, 0, 100);
    nimp.log.push(`Round ${nimp.round}: Whipped two swing senators with campaign wires (+24 Favor).`);
  } else if (tactic === 'counter_leak') {
    const hit = Math.random() < 0.72;
    nimp.senateFavor = clamp(nimp.senateFavor + (hit ? 22 : -15), 0, 100);
    nimp.log.push(
      hit
        ? `Round ${nimp.round}: Leaked Chair's hypocrisy texts mid-hearing (+22 Favor)!`
        : `Round ${nimp.round}: Leak backfired on live broadcast (-15 Favor)!`
    );
  } else {
    nimp.senateFavor = clamp(nimp.senateFavor + 14, 0, 100);
    nimp.log.push(`Round ${nimp.round}: Filibustered with airtight legal memos (+14 Favor).`);
  }

  if (nimp.round < 3) {
    nimp.round += 1;
    return {
      ok: true,
      state: { ...next, chaos: { ...getChaos(next), activeImpeachment: nimp } },
      message: nimp.log[nimp.log.length - 1],
    };
  }

  const acquitted = nimp.senateFavor >= 62;
  nimp.finished = true;
  nimp.acquitted = acquitted;
  nimp.log.push(acquitted ? 'ACQUITTED BY SENATE VOTE! +10% Fame!' : 'CENSURED & FINED $120k BY SENATE!');
  if (!acquitted) {
    const fine = chargePaymentSource(next, 120000, acc, 'Tax', 'Senate contempt & ethics fine');
    if (fine.ok) next = fine.state;
  }
  return {
    ok: acquitted,
    state: {
      ...next,
      character: { ...next.character, fame: clamp((next.character.fame ?? 0) + (acquitted ? 10 : -8), 0, 100) },
      chaos: { ...getChaos(next), activeImpeachment: nimp },
      lifeLog: pushLog(next, 'Career', acquitted ? 'Acquitted in Senate Impeachment Hearing!' : 'Censured & fined in Senate Hearing.', true),
    },
    message: acquitted ? 'Senate Acquittal! Walked away untouchable!' : undefined,
    error: !acquitted ? 'Convicted in Senate hearing ($120k penalty)!' : undefined,
  };
}

// 5. Master Art Forgery & Museum Swaps
export function artForgeryOp(
  state: GameState,
  targetId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const target = ART_FORGERY_TARGETS.find((t) => t.id === targetId);
  if (!target) return { ok: false, state, error: 'Target artwork unavailable.' };
  const res = chargePaymentSource(state, target.replicaCost, accountId, 'Shopping', `Commissioned master forgery of ${target.title}`);
  if (!res.ok) return { ok: false, state, error: res.error };

  const caught = Math.random() * 100 < target.riskPct;
  if (caught) {
    return {
      ok: false,
      state: {
        ...res.state,
        character: { ...res.state.character, notoriety: clamp((res.state.character.notoriety ?? 0) + 22, 0, 100) },
      },
      error: `Interpol UV scan flagged the fake at ${target.museum}! (+22% Police Heat)`,
    };
  }

  const ch = getChaos(res.state);
  return {
    ok: true,
    state: {
      ...res.state,
      chaos: {
        ...ch,
        dirtyCash: ch.dirtyCash + target.fencePayout,
        artForgeriesPulled: (ch.artForgeriesPulled ?? 0) + 1,
      },
      lifeLog: pushLog(res.state, 'Social', `Swapped ${target.title} at ${target.museum} & fenced original (+${formatMoney(target.fencePayout)} dirty cash)!`, true),
    },
    message: `Museum swap succeeded! Fenced original for ${formatMoney(target.fencePayout)} dirty cash!`,
  };
}

// 6. Global Secret Conclave (Puppet-Master Economy Control)
export function secretConclaveOp(
  state: GameState,
  op: 'promote' | 'trigger_boom' | 'trigger_recession' | 'rate_cut',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const rank = ch.conclaveRank ?? 0;

  if (op === 'promote') {
    if (rank >= 3) return { ok: false, state, error: 'Already Supreme Grand Architect of the Conclave.' };
    const cost = (rank + 1) * 450000;
    const res = chargePaymentSource(state, cost, accountId, 'Social', `Conclave induction to ${CONCLAVE_RANKS[rank + 1]}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), conclaveRank: rank + 1, obsidianCircleMember: true },
        lifeLog: pushLog(res.state, 'Achievement', `Elevated to ${CONCLAVE_RANKS[rank + 1]} inside the Global Shadow Conclave!`, true),
      },
      message: `Inducted as ${CONCLAVE_RANKS[rank + 1]}!`,
    };
  }

  if (rank < 2) return { ok: false, state, error: 'Reach Archon rank (Tier 2) in the Conclave first.' };
  const fee = 250000;
  const res = chargePaymentSource(state, fee, accountId, 'Social', 'Global Conclave policy decree');
  if (!res.ok) return { ok: false, state, error: res.error };

  if (op === 'trigger_boom') {
    return {
      ok: true,
      state: {
        ...res.state,
        economy: { ...res.state.economy, cycle: 'Boom', marketNewsHeadline: 'Secret liquidity flood ignites global market BOOM!' },
        marketAssets: res.state.marketAssets.map((m) => ({
          ...m,
          previousPrice: m.price,
          price: Math.round(m.price * 1.18 * 100) / 100,
        })),
      },
      message: 'Decree executed: Global Market BOOM (+18% across equities)!',
    };
  }

  if (op === 'trigger_recession') {
    return {
      ok: true,
      state: {
        ...res.state,
        economy: { ...res.state.economy, cycle: 'Recession', marketNewsHeadline: 'Shadow credit crunch plunges global markets into RECESSION!' },
        marketAssets: res.state.marketAssets.map((m) => ({
          ...m,
          previousPrice: m.price,
          price: Math.max(0.5, Math.round(m.price * 0.78 * 100) / 100),
        })),
      },
      message: 'Decree executed: Global RECESSION triggered (-22% stocks — short sellers rejoice)!',
    };
  }

  // rate_cut
  return {
    ok: true,
    state: {
      ...res.state,
      economy: {
        ...res.state.economy,
        baseInterestRate: Math.max(0.01, res.state.economy.baseInterestRate - 0.02),
        marketNewsHeadline: 'Emergency 2% interest rate cut sends borrowing surging!',
      },
    },
    message: 'Central bank forced into emergency 2% rate cut!',
  };
}

// 7. Missile-Silo Doomsday Bunkers
export function doomsdayBunkerOp(
  state: GameState,
  op: 'build_silo' | 'gouge_rations',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'build_silo') {
    const res = chargePaymentSource(state, 680000, accountId, 'Property', 'Retrofitted Cold War Nuclear Silo Bunker');
    if (!res.ok) return { ok: false, state, error: res.error };
    const count = (ch.doomsdayBunkers ?? 0) + 1;
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), doomsdayBunkers: count },
      },
      message: `Doomsday Missile-Silo #${count} sealed & stocked (+$42k/mo panic lease yield)!`,
    };
  }

  if ((ch.doomsdayBunkers ?? 0) <= 0) return { ok: false, state, error: 'Own a Doomsday Silo first.' };
  const profit = 180000;
  const next = creditAccount(state, profit, accountId, 'Business', 'Sold emergency rations & bunker berths during scare');
  return {
    ok: true,
    state: {
      ...next,
      character: { ...next.character, karma: clamp((next.character.karma ?? 50) - 6, 0, 100) },
    },
    message: `Profited ${formatMoney(profit)} selling panic bunker berths & gold rations!`,
  };
}

// 8. AGI Singularity & Rogue AI Control
export function agiSingularityOp(
  state: GameState,
  op: 'train_agi' | 'align_patch' | 'unleash_trading',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'train_agi') {
    if (ch.agiOnline) return { ok: false, state, error: 'Frontier AGI Core is already online.' };
    const res = chargePaymentSource(state, 1800000, accountId, 'Business', 'Trained Frontier Autonomous AGI Supercluster');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), agiOnline: true, agiAlignment: 72 },
        lifeLog: pushLog(res.state, 'Achievement', 'Achieved AGI Singularity inside your tech lab (+$145k/mo autonomous profit)!', true),
      },
      message: 'AGI Core Online! Generating +$145k/mo autonomous revenue!',
    };
  }

  if (!ch.agiOnline) return { ok: false, state, error: 'Train the AGI Core ($1.8M) first.' };

  if (op === 'align_patch') {
    const res = chargePaymentSource(state, 85000, accountId, 'Business', 'Applied AGI safety guardrail & killswitch patch');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), agiAlignment: clamp((ch.agiAlignment ?? 50) + 25, 0, 100) },
      },
      message: 'Safety patch restored +25% AGI Alignment!',
    };
  }

  // unleash_trading
  const gain = Math.random() < 0.72 ? 480000 : -180000;
  let next = gain > 0
    ? creditAccount(state, gain, accountId, 'Investment', 'AGI hyper-frequency quant sweep')
    : state;
  if (gain < 0) {
    const loss = chargePaymentSource(state, 180000, accountId, 'Investment', 'Rogue AGI flash-crash slippage');
    if (loss.ok) next = loss.state;
  }
  return {
    ok: gain > 0,
    state: {
      ...next,
      chaos: { ...getChaos(next), agiAlignment: clamp((ch.agiAlignment ?? 70) - 18, 0, 100) },
    },
    message: gain > 0 ? `AGI Quant Sweep printed ${formatMoney(gain)}! (-18% Alignment)` : undefined,
    error: gain < 0 ? 'Rogue AGI misfired trades (-$180k & -18% Alignment)!' : undefined,
  };
}

// 9. Tabloid Wars, Staged Romances & Hush-Money NDAs
export function tabloidWarOp(
  state: GameState,
  op: 'paparazzi_ambush' | 'staged_romance' | 'nda_hush',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (op === 'paparazzi_ambush') {
    const res = chargePaymentSource(state, 14000, accountId, 'Social', 'Hired paparazzi squad to tail rivals');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        rivals: (res.state.rivals ?? []).map((r) => ({ ...r, skillLevel: Math.max(10, r.skillLevel - 14) })),
        character: { ...res.state.character, fame: clamp((res.state.character.fame ?? 0) + 5, 0, 100) },
      },
      message: 'Paparazzi ambush rattled rivals (-14 Rival Skill, +5% Fame)!',
    };
  }

  if (op === 'staged_romance') {
    const res = chargePaymentSource(state, 22000, accountId, 'Social', 'Arranged celebrity yacht PR romance');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        character: { ...res.state.character, fame: clamp((res.state.character.fame ?? 0) + 11, 0, 100) },
        phone: { ...res.state.phone, socialFollowers: res.state.phone.socialFollowers + 55000 },
      },
      message: 'PR Showmance trended worldwide (+11% Fame, +55,000 Chatter followers)!',
    };
  }

  // nda_hush
  const res = chargePaymentSource(state, 35000, accountId, 'Social', 'Executed ironclad tabloid NDA & catch-and-kill');
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      character: { ...res.state.character, notoriety: clamp((res.state.character.notoriety ?? 0) - 18, 0, 100) },
    },
    message: 'Killed tabloid exposé with ironclad NDA (-18% Heat)!',
  };
}

// 10. Defense Contracting & Geopolitical Arms Deals
export function defenseContractOp(
  state: GameState,
  op: 'license' | 'pentagon_drone' | 'shadow_arms',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'license') {
    if (ch.defenseContractorLicensed) return { ok: false, state, error: 'Already cleared Aerospace & Defense Prime Contractor.' };
    const res = chargePaymentSource(state, 950000, accountId, 'Business', 'Cleared Defense Security Clearance & Prime License');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: { ...res.state, chaos: { ...getChaos(res.state), defenseContractorLicensed: true } },
      message: 'Aerospace & Defense Prime Clearance granted!',
    };
  }

  if (!ch.defenseContractorLicensed) return { ok: false, state, error: 'Acquire Defense Clearance ($950k) first.' };

  if (op === 'pentagon_drone') {
    const pay = 420000;
    const next = creditAccount(state, pay, accountId, 'Business', 'Delivered Pentagon Autonomous Drone Batch');
    return {
      ok: true,
      state: {
        ...next,
        chaos: { ...getChaos(next), armsContractsDone: (ch.armsContractsDone ?? 0) + 1 },
      },
      message: `Pentagon drone batch settled for ${formatMoney(pay)}!`,
    };
  }

  // shadow_arms
  const embargoHit = Math.random() < 0.25;
  const dirtyPay = 680000;
  return {
    ok: true,
    state: {
      ...state,
      chaos: {
        ...ch,
        dirtyCash: ch.dirtyCash + dirtyPay,
        armsContractsDone: (ch.armsContractsDone ?? 0) + 1,
      },
      character: {
        ...state.character,
        notoriety: clamp((state.character.notoriety ?? 0) + (embargoHit ? 26 : 12), 0, 100),
        karma: clamp((state.character.karma ?? 50) - 10, 0, 100),
      },
    },
    message: embargoHit
      ? `Shadow arms drop paid ${formatMoney(dirtyPay)} dirty cash — UN Watchdogs flagged route (+26% Heat)!`
      : `Shadow arms deal cleared cleanly (+${formatMoney(dirtyPay)} dirty cash)!`,
  };
}

// 11. Deep-Sea Shipwreck Salvage
export function deepSeaSalvageOp(
  state: GameState,
  action: 'start' | 'dive_deeper' | 'patch_hull' | 'surface' | 'clear',
  siteId?: string,
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const acc = accountId || state.accounts[0]?.id || '';

  if (action === 'clear') {
    return { ok: true, state: { ...state, chaos: { ...ch, activeDeepSeaDive: null } } };
  }

  if (action === 'start') {
    const site = SHIPWRECK_SITES.find((s) => s.id === siteId) || SHIPWRECK_SITES[0];
    const res = chargePaymentSource(state, site.charterCost, acc, 'Business', `Chartered deep-sea submersible to ${site.name}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    const dive: ActiveDeepSeaDive = {
      wreckName: site.name,
      stage: 1,
      hullIntegrity: 100,
      lootFound: Math.round(site.potentialMax * 0.22),
      log: [`Submersible descended to ${site.name} (${site.depthMeters}m). Sonar spotted initial gold chests.`],
    };
    return {
      ok: true,
      state: { ...res.state, chaos: { ...getChaos(res.state), activeDeepSeaDive: dive } },
      message: `Submarine launched for ${site.name}!`,
    };
  }

  const d = ch.activeDeepSeaDive;
  if (!d || d.finished) return { ok: false, state, error: 'No active submersible dive.' };
  const nd: ActiveDeepSeaDive = { ...d, log: [...d.log] };

  if (action === 'dive_deeper') {
    const pressureHit = Math.round(18 + Math.random() * 26);
    const bullion = Math.round(180000 + Math.random() * 480000);
    nd.hullIntegrity = clamp(nd.hullIntegrity - pressureHit, 0, 100);
    nd.lootFound += bullion;
    nd.log.push(`Stage ${nd.stage}: Cut into lower vault (+${formatMoney(bullion)}) — Hull integrity dropped to ${nd.hullIntegrity}%.`);
  } else if (action === 'patch_hull') {
    nd.hullIntegrity = clamp(nd.hullIntegrity + 22, 0, 100);
    nd.log.push(`Stage ${nd.stage}: Welded internal titanium ribs (Hull at ${nd.hullIntegrity}%).`);
  }

  if (nd.hullIntegrity <= 0) {
    nd.finished = true;
    nd.survived = false;
    nd.log.push('IMPLOSION WARNING! Emergency ballast drop saved crew, but cargo lost (-22 HP).');
    return {
      ok: false,
      state: {
        ...state,
        character: { ...state.character, health: clamp(state.character.health - 22, 5, 100) },
        chaos: { ...ch, activeDeepSeaDive: nd },
      },
      error: 'Hull imploded under abyssal pressure — cargo lost & -22 HP!',
    };
  }

  if (action !== 'surface' && nd.stage < 3) {
    nd.stage += 1;
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeDeepSeaDive: nd } },
      message: nd.log[nd.log.length - 1],
    };
  }

  nd.finished = true;
  nd.survived = true;
  nd.log.push(`Surfaced cleanly! Salvage auction netted ${formatMoney(nd.lootFound)}!`);
  const credited = creditAccount(state, nd.lootFound, acc, 'Business', `Deep-sea treasure haul from ${nd.wreckName}`);
  return {
    ok: true,
    state: {
      ...credited,
      chaos: {
        ...getChaos(credited),
        activeDeepSeaDive: nd,
        salvageTotalHaul: (ch.salvageTotalHaul ?? 0) + nd.lootFound,
      },
      lifeLog: pushLog(credited, 'Achievement', `Recovered ${formatMoney(nd.lootFound)} treasure haul from ${nd.wreckName}!`, true),
    },
    message: `Surfaced with ${formatMoney(nd.lootFound)} treasure haul!`,
  };
}

// 12. Designer Heir Genetics & Billionaire Legacy Prep
export function designerGeneticsOp(
  state: GameState,
  op: 'tune_dna' | 'ivy_tutors',
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  if (op === 'tune_dna') {
    const res = chargePaymentSource(state, 320000, accountId, 'Shopping', 'Elite CRISPR Dynasty Trait Optimization');
    if (!res.ok) return { ok: false, state, error: res.error };
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: { ...getChaos(res.state), designerHeirTuned: true },
        character: {
          ...res.state.character,
          intelligence: clamp(res.state.character.intelligence + 10, 0, 100),
          looks: clamp(res.state.character.looks + 10, 0, 100),
          health: clamp(res.state.character.health + 8, 0, 100),
        },
        relationships: res.state.relationships.map((r) =>
          r.role === 'Child' ? { ...r, affection: clamp(r.affection + 15, 0, 100) } : r
        ),
      },
      message: 'CRISPR Trait Optimization complete (+10 Smarts, +10 Looks, +8 Health & Heir boost)!',
    };
  }

  const res = chargePaymentSource(state, 75000, accountId, 'Social', 'Hired 24/7 Ivy League & Olympic tutors for family');
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    state: {
      ...res.state,
      character: {
        ...res.state.character,
        skills: {
          ...res.state.character.skills,
          finance: clamp(res.state.character.skills.finance + 5, 0, 100),
          management: clamp(res.state.character.skills.management + 5, 0, 100),
        },
      },
    },
    message: 'Dynasty tutors boosted Finance +5 & Management +5!',
  };
}

// 13. Chapter 11 Corporate Raiding & Phoenix Scams
export function chapter11PhoenixOp(
  state: GameState,
  businessId: string,
  accountId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const biz = state.businesses.find((b) => b.id === businessId);
  if (!biz) return { ok: false, state, error: 'Own a business in Career -> Businesses first.' };

  const consultingBonus = Math.max(120000, Math.round(biz.valuation * 0.45));
  const credited = creditAccount(state, consultingBonus, accountId, 'Business', `Chapter 11 Executive Retention Bonus from ${biz.name}`);
  const ch = getChaos(credited);

  return {
    ok: true,
    state: {
      ...credited,
      businesses: credited.businesses.map((b) =>
        b.id === biz.id
          ? {
              ...b,
              name: `${b.name} II`,
              reputation: Math.max(25, b.reputation - 20),
              valuation: Math.round(b.valuation * 0.6),
            }
          : b
      ),
      chaos: { ...ch, chapter11ScamsCount: (ch.chapter11ScamsCount ?? 0) + 1 },
      character: { ...credited.character, karma: clamp((credited.character.karma ?? 50) - 10, 0, 100) },
      lifeLog: pushLog(credited, 'Finance', `Executed Chapter 11 Phoenix Restructuring on ${biz.name} (+${formatMoney(consultingBonus)} personal payout)!`, true),
    },
    message: `Chapter 11 filed! Pocketed ${formatMoney(consultingBonus)} bonus & relaunched ${biz.name} II!`,
  };
}

// 14. Phone Spyware & Billionaire Whale Group Chat
export function phoneSpyAndChatOp(
  state: GameState,
  op: 'install_spyware' | 'post_whale_chat',
  targetNameOrText: string,
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const acc = accountId || state.accounts[0]?.id || '';

  if (op === 'install_spyware') {
    const res = chargePaymentSource(state, 8500, acc, 'Shopping', `Deployed zero-click phone spyware on ${targetNameOrText}`);
    if (!res.ok) return { ok: false, state, error: res.error };

    const snippet = SPYWARE_DM_TEMPLATES[Math.floor(Math.random() * SPYWARE_DM_TEMPLATES.length)];
    const ticker = state.marketAssets[Math.floor(Math.random() * state.marketAssets.length)]?.ticker;
    const intercept: SpywareIntercept = {
      id: uid('spy'),
      targetName: targetNameOrText,
      snippet,
      alphaTicker: ticker,
      dateLabel: getDateLabel(res.state.economy),
    };
    const targets = ch.spywareTargets ?? [];
    return {
      ok: true,
      state: {
        ...res.state,
        chaos: {
          ...getChaos(res.state),
          spywareTargets: targets.includes(targetNameOrText) ? targets : [...targets, targetNameOrText],
          spywareIntercepts: [intercept, ...(ch.spywareIntercepts ?? [])].slice(0, 12),
        },
      },
      message: `Spyware planted on ${targetNameOrText}'s phone — intercept captured!`,
    };
  }

  // post_whale_chat
  const seed = ch.billionaireChatLog && ch.billionaireChatLog.length > 0 ? ch.billionaireChatLog : BILLIONAIRE_GC_SEED;
  const userPost = {
    id: uid('gc'),
    sender: `${state.character.firstName} ${state.character.lastName}`,
    handle: 'Apex Whale Member',
    text: targetNameOrText.trim() || 'Just wired $10M to offshore custody. Stay liquid.',
    timeLabel: getDateLabel(state.economy),
  };
  const replyPool = [
    'Respect. Just shorted two biotech startups off your call.',
    'Watch the Cayman compliance sweep next quarter, friend.',
    'Lol imagine paying full capital gains tax in 2026.',
  ];
  const npcReply = {
    id: uid('gc'),
    sender: 'Viktor Vance',
    handle: '$8.4B · Sovereign Desk',
    text: replyPool[Math.floor(Math.random() * replyPool.length)],
    timeLabel: 'Just now',
  };
  return {
    ok: true,
    state: {
      ...state,
      chaos: { ...ch, billionaireChatLog: [userPost, npcReply, ...seed].slice(0, 18) },
    },
    message: 'Sent to Apex Whales Group Chat!',
  };
}

// 15. Kidnapping & Ransom Rescue Ops
export function ransomCrisisOp(
  state: GameState,
  action: 'start' | 'pay_ransom' | 'hire_mercs' | 'bluff' | 'clear',
  accountId?: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const ch = getChaos(state);
  const acc = accountId || state.accounts[0]?.id || '';

  if (action === 'clear') {
    return { ok: true, state: { ...state, chaos: { ...ch, activeRansom: null } } };
  }

  if (action === 'start') {
    const scenario = RANSOM_SCENARIOS[Math.floor(Math.random() * RANSOM_SCENARIOS.length)];
    const familyTarget = state.relationships.find((r) => r.alive && r.role !== 'Pet')?.name || 'Dynasty Cousin Julian';
    const crisis: ActiveRansomCrisis = {
      victimName: familyTarget,
      ransomDemand: scenario.baseDemand,
      stage: 1,
      tacticalEdge: 45,
      log: [`URGENT: ${familyTarget} abducted (${scenario.title})! Syndicate demands ${formatMoney(scenario.baseDemand)}.`],
    };
    return {
      ok: true,
      state: { ...state, chaos: { ...ch, activeRansom: crisis } },
      message: `RANSOM ALERT: ${familyTarget} abducted!`,
    };
  }

  const rc = ch.activeRansom;
  if (!rc || rc.finished) return { ok: false, state, error: 'No active ransom crisis.' };
  const nrc: ActiveRansomCrisis = { ...rc, log: [...rc.log] };
  let next = state;

  if (action === 'pay_ransom') {
    const res = chargePaymentSource(next, nrc.ransomDemand, acc, 'Social', `Wired ransom for ${nrc.victimName}`);
    if (!res.ok) return { ok: false, state, error: res.error };
    next = res.state;
    nrc.finished = true;
    nrc.rescued = true;
    nrc.log.push(`Ransom wired (${formatMoney(nrc.ransomDemand)}) — ${nrc.victimName} released unharmed!`);
    return {
      ok: true,
      state: { ...next, chaos: { ...getChaos(next), activeRansom: nrc } },
      message: `${nrc.victimName} released safely!`,
    };
  }

  if (action === 'hire_mercs') {
    const res = chargePaymentSource(next, 65000, acc, 'Social', 'Dispatched Tier-1 Private Extraction Squad');
    if (!res.ok) return { ok: false, state, error: res.error };
    next = res.state;
    nrc.tacticalEdge = clamp(nrc.tacticalEdge + 32, 0, 100);
    nrc.log.push(`Stage ${nrc.stage}: Mercenary extraction team breached outer compound (+32 Tactical Edge).`);
  } else {
    const lucky = Math.random() < 0.65;
    nrc.tacticalEdge = clamp(nrc.tacticalEdge + (lucky ? 24 : -15), 0, 100);
    nrc.log.push(
      lucky
        ? `Stage ${nrc.stage}: Bluffed syndicate boss with cartel blackmail (+24 Tactical Edge)!`
        : `Stage ${nrc.stage}: Bluff stalled — demand spiked +20%!`
    );
    if (!lucky) nrc.ransomDemand = Math.round(nrc.ransomDemand * 1.2);
  }

  if (nrc.stage < 3) {
    nrc.stage += 1;
    return {
      ok: true,
      state: { ...next, chaos: { ...getChaos(next), activeRansom: nrc } },
      message: nrc.log[nrc.log.length - 1],
    };
  }

  const rescued = nrc.tacticalEdge >= 65;
  nrc.finished = true;
  nrc.rescued = rescued;
  nrc.log.push(rescued ? `EXTRACTION SUCCESS! ${nrc.victimName} rescued & syndicate dismantled (+10% Fame)!` : `Extraction missed window — ${nrc.victimName} traumatized (-18 Happiness).`);

  return {
    ok: rescued,
    state: {
      ...next,
      character: {
        ...next.character,
        fame: clamp((next.character.fame ?? 0) + (rescued ? 10 : 0), 0, 100),
        happiness: clamp(next.character.happiness - (rescued ? -8 : 18), 0, 100),
      },
      chaos: { ...getChaos(next), activeRansom: nrc },
    },
    message: rescued ? `Extracted ${nrc.victimName} cleanly without paying a cent!` : undefined,
    error: !rescued ? 'Rescue raid compromised!' : undefined,
  };
}

export function processShadowOpsMonthlyTick(state: GameState): GameState {
  let next = state;
  const ch = getChaos(next);

  // Doomsday Silos passive lease income
  if ((ch.doomsdayBunkers ?? 0) > 0) {
    next = creditAccount(next, (ch.doomsdayBunkers ?? 0) * 42000, null, 'Property', 'Doomsday Silo berth lease income');
  }

  // AGI Singularity autonomous cashflow & rogue alignment check
  if (ch.agiOnline) {
    next = creditAccount(next, 145000, null, 'Business', 'Autonomous AGI Supercluster yield');
    const align = Math.max(0, (ch.agiAlignment ?? 70) - 4);
    next = { ...next, chaos: { ...getChaos(next), agiAlignment: align } };
    if (align <= 20 && Math.random() < 0.35) {
      next = {
        ...next,
        character: { ...next.character, notoriety: clamp((next.character.notoriety ?? 0) + 12, 0, 100) },
        lifeLog: pushLog(next, 'Life', 'Rogue AGI leaked private trading logs onto darknet (+12% Heat)!', true),
      };
    }
  }

  // Hostile takeover quarterly dividends
  if ((ch.hostileTakeovers ?? []).length > 0) {
    next = creditAccount(next, (ch.hostileTakeovers ?? []).length * 38000, null, 'Investment', '51% Controlled Corp Executive Dividend');
  }

  return next;
}
