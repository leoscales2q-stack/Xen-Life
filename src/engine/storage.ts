import { COUNTRY_SYSTEMS } from '../data/worldData';
import { GameState } from '../types/game';

const STORAGE_KEY_PREFIX = 'meridian_life_save_';
const ACTIVE_SLOT_KEY = 'meridian_life_active_slot';

export interface SaveSlotSummary {
  slotId: string;
  characterName: string;
  age: number;
  lifeStage: string;
  netWorth: number;
  lastSavedAt: number;
  year: number;
}

export function getSaveSlots(): SaveSlotSummary[] {
  const slots: SaveSlotSummary[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_KEY_PREFIX)) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as GameState;
        const cash = parsed.accounts.reduce((s, a) => s + a.balance, 0);
        const inv = parsed.portfolio.reduce((s, h) => {
          const asset = parsed.marketAssets.find((m) => m.id === h.assetId);
          return s + h.quantity * (asset?.price ?? h.avgBuyPrice);
        }, 0);
        const prop = parsed.ownedProperties.reduce((s, p) => s + p.purchasePrice, 0);
        const debt =
          parsed.creditCards.reduce((s, c) => s + c.balance, 0) +
          parsed.loans.reduce((s, l) => s + l.remainingBalance, 0);

        slots.push({
          slotId: parsed.saveSlotId,
          characterName: `${parsed.character.firstName} ${parsed.character.lastName}`,
          age: parsed.character.age,
          lifeStage: parsed.character.lifeStage,
          netWorth: Math.round(cash + inv + prop - debt),
          lastSavedAt: parsed.lastSavedAt || Date.now(),
          year: parsed.economy.year,
        });
      } catch {
        // Ignore corrupted slot
      }
    }
  }
  return slots.sort((a, b) => b.lastSavedAt - a.lastSavedAt);
}

export function saveGame(state: GameState): void {
  const payload: GameState = {
    ...state,
    lastSavedAt: Date.now(),
  };
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${state.saveSlotId}`, JSON.stringify(payload));
    localStorage.setItem(ACTIVE_SLOT_KEY, state.saveSlotId);
  } catch {
    // Handle quota exceeded gracefully by trimming old logs/transactions if needed
    const trimmed: GameState = {
      ...payload,
      transactions: payload.transactions.slice(0, 120),
      lifeLog: payload.lifeLog.slice(0, 150),
    };
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${state.saveSlotId}`, JSON.stringify(trimmed));
  }
}

export function loadGame(slotId: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    const allApps = [
      'bank',
      'trade',
      'shop',
      'messages',
      'social',
      'mail',
      'browser',
      'wallet',
      'notes',
      'calculator',
      'weather',
      'settings',
      'fitpulse',
      'music',
      'rides',
      'news',
      'dating',
      'cyber',
    ] as const;
    const existingApps = parsed.phone?.installedApps ?? [];
    const mergedApps = Array.from(new Set([...existingApps, ...allApps]));
    const countrySys = COUNTRY_SYSTEMS[parsed.character?.country ?? 'uk'] || COUNTRY_SYSTEMS.uk;

    return {
      ...parsed,
      character: {
        ...parsed.character,
        gender: parsed.character.gender ?? 'Male',
        appearance: {
          ...parsed.character.appearance,
          wardrobe: parsed.character.appearance?.wardrobe ?? 'casual',
          facialHair: parsed.character.appearance?.facialHair ?? 'none',
          eyelashes: parsed.character.appearance?.eyelashes ?? (parsed.character.gender === 'Female'),
          lipTint: parsed.character.appearance?.lipTint ?? 'natural',
          accessory: parsed.character.appearance?.accessory ?? 'none',
        },
        licenses: parsed.character.licenses ?? [],
        conditions: parsed.character.conditions ?? [],
        furtherStudiesCompleted: parsed.character.furtherStudiesCompleted ?? [],
        studiesThisYear: parsed.character.studiesThisYear ?? 0,
        studyYear: parsed.character.studyYear ?? parsed.economy.year,
        fame: parsed.character.fame ?? 0,
        notoriety: parsed.character.notoriety ?? 0,
        prisonMonthsLeft: parsed.character.prisonMonthsLeft ?? 0,
        addictions: parsed.character.addictions ?? [],
        dualCitizenship: parsed.character.dualCitizenship ?? [parsed.character.country ?? 'uk'],
        generation: parsed.character.generation ?? 1,
        stress: parsed.character.stress ?? 15,
        burnout: parsed.character.burnout ?? 0,
        karma: parsed.character.karma ?? 50,
        campusClubs: parsed.character.campusClubs ?? [],
      },
      job: parsed.job
        ? {
            ...parsed.job,
            raisesGranted: parsed.job.raisesGranted ?? 0,
            maxRaises: parsed.job.maxRaises ?? (parsed.job.isPartTime ? 1 : 2),
            maxPromotionTier: parsed.job.maxPromotionTier ?? ((parsed.job.promotionLadder?.length ?? 2) + 1),
            baseTitle: parsed.job.baseTitle ?? parsed.job.title,
          }
        : null,
      economy: {
        ...parsed.economy,
        incomeTaxRateEffective: parsed.economy?.incomeTaxRateEffective ?? countrySys.incomeTaxRate,
        salesTaxRate: parsed.economy?.salesTaxRate ?? countrySys.salesTaxRate,
        capitalGainsTaxRate: parsed.economy?.capitalGainsTaxRate ?? countrySys.capitalGainsTaxRate,
        nextElectionYear: parsed.economy?.nextElectionYear ?? 2028,
        rulingPolicy: parsed.economy?.rulingPolicy ?? 'Growth',
      },
      accounts: (parsed.accounts ?? []).map((a) => ({
        ...a,
        autopayBills: a.autopayBills ?? true,
      })),
      ownedProperties: (parsed.ownedProperties ?? []).map((p) => ({
        ...p,
        hasManager: p.hasManager ?? false,
      })),
      ownedVehicles: (parsed.ownedVehicles ?? []).map((v) => ({
        ...v,
        tuningLevel: v.tuningLevel ?? 0,
        racesWon: v.racesWon ?? 0,
        installedMods: v.installedMods ?? [],
      })),
      businesses: (parsed.businesses ?? []).map((b) => ({
        ...b,
        isPublicIPO: b.isPublicIPO ?? false,
        products: b.products ?? [],
        morale: b.morale ?? 76,
        wageTier: b.wageTier ?? 'Competitive',
        branches: b.branches ?? 1,
        campaignMonthsLeft: b.campaignMonthsLeft ?? 0,
        contractsCompleted: b.contractsCompleted ?? 0,
      })),
      phone: {
        ...parsed.phone,
        installedApps: mergedApps,
        followedHandles: parsed.phone?.followedHandles ?? ['@meridianpulse', '@pear_tech', '@mayavance', '@leocast'],
        noteItems: parsed.phone?.noteItems ?? [],
        bookmarks: parsed.phone?.bookmarks ?? [],
      },
      limitOrders: parsed.limitOrders ?? [],
      optionContracts: parsed.optionContracts ?? [],
      shortPositions: parsed.shortPositions ?? [],
      cryptoStakes: parsed.cryptoStakes ?? [],
      realizedTradeHistory: parsed.realizedTradeHistory ?? [],
      watchlistTickers: parsed.watchlistTickers ?? ['APEX', 'BTCX', 'VUSA'],
      dripEnabled: parsed.dripEnabled ?? false,
      executiveBoard: parsed.executiveBoard ?? null,
      exRelationships: parsed.exRelationships ?? [],
      chaos: parsed.chaos ?? undefined,
      criminalRecord: parsed.criminalRecord ?? {
        offensesCount: 0,
        arrestsCount: 0,
        convictionsCount: 0,
        illegalEarningsTotal: 0,
      },
      pendingCourtCases: parsed.pendingCourtCases ?? [],
      activeLegalCases: parsed.activeLegalCases ?? [],
      activeTrial: parsed.activeTrial ?? null,
      will: parsed.will ?? { spousePct: 50, childrenPct: 50, charityPct: 0 },
      rivals: parsed.rivals ?? [],
      completedChallenges: parsed.completedChallenges ?? [],
      auctionLots: parsed.auctionLots ?? [],
      angelInvestments: parsed.angelInvestments ?? [],
      ownedCrafts: parsed.ownedCrafts ?? [],
      collectiblesVault: parsed.collectiblesVault ?? [],
      racehorses: parsed.racehorses ?? [],
      dynastyHistory: parsed.dynastyHistory ?? [],
      pendingProbate: parsed.pendingProbate ?? null,
      pendingExam: parsed.pendingExam ?? null,
    };
  } catch {
    return null;
  }
}

export function getMostRecentSave(): GameState | null {
  const activeSlot = localStorage.getItem(ACTIVE_SLOT_KEY);
  if (activeSlot) {
    const loaded = loadGame(activeSlot);
    if (loaded) return loaded;
  }
  const slots = getSaveSlots();
  if (slots.length > 0) {
    return loadGame(slots[0].slotId);
  }
  return null;
}

export function deleteSaveSlot(slotId: string): void {
  localStorage.removeItem(`${STORAGE_KEY_PREFIX}${slotId}`);
  if (localStorage.getItem(ACTIVE_SLOT_KEY) === slotId) {
    localStorage.removeItem(ACTIVE_SLOT_KEY);
  }
}

export function exportSaveSlotJson(slotId: string): string | null {
  const loaded = loadGame(slotId);
  if (!loaded) return null;
  return JSON.stringify(loaded, null, 2);
}

export function importSaveSlotJson(rawJson: string): { ok: boolean; slotId?: string; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<GameState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.character ||
      typeof parsed.character.firstName !== 'string' ||
      !Array.isArray(parsed.accounts) ||
      !parsed.economy ||
      typeof parsed.economy.year !== 'number'
    ) {
      return { ok: false, error: 'Invalid Meridian Life save file format.' };
    }

    const baseSlotId =
      typeof parsed.saveSlotId === 'string' && parsed.saveSlotId.trim().length > 0
        ? parsed.saveSlotId.trim()
        : `imported_${Date.now()}`;
    const slotExists = localStorage.getItem(`${STORAGE_KEY_PREFIX}${baseSlotId}`) !== null;
    const finalSlotId = slotExists ? `${baseSlotId}_${Date.now().toString().slice(-4)}` : baseSlotId;

    const toSave: GameState = {
      ...(parsed as GameState),
      saveSlotId: finalSlotId,
      lastSavedAt: Date.now(),
    };

    localStorage.setItem(`${STORAGE_KEY_PREFIX}${finalSlotId}`, JSON.stringify(toSave));
    const verified = loadGame(finalSlotId);
    if (!verified) {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}${finalSlotId}`);
      return { ok: false, error: 'Failed to hydrate imported save state.' };
    }
    saveGame(verified);
    return { ok: true, slotId: finalSlotId };
  } catch {
    return { ok: false, error: 'Could not parse JSON file.' };
  }
}

