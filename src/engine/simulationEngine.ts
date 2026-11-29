import {
  COURT_CASES_POOL,
  DISEASES_CATALOG,
  FREELANCE_GIGS,
  FURTHER_STUDIES,
  LICENSES_CATALOG,
  SPECIAL_CAREER_DEFS,
  UNDERWORLD_OPS,
  UnderworldOp,
} from '../data/careersAndEventsData';
import {
  AUCTION_LOTS_POOL,
  END_OF_LIFE_RIBBONS,
  LEGAL_CASES_BANK,
} from '../data/expansionData';
import {
  buildAnnualSchoolExam,
  buildLicenseExam,
  buildMajorMilestoneExam,
  EDUCATION_TIER_MAP,
} from '../data/examsData';
import {
  ACHIEVEMENTS,
  BANKS,
  BUSINESS_TEMPLATES,
  COUNTRY_SYSTEMS,
  CREDIT_CARDS,
  EDUCATION_OPTIONS,
  EDUCATION_RANK,
  ELECTRICITY_PLANS,
  INITIAL_MARKET_ASSETS,
  INTERNET_PLANS,
  JOB_LISTINGS,
  MOBILE_PLANS,
  PETS_CATALOG,
  PROPERTIES_CATALOG,
  SHOP_ITEMS,
  SMARTPHONES,
  VEHICLES_CATALOG,
} from '../data/worldData';
import { generateNpcSocialPosts } from './socialPhoneEngine';
import {
  getAdvancedInvestmentsTotal,
  processDailyLimitOrders,
  processMonthlyInvestingTick,
} from './investingEngine';
import {
  buildExpandedRandomEvent,
  initExecutiveBoard,
} from './businessMogulEngine';
import { getChaos, processChaosMonthlyTick } from './chaosEngine';
import {
  ActiveHealthCondition,
  ActiveJob,
  ActiveLifeEvent,
  ActiveLoan,
  BankAccount,
  BankAccountType,
  CharacterAppearance,
  CharacterSkills,
  CountryId,
  CourtCase,
  CreditCardProduct,
  CreditScoreProfile,
  EconomyState,
  EducationLevel,
  ElectricityPlan,
  FamilyWealth,
  GameState,
  Gender,
  InternetPlan,
  JobListing,
  LicenseId,
  LifeEventChoice,
  LifeStage,
  LoanType,
  MobilePlan,
  NotificationCategory,
  NotificationSeverity,
  OwnedBusiness,
  OwnedCreditCard,
  OwnedProperty,
  OwnedVehicle,
  PendingBill,
  PetCatalogItem,
  PhoneAppId,
  PhoneNotification,
  PropertyCatalogItem,
  RelationshipPerson,
  ShopItem,
  SmartphoneCatalogItem,
  SpecialCareerId,
  SpecialCareerState,
  TransactionRecord,
  VehicleCatalogItem,
} from '../types/game';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatMoney(amount: number, decimals = 0): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function getDateLabel(eco: EconomyState): string {
  return `${MONTHS[(eco.month - 1) % 12]} ${eco.dayOfMonth}, ${eco.year}`;
}

export function getLifeStage(age: number): LifeStage {
  if (age < 2) return 'Baby';
  if (age < 5) return 'Toddler';
  if (age < 13) return 'Child';
  if (age < 18) return 'Teenager';
  if (age < 30) return 'Young Adult';
  if (age < 50) return 'Adult';
  if (age < 65) return 'Middle-Aged';
  return 'Elderly';
}

// ---------- Derived Financial Selectors ----------

export function getLiquidCash(state: GameState): number {
  return state.accounts
    .filter((a) => a.type === 'current' || a.type === 'business' || a.type === 'joint')
    .reduce((sum, a) => sum + a.balance, 0);
}

export function getTotalBankBalances(state: GameState): number {
  return state.accounts.reduce((sum, a) => sum + a.balance, 0);
}

export function getInvestmentsValue(state: GameState): number {
  const spot = state.portfolio.reduce((sum, h) => {
    const asset = state.marketAssets.find((m) => m.id === h.assetId);
    return sum + h.quantity * (asset?.price ?? h.avgBuyPrice);
  }, 0);
  return spot + getAdvancedInvestmentsTotal(state);
}

export function getPropertiesValue(state: GameState): number {
  return state.ownedProperties.reduce((sum, p) => {
    const renoBonus = 1 + p.renovationLevel * 0.1;
    const condFactor = 0.75 + (p.condition / 100) * 0.25;
    return sum + p.purchasePrice * state.economy.housingIndex * renoBonus * condFactor;
  }, 0);
}

export function getVehiclesValue(state: GameState): number {
  return state.ownedVehicles.reduce((sum, v) => {
    const ageDep = Math.max(0.25, 1 - v.mileage / 180000);
    return sum + v.price * ageDep * (v.condition / 100);
  }, 0);
}

export function getBusinessesValue(state: GameState): number {
  return state.businesses.reduce((sum, b) => sum + b.valuation, 0);
}

export function getTotalAssets(state: GameState): number {
  const itemVal = state.inventory.reduce((s, i) => s + i.price * 0.55, 0);
  const phoneVal = state.phone.ownedPhone
    ? state.phone.ownedPhone.price * (state.phone.condition / 100) * 0.65
    : 0;
  const craftVal = (state.ownedCrafts ?? []).reduce((s, c) => s + c.price * 0.78, 0);
  const vaultVal = (state.collectiblesVault ?? []).reduce((s, c) => s + c.currentValue, 0);
  const horseVal = (state.racehorses ?? []).reduce((s, h) => s + h.value, 0);
  const offshoreVal = state.offshoreAccount?.balance ?? 0;
  const angelVal = (state.angelInvestments ?? [])
    .filter((a) => a.status === 'Active')
    .reduce((s, a) => s + a.investedAmount, 0);
  return (
    getTotalBankBalances(state) +
    getInvestmentsValue(state) +
    getPropertiesValue(state) +
    getVehiclesValue(state) +
    getBusinessesValue(state) +
    itemVal +
    phoneVal +
    craftVal +
    vaultVal +
    horseVal +
    offshoreVal +
    angelVal
  );
}

export function getTotalDebt(state: GameState): number {
  const cardDebt = state.creditCards.reduce((s, c) => s + c.balance, 0);
  const loanDebt = state.loans.reduce((s, l) => s + l.remainingBalance, 0);
  const billDebt = state.pendingBills.reduce((s, b) => s + b.amount, 0);
  return cardDebt + loanDebt + billDebt;
}

export function getNetWorth(state: GameState): number {
  return getTotalAssets(state) - getTotalDebt(state);
}

export function getMonthlyIncomeEstimate(state: GameState): number {
  const grossJob = state.job ? state.job.annualSalary / 12 : 0;
  const netJob = grossJob * (1 - state.economy.incomeTaxRateEffective);
  const rental = state.ownedProperties
    .filter((p) => p.isRentedOut)
    .reduce((s, p) => s + p.tenantRentMonthly, 0);
  const biz = state.businesses.reduce((s, b) => s + Math.max(0, b.lastMonthProfit), 0);
  const div = state.portfolio.reduce((s, h) => {
    const asset = state.marketAssets.find((m) => m.id === h.assetId);
    if (!asset) return s;
    return s + (h.quantity * asset.price * (asset.dividendYieldPct / 100)) / 12;
  }, 0);
  const pension = state.character.isRetired ? 1650 : 0;
  return netJob + rental + biz + div + pension;
}

export function getMonthlyExpenseEstimate(state: GameState): number {
  const rent = state.rentedProperty && state.ownedProperties.length === 0 ? state.rentMonthly : 0;
  const propMaint = state.ownedProperties.reduce((s, p) => s + p.monthlyMaintenance, 0);
  const vehCost = state.ownedVehicles.reduce(
    (s, v) => s + v.monthlyFuelCost + v.monthlyInsurance + v.monthlyMaintenance,
    0
  );
  const loans = state.loans.reduce((s, l) => s + l.monthlyPayment, 0);
  const cardsMin = state.creditCards.reduce(
    (s, c) => s + (c.balance > 0 ? Math.max(25, c.balance * 0.03) : 0),
    0
  );
  const internet = state.utilities.internetPlan?.monthlyCost ?? 0;
  const mobile = state.utilities.mobilePlan?.monthlyCost ?? 0;
  const elecEst = state.utilities.electricityPlan.standingCharge + 45;
  const water = state.utilities.waterMonthlyBase;
  const subs =
    (state.utilities.subscriptions.streaming ? 16 : 0) +
    (state.utilities.subscriptions.musicPlus ? 11 : 0) +
    (state.utilities.subscriptions.gym ? 42 : 0) +
    (state.utilities.subscriptions.cloudStorage ? 5 : 0) +
    (state.utilities.subscriptions.healthInsurance ? 145 : 0) +
    (state.utilities.subscriptions.homeInsurance ? 68 : 0);
  const petsUpkeep = state.relationships
    .filter((r) => r.role === 'Pet' && r.alive)
    .reduce((s, p) => s + (p.monthlyUpkeep ?? 40), 0);
  const livingFood = state.character.age >= 18 ? 340 * (1 + state.economy.inflationRate) : 0;
  return rent + propMaint + vehCost + loans + cardsMin + internet + mobile + elecEst + water + subs + petsUpkeep + livingFood;
}

export function hasPhoneInternetAccess(state: GameState): {
  online: boolean;
  via: 'WiFi' | '5G Data' | 'Offline';
  speedMbps: number;
  reason?: string;
} {
  if (!state.phone.ownedPhone) {
    return { online: false, via: 'Offline', speedMbps: 0, reason: 'No smartphone owned' };
  }
  if (state.phone.batteryLevel <= 0) {
    return { online: false, via: 'Offline', speedMbps: 0, reason: 'Battery depleted' };
  }
  const hasWifi =
    state.phone.wifiConnected &&
    state.utilities.internetPlan !== null &&
    !state.utilities.internetDisconnected &&
    !state.utilities.electricityDisconnected;
  if (hasWifi && state.utilities.internetPlan) {
    return {
      online: true,
      via: 'WiFi',
      speedMbps: state.utilities.internetPlan.speedMbps,
    };
  }
  const mob = state.utilities.mobilePlan;
  const cap = mob ? (mob.dataCapGB === null ? Infinity : mob.dataCapGB + state.utilities.mobileExtraDataGB) : 0;
  const hasMobile =
    state.phone.mobileDataEnabled &&
    mob !== null &&
    !state.utilities.mobileDisconnected &&
    state.utilities.mobileDataUsedGB < cap;
  if (hasMobile && mob) {
    return {
      online: true,
      via: '5G Data',
      speedMbps: mob.coverageQuality * 18,
    };
  }
  let reason = 'No active WiFi or mobile data plan';
  if (state.utilities.electricityDisconnected && state.utilities.internetPlan) {
    reason = 'Home WiFi offline due to electricity disconnection & no mobile data';
  } else if (state.utilities.internetDisconnected) {
    reason = 'Home internet suspended for unpaid bills';
  } else if (state.utilities.mobileDisconnected) {
    reason = 'Mobile SIM suspended for unpaid bills';
  } else if (mob && mob.dataCapGB !== null && state.utilities.mobileDataUsedGB >= cap) {
    reason = 'Monthly mobile data limit reached — buy a data top-up';
  }
  return { online: false, via: 'Offline', speedMbps: 0, reason };
}

// ---------- Credit Score Calculation ----------

export function recalculateCreditScore(state: GameState): CreditScoreProfile {
  const prev = state.creditProfile.score;
  const totalLimit = state.creditCards.reduce((s, c) => s + c.limit, 0);
  const totalCardBal = state.creditCards.reduce((s, c) => s + c.balance, 0);
  const utilizationPct = totalLimit > 0 ? Math.min(100, (totalCardBal / totalLimit) * 100) : 0;
  const totalLoanDebt = state.loans.reduce((s, l) => s + l.remainingBalance, 0);
  const totalDebt = totalCardBal + totalLoanDebt;

  const missedCount =
    state.creditProfile.missedPaymentsCount +
    state.creditCards.reduce((s, c) => s + c.missedPayments, 0) +
    state.loans.reduce((s, l) => s + l.missedPayments, 0);

  let score = 630;
  // Payment history impact
  score += Math.min(95, state.creditProfile.paymentHistoryScore * 0.95);
  score -= missedCount * 38;
  score -= state.creditProfile.defaultsCount * 110;

  // Utilization impact
  if (totalLimit > 0) {
    if (utilizationPct <= 10) score += 55;
    else if (utilizationPct <= 30) score += 32;
    else if (utilizationPct <= 50) score += 5;
    else if (utilizationPct <= 75) score -= 35;
    else score -= 75;
  }

  // History length
  score += Math.min(45, state.creditProfile.historyMonths * 0.7);

  // Account mix
  const mix =
    (state.accounts.length > 0 ? 1 : 0) +
    (state.creditCards.length > 0 ? 1 : 0) +
    (state.loans.length > 0 ? 1 : 0);
  score += mix * 10;

  // Debt-to-income stress
  const annualInc = Math.max(12000, getMonthlyIncomeEstimate(state) * 12);
  if (totalLoanDebt > annualInc * 4 && !state.loans.some((l) => l.type === 'Mortgage')) {
    score -= 40;
  }

  const finalScore = Math.round(clamp(score, 300, 850));
  return {
    ...state.creditProfile,
    score: finalScore,
    utilizationPct: Math.round(utilizationPct * 10) / 10,
    totalDebt: Math.round(totalDebt),
    lastChange: finalScore - prev,
  };
}

// ---------- Logging & Notifications Helpers ----------

export function pushLog(
  state: GameState,
  category: GameState['lifeLog'][0]['category'],
  text: string,
  isMajor = false
): GameState['lifeLog'] {
  const entry = {
    id: uid('log'),
    day: state.economy.totalDays,
    age: state.character.age,
    dateLabel: getDateLabel(state.economy),
    category,
    text,
    isMajor: isMajor || category === 'Achievement',
  };
  return [entry, ...state.lifeLog].slice(0, 400);
}

export function getNotificationCategory(n: PhoneNotification): NotificationCategory {
  if (n.category) return n.category;
  if (n.app === 'fitpulse') return 'Health';
  if (n.app === 'bank' || n.app === 'wallet' || n.app === 'mail' || n.app === 'trade') return 'Finance';
  if (n.app === 'social' || n.app === 'messages') return 'Social';
  return 'System';
}

export function pushNotification(
  state: GameState,
  app: PhoneAppId,
  title: string,
  body: string,
  opts?: {
    category?: NotificationCategory;
    severity?: NotificationSeverity;
    conditionId?: string;
  }
): PhoneNotification[] {
  const inferredCategory: NotificationCategory =
    opts?.category ??
    (app === 'fitpulse'
      ? 'Health'
      : app === 'bank' || app === 'wallet' || app === 'mail' || app === 'trade'
      ? 'Finance'
      : app === 'social' || app === 'messages'
      ? 'Social'
      : 'System');
  const note: PhoneNotification = {
    id: uid('notif'),
    title,
    body,
    app,
    category: inferredCategory,
    severity: opts?.severity ?? (inferredCategory === 'Health' ? 'warning' : 'info'),
    conditionId: opts?.conditionId,
    timeLabel: getDateLabel(state.economy),
    day: state.economy.totalDays,
    read: false,
  };
  return [note, ...state.phone.notifications].slice(0, 50);
}

export function markNotificationRead(state: GameState, notificationId: string): GameState {
  return {
    ...state,
    phone: {
      ...state.phone,
      notifications: state.phone.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    },
  };
}

export function dismissNotification(state: GameState, notificationId: string): GameState {
  return {
    ...state,
    phone: {
      ...state.phone,
      notifications: state.phone.notifications.filter((n) => n.id !== notificationId),
    },
  };
}

export function markAllNotificationsRead(
  state: GameState,
  category?: NotificationCategory | 'All'
): GameState {
  return {
    ...state,
    phone: {
      ...state.phone,
      notifications: state.phone.notifications.map((n) =>
        !category || category === 'All' || getNotificationCategory(n) === category
          ? { ...n, read: true }
          : n
      ),
    },
  };
}

export function clearNotifications(
  state: GameState,
  category?: NotificationCategory | 'All',
  onlyRead = false
): GameState {
  return {
    ...state,
    phone: {
      ...state.phone,
      notifications: state.phone.notifications.filter((n) => {
        const matchesCat = !category || category === 'All' || getNotificationCategory(n) === category;
        if (!matchesCat) return true;
        return onlyRead ? !n.read : false;
      }),
    },
  };
}

function pushTransaction(
  state: GameState,
  accountId: string,
  category: TransactionRecord['category'],
  description: string,
  amount: number,
  balanceAfter: number
): TransactionRecord[] {
  const tx: TransactionRecord = {
    id: uid('tx'),
    day: state.economy.totalDays,
    dateLabel: getDateLabel(state.economy),
    category,
    description,
    amount: Math.round(amount * 100) / 100,
    accountId,
    balanceAfter: Math.round(balanceAfter * 100) / 100,
  };
  return [tx, ...state.transactions].slice(0, 250);
}

export function checkAchievements(state: GameState): GameState {
  const unlocked = new Set(state.unlockedAchievements);
  const newlyUnlocked: string[] = [];

  const grant = (id: string) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (state.accounts.length > 0) grant('first_bank');
  if (state.phone.ownedPhone) grant('first_phone');
  if (state.job) grant('first_job');
  if (state.creditCards.length > 0) grant('first_card');
  if (state.creditProfile.score >= 780) grant('excellent_credit');
  if (state.portfolio.length > 0) grant('first_invest');
  if (state.ownedVehicles.length > 0) grant('first_car');
  if (state.ownedProperties.length > 0) grant('first_house');
  if (state.businesses.length > 0) grant('first_biz');
  if (state.phone.socialPosts.some((p) => p.viralTier === 'Viral')) grant('viral_post');
  const nw = getNetWorth(state);
  if (nw >= 1_000_000) grant('millionaire');
  if (nw >= 1_000_000_000) grant('billionaire');
  if (state.character.isRetired) grant('retired');

  if (newlyUnlocked.length === 0) return state;

  let next = { ...state, unlockedAchievements: Array.from(unlocked) };
  for (const id of newlyUnlocked) {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) {
      next = {
        ...next,
        lifeLog: pushLog(next, 'Achievement', `Milestone Unlocked: ${def.title} — ${def.description}`),
      };
    }
  }
  return next;
}

// ---------- Character Creation ----------

export interface CreateCharacterInput {
  firstName: string;
  lastName: string;
  gender?: Gender;
  startingAge: 0 | 14 | 18;
  familyWealth: FamilyWealth;
  country?: CountryId;
  appearance: CharacterAppearance;
  traits: string[];
  birthMonth: number;
  birthDay: number;
}

export function createNewGame(input: CreateCharacterInput): GameState {
  const slotId = uid('slot');
  const countryId: CountryId = input.country ?? 'uk';
  const wealthCashMap: Record<FamilyWealth, number> = {
    Struggling: input.startingAge === 18 ? 420 : input.startingAge === 14 ? 95 : 0,
    'Working Class': input.startingAge === 18 ? 1450 : input.startingAge === 14 ? 260 : 50,
    'Middle Class': input.startingAge === 18 ? 4200 : input.startingAge === 14 ? 650 : 250,
    Affluent: input.startingAge === 18 ? 18500 : input.startingAge === 14 ? 2400 : 1200,
  };

  const startingCash = wealthCashMap[input.familyWealth];
  const education: EducationLevel =
    input.startingAge >= 18 ? 'High School' : input.startingAge >= 14 ? 'Secondary School' : 'None';

  const primaryBank = input.familyWealth === 'Affluent' ? BANKS[2] : BANKS[0];
  const starterCountry = COUNTRY_SYSTEMS[countryId] || COUNTRY_SYSTEMS.uk;
  const starterAccount: BankAccount = {
    id: uid('acc'),
    bankId: primaryBank.id,
    bankName: primaryBank.name,
    type: 'current',
    label: input.startingAge < 16 ? 'Youth Allowance Wallet' : 'Everyday Current',
    balance: startingCash,
    apy: 0.005,
    monthlyFee: input.startingAge < 18 ? 0 : primaryBank.monthlyCurrentFee,
    openedDay: 1,
    autopayBills: true,
    isPrimary: true,
  };

  const starterPhone: SmartphoneCatalogItem | null =
    input.startingAge >= 14
      ? input.familyWealth === 'Affluent'
        ? SMARTPHONES[2]
        : SMARTPHONES[0]
      : null;

  const starterRent = input.startingAge >= 18 ? PROPERTIES_CATALOG[0] : null;
  const starterInternet = input.startingAge >= 18 ? INTERNET_PLANS[0] : null;
  const starterMobile = input.startingAge >= 14 ? MOBILE_PLANS[0] : null;

  const parentOccupations: Record<FamilyWealth, [string, string]> = {
    Struggling: ['Warehouse Picker', 'Part-Time Cleaner'],
    'Working Class': ['Delivery Driver', 'Clinic Receptionist'],
    'Middle Class': ['Regional Accountant', 'High School Teacher'],
    Affluent: ['Corporate Director', 'Architectural Partner'],
  };

  const [momJob, dadJob] = parentOccupations[input.familyWealth];

  const siblingFirsts = ['Sam', 'Hannah', 'Leo', 'Sophie', 'Owen', 'Mia', 'Noah', 'Clara'];
  const siblingJobs = ['Barista', 'Marketing Coordinator', 'Electrician', 'University Student', 'Nurse', 'Software Tester'];
  const siblingCount = Math.random() < 0.4 ? 2 : 1;
  const generatedSiblings: RelationshipPerson[] = Array.from({ length: siblingCount }).map((_, idx) => {
    const delta = idx === 0 ? Math.floor(Math.random() * 5) + 1 : -(Math.floor(Math.random() * 4) + 1);
    const sibAge = Math.max(0, input.startingAge + delta);
    const sibName = siblingFirsts[(idx * 3 + Math.floor(Math.random() * 3)) % siblingFirsts.length];
    return {
      id: uid('rel'),
      name: `${sibName} ${input.lastName}`,
      role: 'Sibling',
      age: sibAge,
      affection: 68 + Math.floor(Math.random() * 18),
      wealthTier: input.familyWealth,
      occupation:
        sibAge < 5
          ? 'Toddler'
          : sibAge < 18
          ? 'Student'
          : siblingJobs[Math.floor(Math.random() * siblingJobs.length)],
      alive: true,
    };
  });

  const generatedGrandparents: RelationshipPerson[] =
    input.startingAge <= 25
      ? [
          {
            id: uid('rel'),
            name: `Evelyn ${input.lastName}`,
            role: 'Grandparent',
            age: input.startingAge + 56,
            affection: 80,
            wealthTier: input.familyWealth,
            occupation: 'Retired',
            alive: true,
          },
        ]
      : [];

  const starterPetDef =
    input.startingAge <= 14 && Math.random() < 0.55
      ? PETS_CATALOG[Math.floor(Math.random() * 3)]
      : null;

  const starterPet: RelationshipPerson[] = starterPetDef
    ? [
        {
          id: uid('rel'),
          name: starterPetDef.species === 'Dog' ? 'Biscuit' : 'Mochi',
          role: 'Pet',
          age: 2,
          affection: 86,
          wealthTier: input.familyWealth,
          occupation: starterPetDef.breed,
          alive: true,
          species: starterPetDef.species,
          petBreed: starterPetDef.breed,
          monthlyUpkeep: starterPetDef.monthlyUpkeep,
          petHealth: 95,
          maxAge: starterPetDef.maxAge,
        },
      ]
    : [];

  const relationships: RelationshipPerson[] = [
    {
      id: uid('rel'),
      name: `Elena ${input.lastName}`,
      role: 'Mother',
      age: input.startingAge + 28,
      affection: 82,
      wealthTier: input.familyWealth,
      occupation: momJob,
      alive: true,
    },
    {
      id: uid('rel'),
      name: `Marcus ${input.lastName}`,
      role: 'Father',
      age: input.startingAge + 30,
      affection: 78,
      wealthTier: input.familyWealth,
      occupation: dadJob,
      alive: true,
    },
    ...generatedSiblings,
    ...generatedGrandparents,
    ...starterPet,
    {
      id: uid('rel'),
      name: `Jordan Patel`,
      role: 'Friend',
      age: input.startingAge,
      affection: 74,
      wealthTier: 'Middle Class',
      occupation: input.startingAge >= 18 ? 'Junior Technician' : input.startingAge >= 5 ? 'Student' : 'Playmate',
      alive: true,
    },
  ];

  const baseSkills: CharacterSkills = {
    finance: input.traits.includes('Analytical') ? 22 : 12,
    tech: input.traits.includes('Tech-Savvy') ? 24 : 14,
    communication: input.traits.includes('Charismatic') ? 24 : 15,
    management: input.traits.includes('Ambitious') ? 20 : 10,
    fitness: input.traits.includes('Athletic') ? 26 : 16,
    creativity: input.traits.includes('Creative') ? 24 : 14,
  };

  const economy: EconomyState = {
    year: 2026,
    month: input.birthMonth,
    dayOfMonth: 1,
    totalDays: 1,
    inflationRate: 0.026,
    baseInterestRate: 0.0425,
    unemploymentRate: 0.041,
    cycle: 'Expansion',
    housingIndex: 1.0,
    incomeTaxRateEffective: starterCountry.incomeTaxRate,
    salesTaxRate: starterCountry.salesTaxRate,
    capitalGainsTaxRate: starterCountry.capitalGainsTaxRate,
    totalTaxesPaidLifetime: 0,
    marketNewsHeadline: 'Meridian Reserve holds rates steady amid steady consumer expansion.',
    nextElectionYear: 2028,
    rulingPolicy: 'Growth',
  };

  let state: GameState = {
    saveSlotId: slotId,
    createdAt: Date.now(),
    lastSavedAt: Date.now(),
    character: {
      firstName: input.firstName.trim() || 'Alex',
      lastName: input.lastName.trim() || 'Mercer',
      gender: input.gender ?? 'Male',
      birthMonth: input.birthMonth,
      birthDay: input.birthDay,
      age: input.startingAge,
      lifeStage: getLifeStage(input.startingAge),
      familyWealth: input.familyWealth,
      appearance: {
        ...input.appearance,
        wardrobe: input.appearance.wardrobe ?? 'casual',
      },
      traits: input.traits,
      health: 92,
      happiness: 84,
      intelligence: input.traits.includes('Analytical') ? 76 : 62,
      looks: 68,
      energy: 100,
      education,
      enrolledDegree: null,
      educationMonthsLeft: 0,
      pendingGraduationLevel: null,
      enrolledStudyId: null,
      enrolledStudyMonthsLeft: 0,
      country: countryId,
      grades: input.traits.includes('Analytical') ? 85 : 76,
      studiesThisYear: 0,
      studyYear: 2026,
      licenses: [],
      conditions: [],
      furtherStudiesCompleted: [],
      fame: 0,
      notoriety: 0,
      prisonMonthsLeft: 0,
      addictions: [],
      dualCitizenship: [countryId],
      generation: 1,
      skills: baseSkills,
      isRetired: false,
      isAlive: true,
    },
    economy,
    accounts: [starterAccount],
    creditCards: [],
    loans: [],
    creditProfile: {
      score: input.startingAge >= 18 ? 645 : 600,
      paymentHistoryScore: 70,
      utilizationPct: 0,
      totalDebt: 0,
      historyMonths: input.startingAge >= 18 ? 6 : 0,
      missedPaymentsCount: 0,
      defaultsCount: 0,
      lastChange: 0,
    },
    transactions: [
      {
        id: uid('tx'),
        day: 1,
        dateLabel: getDateLabel(economy),
        category: 'Banking',
        description: 'Starting funds deposited',
        amount: startingCash,
        accountId: starterAccount.id,
        balanceAfter: startingCash,
      },
    ],
    utilities: {
      electricityPlan: ELECTRICITY_PLANS[1],
      prepaidKwhBalance: 120,
      electricityUnpaidAmount: 0,
      electricityOverdueMonths: 0,
      electricityDisconnected: false,
      internetPlan: starterInternet,
      internetUnpaidAmount: 0,
      internetOverdueMonths: 0,
      internetDisconnected: false,
      mobilePlan: starterMobile,
      mobileDataUsedGB: 0.4,
      mobileExtraDataGB: 0,
      mobileUnpaidAmount: 0,
      mobileOverdueMonths: 0,
      mobileDisconnected: false,
      waterMonthlyBase: 32,
      waterUnpaidAmount: 0,
      waterDisconnected: false,
      subscriptions: {
        streaming: input.startingAge >= 18,
        musicPlus: false,
        gym: false,
        cloudStorage: false,
        healthInsurance: input.familyWealth === 'Affluent',
        homeInsurance: false,
      },
    },
    pendingBills: [],
    phone: {
      ownedPhone: starterPhone,
      batteryLevel: 94,
      batteryHealth: 100,
      storageUsedGB: starterPhone ? 11.4 : 0,
      condition: 100,
      screenCracked: false,
      darkMode: starterPhone?.os === 'PrestigeOS' || starterPhone?.os === 'NovaOS',
      wallpaperId: 'aurora',
      passcode: null,
      isLocked: false,
      isFolded: false,
      wifiConnected: true,
      mobileDataEnabled: true,
      osUpdateAvailable: false,
      installedApps: [
        'bank',
        'trade',
        'shop',
        'messages',
        'social',
        'mail',
        'browser',
        'settings',
        'wallet',
        'notes',
        'calculator',
        'weather',
        'fitpulse',
        'music',
        'rides',
        'news',
        'dating',
        'cyber',
      ],
      notifications: starterPhone
        ? [
            {
              id: uid('notif'),
              title: `${primaryBank.name}`,
              body: `Welcome! Your account balance is ${formatMoney(startingCash)}.`,
              app: 'bank',
              timeLabel: getDateLabel(economy),
              day: 1,
              read: false,
            },
          ]
        : [],
      messages: [
        {
          id: uid('msg'),
          senderName: `Elena ${input.lastName}`,
          senderRole: 'Mother',
          text:
            input.startingAge >= 18
              ? `Proud of you stepping out on your own, ${input.firstName}! Keep an eye on your electricity and rent due dates.`
              : `Hope you have a great week ahead, ${input.firstName}! Let us know if you need anything.`,
          timeLabel: getDateLabel(economy),
          read: false,
        },
        {
          id: uid('msg'),
          senderName: 'Jordan Patel',
          senderRole: 'Friend',
          text: 'Hey! Grabbing coffee later if you want to catch up.',
          timeLabel: getDateLabel(economy),
          read: false,
        },
      ],
      emails: [
        {
          id: uid('mail'),
          from: `welcome@${primaryBank.id}.bank`,
          subject: 'Your Account Is Ready',
          body: `Dear ${input.firstName} ${input.lastName}, your ${starterAccount.label} has been activated with ${formatMoney(startingCash)}.`,
          timeLabel: getDateLabel(economy),
          read: false,
          category: 'Bank',
        },
      ],
      socialPosts: [
        {
          id: uid('post'),
          author: 'Meridian Pulse',
          handle: '@meridianpulse',
          roleLabel: 'Finance Wire',
          content: 'Tech and clean energy stocks lead the morning rally as retail investors pile into index ETFs.',
          likes: 1240,
          comments: 94,
          reposts: 112,
          topicTag: 'Markets',
          viralTier: 'Trending',
          commentsList: [
            { id: uid('cmt'), author: 'Marcus Sterling', handle: '@msterling_vc', text: 'Index inflows are carrying the whole quarter.', timeLabel: 'Today' },
          ],
          timeLabel: 'Today',
          isPlayer: false,
        },
        {
          id: uid('post'),
          author: 'Pear Official',
          handle: '@pear_tech',
          roleLabel: 'Verified Brand',
          content: 'Pear 16 Pro Max with PearOS 19.2 is now shipping nationwide. Trade-in offers available.',
          likes: 8420,
          comments: 612,
          reposts: 490,
          topicTag: 'Tech',
          viralTier: 'Viral',
          commentsList: [
            { id: uid('cmt'), author: 'Kira Sato', handle: '@kirasato', text: 'Camera clarity on the new lens is ridiculous.', timeLabel: 'Today' },
          ],
          timeLabel: 'Today',
          isPlayer: false,
        },
        {
          id: uid('post'),
          author: 'Maya Vance',
          handle: '@mayavance',
          roleLabel: 'Tech Founder',
          content: 'Shipping a brand-new warehouse robotics sprint all week. Founders—keep building through the noise!',
          likes: 690,
          comments: 44,
          reposts: 58,
          topicTag: 'Business',
          viralTier: 'Trending',
          commentsList: [
            { id: uid('cmt'), author: 'Devon Brooks', handle: '@devonb', text: 'Execution always separates real operators.', timeLabel: 'Today' },
          ],
          timeLabel: 'Today',
          isPlayer: false,
        },
        {
          id: uid('post'),
          author: 'Leo Castellan',
          handle: '@leocast',
          roleLabel: 'Journalist',
          content: 'Coffee shops downtown are packed early today—feel-good energy across Meridian City this month.',
          likes: 215,
          comments: 19,
          reposts: 14,
          topicTag: 'City',
          commentsList: [
            { id: uid('cmt'), author: 'Chloe Moreau', handle: '@chloebites', text: 'Stop by our bakery window before noon if you want warm brioche!', timeLabel: 'Today' },
          ],
          timeLabel: 'Today',
          isPlayer: false,
        },
      ],
      socialFollowers: input.startingAge >= 18 ? 64 : 18,
      socialHandle: `@${(input.firstName + input.lastName).toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      followedHandles: ['@meridianpulse', '@pear_tech', '@mayavance', '@leocast'],
      notes: ['Build emergency savings (3 months expenses)', 'Keep credit utilization below 25%'],
      orders: [],
    },
    marketAssets: INITIAL_MARKET_ASSETS.map((a) => ({ ...a, history: [...a.history] })),
    portfolio: [],
    rentedProperty: starterRent,
    rentMonthly: starterRent ? starterRent.monthlyRentValue : 0,
    rentOverdueMonths: 0,
    ownedProperties: [],
    ownedVehicles: [],
    inventory: [],
    job: null,
    availableJobs: generateAnnualJobMarket(economy.cycle, economy.year),
    jobMarketYear: economy.year,
    specialCareer: null,
    criminalRecord: {
      offensesCount: 0,
      arrestsCount: 0,
      convictionsCount: 0,
      illegalEarningsTotal: 0,
    },
    pendingCourtCases: generateCourtDocket(3),
    activeLegalCases: [],
    activeTrial: null,
    will: { spousePct: 50, childrenPct: 50, charityPct: 0 },
    rivals: [
      {
        id: uid('riv'),
        name: 'Damon Sterling',
        title: 'Ambitious Peer',
        hostility: 45,
        skillLevel: 58,
        status: 'Active',
      },
    ],
    completedChallenges: [],
    auctionLots: AUCTION_LOTS_POOL.map((lot) => ({ ...lot })),
    businesses: [],
    relationships,
    lifeLog: [
      {
        id: uid('log'),
        day: 1,
        age: input.startingAge,
        dateLabel: getDateLabel(economy),
        category: 'Life',
        text: `${input.firstName} ${input.lastName} began their journey at age ${input.startingAge} (${input.familyWealth} background) with ${formatMoney(startingCash)}.`,
        isMajor: true,
      },
    ],
    activeEvent: null,
    pendingExam: null,
    unlockedAchievements: [],
    historySnapshots: [
      {
        age: input.startingAge,
        year: economy.year,
        netWorth: startingCash,
        cash: startingCash,
        investments: 0,
        propertyValue: 0,
        debt: 0,
        creditScore: input.startingAge >= 18 ? 645 : 600,
      },
    ],
    lifetimeEarnings: startingCash,
    lifetimeSpent: 0,
  };

  state = checkAchievements(state);
  return state;
}

// ---------- Payment Helper ----------

export function chargePaymentSource(
  state: GameState,
  amount: number,
  sourceId: string,
  category: TransactionRecord['category'],
  description: string
): { ok: boolean; state: GameState; error?: string } {
  if (amount <= 0) return { ok: true, state };

  // Check if credit card
  const card = state.creditCards.find((c) => c.id === sourceId);
  if (card) {
    if (card.balance + amount > card.limit) {
      return { ok: false, state, error: `Insufficient available limit on ${card.name}.` };
    }
    const cashback = amount * (card.cashbackPct / 100);
    const updatedCards = state.creditCards.map((c) =>
      c.id === card.id
        ? {
            ...c,
            balance: Math.round((c.balance + amount) * 100) / 100,
            rewardsPoints: Math.round((c.rewardsPoints + cashback) * 100) / 100,
          }
        : c
    );
    let next: GameState = {
      ...state,
      creditCards: updatedCards,
      lifetimeSpent: state.lifetimeSpent + amount,
      transactions: pushTransaction(
        state,
        card.id,
        category,
        `${description} (${card.name})`,
        -amount,
        card.balance + amount
      ),
    };
    next = { ...next, creditProfile: recalculateCreditScore(next) };
    return { ok: true, state: next };
  }

  // Bank Account
  const acc =
    state.accounts.find((a) => a.id === sourceId) ||
    state.accounts.find((a) => a.isPrimary) ||
    state.accounts[0];

  if (!acc) return { ok: false, state, error: 'No bank account found.' };
  if (acc.type === 'fixed_deposit' && acc.lockedUntilDay && state.economy.totalDays < acc.lockedUntilDay) {
    return { ok: false, state, error: 'Fixed Deposit is locked until maturity.' };
  }

  const bankDef = BANKS.find((b) => b.id === acc.bankId);
  const overdraft = acc.type === 'current' ? bankDef?.overdraftLimit ?? 0 : 0;
  if (acc.balance - amount < -overdraft) {
    return { ok: false, state, error: `Insufficient funds in ${acc.bankName} (${acc.label}).` };
  }

  const newBal = Math.round((acc.balance - amount) * 100) / 100;
  const next: GameState = {
    ...state,
    accounts: state.accounts.map((a) => (a.id === acc.id ? { ...a, balance: newBal } : a)),
    lifetimeSpent: state.lifetimeSpent + amount,
    transactions: pushTransaction(state, acc.id, category, description, -amount, newBal),
  };
  return { ok: true, state: next };
}

export function creditAccount(
  state: GameState,
  amount: number,
  targetAccountId: string | null,
  category: TransactionRecord['category'],
  description: string
): GameState {
  const acc =
    (targetAccountId && state.accounts.find((a) => a.id === targetAccountId)) ||
    state.accounts.find((a) => a.isPrimary) ||
    state.accounts[0];
  if (!acc) return state;

  const newBal = Math.round((acc.balance + amount) * 100) / 100;
  return {
    ...state,
    accounts: state.accounts.map((a) => (a.id === acc.id ? { ...a, balance: newBal } : a)),
    lifetimeEarnings: state.lifetimeEarnings + amount,
    transactions: pushTransaction(state, acc.id, category, description, amount, newBal),
  };
}

// ---------- Banking Actions ----------

export function openBankAccount(
  state: GameState,
  bankId: string,
  type: BankAccountType,
  initialDeposit: number,
  fromAccountId: string
): { ok: boolean; state: GameState; error?: string } {
  if (state.character.age < 16) {
    return { ok: false, state, error: 'You must be at least 16 to open independent bank accounts.' };
  }
  const bank = BANKS.find((b) => b.id === bankId);
  if (!bank) return { ok: false, state, error: 'Bank not found.' };

  if (initialDeposit > 0) {
    const res = chargePaymentSource(
      state,
      initialDeposit,
      fromAccountId,
      'Banking',
      `Initial deposit to new ${bank.name} account`
    );
    if (!res.ok) return res;
    state = res.state;
  }

  const apyMap: Record<BankAccountType, number> = {
    current: 0.004,
    basic_savings: bank.baseSavingsApy,
    high_interest_savings: bank.highYieldApy,
    fixed_deposit: bank.fixedDepositApy,
    business: 0.012,
    joint: 0.015,
    retirement: 0.068,
  };

  const labelMap: Record<BankAccountType, string> = {
    current: 'Everyday Current',
    basic_savings: 'Basic Savings',
    high_interest_savings: 'High-Yield Savings',
    fixed_deposit: '12-Month Fixed Deposit',
    business: 'Business Operating',
    joint: 'Joint Household',
    retirement: 'Retirement Wealth Plan',
  };

  const newAcc: BankAccount = {
    id: uid('acc'),
    bankId: bank.id,
    bankName: bank.name,
    type,
    label: labelMap[type],
    balance: initialDeposit,
    apy: apyMap[type],
    monthlyFee: type === 'current' ? bank.monthlyCurrentFee : 0,
    openedDay: state.economy.totalDays,
    lockedUntilDay: type === 'fixed_deposit' ? state.economy.totalDays + 360 : undefined,
    autopayBills: true,
    isPrimary: false,
  };

  let next: GameState = {
    ...state,
    accounts: [...state.accounts, newAcc],
    lifeLog: pushLog(state, 'Finance', `Opened ${labelMap[type]} at ${bank.name} with ${formatMoney(initialDeposit)}.`),
    phone: {
      ...state.phone,
      notifications: pushNotification(state, 'bank', bank.name, `Your new ${labelMap[type]} account is open.`),
    },
  };
  next = checkAchievements(next);
  return { ok: true, state: next };
}

export function transferBetweenAccounts(
  state: GameState,
  fromId: string,
  toId: string,
  amount: number
): { ok: boolean; state: GameState; error?: string } {
  if (fromId === toId) return { ok: false, state, error: 'Choose two different accounts.' };
  if (amount <= 0) return { ok: false, state, error: 'Enter a positive amount.' };
  const fromAcc = state.accounts.find((a) => a.id === fromId);
  const toAcc = state.accounts.find((a) => a.id === toId);
  if (!fromAcc || !toAcc) return { ok: false, state, error: 'Account not found.' };

  const res = chargePaymentSource(state, amount, fromId, 'Banking', `Transfer to ${toAcc.bankName} ${toAcc.label}`);
  if (!res.ok) return res;

  const afterCredit = creditAccount(
    res.state,
    amount,
    toId,
    'Banking',
    `Transfer from ${fromAcc.bankName} ${fromAcc.label}`
  );
  return { ok: true, state: afterCredit };
}

export function setPrimaryAccount(state: GameState, accountId: string): GameState {
  return {
    ...state,
    accounts: state.accounts.map((a) => ({ ...a, isPrimary: a.id === accountId })),
  };
}

export function applyForCreditCard(
  state: GameState,
  product: CreditCardProduct
): { ok: boolean; state: GameState; error?: string } {
  if (state.character.age < 18) {
    return { ok: false, state, error: 'Must be 18 or older to apply for a credit card.' };
  }
  if (state.creditCards.some((c) => c.productId === product.id)) {
    return { ok: false, state, error: 'You already hold this credit card.' };
  }
  if (state.creditProfile.score < product.minCreditScore) {
    return {
      ok: false,
      state,
      error: `Application declined. Requires credit score ${product.minCreditScore}+ (yours: ${state.creditProfile.score}).`,
    };
  }
  const bank = BANKS.find((b) => b.id === product.bankId)!;
  const card: OwnedCreditCard = {
    id: uid('cc'),
    productId: product.id,
    bankId: product.bankId,
    bankName: bank.name,
    name: product.name,
    tier: product.tier,
    limit: product.limit,
    balance: 0,
    apr: product.apr,
    annualFee: product.annualFee,
    cashbackPct: product.cashbackPct,
    rewardsPoints: 0,
    color: product.color,
    missedPayments: 0,
    autopayMin: true,
    openedDay: state.economy.totalDays,
  };

  let next: GameState = {
    ...state,
    creditCards: [...state.creditCards, card],
    lifeLog: pushLog(state, 'Finance', `Approved for ${product.name} (${formatMoney(product.limit)} limit).`),
    phone: {
      ...state.phone,
      notifications: pushNotification(
        state,
        'wallet',
        `${bank.name} Card Approved`,
        `${product.name} active with ${formatMoney(product.limit)} credit limit.`
      ),
    },
  };
  next = { ...next, creditProfile: recalculateCreditScore(next) };
  next = checkAchievements(next);
  return { ok: true, state: next };
}

export function payCreditCard(
  state: GameState,
  cardId: string,
  amount: number,
  fromAccountId: string
): { ok: boolean; state: GameState; error?: string } {
  const card = state.creditCards.find((c) => c.id === cardId);
  if (!card) return { ok: false, state, error: 'Card not found.' };
  const payAmt = Math.min(amount, card.balance);
  if (payAmt <= 0) return { ok: false, state, error: 'Card has zero balance.' };

  const res = chargePaymentSource(state, payAmt, fromAccountId, 'Banking', `Credit card payment — ${card.name}`);
  if (!res.ok) return res;

  let next: GameState = {
    ...res.state,
    creditCards: res.state.creditCards.map((c) =>
      c.id === cardId ? { ...c, balance: Math.max(0, Math.round((c.balance - payAmt) * 100) / 100) } : c
    ),
    creditProfile: {
      ...res.state.creditProfile,
      paymentHistoryScore: Math.min(100, res.state.creditProfile.paymentHistoryScore + 1.5),
    },
  };
  next = { ...next, creditProfile: recalculateCreditScore(next) };
  return { ok: true, state: next };
}

export function applyForLoan(
  state: GameState,
  bankId: string,
  type: LoanType,
  amount: number,
  termMonths: number,
  collateralName?: string
): { ok: boolean; state: GameState; error?: string } {
  if (state.character.age < 18) {
    return { ok: false, state, error: 'You must be 18 or older to apply for loans.' };
  }
  const bank = BANKS.find((b) => b.id === bankId);
  if (!bank) return { ok: false, state, error: 'Bank not found.' };

  const score = state.creditProfile.score;
  const minRequired =
    type === 'Payday' ? 300 : type === 'Secured' ? 450 : type === 'Student' ? 500 : type === 'Car Finance' ? 580 : 620;

  if (score < minRequired) {
    return { ok: false, state, error: `${bank.name} declined ${type} loan. Minimum credit score: ${minRequired}.` };
  }

  const baseRate = state.economy.baseInterestRate;
  const creditSpread = ((850 - score) / 550) * 0.11;
  const typeRateMap: Record<LoanType, number> = {
    Mortgage: baseRate + 0.015 + creditSpread * 0.5,
    Student: baseRate + 0.018,
    'Car Finance': baseRate + 0.032 + creditSpread * 0.7,
    Secured: baseRate + 0.035,
    Business: baseRate + 0.045 + creditSpread * 0.8,
    Personal: baseRate + 0.065 + creditSpread,
    Payday: 0.89,
  };

  const apr = Math.round(typeRateMap[type] * bank.loanRateModifier * 1000) / 1000;
  const r = apr / 12;
  const monthlyPayment =
    r === 0 ? amount / termMonths : (amount * (r * Math.pow(1 + r, termMonths))) / (Math.pow(1 + r, termMonths) - 1);

  const loan: ActiveLoan = {
    id: uid('loan'),
    bankId: bank.id,
    bankName: bank.name,
    type,
    principal: amount,
    remainingBalance: amount,
    apr,
    termMonths,
    monthsRemaining: termMonths,
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    missedPayments: 0,
    collateralName,
  };

  let next = creditAccount(state, amount, null, 'Loan', `${type} loan disbursed by ${bank.name}`);
  next = {
    ...next,
    loans: [...next.loans, loan],
    lifeLog: pushLog(
      next,
      'Finance',
      `Approved for ${formatMoney(amount)} ${type} loan at ${(apr * 100).toFixed(1)}% APR (${formatMoney(monthlyPayment)}/mo).`
    ),
    phone: {
      ...next.phone,
      notifications: pushNotification(
        next,
        'bank',
        'Loan Approved',
        `${formatMoney(amount)} ${type} loan from ${bank.name} deposited.`
      ),
    },
  };
  next = { ...next, creditProfile: recalculateCreditScore(next) };
  return { ok: true, state: next };
}

export function repayLoanExtra(
  state: GameState,
  loanId: string,
  amount: number,
  fromAccountId: string
): { ok: boolean; state: GameState; error?: string } {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, error: 'Loan not found.' };
  const payAmt = Math.min(amount, loan.remainingBalance);
  const res = chargePaymentSource(state, payAmt, fromAccountId, 'Loan', `Extra payment on ${loan.type} loan`);
  if (!res.ok) return res;

  const updatedLoans = res.state.loans
    .map((l) =>
      l.id === loanId ? { ...l, remainingBalance: Math.max(0, l.remainingBalance - payAmt) } : l
    )
    .filter((l) => l.remainingBalance > 0.5);

  let next: GameState = {
    ...res.state,
    loans: updatedLoans,
    lifeLog: pushLog(res.state, 'Finance', `Paid ${formatMoney(payAmt)} toward ${loan.type} loan.`),
  };
  next = { ...next, creditProfile: recalculateCreditScore(next) };
  return { ok: true, state: next };
}

// ---------- Utilities & Bills ----------

export function payPendingBill(
  state: GameState,
  billId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const bill = state.pendingBills.find((b) => b.id === billId);
  if (!bill) return { ok: false, state, error: 'Bill not found.' };
  const res = chargePaymentSource(state, bill.amount, sourceId, 'Bills', `Paid bill: ${bill.title}`);
  if (!res.ok) return res;

  let next = res.state;
  const remaining = next.pendingBills.filter((b) => b.id !== billId);
  const utils = { ...next.utilities };

  if (bill.category === 'Electricity') {
    utils.electricityUnpaidAmount = Math.max(0, utils.electricityUnpaidAmount - bill.amount);
    if (utils.electricityUnpaidAmount <= 1) {
      utils.electricityOverdueMonths = 0;
      utils.electricityDisconnected = false;
    }
  } else if (bill.category === 'Internet') {
    utils.internetUnpaidAmount = Math.max(0, utils.internetUnpaidAmount - bill.amount);
    if (utils.internetUnpaidAmount <= 1) {
      utils.internetOverdueMonths = 0;
      utils.internetDisconnected = false;
    }
  } else if (bill.category === 'Mobile') {
    utils.mobileUnpaidAmount = Math.max(0, utils.mobileUnpaidAmount - bill.amount);
    if (utils.mobileUnpaidAmount <= 1) {
      utils.mobileOverdueMonths = 0;
      utils.mobileDisconnected = false;
    }
  } else if (bill.category === 'Water') {
    utils.waterUnpaidAmount = Math.max(0, utils.waterUnpaidAmount - bill.amount);
    if (utils.waterUnpaidAmount <= 1) utils.waterDisconnected = false;
  } else if (bill.category === 'Rent') {
    next.rentOverdueMonths = 0;
  }

  next = {
    ...next,
    pendingBills: remaining,
    utilities: utils,
    creditProfile: {
      ...next.creditProfile,
      paymentHistoryScore: Math.min(100, next.creditProfile.paymentHistoryScore + 1),
    },
    lifeLog: pushLog(next, 'Bills', `Paid ${bill.title} (${formatMoney(bill.amount)}).`),
  };
  next = { ...next, creditProfile: recalculateCreditScore(next) };
  return { ok: true, state: next };
}

export function payAllPendingBills(
  state: GameState,
  sourceId: string
): { ok: boolean; state: GameState; paidCount: number; totalPaid: number; error?: string } {
  if (state.pendingBills.length === 0) {
    return { ok: false, state, paidCount: 0, totalPaid: 0, error: 'You have no pending bills.' };
  }

  // Sort overdue bills first so critical services restore immediately
  const ordered = [...state.pendingBills].sort((a, b) => Number(b.isOverdue) - Number(a.isOverdue));
  let cur = state;
  let paidCount = 0;
  let totalPaid = 0;

  for (const bill of ordered) {
    const res = payPendingBill(cur, bill.id, sourceId);
    if (!res.ok) {
      if (paidCount === 0) {
        return { ok: false, state, paidCount: 0, totalPaid: 0, error: res.error || 'Insufficient funds to pay bills.' };
      }
      break;
    }
    cur = res.state;
    paidCount += 1;
    totalPaid += bill.amount;
  }

  return { ok: true, state: cur, paidCount, totalPaid: Math.round(totalPaid * 100) / 100 };
}

export function topUpPrepaidElectricity(
  state: GameState,
  dollarAmount: number,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const res = chargePaymentSource(state, dollarAmount, sourceId, 'Bills', `Prepaid electricity top-up`);
  if (!res.ok) return res;
  const kwhAdded = dollarAmount / res.state.utilities.electricityPlan.ratePerKwh;
  return {
    ok: true,
    state: {
      ...res.state,
      utilities: {
        ...res.state.utilities,
        prepaidKwhBalance: Math.round((res.state.utilities.prepaidKwhBalance + kwhAdded) * 10) / 10,
        electricityDisconnected: false,
      },
      lifeLog: pushLog(res.state, 'Bills', `Added ${kwhAdded.toFixed(1)} kWh prepaid electricity (${formatMoney(dollarAmount)}).`),
    },
  };
}

export function topUpMobileData(
  state: GameState,
  gb: number,
  cost: number,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const res = chargePaymentSource(state, cost, sourceId, 'Bills', `Mobile data add-on (${gb} GB)`);
  if (!res.ok) return res;
  return {
    ok: true,
    state: {
      ...res.state,
      utilities: {
        ...res.state.utilities,
        mobileExtraDataGB: res.state.utilities.mobileExtraDataGB + gb,
        mobileDisconnected: false,
      },
      lifeLog: pushLog(res.state, 'Bills', `Purchased ${gb} GB mobile data top-up.`),
    },
  };
}

export function switchElectricityPlan(state: GameState, plan: ElectricityPlan): GameState {
  return {
    ...state,
    utilities: {
      ...state.utilities,
      electricityPlan: plan,
      prepaidKwhBalance: plan.mode === 'Prepaid' ? Math.max(40, state.utilities.prepaidKwhBalance) : state.utilities.prepaidKwhBalance,
    },
    lifeLog: pushLog(state, 'Bills', `Switched electricity to ${plan.provider} — ${plan.name}.`),
  };
}

export function switchInternetPlan(
  state: GameState,
  plan: InternetPlan,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  if (plan.installFee > 0) {
    const res = chargePaymentSource(state, plan.installFee, sourceId, 'Bills', `Internet installation (${plan.name})`);
    if (!res.ok) return res;
    state = res.state;
  }
  return {
    ok: true,
    state: {
      ...state,
      utilities: {
        ...state.utilities,
        internetPlan: plan,
        internetDisconnected: false,
      },
      lifeLog: pushLog(state, 'Bills', `Upgraded home internet to ${plan.name} (${plan.speedMbps} Mbps).`),
    },
  };
}

export function switchMobilePlan(state: GameState, plan: MobilePlan): GameState {
  return {
    ...state,
    utilities: {
      ...state.utilities,
      mobilePlan: plan,
      mobileDisconnected: false,
      mobileDataUsedGB: 0,
      mobileExtraDataGB: 0,
    },
    lifeLog: pushLog(state, 'Bills', `Switched mobile plan to ${plan.provider} — ${plan.name}.`),
  };
}

export function toggleSubscription(
  state: GameState,
  key: keyof GameState['utilities']['subscriptions']
): GameState {
  const nextVal = !state.utilities.subscriptions[key];
  return {
    ...state,
    utilities: {
      ...state.utilities,
      subscriptions: {
        ...state.utilities.subscriptions,
        [key]: nextVal,
      },
    },
  };
}

// ---------- Smartphone Actions ----------

export function buySmartphone(
  state: GameState,
  phone: SmartphoneCatalogItem,
  sourceId: string,
  tradeInCurrent: boolean
): { ok: boolean; state: GameState; error?: string } {
  const tradeInCredit =
    tradeInCurrent && state.phone.ownedPhone
      ? Math.round(state.phone.ownedPhone.price * (state.phone.condition / 100) * 0.45)
      : 0;
  const tax = phone.price * state.economy.salesTaxRate;
  const finalCost = Math.max(0, Math.round((phone.price + tax - tradeInCredit) * 100) / 100);

  const res = chargePaymentSource(
    state,
    finalCost,
    sourceId,
    'Shopping',
    `Bought ${phone.brand} ${phone.model}${tradeInCredit > 0 ? ` (Trade-in -$${tradeInCredit})` : ''}`
  );
  if (!res.ok) return res;

  let next: GameState = {
    ...res.state,
    phone: {
      ...res.state.phone,
      ownedPhone: phone,
      batteryLevel: 100,
      batteryHealth: 100,
      storageUsedGB: Math.min(phone.storageGB - 4, 14.2),
      condition: 100,
      screenCracked: false,
      isFolded: false,
      osUpdateAvailable: false,
      darkMode: phone.os === 'PrestigeOS' || phone.os === 'NovaOS',
      notifications: pushNotification(
        res.state,
        'settings',
        `${phone.os} Setup Complete`,
        `Welcome to your new ${phone.model}!`
      ),
    },
    character: {
      ...res.state.character,
      happiness: clamp(res.state.character.happiness + 9, 0, 100),
    },
    lifeLog: pushLog(
      res.state,
      'Life',
      `Purchased ${phone.brand} ${phone.model} (${phone.os}) for ${formatMoney(finalCost)}.`
    ),
  };
  next = checkAchievements(next);
  return { ok: true, state: next };
}

export function postToSocial(state: GameState, content: string): GameState {
  if (!content.trim() || !state.phone.ownedPhone) return state;
  const internet = hasPhoneInternetAccess(state);
  if (!internet.online) return state;

  const fameBoost = (state.character.fame ?? 0) >= 40 ? 1 + (state.character.fame ?? 0) / 80 : 1;
  const roll = Math.random();
  let viralTier: 'Normal' | 'Trending' | 'Viral' | 'Controversial' = 'Normal';
  let likes = Math.floor((8 + state.phone.socialFollowers * 0.18 + Math.random() * 25) * fameBoost);
  let followerGain = Math.floor((2 + Math.random() * 10) * fameBoost);
  let happyDelta = 2;

  if (roll > 0.88) {
    viralTier = 'Viral';
    likes = Math.floor((1400 + Math.random() * 12000) * fameBoost);
    followerGain = Math.floor((450 + Math.random() * 2200) * fameBoost);
    happyDelta = 10;
  } else if (roll > 0.72) {
    viralTier = 'Trending';
    likes = Math.floor((180 + Math.random() * 650) * fameBoost);
    followerGain = Math.floor((45 + Math.random() * 160) * fameBoost);
    happyDelta = 5;
  } else if (roll < 0.08) {
    viralTier = 'Controversial';
    likes = Math.floor(20 + Math.random() * 90);
    followerGain = -Math.min(state.phone.socialFollowers, Math.floor(5 + Math.random() * 20));
    happyDelta = -6;
  }

  const newPost = {
    id: uid('post'),
    author: `${state.character.firstName} ${state.character.lastName}`,
    handle: state.phone.socialHandle,
    content: content.trim(),
    likes,
    comments: Math.floor(likes * 0.09),
    timeLabel: getDateLabel(state.economy),
    isPlayer: true,
    viralTier,
  };

  let next: GameState = {
    ...state,
    character: {
      ...state.character,
      happiness: clamp(state.character.happiness + happyDelta, 0, 100),
      notoriety: state.character.isFugitive && Math.random() < 0.14
        ? clamp((state.character.notoriety ?? 0) + 6, 0, 100)
        : state.character.notoriety,
      skills: {
        ...state.character.skills,
        communication: clamp(state.character.skills.communication + 1, 0, 100),
      },
    },
    utilities: {
      ...state.utilities,
      mobileDataUsedGB: internet.via === '5G Data' ? state.utilities.mobileDataUsedGB + 0.15 : state.utilities.mobileDataUsedGB,
    },
    phone: {
      ...state.phone,
      batteryLevel: Math.max(0, state.phone.batteryLevel - 3),
      socialFollowers: Math.max(0, state.phone.socialFollowers + followerGain),
      socialPosts: [newPost, ...state.phone.socialPosts].slice(0, 40),
      notifications:
        viralTier === 'Viral'
          ? pushNotification(state, 'social', 'Post Going Viral!', `Your post hit ${likes.toLocaleString()} likes!`)
          : state.phone.notifications,
    },
  };

  // Chatter Creator Monetization when followers >= 2,500
  if (next.phone.socialFollowers >= 2500 && viralTier !== 'Controversial' && (viralTier === 'Viral' || viralTier === 'Trending' || Math.random() < 0.35)) {
    const adRevenue = clamp(Math.round(90 + next.phone.socialFollowers * 0.008 + (next.character.fame ?? 0) * 6), 110, 2400);
    next = creditAccount(next, adRevenue, null, 'Salary', `Chatter Creator Fund payout (${viralTier})`);
    next.phone = {
      ...next.phone,
      notifications: pushNotification(next, 'social', 'Chatter Creator Payout', `Earned ${formatMoney(adRevenue)} from post monetization!`),
    };
  }

  next = checkAchievements(next);
  return next;
}

// ---------- Investments ----------

export function tradeMarketAsset(
  state: GameState,
  assetId: string,
  side: 'buy' | 'sell',
  quantity: number,
  accountId: string
): { ok: boolean; state: GameState; error?: string } {
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return { ok: false, state, error: 'Asset not found.' };
  if (quantity <= 0) return { ok: false, state, error: 'Enter a valid quantity.' };

  const gross = asset.price * quantity;
  if (side === 'buy') {
    const res = chargePaymentSource(
      state,
      gross,
      accountId,
      'Investment',
      `Bought ${quantity} ${asset.ticker} @ ${formatMoney(asset.price, asset.price < 10 ? 2 : 2)}`
    );
    if (!res.ok) return res;

    const existing = res.state.portfolio.find((p) => p.assetId === assetId);
    const updatedPortfolio = existing
      ? res.state.portfolio.map((p) =>
          p.assetId === assetId
            ? {
                ...p,
                avgBuyPrice: (p.avgBuyPrice * p.quantity + gross) / (p.quantity + quantity),
                quantity: p.quantity + quantity,
              }
            : p
        )
      : [
          ...res.state.portfolio,
          {
            assetId: asset.id,
            ticker: asset.ticker,
            name: asset.name,
            assetClass: asset.assetClass,
            quantity,
            avgBuyPrice: asset.price,
            totalDividendsEarned: 0,
          },
        ];

    let next: GameState = {
      ...res.state,
      portfolio: updatedPortfolio,
      character: {
        ...res.state.character,
        skills: {
          ...res.state.character.skills,
          finance: clamp(res.state.character.skills.finance + 1, 0, 100),
        },
      },
      lifeLog: pushLog(res.state, 'Market', `Bought ${quantity} ${asset.ticker} for ${formatMoney(gross)}.`),
    };
    next = checkAchievements(next);
    return { ok: true, state: next };
  } else {
    const existing = state.portfolio.find((p) => p.assetId === assetId);
    if (!existing || existing.quantity < quantity) {
      return { ok: false, state, error: `You only hold ${existing?.quantity ?? 0} ${asset.ticker}.` };
    }
    const costBasis = existing.avgBuyPrice * quantity;
    const profit = gross - costBasis;
    const tax = profit > 0 ? profit * state.economy.capitalGainsTaxRate : 0;
    const netProceeds = gross - tax;

    const updatedPortfolio = state.portfolio
      .map((p) => (p.assetId === assetId ? { ...p, quantity: p.quantity - quantity } : p))
      .filter((p) => p.quantity > 0.00001);

    let next = creditAccount(
      state,
      netProceeds,
      accountId,
      'Investment',
      `Sold ${quantity} ${asset.ticker}${tax > 0 ? ` (Tax -$${tax.toFixed(0)})` : ''}`
    );
    const netPnl = Math.round((profit - tax) * 100) / 100;
    next = {
      ...next,
      portfolio: updatedPortfolio,
      realizedTradeHistory: [
        {
          id: uid('trd'),
          ticker: asset.ticker,
          kind: 'Spot' as const,
          pnl: netPnl,
          dateLabel: getDateLabel(next.economy),
        },
        ...(next.realizedTradeHistory ?? []),
      ].slice(0, 40),
      economy: {
        ...next.economy,
        totalTaxesPaidLifetime: next.economy.totalTaxesPaidLifetime + tax,
      },
      lifeLog: pushLog(
        next,
        'Market',
        `Sold ${quantity} ${asset.ticker} for ${formatMoney(netProceeds)} (${profit >= 0 ? '+' : ''}${formatMoney(profit)} P&L).`
      ),
    };
    return { ok: true, state: next };
  }
}

// ---------- Property & Housing ----------

export function rentProperty(state: GameState, prop: PropertyCatalogItem): GameState {
  return {
    ...state,
    rentedProperty: prop,
    rentMonthly: Math.round(prop.monthlyRentValue * state.economy.housingIndex),
    rentOverdueMonths: 0,
    character: {
      ...state.character,
      happiness: clamp(state.character.happiness + 6, 0, 100),
    },
    lifeLog: pushLog(state, 'Life', `Signed lease for ${prop.name} (${formatMoney(prop.monthlyRentValue)}/mo).`),
  };
}

export function buyProperty(
  state: GameState,
  prop: PropertyCatalogItem,
  useMortgage: boolean,
  downPaymentPct: number,
  bankId: string,
  sourceAccountId: string
): { ok: boolean; state: GameState; error?: string } {
  const marketPrice = Math.round(prop.purchasePrice * state.economy.housingIndex);
  const closingTax = Math.round(marketPrice * 0.02);

  if (!useMortgage) {
    const res = chargePaymentSource(
      state,
      marketPrice + closingTax,
      sourceAccountId,
      'Property',
      `Purchased ${prop.name} outright`
    );
    if (!res.ok) return res;

    const owned: OwnedProperty = {
      ...prop,
      purchasePrice: marketPrice,
      instanceId: uid('prop'),
      isPrimaryResidence: res.state.ownedProperties.length === 0,
      isRentedOut: res.state.ownedProperties.length > 0,
      tenantRentMonthly: Math.round(prop.monthlyRentValue * state.economy.housingIndex),
      renovationLevel: 0,
      furnishingScore: 30,
      condition: 96,
    };

    let next: GameState = {
      ...res.state,
      ownedProperties: [...res.state.ownedProperties, owned],
      rentedProperty: owned.isPrimaryResidence ? null : res.state.rentedProperty,
      lifeLog: pushLog(res.state, 'Finance', `Purchased ${prop.name} for ${formatMoney(marketPrice)}.`, true),
    };
    next = checkAchievements(next);
    return { ok: true, state: next };
  } else {
    const downPayment = Math.round(marketPrice * downPaymentPct);
    const loanAmount = marketPrice - downPayment;
    if (state.creditProfile.score < 620) {
      return { ok: false, state, error: 'Mortgage declined: minimum 620 credit score required.' };
    }
    const res = chargePaymentSource(
      state,
      downPayment + closingTax,
      sourceAccountId,
      'Property',
      `Down payment & closing costs for ${prop.name}`
    );
    if (!res.ok) return res;

    const loanRes = applyForLoan(res.state, bankId, 'Mortgage', loanAmount, 360, prop.name);
    if (!loanRes.ok) return loanRes;

    const newLoan = loanRes.state.loans[loanRes.state.loans.length - 1];
    const owned: OwnedProperty = {
      ...prop,
      purchasePrice: marketPrice,
      instanceId: uid('prop'),
      isPrimaryResidence: loanRes.state.ownedProperties.length === 0,
      isRentedOut: loanRes.state.ownedProperties.length > 0,
      tenantRentMonthly: Math.round(prop.monthlyRentValue * state.economy.housingIndex),
      renovationLevel: 0,
      furnishingScore: 30,
      condition: 96,
      mortgageId: newLoan.id,
    };

    let next: GameState = {
      ...loanRes.state,
      ownedProperties: [...loanRes.state.ownedProperties, owned],
      rentedProperty: owned.isPrimaryResidence ? null : loanRes.state.rentedProperty,
      lifeLog: pushLog(loanRes.state, 'Finance', `Purchased ${prop.name} with a mortgage (${formatMoney(marketPrice)}).`, true),
    };
    next = checkAchievements(next);
    return { ok: true, state: next };
  }
}

export function togglePropertyRental(state: GameState, instanceId: string): GameState {
  return {
    ...state,
    ownedProperties: state.ownedProperties.map((p) =>
      p.instanceId === instanceId
        ? { ...p, isRentedOut: !p.isRentedOut, isPrimaryResidence: p.isRentedOut ? p.isPrimaryResidence : false }
        : p
    ),
  };
}

export function renovateProperty(
  state: GameState,
  instanceId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const prop = state.ownedProperties.find((p) => p.instanceId === instanceId);
  if (!prop) return { ok: false, state, error: 'Property not found.' };
  if (prop.renovationLevel >= 3) return { ok: false, state, error: 'Property is already maximally renovated.' };
  const cost = Math.round(prop.purchasePrice * 0.08);
  const res = chargePaymentSource(state, cost, sourceId, 'Property', `Renovated ${prop.name}`);
  if (!res.ok) return res;

  return {
    ok: true,
    state: {
      ...res.state,
      ownedProperties: res.state.ownedProperties.map((p) =>
        p.instanceId === instanceId
          ? {
              ...p,
              renovationLevel: p.renovationLevel + 1,
              condition: 100,
              tenantRentMonthly: Math.round(p.tenantRentMonthly * 1.15),
            }
          : p
      ),
      lifeLog: pushLog(res.state, 'Finance', `Renovated ${prop.name} (+15% rental & resale value).`),
    },
  };
}

export function manageOwnedProperty(
  state: GameState,
  instanceId: string,
  action: 'rent_low' | 'rent_fair' | 'rent_high' | 'inspect_repair' | 'evict',
  sourceId: string
): { ok: boolean; state: GameState; message?: string; error?: string } {
  const prop = state.ownedProperties.find((p) => p.instanceId === instanceId);
  if (!prop) return { ok: false, state, error: 'Property not found.' };

  if (action === 'evict') {
    if (!prop.isRentedOut) return { ok: false, state, error: 'Property has no active tenant.' };
    return {
      ok: true,
      message: `Evicted tenant at ${prop.name}. Unit is now vacant.`,
      state: {
        ...state,
        ownedProperties: state.ownedProperties.map((p) =>
          p.instanceId === instanceId ? { ...p, isRentedOut: false } : p
        ),
        lifeLog: pushLog(state, 'Finance', `Served eviction notice at ${prop.name}. Property is now vacant.`),
      },
    };
  }

  if (action === 'inspect_repair') {
    const cost = 350;
    const pay = chargePaymentSource(state, cost, sourceId, 'Property', `Landlord inspection & repairs: ${prop.name}`);
    if (!pay.ok) return pay;
    return {
      ok: true,
      message: `Inspected & repaired ${prop.name} (+20% Condition)!`,
      state: {
        ...pay.state,
        ownedProperties: pay.state.ownedProperties.map((p) =>
          p.instanceId === instanceId ? { ...p, condition: clamp(p.condition + 20, 0, 100) } : p
        ),
        lifeLog: pushLog(pay.state, 'Finance', `Performed landlord inspection & repairs on ${prop.name} (${formatMoney(cost)}).`),
      },
    };
  }

  const baseRent = Math.round(prop.monthlyRentValue * state.economy.housingIndex * (1 + prop.renovationLevel * 0.15));
  const mult = action === 'rent_low' ? 0.85 : action === 'rent_high' ? 1.2 : 1;
  const nextRent = Math.round(baseRent * mult);
  const label = action === 'rent_low' ? 'Tenant-Friendly (-15%)' : action === 'rent_high' ? 'Premium (+20%)' : 'Market Standard';

  return {
    ok: true,
    message: `Set ${prop.name} rent to ${formatMoney(nextRent)}/mo (${label}).`,
    state: {
      ...state,
      ownedProperties: state.ownedProperties.map((p) =>
        p.instanceId === instanceId
          ? {
              ...p,
              isRentedOut: true,
              isPrimaryResidence: false,
              tenantRentMonthly: nextRent,
              condition: action === 'rent_high' ? clamp(p.condition - 2, 35, 100) : p.condition,
            }
          : p
      ),
      lifeLog: pushLog(state, 'Finance', `Adjusted ${prop.name} rent tier to ${label} (${formatMoney(nextRent)}/mo).`),
    },
  };
}

export function toggleBillsAutopay(state: GameState): GameState {
  const current = state.accounts.find((a) => a.isPrimary)?.autopayBills ?? state.accounts[0]?.autopayBills ?? true;
  const nextVal = !current;
  return {
    ...state,
    accounts: state.accounts.map((a) => ({ ...a, autopayBills: nextVal })),
    lifeLog: pushLog(state, 'Finance', `Household Bills AutoPay turned ${nextVal ? 'ON' : 'OFF'}.`),
  };
}

// ---------- Vehicles & Shopping ----------

export function buyVehicle(
  state: GameState,
  veh: VehicleCatalogItem,
  finance: boolean,
  bankId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  if (veh.requiredLicense) {
    const ownedLicenses = state.character.licenses ?? [];
    if (!ownedLicenses.includes(veh.requiredLicense)) {
      const licName = LICENSES_CATALOG.find((l) => l.id === veh.requiredLicense)?.name || veh.requiredLicense;
      return { ok: false, state, error: `Requires ${licName}. Earn it in School -> Licenses.` };
    }
  }
  const tax = Math.round(veh.price * state.economy.salesTaxRate);
  if (!finance) {
    const res = chargePaymentSource(state, veh.price + tax, sourceId, 'Vehicle', `Purchased ${veh.model}`);
    if (!res.ok) return res;
    const owned: OwnedVehicle = { ...veh, instanceId: uid('veh'), mileage: veh.category === 'Used' ? 68000 : 12, condition: veh.category === 'Used' ? 78 : 100 };
    let next: GameState = {
      ...res.state,
      ownedVehicles: [...res.state.ownedVehicles, owned],
      character: { ...res.state.character, happiness: clamp(res.state.character.happiness + 8, 0, 100) },
      lifeLog: pushLog(res.state, 'Life', `Bought ${veh.model} for ${formatMoney(veh.price + tax)}.`, true),
    };
    next = checkAchievements(next);
    return { ok: true, state: next };
  } else {
    const down = Math.round(veh.price * 0.15);
    const res = chargePaymentSource(state, down + tax, sourceId, 'Vehicle', `Down payment on ${veh.model}`);
    if (!res.ok) return res;
    const loanRes = applyForLoan(res.state, bankId, 'Car Finance', veh.price - down, 48, veh.model);
    if (!loanRes.ok) return loanRes;
    const newLoan = loanRes.state.loans[loanRes.state.loans.length - 1];
    const owned: OwnedVehicle = { ...veh, instanceId: uid('veh'), mileage: veh.category === 'Used' ? 68000 : 12, condition: veh.category === 'Used' ? 78 : 100, loanId: newLoan.id };
    let next: GameState = {
      ...loanRes.state,
      ownedVehicles: [...loanRes.state.ownedVehicles, owned],
      character: { ...loanRes.state.character, happiness: clamp(loanRes.state.character.happiness + 7, 0, 100) },
      lifeLog: pushLog(loanRes.state, 'Life', `Financed ${veh.model} (${formatMoney(veh.price)}).`, true),
    };
    next = checkAchievements(next);
    return { ok: true, state: next };
  }
}

export function sellVehicle(state: GameState, instanceId: string): GameState {
  const veh = state.ownedVehicles.find((v) => v.instanceId === instanceId);
  if (!veh) return state;
  const ageDep = Math.max(0.25, 1 - veh.mileage / 180000);
  const saleVal = Math.round(veh.price * ageDep * (veh.condition / 100) * 0.85);
  const next = creditAccount(state, saleVal, null, 'Vehicle', `Sold ${veh.model}`);
  return {
    ...next,
    ownedVehicles: next.ownedVehicles.filter((v) => v.instanceId !== instanceId),
    lifeLog: pushLog(next, 'Finance', `Sold ${veh.model} for ${formatMoney(saleVal)}.`),
  };
}

export function serviceVehicle(
  state: GameState,
  instanceId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const veh = state.ownedVehicles.find((v) => v.instanceId === instanceId);
  if (!veh) return { ok: false, state, error: 'Vehicle not found.' };
  if (veh.condition >= 95) return { ok: false, state, error: `${veh.model} does not need routine maintenance yet.` };
  const cost = 160;
  const pay = chargePaymentSource(state, cost, sourceId, 'Vehicle', `Oil change & multi-point tune-up: ${veh.model}`);
  if (!pay.ok) return pay;

  const nextCondition = clamp(Math.round((veh.condition + 16) * 10) / 10, 0, 100);
  const next: GameState = {
    ...pay.state,
    ownedVehicles: pay.state.ownedVehicles.map((v) =>
      v.instanceId === instanceId ? { ...v, condition: nextCondition } : v
    ),
    character: { ...pay.state.character, happiness: clamp(pay.state.character.happiness + 2, 0, 100) },
    lifeLog: pushLog(pay.state, 'Market', `Serviced ${veh.model} (Oil & Tune-Up) -> ${Math.round(nextCondition)}% condition.`),
  };
  return { ok: true, state: next, message: `Serviced ${veh.model} (${Math.round(nextCondition)}% condition)!` };
}

export function buyShopItem(
  state: GameState,
  item: ShopItem,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const total = Math.round(item.price * (1 + state.economy.salesTaxRate));
  const res = chargePaymentSource(state, total, sourceId, 'Shopping', `Bought ${item.name}`);
  if (!res.ok) return res;

  const owned = { ...item, instanceId: uid('itm'), condition: 100, purchasedDay: state.economy.totalDays };
  const updatedProps = item.furnishingBoost
    ? res.state.ownedProperties.map((p, idx) =>
        idx === 0 ? { ...p, furnishingScore: Math.min(100, p.furnishingScore + item.furnishingBoost!) } : p
      )
    : res.state.ownedProperties;

  return {
    ok: true,
    state: {
      ...res.state,
      inventory: [...res.state.inventory, owned],
      ownedProperties: updatedProps,
      character: {
        ...res.state.character,
        happiness: clamp(res.state.character.happiness + item.happinessBoost, 0, 100),
        looks: clamp(res.state.character.looks + item.looksBoost, 0, 100),
      },
      phone: {
        ...res.state.phone,
        orders: [
          {
            id: uid('ord'),
            itemName: item.name,
            price: total,
            orderedDay: res.state.economy.totalDays,
            arrivalDay: res.state.economy.totalDays + 2,
            status: 'Out for Delivery' as const,
          },
          ...res.state.phone.orders,
        ].slice(0, 20),
        notifications: pushNotification(res.state, 'shop', 'Order Confirmed', `${item.name} is out for delivery.`),
      },
      lifeLog: pushLog(res.state, 'Life', `Purchased ${item.name} (${formatMoney(total)}).`),
    },
  };
}

export function sellInventoryItem(state: GameState, instanceId: string): GameState {
  const item = state.inventory.find((i) => i.instanceId === instanceId);
  if (!item) return state;
  const resale = Math.round(item.price * 0.55 * (item.condition / 100));
  let next = creditAccount(state, resale, null, 'Shopping', `Sold ${item.name} second-hand`);
  next = {
    ...next,
    inventory: next.inventory.filter((i) => i.instanceId !== instanceId),
    lifeLog: pushLog(next, 'Finance', `Sold ${item.name} on second-hand marketplace for ${formatMoney(resale)}.`),
  };
  return next;
}

// ---------- Careers, Education & Businesses ----------

export function getEffectiveStageTuition(state: GameState, level: Exclude<EducationLevel, 'None'>): {
  tuition: number;
  hasScholarship: boolean;
} {
  const countryId = state.character.country ?? 'uk';
  const sys = COUNTRY_SYSTEMS[countryId] || COUNTRY_SYSTEMS.uk;
  const stage = sys.stages.find((s) => s.level === level);
  if (!stage || stage.tuitionBase <= 0) return { tuition: 0, hasScholarship: false };
  const grades = state.character.grades ?? 76;
  const hasScholarship = grades >= sys.scholarshipThreshold;
  const raw = Math.round(stage.tuitionBase * (hasScholarship ? 0.65 : 1));
  return { tuition: raw, hasScholarship };
}

export const MAX_STUDIES_PER_YEAR = 4;

export function getStudiesUsedThisYear(state: GameState): number {
  if (state.character.studyYear !== state.economy.year) return 0;
  return state.character.studiesThisYear ?? 0;
}

export function getRemainingStudiesThisYear(state: GameState): number {
  return Math.max(0, MAX_STUDIES_PER_YEAR - getStudiesUsedThisYear(state));
}

export function changeEducationCountry(state: GameState, country: CountryId): GameState {
  const sys = COUNTRY_SYSTEMS[country] || COUNTRY_SYSTEMS.uk;
  return {
    ...state,
    character: { ...state.character, country },
    economy: {
      ...state.economy,
      incomeTaxRateEffective: sys.incomeTaxRate,
      salesTaxRate: sys.salesTaxRate,
      capitalGainsTaxRate: sys.capitalGainsTaxRate,
    },
    lifeLog: pushLog(
      state,
      'Life',
      `Relocated residency & tax jurisdiction to ${sys.name} (${sys.shortCode}) — ${sys.taxSummary}.`
    ),
  };
}

export function performSchoolAction(
  state: GameState,
  action: 'study' | 'club' | 'dropout'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  if (!state.character.isAlive) return { ok: false, state, error: 'Character is not alive.' };
  const c = { ...state.character };
  const curGrades = c.grades ?? 76;

  if (action === 'dropout') {
    if (!c.enrolledDegree) return { ok: false, state, error: 'Not currently enrolled.' };
    const dropped = c.enrolledDegree;
    c.enrolledDegree = null;
    c.educationMonthsLeft = 0;
    return {
      ok: true,
      state: {
        ...state,
        character: c,
        lifeLog: pushLog(state, 'Career', `Withdrew from ${dropped}.`),
      },
      message: `Withdrew from ${dropped}.`,
    };
  }

  if (c.energy < 15) {
    return { ok: false, state, error: 'Too tired — rest or advance a day first.' };
  }

  if (action === 'study') {
    const used = getStudiesUsedThisYear(state);
    if (used >= MAX_STUDIES_PER_YEAR) {
      return {
        ok: false,
        state,
        error: `Yearly study limit (${MAX_STUDIES_PER_YEAR}/${MAX_STUDIES_PER_YEAR}) reached for ${state.economy.year}. Advance to next year to study again.`,
      };
    }
    const nextUsed = used + 1;
    const remaining = MAX_STUDIES_PER_YEAR - nextUsed;
    const newGrades = clamp(curGrades + 4, 0, 100);
    c.grades = newGrades;
    c.intelligence = clamp(c.intelligence + 2, 0, 100);
    c.energy = clamp(c.energy - 15, 0, 100);
    c.studiesThisYear = nextUsed;
    c.studyYear = state.economy.year;
    c.skills = { ...c.skills, finance: clamp(c.skills.finance + 2, 0, 100), tech: clamp(c.skills.tech + 2, 0, 100) };
    return {
      ok: true,
      state: {
        ...state,
        character: c,
        lifeLog: pushLog(
          state,
          'Career',
          `Hit the books hard (+4% grades -> ${newGrades}%, +2 Intelligence). (${remaining}/${MAX_STUDIES_PER_YEAR} studies left this year)`
        ),
      },
      message: `Grades improved to ${newGrades}%! (${remaining}/${MAX_STUDIES_PER_YEAR} studies left this year)`,
    };
  }

  // club / extracurricular
  c.grades = clamp(curGrades + 1, 0, 100);
  c.happiness = clamp(c.happiness + 4, 0, 100);
  c.energy = clamp(c.energy - 12, 0, 100);
  c.skills = {
    ...c.skills,
    communication: clamp(c.skills.communication + 3, 0, 100),
    creativity: clamp(c.skills.creativity + 2, 0, 100),
  };
  return {
    ok: true,
    state: {
      ...state,
      character: c,
      lifeLog: pushLog(state, 'Social', 'Joined school club & extracurricular activities (+3 Communication, +4 Happiness).'),
    },
    message: 'Joined school club activities!',
  };
}

export function enrollEducation(
  state: GameState,
  level: EducationLevel,
  useStudentLoan: boolean,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  if (level === 'None') return { ok: false, state, error: 'Invalid program.' };
  const countryId = state.character.country ?? 'uk';
  const sys = COUNTRY_SYSTEMS[countryId] || COUNTRY_SYSTEMS.uk;
  const stage = sys.stages.find((s) => s.level === level);
  const legacyOpt = EDUCATION_OPTIONS.find((e) => e.level === level);
  const minAge = stage?.minAge ?? legacyOpt?.minAge ?? 16;
  const prereq = stage?.prereq ?? legacyOpt?.prereq ?? 'None';
  const months = stage?.months ?? legacyOpt?.months ?? 12;
  const label = stage?.localName ?? level;

  if (state.character.age < minAge) return { ok: false, state, error: `Requires age ${minAge}+.` };
  if (EDUCATION_RANK[state.character.education] < EDUCATION_RANK[prereq]) {
    return { ok: false, state, error: `Requires ${prereq} first.` };
  }
  if (state.character.enrolledDegree) {
    return { ok: false, state, error: `Already enrolled in ${state.character.enrolledDegree}.` };
  }

  const { tuition, hasScholarship } = getEffectiveStageTuition(state, level);

  if (tuition > 0) {
    if (useStudentLoan) {
      const loanRes = applyForLoan(state, 'harborstone', 'Student', tuition, 120);
      if (!loanRes.ok) return loanRes;
      const payRes = chargePaymentSource(
        loanRes.state,
        tuition,
        loanRes.state.accounts[0].id,
        'Bills',
        `Tuition for ${label}`
      );
      if (!payRes.ok) return payRes;
      state = payRes.state;
    } else {
      const payRes = chargePaymentSource(state, tuition, sourceId, 'Bills', `Tuition for ${label}`);
      if (!payRes.ok) return payRes;
      state = payRes.state;
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      character: {
        ...state.character,
        enrolledDegree: level,
        educationMonthsLeft: months,
      },
      lifeLog: pushLog(
        state,
        'Career',
        `Enrolled in ${label} (${months} mo${tuition > 0 ? `, ${formatMoney(tuition)}${hasScholarship ? ' w/ 35% merit scholarship' : ''}` : ', free public education'}).`
      ),
    },
  };
}

export function generateAnnualJobMarket(cycle: EconomyState['cycle'], _year: number): JobListing[] {
  const salaryMult =
    cycle === 'Boom' ? 1.11 : cycle === 'Expansion' ? 1.03 : cycle === 'Slowdown' ? 0.96 : 0.9;
  const partTimePool = JOB_LISTINGS.filter((j) => j.isPartTime);
  const fullTimePool = JOB_LISTINGS.filter((j) => !j.isPartTime);

  const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
  const pickedPartTime = shuffle(partTimePool).slice(0, 4);
  const pickedFullTime = shuffle(fullTimePool).slice(0, 14);

  return [...pickedPartTime, ...pickedFullTime].map((job) => {
    const variance = 0.94 + Math.random() * 0.14;
    return {
      ...job,
      annualSalary: Math.round((job.annualSalary * salaryMult * variance) / 100) * 100,
    };
  });
}

export function getAvailableJobs(state: GameState): JobListing[] {
  if (state.availableJobs && state.availableJobs.length > 0) return state.availableJobs;
  return JOB_LISTINGS.slice(0, 16);
}

export function generateCourtDocket(count = 3): CourtCase[] {
  const shuffled = [...COURT_CASES_POOL].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled.map((c) => ({
    ...c,
    id: uid('case'),
    docketNo: `${c.docketNo.split('-')[0]}-${Math.floor(1000 + Math.random() * 8999)}`,
  }));
}

export function applyForJob(
  state: GameState,
  listing: JobListing
): { ok: boolean; state: GameState; error?: string } {
  if ((state.character.prisonMonthsLeft ?? 0) > 0) {
    return { ok: false, state, error: 'Cannot apply for jobs while incarcerated.' };
  }
  const exclusiveTracks: SpecialCareerId[] = ['politician', 'royalty', 'astronaut', 'surgeon', 'judge', 'military', 'fbi', 'cia'];
  if (state.specialCareer && exclusiveTracks.includes(state.specialCareer.id)) {
    return {
      ok: false,
      state,
      error: `Cannot take a day job while holding full-time office as ${state.specialCareer.rankTitle}. Step down from your special career first.`,
    };
  }
  if (state.character.isFugitive && Math.random() < 0.28) {
    const rec = state.criminalRecord ?? { offensesCount: 0, arrestsCount: 0, convictionsCount: 0, illegalEarningsTotal: 0 };
    const arrested: GameState = {
      ...state,
      job: null,
      character: {
        ...state.character,
        isFugitive: false,
        prisonMonthsLeft: 12,
        happiness: clamp(state.character.happiness - 15, 0, 100),
      },
      criminalRecord: {
        ...rec,
        arrestsCount: rec.arrestsCount + 1,
        convictionsCount: rec.convictionsCount + 1,
        lastCrimeSummary: 'Fugitive ID flagged during employer background check',
      },
      lifeLog: pushLog(state, 'Life', `ARRESTED during HR background check at ${listing.company} — warrant executed (12 mo prison)!`, true),
    };
    return { ok: false, state: arrested, error: 'Employer background check triggered your fugitive warrant! Arrested (12 mo).' };
  }
  if (state.character.age < listing.minAge) {
    return { ok: false, state, error: `Requires age ${listing.minAge}+.` };
  }
  if (EDUCATION_RANK[state.character.education] < EDUCATION_RANK[listing.requiredEducation]) {
    return { ok: false, state, error: `Requires ${listing.requiredEducation}.` };
  }
  if (listing.requiredLicense) {
    const ownedLicenses = state.character.licenses ?? [];
    if (!ownedLicenses.includes(listing.requiredLicense)) {
      const licName = LICENSES_CATALOG.find((l) => l.id === listing.requiredLicense)?.name || listing.requiredLicense;
      return { ok: false, state, error: `Requires ${licName}.` };
    }
  }
  if (listing.requiredSkill) {
    const cur = state.character.skills[listing.requiredSkill.key];
    if (cur < listing.requiredSkill.min) {
      return {
        ok: false,
        state,
        error: `Requires ${listing.requiredSkill.key} skill ${listing.requiredSkill.min}+ (yours: ${cur}).`,
      };
    }
  }

  const active: ActiveJob = {
    ...listing,
    monthsWorked: 0,
    performance: 72,
    satisfaction: 76,
    promotionTier: 1,
    raisesGranted: 0,
    maxRaises: listing.maxRaises ?? (listing.isPartTime ? 1 : 2),
    maxPromotionTier: (listing.promotionLadder?.length ?? 2) + 1,
    baseTitle: listing.title,
  };

  let next = state;
  if (listing.signingBonus && listing.signingBonus > 0) {
    next = creditAccount(next, listing.signingBonus, null, 'Salary', `Signing bonus from ${listing.company}`);
  }

  next = {
    ...next,
    job: active,
    character: { ...next.character, isRetired: false },
    lifeLog: pushLog(
      next,
      'Career',
      `Hired as ${listing.title} at ${listing.company} (${formatMoney(listing.annualSalary)}/yr${listing.signingBonus ? `, +${formatMoney(listing.signingBonus)} bonus` : ''}).`,
      true
    ),
    phone: {
      ...next.phone,
      emails: [
        {
          id: uid('mail'),
          from: `hr@${listing.company.toLowerCase().replace(/[^a-z]/g, '')}.com`,
          subject: `Offer Letter: ${listing.title}`,
          body: `Welcome to ${listing.company}! Starting annual compensation is ${formatMoney(listing.annualSalary)}.`,
          timeLabel: getDateLabel(next.economy),
          read: false,
          category: 'Work' as const,
        },
        ...next.phone.emails,
      ].slice(0, 30),
    },
  };
  next = checkAchievements(next);
  return { ok: true, state: next };
}

export function performFreelanceGig(
  state: GameState,
  gigId: string
): { ok: boolean; state: GameState; error?: string; payout?: number } {
  const gig = FREELANCE_GIGS.find((g) => g.id === gigId);
  if (!gig) return { ok: false, state, error: 'Gig not found.' };
  if (!state.character.isAlive) return { ok: false, state, error: 'Character is not alive.' };
  if ((state.character.prisonMonthsLeft ?? 0) > 0) return { ok: false, state, error: 'Unavailable while in prison.' };
  if (state.character.age < gig.minAge) return { ok: false, state, error: `Requires age ${gig.minAge}+.` };
  if (gig.requiredLicense && !(state.character.licenses ?? []).includes(gig.requiredLicense)) {
    const licName = LICENSES_CATALOG.find((l) => l.id === gig.requiredLicense)?.name || gig.requiredLicense;
    return { ok: false, state, error: `Requires ${licName}.` };
  }
  if (gig.requiredSkill && state.character.skills[gig.requiredSkill.key] < gig.requiredSkill.min) {
    return { ok: false, state, error: `Requires ${gig.requiredSkill.key} ${gig.requiredSkill.min}+.` };
  }
  if (state.character.energy < gig.energyCost) {
    return { ok: false, state, error: `Need ${gig.energyCost} Energy (rest or advance a day).` };
  }

  const skillFactor = gig.requiredSkill ? state.character.skills[gig.requiredSkill.key] / 100 : 0.4;
  const payout = Math.round(gig.payMin + (gig.payMax - gig.payMin) * clamp(skillFactor * 0.7 + Math.random() * 0.45, 0, 1));
  let next = creditAccount(state, payout, null, 'Salary', `Freelance gig: ${gig.title}`);
  const c = { ...next.character };
  c.energy = clamp(c.energy - gig.energyCost, 0, 100);
  if (gig.requiredSkill) {
    c.skills = {
      ...c.skills,
      [gig.requiredSkill.key]: clamp(c.skills[gig.requiredSkill.key] + 2, 0, 100),
    };
  }
  next = {
    ...next,
    character: c,
    lifeLog: pushLog(next, 'Career', `Completed freelance gig "${gig.title}" for ${formatMoney(payout)}.`),
  };
  return { ok: true, state: next, payout };
}

export function startLicenseExam(
  state: GameState,
  licenseId: LicenseId,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  if (state.pendingExam) return { ok: false, state, error: 'Finish your current active exam first.' };
  const def = LICENSES_CATALOG.find((l) => l.id === licenseId);
  if (!def) return { ok: false, state, error: 'License not found.' };
  const owned = state.character.licenses ?? [];
  if (owned.includes(licenseId)) return { ok: false, state, error: 'You already hold this license.' };
  if (state.character.age < def.minAge) return { ok: false, state, error: `Requires age ${def.minAge}+.` };
  if (EDUCATION_RANK[state.character.education] < EDUCATION_RANK[def.requiredEducation]) {
    return { ok: false, state, error: `Requires ${def.requiredEducation} first.` };
  }
  if (def.requiredSkill && state.character.skills[def.requiredSkill.key] < def.requiredSkill.min) {
    return { ok: false, state, error: `Requires ${def.requiredSkill.key} ${def.requiredSkill.min}+.` };
  }

  const res = chargePaymentSource(state, def.fee, sourceId, 'Bills', `Licensing exam fee: ${def.name}`);
  if (!res.ok) return res;

  const exam = buildLicenseExam(def.id, def.name);
  return {
    ok: true,
    state: {
      ...res.state,
      pendingExam: exam,
    },
  };
}

export function retakePendingMilestoneExam(
  state: GameState,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  if (state.pendingExam) return { ok: false, state, error: 'Complete your open exam first.' };
  const level = state.character.pendingGraduationLevel;
  if (!level) return { ok: false, state, error: 'No pending graduation exam found.' };

  const tier = EDUCATION_TIER_MAP[level] ?? 3;
  const resitFee = tier >= 4 ? 120 : 0;
  let next = state;
  if (resitFee > 0) {
    const payRes = chargePaymentSource(state, resitFee, sourceId, 'Bills', `Exam resit fee: ${level}`);
    if (!payRes.ok) return payRes;
    next = payRes.state;
  }

  const sys = COUNTRY_SYSTEMS[next.character.country ?? 'uk'] || COUNTRY_SYSTEMS.uk;
  const localName = sys.stages.find((s) => s.level === level)?.localName || level;
  return {
    ok: true,
    state: {
      ...next,
      pendingExam: buildMajorMilestoneExam(level, localName, true),
    },
  };
}

export function submitQuizExam(
  state: GameState,
  correctCount: number
): { ok: boolean; passed: boolean; state: GameState; message: string } {
  const exam = state.pendingExam;
  if (!exam) return { ok: false, passed: false, state, message: 'No active exam.' };

  const passed = correctCount >= exam.passRequired;
  let next: GameState = { ...state, pendingExam: null };
  const c = { ...next.character };

  if (exam.kind === 'license' && exam.licenseId) {
    const def = LICENSES_CATALOG.find((l) => l.id === exam.licenseId);
    const licName = def?.name || exam.title;
    if (passed) {
      const owned = c.licenses ?? [];
      c.licenses = owned.includes(exam.licenseId) ? owned : [...owned, exam.licenseId];
      c.happiness = clamp(c.happiness + 6, 0, 100);
      c.intelligence = clamp(c.intelligence + 1, 0, 100);
      next = {
        ...next,
        character: c,
        lifeLog: pushLog(
          next,
          'Career',
          `Passed ${licName} exam (${correctCount}/${exam.totalQuestions}) and earned official license!`,
          true
        ),
      };
      return { ok: true, passed: true, state: next, message: `Passed (${correctCount}/${exam.totalQuestions})! ${licName} awarded.` };
    } else {
      c.happiness = clamp(c.happiness - 4, 0, 100);
      next = {
        ...next,
        character: c,
        lifeLog: pushLog(
          next,
          'Career',
          `Failed ${licName} exam (${correctCount}/${exam.totalQuestions}, needed ${exam.passRequired}).`
        ),
      };
      return { ok: true, passed: false, state: next, message: `Scored ${correctCount}/${exam.totalQuestions}. Needed ${exam.passRequired} to pass.` };
    }
  }

  if (exam.kind === 'annual_school') {
    const curGrades = c.grades ?? 76;
    if (passed) {
      const boost = correctCount === exam.totalQuestions ? 6 : 4;
      c.grades = clamp(curGrades + boost, 0, 100);
      c.intelligence = clamp(c.intelligence + 3, 0, 100);
      c.happiness = clamp(c.happiness + 4, 0, 100);
      next = {
        ...next,
        character: c,
        lifeLog: pushLog(
          next,
          'Career',
          `Passed ${exam.title} (${correctCount}/${exam.totalQuestions}) — Grades rose to ${c.grades}%.`
        ),
      };
      return { ok: true, passed: true, state: next, message: `Passed (${correctCount}/5)! Grades are now ${c.grades}%.` };
    } else {
      c.grades = clamp(curGrades - 9, 15, 100);
      c.happiness = clamp(c.happiness - 5, 0, 100);
      next = {
        ...next,
        character: c,
        lifeLog: pushLog(
          next,
          'Career',
          `Failed ${exam.title} (${correctCount}/${exam.totalQuestions}) — Grades dropped to ${c.grades}%.`
        ),
      };
      return { ok: true, passed: false, state: next, message: `Failed (${correctCount}/5). Grades dropped to ${c.grades}%.` };
    }
  }

  // major_milestone exam
  const targetLevel = exam.educationLevelTarget;
  if (targetLevel) {
    if (passed) {
      if (EDUCATION_RANK[targetLevel] > EDUCATION_RANK[c.education]) {
        c.education = targetLevel;
      }
      if (c.enrolledDegree === targetLevel) {
        c.enrolledDegree = null;
        c.educationMonthsLeft = 0;
      }
      c.pendingGraduationLevel = null;
      c.grades = clamp((c.grades ?? 76) + 5, 0, 100);
      c.intelligence = clamp(c.intelligence + 6, 0, 100);
      c.happiness = clamp(c.happiness + 9, 0, 100);
      next = {
        ...next,
        character: c,
        lifeLog: pushLog(
          next,
          'Career',
          `Passed ${exam.title} (${correctCount}/${exam.totalQuestions}) and graduated with ${targetLevel}!`,
          true
        ),
      };
      return { ok: true, passed: true, state: checkAchievements(next), message: `Graduated with ${targetLevel} (${correctCount}/${exam.totalQuestions})!` };
    } else {
      if (c.enrolledDegree === targetLevel) {
        c.enrolledDegree = null;
        c.educationMonthsLeft = 0;
      }
      c.pendingGraduationLevel = targetLevel;
      c.grades = clamp((c.grades ?? 76) - 6, 15, 100);
      c.happiness = clamp(c.happiness - 7, 0, 100);
      next = {
        ...next,
        character: c,
        lifeLog: pushLog(
          next,
          'Career',
          `Did not pass ${exam.title} (${correctCount}/${exam.totalQuestions}). Resit available in Schooling.`
        ),
      };
      return { ok: true, passed: false, state: next, message: `Scored ${correctCount}/${exam.totalQuestions}. Visit Schooling to resit the milestone exam.` };
    }
  }

  return { ok: true, passed, state: next, message: `Exam scored ${correctCount}/${exam.totalQuestions}.` };
}

export function enrollFurtherStudy(
  state: GameState,
  studyId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const def = FURTHER_STUDIES.find((s) => s.id === studyId);
  if (!def) return { ok: false, state, error: 'Program not found.' };
  const completed = state.character.furtherStudiesCompleted ?? [];
  if (completed.includes(studyId)) return { ok: false, state, error: 'Already completed this program.' };
  if (state.character.enrolledStudyId) return { ok: false, state, error: 'Already enrolled in a specialized study.' };
  if (state.character.age < def.minAge) return { ok: false, state, error: `Requires age ${def.minAge}+.` };
  if (EDUCATION_RANK[state.character.education] < EDUCATION_RANK[def.prereq]) {
    return { ok: false, state, error: `Requires ${def.prereq} first.` };
  }

  const res = chargePaymentSource(state, def.tuition, sourceId, 'Bills', `Tuition: ${def.name}`);
  if (!res.ok) return res;

  return {
    ok: true,
    state: {
      ...res.state,
      character: {
        ...res.state.character,
        enrolledStudyId: def.id,
        enrolledStudyMonthsLeft: def.months,
      },
      lifeLog: pushLog(res.state, 'Career', `Enrolled in ${def.name} at ${def.schoolName} (${def.months} mo).`),
    },
  };
}

export function treatHealthCondition(
  state: GameState,
  conditionId: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string; cured?: boolean } {
  const conds = state.character.conditions ?? [];
  const target = conds.find((c) => c.id === conditionId);
  if (!target) return { ok: false, state, error: 'Condition not found.' };

  const hasInsurance = state.utilities.subscriptions.healthInsurance;
  const cost = Math.max(20, Math.round(target.treatmentCost * (hasInsurance ? 0.25 : 1)));
  const res = chargePaymentSource(state, cost, sourceId, 'Bills', `Medical treatment: ${target.name}`);
  if (!res.ok) return res;

  const def = DISEASES_CATALOG.find((d) => d.id === target.defId);
  const recoveryRoll = Math.random() < (def?.recoveryChance ?? 0.8);
  const cured = recoveryRoll && (!target.isChronic || Math.random() < 0.35);

  const nextConditions = cured
    ? conds.filter((c) => c.id !== conditionId)
    : conds.map((c) => (c.id === conditionId ? { ...c, treatedThisMonth: true } : c));

  const nextNotifs = res.state.phone.notifications.map((n) =>
    n.conditionId === conditionId ||
    (getNotificationCategory(n) === 'Health' && n.body.includes(target.name))
      ? { ...n, read: true }
      : n
  );

  return {
    ok: true,
    cured,
    state: {
      ...res.state,
      character: {
        ...res.state.character,
        conditions: nextConditions,
        health: clamp(res.state.character.health + (cured ? 12 : 6), 0, 100),
        happiness: clamp(res.state.character.happiness + (cured ? 6 : 2), 0, 100),
      },
      phone: {
        ...res.state.phone,
        notifications: nextNotifs,
      },
      lifeLog: pushLog(
        res.state,
        'Life',
        cured
          ? `Recovered from ${target.name} after treatment (${formatMoney(cost)}).`
          : `Managed ${target.name} symptoms with doctor care (${formatMoney(cost)}).`
      ),
    },
  };
}

export function joinSpecialCareer(
  state: GameState,
  careerId: SpecialCareerId,
  subBranch?: string
): { ok: boolean; state: GameState; error?: string } {
  const def = SPECIAL_CAREER_DEFS.find((s) => s.id === careerId);
  if (!def) return { ok: false, state, error: 'Career path not found.' };
  if ((state.character.prisonMonthsLeft ?? 0) > 0) return { ok: false, state, error: 'Locked while in prison.' };
  if (state.character.age < def.minAge) return { ok: false, state, error: `Requires age ${def.minAge}+.` };
  if (EDUCATION_RANK[state.character.education] < EDUCATION_RANK[def.requiredEducation]) {
    return { ok: false, state, error: `Requires ${def.requiredEducation}.` };
  }
  if (def.requiredLicense && !(state.character.licenses ?? []).includes(def.requiredLicense)) {
    const licName = LICENSES_CATALOG.find((l) => l.id === def.requiredLicense)?.name || def.requiredLicense;
    return { ok: false, state, error: `Requires ${licName}.` };
  }
  if (def.requiredSkill && state.character.skills[def.requiredSkill.key] < def.requiredSkill.min) {
    return { ok: false, state, error: `Requires ${def.requiredSkill.key} ${def.requiredSkill.min}+.` };
  }

  const starterRanks: Record<SpecialCareerId, string> = {
    music: 'Indie Musician',
    writer: 'Debut Author',
    actor: 'Commercial Extra',
    influencer: 'Micro-Creator',
    sports: 'Reserve Squad Pro',
    politician: 'City Council Member',
    astronaut: 'Orbital Cadet',
    surgeon: 'Surgical Attending',
    criminal: 'Street Associate',
    detective: 'Junior Detective',
    pi: 'Licensed Private Eye',
    fbi: 'FBI Special Agent',
    cia: 'CIA Field Officer',
    lawyer: 'Trial Associate',
    judge: 'Circuit Court Judge',
    military: 'Private First Class',
    royalty: 'Baron / Baroness',
    chef: 'Sous Chef',
    cult: 'Lodge Founder',
    business_mogul: 'Startup Founder',
  };

  const defaultBranch: Partial<Record<SpecialCareerId, string>> = {
    music: 'Pop',
    writer: 'Thriller / Crime',
    sports: 'Premier Football',
    lawyer: 'Criminal Defense',
    politician: 'Independent Coalition',
    military: 'Army Infantry',
    chef: 'Modern French',
    royalty: 'House of Sovereign',
    business_mogul: 'AI & Cloud SaaS',
  };

  const special: SpecialCareerState = {
    id: careerId,
    rankTitle: starterRanks[careerId],
    level: 1,
    reputation: 25,
    monthsActive: 0,
    monthlyBasePay: def.baseMonthlyRetainer,
    casesSolved: 0,
    trialsPresided: 0,
    releases: [],
    subBranch: subBranch || defaultBranch[careerId],
    hasAgent: false,
    recordLabel: careerId === 'music' ? 'Independent (Keep 100%)' : undefined,
    wins: 0,
    losses: 0,
    awards: 0,
    approvalRating: careerId === 'politician' || careerId === 'royalty' ? 58 : undefined,
  };

  const initialLawyerCases =
    careerId === 'lawyer'
      ? LEGAL_CASES_BANK.slice(0, 3).map((tpl) => ({
          ...tpl,
          id: uid('lcase'),
          clues: tpl.clues.map((cl) => ({ ...cl, discovered: false })),
          selectedTheoryIndex: null,
          status: 'open' as const,
        }))
      : state.activeLegalCases ?? [];

  const exclusiveTracks: SpecialCareerId[] = ['politician', 'royalty', 'astronaut', 'surgeon', 'judge', 'military', 'fbi', 'cia'];
  const clearsDayJob = exclusiveTracks.includes(careerId) && state.job !== null;
  const resignLog = clearsDayJob ? ` Resigned from ${state.job?.title} due to full-time duties.` : '';

  return {
    ok: true,
    state: {
      ...state,
      job: exclusiveTracks.includes(careerId) ? null : state.job,
      specialCareer: special,
      executiveBoard:
        careerId === 'business_mogul'
          ? initExecutiveBoard(subBranch || 'AI & Cloud SaaS', `${state.character.lastName} Ventures`)
          : state.executiveBoard,
      pendingCourtCases: careerId === 'judge' && (!state.pendingCourtCases || state.pendingCourtCases.length === 0)
        ? generateCourtDocket(3)
        : state.pendingCourtCases,
      activeLegalCases: initialLawyerCases,
      lifeLog: pushLog(state, 'Career', `Entered special career track: ${def.title} (${special.rankTitle}).${resignLog}`, true),
    },
  };
}

export function leaveSpecialCareer(state: GameState): GameState {
  if (!state.specialCareer) return state;
  return {
    ...state,
    specialCareer: null,
    lifeLog: pushLog(state, 'Career', `Stepped away from ${state.specialCareer.rankTitle} career.`),
  };
}

export function performPrisonAction(
  state: GameState,
  action: 'behavior' | 'appeal' | 'escape',
  sourceId: string
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const left = state.character.prisonMonthsLeft ?? 0;
  if (left <= 0) return { ok: false, state, error: 'You are not incarcerated.' };

  let next = { ...state };
  const c = { ...next.character };

  if (action === 'behavior') {
    if (c.energy < 15) return { ok: false, state, error: 'Too fatigued today.' };
    c.energy = clamp(c.energy - 15, 0, 100);
    const reduced = Math.max(0, left - 1);
    c.prisonMonthsLeft = reduced;
    c.happiness = clamp(c.happiness + 3, 0, 100);
    next = {
      ...next,
      character: c,
      lifeLog: pushLog(
        next,
        'Life',
        reduced === 0 ? 'Granted early parole for model prison behavior!' : `Earned 1 month off sentence for good behavior (${reduced} mo left).`
      ),
    };
    return { ok: true, state: next, message: reduced === 0 ? 'Paroled!' : '1 month shaved off sentence!' };
  }

  if (action === 'appeal') {
    const res = chargePaymentSource(next, 1500, sourceId, 'Bills', 'Prison sentence legal appeal');
    if (!res.ok) return res;
    next = res.state;
    const won = Math.random() < 0.45;
    if (won) {
      next = {
        ...next,
        character: { ...next.character, prisonMonthsLeft: 0, happiness: clamp(next.character.happiness + 15, 0, 100) },
        lifeLog: pushLog(next, 'Life', 'Appellate court overturned your sentence — walked free immediately!'),
      };
      return { ok: true, state: next, message: 'Appeal succeeded — you are free!' };
    }
    const shaved = Math.max(1, Math.floor(left / 2));
    next = {
      ...next,
      character: { ...next.character, prisonMonthsLeft: shaved },
      lifeLog: pushLog(next, 'Life', `Appeal denied full release, but reduced sentence to ${shaved} months.`),
    };
    return { ok: true, state: next, message: `Sentence reduced to ${shaved} months.` };
  }

  // escape attempt
  const odds = clamp(0.22 + (c.skills.fitness + c.intelligence) / 420, 0.2, 0.62);
  const escaped = Math.random() < odds;
  if (escaped) {
    c.prisonMonthsLeft = 0;
    c.notoriety = clamp((c.notoriety ?? 0) + 25, 0, 100);
    c.happiness = clamp(c.happiness + 14, 0, 100);
    next = {
      ...next,
      character: c,
      lifeLog: pushLog(next, 'Life', 'Pulled off a daring prison break! (+25% Police Heat).'),
    };
    return { ok: true, state: next, message: 'Prison break succeeded! Stay low!' };
  } else {
    c.prisonMonthsLeft = left + 6;
    c.health = clamp(c.health - 12, 0, 100);
    c.happiness = clamp(c.happiness - 10, 0, 100);
    next = {
      ...next,
      character: c,
      lifeLog: pushLog(next, 'Life', 'Escape attempt foiled! +6 months added to sentence.'),
    };
    return { ok: false, state: next, error: 'Caught escaping! +6 months added.' };
  }
}

export function performSpecialCareerAction(
  state: GameState,
  action: string,
  payload?: {
    title?: string;
    opId?: string;
    caseId?: string;
    verdict?: 'guilty' | 'not_guilty' | 'dismiss';
    branch?: string;
    severity?: 'lenient' | 'standard' | 'maximum';
  }
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const sc = state.specialCareer;
  if (!sc) return { ok: false, state, error: 'No active special career.' };
  if ((state.character.prisonMonthsLeft ?? 0) > 0) {
    return { ok: false, state, error: `Incarcerated (${state.character.prisonMonthsLeft} months left).` };
  }
  const freeActions = ['preside_verdict', 'lay_low', 'set_branch', 'hire_agent', 'sign_label'];
  if (state.character.energy < 15 && !freeActions.includes(action)) {
    return { ok: false, state, error: 'Low energy — rest or advance a day first.' };
  }

  let next = { ...state };
  const c = { ...next.character };
  let updatedSc: SpecialCareerState = { ...sc };

  if (action === 'set_branch' && payload?.branch) {
    updatedSc.subBranch = payload.branch;
    return {
      ok: true,
      state: { ...next, specialCareer: updatedSc },
      message: `Switched focus to ${payload.branch}`,
    };
  }

  if (action === 'hire_agent') {
    const primaryAcc = next.accounts.find((a) => a.isPrimary) || next.accounts[0];
    if (!primaryAcc) return { ok: false, state, error: 'No bank account found.' };
    const fee = 2500;
    const payRes = chargePaymentSource(next, fee, primaryAcc.id, 'Bills', 'Talent agent retainer');
    if (!payRes.ok) return payRes;
    updatedSc.hasAgent = true;
    updatedSc.reputation = clamp(updatedSc.reputation + 8, 0, 100);
    return {
      ok: true,
      state: { ...payRes.state, specialCareer: updatedSc, lifeLog: pushLog(payRes.state, 'Career', 'Signed with a top talent agent (+8 Reputation, boosted booking & deals).') },
      message: 'Signed with a top talent agent!',
    };
  }

  // 1. MUSIC ARTIST (Genres, Record Labels, Singles, EPs, Albums, Music Videos, Tours)
  if (sc.id === 'music') {
    if (action === 'sign_label' && payload?.branch) {
      if (payload.branch.includes('Major') && updatedSc.reputation < 45) {
        return { ok: false, state, error: 'Major record label requires 45+ Music Reputation.' };
      }
      updatedSc.recordLabel = payload.branch;
      const advance = payload.branch.includes('Major') ? 35000 : payload.branch.includes('Pulse') ? 8500 : 0;
      if (advance > 0) next = creditAccount(next, advance, null, 'Salary', `Record deal signing bonus: ${payload.branch}`);
      return {
        ok: true,
        state: {
          ...next,
          specialCareer: updatedSc,
          lifeLog: pushLog(next, 'Career', `Signed with ${payload.branch}${advance > 0 ? ` (+${formatMoney(advance)} advance)` : ''}.`),
        },
        message: `Signed with ${payload.branch}!`,
      };
    }

    if (action === 'write_single' || action === 'record_ep' || action === 'record_album' || action === 'music_video') {
      const isAlbum = action === 'record_album';
      const isEp = action === 'record_ep';
      const isVideo = action === 'music_video';
      const genre = payload?.branch || updatedSc.subBranch || 'Pop';
      const title =
        payload?.title?.trim() ||
        (isAlbum ? `${genre} Horizons LP` : isEp ? `Late Night Sessions EP` : isVideo ? `Neon Visuals (MV)` : `Midnight Pulse`);
      const labelBoost = updatedSc.recordLabel?.includes('Major') ? 1.55 : updatedSc.recordLabel?.includes('Pulse') ? 1.25 : 1;
      const labelCut = updatedSc.recordLabel?.includes('Major') ? 0.72 : updatedSc.recordLabel?.includes('Pulse') ? 0.85 : 1;
      const agentBoost = updatedSc.hasAgent ? 1.2 : 1;

      const quality = Math.round(clamp(c.skills.creativity * 0.65 + updatedSc.reputation * 0.3 + Math.random() * 22, 25, 100));
      const baseRoyalty = isAlbum ? 720 : isEp ? 420 : isVideo ? 290 : 220;
      const royalty = Math.round(baseRoyalty * (quality / 50) * (1 + (c.fame ?? 0) / 35) * labelBoost * labelCut * agentBoost);
      const upfront = Math.round(royalty * (isAlbum ? 4 : isEp ? 3 : 2));
      const cert: 'Platinum' | 'Gold' | undefined = quality >= 92 ? 'Platinum' : quality >= 80 ? 'Gold' : undefined;

      next = creditAccount(next, upfront, null, 'Salary', `Music release advance: ${title}`);
      const kind: 'Single' | 'EP' | 'Album' | 'Music Video' = isAlbum ? 'Album' : isEp ? 'EP' : isVideo ? 'Music Video' : 'Single';
      updatedSc.releases = [
        { id: uid('rel'), title, kind, genre, certification: cert, year: next.economy.year, qualityScore: quality, monthlyRoyalty: royalty, earningsTotal: upfront },
        ...updatedSc.releases,
      ].slice(0, 14);
      updatedSc.reputation = clamp(updatedSc.reputation + (isAlbum ? 12 : isEp ? 9 : 6), 0, 100);
      updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
      updatedSc.rankTitle = ['Indie Musician', 'Trending Artist', 'Chart Topper', 'Arena Headliner', 'Global Icon'][updatedSc.level - 1];
      if (cert) updatedSc.awards = (updatedSc.awards ?? 0) + 1;
      c.fame = clamp((c.fame ?? 0) + (isAlbum ? 11 : 6), 0, 100);
      c.energy = clamp(c.energy - (isAlbum ? 28 : 18), 0, 100);
      c.skills = { ...c.skills, creativity: clamp(c.skills.creativity + 3, 0, 100) };
      next = {
        ...next,
        character: c,
        specialCareer: updatedSc,
        lifeLog: pushLog(next, 'Career', `Dropped ${genre} ${kind} "${title}" (${quality}/100${cert ? ` · ${cert}!` : ''}, +${formatMoney(upfront)}).`),
      };
      return { ok: true, state: next, message: `Released "${title}"${cert ? ` (${cert}!)` : ''}! +${formatMoney(upfront)}` };
    }

    if (action === 'concert_tour') {
      const agentMult = updatedSc.hasAgent ? 1.25 : 1;
      const gate = Math.round((950 + (c.fame ?? 0) * 180 + updatedSc.reputation * 55) * (0.85 + Math.random() * 0.5) * agentMult);
      next = creditAccount(next, gate, null, 'Salary', `World tour live concert payout`);
      c.energy = clamp(c.energy - 26, 0, 100);
      c.happiness = clamp(c.happiness + 8, 0, 100);
      c.fame = clamp((c.fame ?? 0) + 7, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Sold out concert tour stop earning ${formatMoney(gate)}!`) };
      return { ok: true, state: next, message: `Tour earned ${formatMoney(gate)}!` };
    }
  }

  // 2. BOOK WRITER (Genres, Publish Book, Book Tour, Sell Film Rights)
  if (sc.id === 'writer') {
    if (action === 'draft_book') {
      const genre = payload?.branch || updatedSc.subBranch || 'Thriller / Crime';
      const title = payload?.title?.trim() || `The Meridian Cipher`;
      const quality = Math.round(clamp(c.skills.creativity * 0.62 + c.intelligence * 0.25 + Math.random() * 20, 28, 100));
      const royalty = Math.round(350 * (quality / 50) * (1 + updatedSc.reputation / 38) * (updatedSc.hasAgent ? 1.2 : 1));
      const advance = Math.round(royalty * 4.5);
      const cert: 'Bestseller' | undefined = quality >= 82 ? 'Bestseller' : undefined;
      next = creditAccount(next, advance, null, 'Salary', `Book publishing advance: ${title}`);
      updatedSc.releases = [
        { id: uid('rel'), title, kind: 'Book' as const, genre, certification: cert, year: next.economy.year, qualityScore: quality, monthlyRoyalty: royalty, earningsTotal: advance },
        ...updatedSc.releases,
      ].slice(0, 14);
      updatedSc.reputation = clamp(updatedSc.reputation + 10, 0, 100);
      updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
      updatedSc.rankTitle = ['Debut Author', 'Published Novelist', 'Bestselling Author', 'Award Laureate', 'Literary Legend'][updatedSc.level - 1];
      if (cert) updatedSc.awards = (updatedSc.awards ?? 0) + 1;
      c.fame = clamp((c.fame ?? 0) + 7, 0, 100);
      c.energy = clamp(c.energy - 24, 0, 100);
      c.skills = { ...c.skills, creativity: clamp(c.skills.creativity + 3, 0, 100) };
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Published ${genre} book "${title}" (${quality}/100${cert ? ' · Bestseller!' : ''}, +${formatMoney(advance)}).`) };
      return { ok: true, state: next, message: `Published "${title}"! +${formatMoney(advance)}` };
    }
    if (action === 'book_tour') {
      const fee = Math.round(750 + updatedSc.reputation * 38 + (c.fame ?? 0) * 45);
      next = creditAccount(next, fee, null, 'Salary', 'Author book signing tour');
      c.energy = clamp(c.energy - 18, 0, 100);
      c.fame = clamp((c.fame ?? 0) + 4, 0, 100);
      updatedSc.reputation = clamp(updatedSc.reputation + 4, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Hosted national book signing tour (+${formatMoney(fee)}).`) };
      return { ok: true, state: next, message: `Book tour earned ${formatMoney(fee)}!` };
    }
    if (action === 'film_rights') {
      if (updatedSc.releases.length === 0) return { ok: false, state, error: 'Publish at least one book first.' };
      const best = [...updatedSc.releases].sort((a, b) => b.qualityScore - a.qualityScore)[0];
      const payout = Math.round(12000 + best.qualityScore * 450 + (c.fame ?? 0) * 800);
      next = creditAccount(next, payout, null, 'Salary', `Film adaptation rights: ${best.title}`);
      c.energy = clamp(c.energy - 15, 0, 100);
      c.fame = clamp((c.fame ?? 0) + 8, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Sold film adaptation rights to "${best.title}" for ${formatMoney(payout)}!`) };
      return { ok: true, state: next, message: `Sold film rights for ${formatMoney(payout)}!` };
    }
  }

  // 3. ACTOR (Method Prep, Commercial, TV Series, Blockbuster)
  if (sc.id === 'actor') {
    if (action === 'acting_class') {
      c.skills = { ...c.skills, communication: clamp(c.skills.communication + 4, 0, 100), creativity: clamp(c.skills.creativity + 3, 0, 100) };
      c.energy = clamp(c.energy - 16, 0, 100);
      updatedSc.reputation = clamp(updatedSc.reputation + 3, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', 'Completed screen acting & script workshop (+4 Comm, +3 Creativity).') };
      return { ok: true, state: next, message: '+4 Communication & sharp audition readiness!' };
    }
    const isBlockbuster = action === 'audition_blockbuster';
    const isSeries = action === 'audition_series';
    if (isBlockbuster && updatedSc.reputation < 45) {
      return { ok: false, state, error: 'Build 45+ Acting Reputation first.' };
    }
    const title =
      payload?.title?.trim() ||
      (isBlockbuster ? 'Horizon Protocol (Blockbuster)' : isSeries ? 'Metro Precinct S1' : 'Luxury Watch Spot');
    const agentBonus = updatedSc.hasAgent ? 0.14 : 0;
    const success = Math.random() < clamp((c.looks + c.skills.communication + updatedSc.reputation) / 220 + agentBonus, 0.38, 0.94);
    c.energy = clamp(c.energy - 20, 0, 100);
    if (!success) {
      next = { ...next, character: c, lifeLog: pushLog(next, 'Career', `Auditioned for "${title}" — casting went another direction.`) };
      return { ok: true, state: next, message: 'Callback missed — hire an agent or train skills!' };
    }
    const pay = isBlockbuster
      ? Math.round(32000 + (c.fame ?? 0) * 2100)
      : isSeries
      ? Math.round(9500 + updatedSc.reputation * 180)
      : Math.round(2400 + updatedSc.reputation * 70);
    const royalty = isBlockbuster ? Math.round(pay * 0.045) : Math.round(pay * 0.02);
    const hit = Math.random() < 0.35 + updatedSc.reputation / 200;
    const cert: 'Blockbuster' | undefined = isBlockbuster && hit ? 'Blockbuster' : undefined;
    next = creditAccount(next, pay, null, 'Salary', `Acting fee: ${title}`);
    updatedSc.releases = [
      { id: uid('rel'), title, kind: 'Film' as const, certification: cert, year: next.economy.year, qualityScore: hit ? 88 : 74, monthlyRoyalty: royalty, earningsTotal: pay },
      ...updatedSc.releases,
    ].slice(0, 14);
    updatedSc.reputation = clamp(updatedSc.reputation + (isBlockbuster ? 14 : isSeries ? 9 : 6), 0, 100);
    updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
    updatedSc.rankTitle = ['Commercial Extra', 'TV Supporting Cast', 'Lead Series Actor', 'Box Office Star', 'Academy Icon'][updatedSc.level - 1];
    if (cert) updatedSc.awards = (updatedSc.awards ?? 0) + 1;
    c.fame = clamp((c.fame ?? 0) + (isBlockbuster ? 14 : 7), 0, 100);
    c.skills = { ...c.skills, communication: clamp(c.skills.communication + 3, 0, 100) };
    next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Booked "${title}" for ${formatMoney(pay)}${cert ? ' (Box Office Hit!)' : ''}!`) };
    return { ok: true, state: next, message: `Booked "${title}"! +${formatMoney(pay)}` };
  }

  // 4. INFLUENCER / CREATOR
  if (sc.id === 'influencer') {
    if (action === 'film_video' || action === 'collab_stream') {
      const isCollab = action === 'collab_stream';
      const title = payload?.title?.trim() || (isCollab ? 'Creator Crossover Podcast' : '24-Hour City Challenge');
      const viral = Math.random() < clamp(0.28 + c.skills.creativity / 180, 0.25, 0.72);
      const gainFollowers = Math.round((viral ? 8500 : 1200) * (1 + updatedSc.level * 0.6));
      const adRev = Math.round((320 + next.phone.socialFollowers * 0.025) * (viral ? 2.4 : 1));
      next = creditAccount(next, adRev, null, 'Salary', `Creator ad revenue: ${title}`);
      updatedSc.releases = [
        { id: uid('rel'), title, kind: 'Video' as const, year: next.economy.year, qualityScore: viral ? 92 : 74, monthlyRoyalty: Math.round(adRev * 0.15), earningsTotal: adRev },
        ...updatedSc.releases,
      ].slice(0, 14);
      updatedSc.reputation = clamp(updatedSc.reputation + (viral ? 11 : 6), 0, 100);
      updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
      updatedSc.rankTitle = ['Micro-Creator', 'Rising Streamer', 'Verified Partner', 'Viral Megastar', 'Global Media Mogul'][updatedSc.level - 1];
      c.fame = clamp((c.fame ?? 0) + (viral ? 9 : 4), 0, 100);
      c.energy = clamp(c.energy - 18, 0, 100);
      c.skills = { ...c.skills, creativity: clamp(c.skills.creativity + 3, 0, 100) };
      next = {
        ...next,
        character: c,
        specialCareer: updatedSc,
        phone: { ...next.phone, socialFollowers: next.phone.socialFollowers + gainFollowers },
        lifeLog: pushLog(next, 'Career', `${viral ? 'VIRAL HIT: ' : ''}Published "${title}" (+${gainFollowers.toLocaleString()} followers, +${formatMoney(adRev)}).`),
      };
      return { ok: true, state: next, message: `${viral ? 'Viral hit! ' : ''}+${formatMoney(adRev)} & +${gainFollowers.toLocaleString()} followers` };
    }
    if (action === 'sponsor_merch') {
      const deal = Math.round(900 + next.phone.socialFollowers * 0.05 + (c.fame ?? 0) * 180);
      next = creditAccount(next, deal, null, 'Salary', 'Creator sponsorship & merch drop');
      c.energy = clamp(c.energy - 16, 0, 100);
      next = { ...next, character: c, lifeLog: pushLog(next, 'Career', `Launched merch & brand sponsor drop for ${formatMoney(deal)}!`) };
      return { ok: true, state: next, message: `Deal netted ${formatMoney(deal)}!` };
    }
  }

  // 5. PRO SPORTS (Leagues, Training, Matchday, Contract Negotiation, Endorsement)
  if (sc.id === 'sports') {
    if (action === 'train_pro') {
      c.skills = { ...c.skills, fitness: clamp(c.skills.fitness + 5, 0, 100) };
      c.health = clamp(c.health + 2, 0, 100);
      c.energy = clamp(c.energy - 20, 0, 100);
      updatedSc.reputation = clamp(updatedSc.reputation + 4, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Completed ${updatedSc.subBranch || 'Pro'} training drill (+5 Fitness).`) };
      return { ok: true, state: next, message: '+5 Fitness & sharp match form!' };
    }
    if (action === 'negotiate_contract') {
      if (updatedSc.reputation < 40) return { ok: false, state, error: 'Build 40+ League Reputation first.' };
      const bump = Math.round(updatedSc.monthlyBasePay * 1.28);
      updatedSc.monthlyBasePay = bump;
      c.energy = clamp(c.energy - 15, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Renegotiated ${updatedSc.subBranch || 'Pro'} contract to ${formatMoney(bump)}/mo!`) };
      return { ok: true, state: next, message: `New salary: ${formatMoney(bump)}/mo!` };
    }
    if (action === 'play_match') {
      const win = Math.random() < clamp((c.skills.fitness + updatedSc.reputation) / 160, 0.35, 0.9);
      const bonus = win ? Math.round(3000 + updatedSc.level * 2600) : 850;
      next = creditAccount(next, bonus, null, 'Salary', win ? `${updatedSc.subBranch || 'Pro'} victory bonus` : 'Pro match appearance fee');
      c.energy = clamp(c.energy - 24, 0, 100);
      if (win) updatedSc.wins = (updatedSc.wins ?? 0) + 1;
      else updatedSc.losses = (updatedSc.losses ?? 0) + 1;
      updatedSc.reputation = clamp(updatedSc.reputation + (win ? 8 : 2), 0, 100);
      updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
      updatedSc.rankTitle = ['Reserve Squad Pro', 'First-Team Starter', 'League All-Star', 'Club Captain', 'World Championship MVP'][updatedSc.level - 1];
      updatedSc.monthlyBasePay = Math.max(updatedSc.monthlyBasePay, Math.round(3800 * updatedSc.level * 1.4));
      c.fame = clamp((c.fame ?? 0) + (win ? 5 : 1), 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', win ? `Won ${updatedSc.subBranch || 'Pro'} fixture! +${formatMoney(bonus)}.` : `Fought tough fixture (+${formatMoney(bonus)}).`) };
      return { ok: true, state: next, message: win ? `Victory! +${formatMoney(bonus)}` : `Match complete (+${formatMoney(bonus)})` };
    }
    if (action === 'endorsement') {
      const deal = Math.round(4800 + (c.fame ?? 0) * 750 * (updatedSc.hasAgent ? 1.25 : 1));
      next = creditAccount(next, deal, null, 'Salary', 'Athletic apparel sponsorship deal');
      c.energy = clamp(c.energy - 10, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Signed sports brand endorsement for ${formatMoney(deal)}.`) };
      return { ok: true, state: next, message: `Signed endorsement for ${formatMoney(deal)}!` };
    }
  }

  // 6. POLITICIAN (Mayor -> Governor -> Senator -> President)
  if (sc.id === 'politician') {
    const approval = updatedSc.approvalRating ?? 54;
    if (action === 'campaign_rally') {
      const gain = Math.round(4 + Math.random() * 6);
      updatedSc.approvalRating = clamp(approval + gain, 5, 99);
      updatedSc.reputation = clamp(updatedSc.reputation + 6, 0, 100);
      c.energy = clamp(c.energy - 20, 0, 100);
      c.skills = { ...c.skills, communication: clamp(c.skills.communication + 2, 0, 100) };
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Delivered town-hall speech (+${gain}% Approval -> ${updatedSc.approvalRating}%).`) };
      return { ok: true, state: next, message: `Approval rose to ${updatedSc.approvalRating}%!` };
    }
    if (action === 'pass_bill') {
      const billTitle = payload?.title?.trim() || 'Infrastructure & Clean Grid Act';
      const passed = Math.random() < clamp((approval + c.skills.communication) / 145, 0.4, 0.92);
      c.energy = clamp(c.energy - 22, 0, 100);
      if (passed) {
        updatedSc.releases = [
          { id: uid('rel'), title: billTitle, kind: 'Law' as const, year: next.economy.year, qualityScore: 84, monthlyRoyalty: 0, earningsTotal: 2500 },
          ...updatedSc.releases,
        ].slice(0, 14);
        updatedSc.approvalRating = clamp(approval + 6, 5, 99);
        updatedSc.reputation = clamp(updatedSc.reputation + 8, 0, 100);
        next = creditAccount(next, 2500, null, 'Salary', `Legislative leadership stipend (${billTitle})`);
        next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Passed landmark bill: "${billTitle}"!`) };
        return { ok: true, state: next, message: `Passed "${billTitle}"!` };
      } else {
        updatedSc.approvalRating = clamp(approval - 4, 5, 99);
        next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Bill "${billTitle}" stalled in committee (-4% Approval).`) };
        return { ok: true, state: next, message: 'Bill defeated in vote — build coalition support.' };
      }
    }
    if (action === 'run_higher_office') {
      if (updatedSc.level >= 5) return { ok: false, state, error: 'You already hold the highest national office!' };
      if (approval < 58 || updatedSc.reputation < 40) {
        return { ok: false, state, error: 'Need 58%+ Approval Rating and 40+ Reputation to win higher election.' };
      }
      updatedSc.level += 1;
      updatedSc.rankTitle = ['City Council Member', 'City Mayor', 'State Governor', 'National Senator', 'President / Prime Minister'][updatedSc.level - 1];
      updatedSc.monthlyBasePay = Math.round(4800 * Math.pow(1.42, updatedSc.level - 1));
      c.fame = clamp((c.fame ?? 0) + 15, 0, 100);
      c.energy = clamp(c.energy - 30, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Elected ${updatedSc.rankTitle}! (${formatMoney(updatedSc.monthlyBasePay)}/mo).`) };
      return { ok: true, state: next, message: `Elected ${updatedSc.rankTitle}!` };
    }
  }

  // 7. ASTRONAUT (Zero-G Sim, Spacewalk, Lunar Mission)
  if (sc.id === 'astronaut') {
    if (action === 'zero_g_sim') {
      c.skills = { ...c.skills, fitness: clamp(c.skills.fitness + 4, 0, 100), tech: clamp(c.skills.tech + 4, 0, 100) };
      c.energy = clamp(c.energy - 20, 0, 100);
      updatedSc.reputation = clamp(updatedSc.reputation + 5, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', 'Passed centrifuge & EVA spacewalk simulator (+4 Fit, +4 Tech).') };
      return { ok: true, state: next, message: 'Flight certification scores improved!' };
    }
    const isDeepSpace = action === 'lunar_mission';
    if (isDeepSpace && updatedSc.reputation < 50) {
      return { ok: false, state, error: 'Requires 50+ Mission Reputation for Deep Space command.' };
    }
    const missionName = isDeepSpace ? 'Artemis Lunar Research Expedition' : 'ISS Solar Array EVA Repair';
    const hazardBonus = Math.round((isDeepSpace ? 26000 : 8500) * (1 + updatedSc.level * 0.25));
    next = creditAccount(next, hazardBonus, null, 'Salary', `Spaceflight mission hazard pay: ${missionName}`);
    updatedSc.casesSolved += 1;
    updatedSc.reputation = clamp(updatedSc.reputation + (isDeepSpace ? 15 : 9), 0, 100);
    updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
    updatedSc.rankTitle = ['Orbital Cadet', 'Flight Engineer', 'Payload Specialist', 'Mission Commander', 'Chief Lunar Astronaut'][updatedSc.level - 1];
    updatedSc.monthlyBasePay = Math.round(7900 * (1 + (updatedSc.level - 1) * 0.28));
    updatedSc.releases = [
      { id: uid('rel'), title: missionName, kind: 'Mission' as const, year: next.economy.year, qualityScore: 95, monthlyRoyalty: 0, earningsTotal: hazardBonus },
      ...updatedSc.releases,
    ].slice(0, 14);
    c.fame = clamp((c.fame ?? 0) + (isDeepSpace ? 14 : 6), 0, 100);
    c.energy = clamp(c.energy - 28, 0, 100);
    next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Completed ${missionName} (+${formatMoney(hazardBonus)} hazard pay).`) };
    return { ok: true, state: next, message: `Mission success! +${formatMoney(hazardBonus)}` };
  }

  // 8. CHIEF SURGEON
  if (sc.id === 'surgeon') {
    const isComplex = action === 'complex_surgery';
    const procName = isComplex ? 'Microvascular Neuro-Cardiac Bypass' : 'Emergency Trauma Laparotomy';
    const odds = clamp((c.intelligence + c.skills.tech + updatedSc.reputation) / 215, 0.58, 0.96);
    c.energy = clamp(c.energy - 24, 0, 100);
    if (Math.random() < odds) {
      const fee = isComplex ? 14500 : 4800;
      next = creditAccount(next, fee, null, 'Salary', `Surgical fee: ${procName}`);
      updatedSc.casesSolved += 1;
      updatedSc.reputation = clamp(updatedSc.reputation + (isComplex ? 10 : 6), 0, 100);
      updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
      updatedSc.rankTitle = ['Surgical Attending', 'Senior Trauma Surgeon', 'Cardiothoracic Lead', 'Director of Surgery', 'World-Renowned Chief Surgeon'][updatedSc.level - 1];
      updatedSc.monthlyBasePay = Math.round(13200 * (1 + (updatedSc.level - 1) * 0.28));
      updatedSc.releases = [
        { id: uid('rel'), title: procName, kind: 'Surgery' as const, year: next.economy.year, qualityScore: 94, monthlyRoyalty: 0, earningsTotal: fee },
        ...updatedSc.releases,
      ].slice(0, 14);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Successful ${procName} (+${formatMoney(fee)}).`) };
      return { ok: true, state: next, message: `Patient saved! +${formatMoney(fee)}` };
    } else {
      updatedSc.reputation = clamp(updatedSc.reputation - 5, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Complications during ${procName} — morbidity review filed (-5 Rep).`) };
      return { ok: true, state: next, message: 'Surgical complication — review & recover.' };
    }
  }

  // 9. DETECTIVE / PI / FBI / CIA / LAWYER (Specific Interactive Operations!)
  if (sc.id === 'detective' || sc.id === 'pi' || sc.id === 'fbi' || sc.id === 'cia' || sc.id === 'lawyer') {
    const isHighRisk = action === 'high_stakes_op';
    const opLabel = payload?.title?.trim() || (isHighRisk ? 'High-Stakes Task Force Operation' : 'Active Case Investigation');
    const solved = Math.random() < clamp((c.intelligence + c.skills.communication + updatedSc.reputation) / (isHighRisk ? 225 : 195), 0.45, 0.96);
    c.energy = clamp(c.energy - (isHighRisk ? 28 : 20), 0, 100);
    if (!solved) {
      if (isHighRisk) updatedSc.reputation = clamp(updatedSc.reputation - 4, 0, 100);
      next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `${sc.rankTitle}: "${opLabel}" hit a setback — gathering new leads.`) };
      return { ok: true, state: next, message: 'Lead went cold — sharpen skills & try again.' };
    }
    const feeMap: Record<string, number> = { detective: 1450, pi: 2800, fbi: 3600, cia: 5400, lawyer: 7500 };
    const bonus = Math.round((feeMap[sc.id] || 1500) * (1 + updatedSc.level * 0.38) * (isHighRisk ? 2.1 : 1));
    next = creditAccount(next, bonus, null, 'Salary', `${sc.rankTitle} clearance: ${opLabel}`);
    updatedSc.casesSolved += 1;
    updatedSc.reputation = clamp(updatedSc.reputation + (isHighRisk ? 11 : 7), 0, 100);
    updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
    const rankTables: Record<string, string[]> = {
      detective: ['Junior Detective', 'Homicide Detective', 'Lead Inspector', 'Chief of Detectives', 'Commissioner'],
      pi: ['Licensed Private Eye', 'Corporate Investigator', 'Senior Surveillance Specialist', 'Elite Inquiry Agency', 'Master Sleuth'],
      fbi: ['FBI Special Agent', 'Senior Task Force Agent', 'Counter-Terror Lead', 'Assistant Director', 'FBI Deputy Director'],
      cia: ['CIA Field Officer', 'Station Operations Chief', 'Covert Intelligence Lead', 'Director of Clandestine Ops', 'Deputy CIA Director'],
      lawyer: ['Trial Associate', 'Litigation Counsel', 'Senior Trial Attorney', 'Managing Law Partner', 'Supreme Appellate Counsel'],
    };
    updatedSc.rankTitle = rankTables[sc.id][updatedSc.level - 1];
    updatedSc.monthlyBasePay = Math.round((SPECIAL_CAREER_DEFS.find((d) => d.id === sc.id)?.baseMonthlyRetainer ?? 5000) * (1 + (updatedSc.level - 1) * 0.35));
    c.skills = { ...c.skills, communication: clamp(c.skills.communication + 2, 0, 100) };
    next = { ...next, character: c, specialCareer: updatedSc, lifeLog: pushLog(next, 'Career', `Closed ${opLabel} (+${formatMoney(bonus)}).`) };
    return { ok: true, state: next, message: `${opLabel} closed! +${formatMoney(bonus)}` };
  }

  // 10. JUDGE — COURTROOM TRIALS WITH SENTENCING SEVERITY
  if (sc.id === 'judge' && action === 'preside_verdict' && payload?.caseId && payload.verdict) {
    const cases = next.pendingCourtCases ?? [];
    const targetCase = cases.find((k) => k.id === payload.caseId);
    if (!targetCase) return { ok: false, state, error: 'Court case not found on docket.' };

    const fairGuilty = targetCase.evidenceStrength >= 65;
    const goodRuling =
      (payload.verdict === 'guilty' && fairGuilty) ||
      (payload.verdict === 'not_guilty' && !fairGuilty) ||
      (payload.verdict === 'dismiss' && targetCase.evidenceStrength < 55);

    const sev = payload.severity ?? 'standard';
    const sevLabel = sev === 'maximum' ? 'Maximum Penalty' : sev === 'lenient' ? 'Lenient / Probation' : 'Standard Guideline';
    const sevMult = sev === 'maximum' ? 1.5 : sev === 'lenient' ? 0.5 : 1;

    const stipend = 2100;
    next = creditAccount(next, stipend, null, 'Salary', `Judicial bench ruling: ${targetCase.docketNo}`);
    updatedSc.trialsPresided += 1;
    updatedSc.reputation = clamp(updatedSc.reputation + (goodRuling ? 7 : -3), 0, 100);
    updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 22));
    updatedSc.rankTitle = ['Circuit Court Judge', 'District Judge', 'Appellate Justice', 'Chief High Court Judge', 'Supreme Court Justice'][updatedSc.level - 1];
    updatedSc.monthlyBasePay = Math.round(11800 * (1 + (updatedSc.level - 1) * 0.25));

    const verdictText =
      payload.verdict === 'guilty'
        ? `Ruled GUILTY (${sevLabel}) on ${targetCase.defendantName} — ${formatMoney(Math.round(targetCase.recommendedFine * sevMult))} fine${targetCase.recommendedYears > 0 ? ` & ${Math.max(1, Math.round(targetCase.recommendedYears * sevMult))}y prison` : ''}.`
        : payload.verdict === 'not_guilty'
        ? `Acquitted ${targetCase.defendantName} (${targetCase.docketNo}) as NOT GUILTY.`
        : `Dismissed ${targetCase.docketNo} upon evidentiary review.`;

    const remaining = cases.filter((k) => k.id !== payload.caseId);
    const refreshed = remaining.length < 2 ? [...remaining, ...generateCourtDocket(2)] : remaining;

    next = {
      ...next,
      specialCareer: updatedSc,
      pendingCourtCases: refreshed,
      lifeLog: pushLog(next, 'Career', verdictText),
    };
    return { ok: true, state: next, message: `Verdict recorded (+${formatMoney(stipend)} bench fee).` };
  }

  // 11. CRIMINAL UNDERWORLD
  if (sc.id === 'criminal') {
    if (action === 'lay_low') {
      c.notoriety = Math.max(0, (c.notoriety ?? 0) - 18);
      next = { ...next, character: c, lifeLog: pushLog(next, 'Life', 'Stayed off the grid to cool police heat (-18% Heat).') };
      return { ok: true, state: next, message: 'Police heat cooled down.' };
    }
    const op: UnderworldOp | undefined = UNDERWORLD_OPS.find((o) => o.id === payload?.opId);
    if (!op) return { ok: false, state, error: 'Operation not found.' };
    if (updatedSc.level < op.minLevel) return { ok: false, state, error: `Requires Syndicate Tier ${op.minLevel}+.` };

    const heatPenalty = (c.notoriety ?? 0) * 0.28;
    const caught = Math.random() * 100 < op.riskPct + heatPenalty;
    c.energy = clamp(c.energy - 18, 0, 100);
    const rec = next.criminalRecord ?? { offensesCount: 0, arrestsCount: 0, convictionsCount: 0, illegalEarningsTotal: 0 };

    if (caught) {
      const bailFine = Math.round(op.payoutMax * 0.55);
      const prisonMonths = op.minLevel >= 3 ? 12 : 4;
      c.notoriety = clamp((c.notoriety ?? 0) + 12, 0, 100);
      c.happiness = clamp(c.happiness - 14, 0, 100);
      c.prisonMonthsLeft = prisonMonths;
      next.job = null;
      const primaryAcc = next.accounts[0];
      if (primaryAcc && primaryAcc.balance >= bailFine) {
        const bRes = chargePaymentSource(next, bailFine, primaryAcc.id, 'Bills', `Court fine & seizure (${op.title})`);
        if (bRes.ok) next = bRes.state;
      }
      next = {
        ...next,
        character: c,
        criminalRecord: {
          ...rec,
          offensesCount: rec.offensesCount + 1,
          arrestsCount: rec.arrestsCount + 1,
          convictionsCount: rec.convictionsCount + 1,
          lastCrimeSummary: `Busted during ${op.title}`,
        },
        lifeLog: pushLog(next, 'Life', `Arrested during "${op.title}"! Sentenced to ${prisonMonths} months and fined ${formatMoney(bailFine)}.`),
      };
      return { ok: false, state: next, error: `Busted! ${prisonMonths} months sentence.` };
    }

    const haul = Math.round(op.payoutMin + Math.random() * (op.payoutMax - op.payoutMin));
    next = creditAccount(next, haul, null, 'Social', `Off-books haul (${op.category})`);
    c.notoriety = clamp((c.notoriety ?? 0) + op.heatGain, 0, 100);
    updatedSc.reputation = clamp(updatedSc.reputation + 9, 0, 100);
    updatedSc.level = Math.min(5, 1 + Math.floor(updatedSc.reputation / 20));
    updatedSc.rankTitle = ['Street Associate', 'District Distributor', 'Syndicate Enforcer', 'Cartel Captain', 'Underworld Kingpin'][updatedSc.level - 1];
    next = {
      ...next,
      character: c,
      specialCareer: updatedSc,
      criminalRecord: {
        ...rec,
        offensesCount: rec.offensesCount + 1,
        illegalEarningsTotal: rec.illegalEarningsTotal + haul,
        lastCrimeSummary: `${op.title} (+${formatMoney(haul)})`,
      },
      lifeLog: pushLog(next, 'Career', `Pulled off "${op.title}" for ${formatMoney(haul)} (+${op.heatGain}% Heat).`),
    };
    return { ok: true, state: next, message: `Scored ${formatMoney(haul)}!` };
  }

  return { ok: false, state, error: 'Unsupported career action.' };
}

export function workHarderOrPromote(
  state: GameState,
  action: 'work' | 'raise' | 'promote'
): { ok: boolean; state: GameState; message?: string; error?: string } {
  const job = state.job;
  if (!job) return { ok: false, state, error: 'No active job.' };
  const burnout = state.character.burnout ?? 0;

  if (action === 'work') {
    if (state.character.energy < 18) {
      return { ok: false, state, error: 'Low energy — rest or advance a day first.' };
    }
    const burnedOut = burnout >= 75;
    const perfGain = burnedOut ? 4 : 9;
    const perf = clamp(job.performance + perfGain, 0, 100);
    return {
      ok: true,
      message: burnedOut
        ? `Burnout slowed your focus (+4% Perf -> ${perf}%). Consider taking a break or sabbatical!`
        : `Worked hard! Performance is now ${perf}%.`,
      state: {
        ...state,
        job: { ...job, performance: perf },
        character: {
          ...state.character,
          energy: clamp(state.character.energy - 18, 0, 100),
          happiness: clamp(state.character.happiness - (burnedOut ? 4 : 2), 0, 100),
          stress: clamp((state.character.stress ?? 15) + 4, 0, 100),
          burnout: clamp(burnout + (burnedOut ? 6 : 3), 0, 100),
        },
        lifeLog: pushLog(
          state,
          'Career',
          burnedOut
            ? `Pushed through severe burnout at ${job.company} (+4% Perf -> ${perf}%).`
            : `Put in extra focus at ${job.company}. Performance is now ${perf}%.`
        ),
      },
    };
  }

  if (action === 'raise') {
    const cap = job.maxRaises ?? (job.isPartTime ? 1 : 2);
    const granted = job.raisesGranted ?? 0;
    if (granted >= cap) {
      return {
        ok: false,
        state,
        error: `Pay raise cap reached (${granted}/${cap}) for ${job.title}. Earn a promotion to unlock higher pay bands!`,
      };
    }
    if (job.performance < 74 || job.monthsWorked < 3) {
      return {
        ok: false,
        state,
        error: `Need 74%+ performance (${job.performance}%) and 3+ months tenure (${job.monthsWorked} mo) to ask for a raise.`,
      };
    }
    const bumpPct = job.isPartTime ? 0.05 : 0.07;
    const newSalary = Math.round((job.annualSalary * (1 + bumpPct)) / 100) * 100;
    const nextGranted = granted + 1;
    return {
      ok: true,
      message: `Raise approved! New salary: ${formatMoney(newSalary)}/yr (${nextGranted}/${cap} raises used).`,
      state: {
        ...state,
        job: {
          ...job,
          annualSalary: newSalary,
          raisesGranted: nextGranted,
          maxRaises: cap,
          monthsWorked: Math.max(0, job.monthsWorked - 2),
        },
        character: { ...state.character, happiness: clamp(state.character.happiness + 4, 0, 100) },
        lifeLog: pushLog(
          state,
          'Career',
          `Granted a pay raise as ${job.title} at ${job.company} -> ${formatMoney(newSalary)}/yr (${nextGranted}/${cap}).`
        ),
      },
    };
  }

  // Promote up the job's career ladder
  if (burnout >= 80) {
    return {
      ok: false,
      state,
      error: `Critical burnout (${burnout}%) is hurting leadership reviews — rest or take a Sabbatical in Expansion first.`,
    };
  }
  const ladder = job.promotionLadder ?? [];
  const maxTier = job.maxPromotionTier ?? ladder.length + 1;
  if (job.promotionTier >= maxTier) {
    return {
      ok: false,
      state,
      error: `You have reached the top corporate rank (${job.title}) for this track.`,
    };
  }
  if (job.performance < 84 || job.monthsWorked < 6) {
    return {
      ok: false,
      state,
      error: `Promotion requires 84%+ performance (${job.performance}%) and 6+ months at current rank (${job.monthsWorked} mo).`,
    };
  }

  const nextTier = job.promotionTier + 1;
  const stepDef = ladder[nextTier - 2];
  const prevStepMult = job.promotionTier >= 2 ? ladder[job.promotionTier - 2]?.salaryMult ?? 1 : 1;
  const targetRatio = stepDef ? stepDef.salaryMult / prevStepMult : 1.18;
  const newSalary = Math.max(
    Math.round((job.annualSalary * Math.max(1.14, targetRatio)) / 100) * 100,
    job.annualSalary + 2400
  );
  const newTitle = stepDef?.title || `Senior ${job.baseTitle || job.title}`;

  return {
    ok: true,
    message: `Promoted to ${newTitle} (${formatMoney(newSalary)}/yr)!`,
    state: {
      ...state,
      job: {
        ...job,
        title: newTitle,
        annualSalary: newSalary,
        promotionTier: nextTier,
        raisesGranted: 0,
        performance: 75,
        monthsWorked: 0,
      },
      character: { ...state.character, happiness: clamp(state.character.happiness + 9, 0, 100) },
      lifeLog: pushLog(
        state,
        'Career',
        `Promoted to ${newTitle} at ${job.company}! New salary: ${formatMoney(newSalary)}/yr.`,
        true
      ),
    },
  };
}

export function startBusiness(
  state: GameState,
  templateId: string,
  customName: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const tpl = BUSINESS_TEMPLATES.find((b) => b.id === templateId);
  if (!tpl) return { ok: false, state, error: 'Business template not found.' };
  if (state.character.age < 18) return { ok: false, state, error: 'Must be 18+ to register a company.' };

  const res = chargePaymentSource(state, tpl.startupCost, sourceId, 'Business', `Startup capital for ${customName || tpl.name}`);
  if (!res.ok) return res;

  const biz: OwnedBusiness = {
    id: uid('biz'),
    templateId: tpl.id,
    name: customName.trim() || tpl.name,
    industry: tpl.industry,
    level: 1,
    employees: 1,
    marketingBudget: 400,
    reputation: 55,
    monthlyRevenue: tpl.baseMonthlyRevenue,
    monthlyExpenses: tpl.baseMonthlyExpenses + tpl.employeeCostEach + 400,
    lastMonthProfit: tpl.baseMonthlyRevenue - (tpl.baseMonthlyExpenses + tpl.employeeCostEach + 400),
    totalProfitEarned: 0,
    valuation: Math.round(tpl.startupCost * 1.15),
    products: [],
    morale: 78,
    wageTier: 'Competitive',
    branches: 1,
    activeCampaign: null,
    campaignMonthsLeft: 0,
    contractsCompleted: 0,
  };

  let next: GameState = {
    ...res.state,
    businesses: [...res.state.businesses, biz],
    lifeLog: pushLog(res.state, 'Career', `Founded ${biz.name} (${biz.industry}) with ${formatMoney(tpl.startupCost)} capital.`, true),
  };
  next = checkAchievements(next);
  return { ok: true, state: next };
}

export function manageBusiness(
  state: GameState,
  bizId: string,
  action: 'hire' | 'fire' | 'expand' | 'marketing_up' | 'marketing_down' | 'sell',
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const biz = state.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, state, error: 'Business not found.' };

  if (action === 'sell') {
    const net = Math.round(biz.valuation * (1 - state.economy.capitalGainsTaxRate * 0.6));
    const credited = creditAccount(state, net, sourceId, 'Business', `Sold ${biz.name}`);
    return {
      ok: true,
      state: {
        ...credited,
        businesses: credited.businesses.filter((b) => b.id !== bizId),
        lifeLog: pushLog(credited, 'Finance', `Exited ${biz.name} for ${formatMoney(net)}.`, true),
      },
    };
  }

  if (action === 'expand') {
    const cost = Math.round(biz.valuation * 0.35);
    const res = chargePaymentSource(state, cost, sourceId, 'Business', `Expanded ${biz.name} to Level ${biz.level + 1}`);
    if (!res.ok) return res;
    return {
      ok: true,
      state: {
        ...res.state,
        businesses: res.state.businesses.map((b) =>
          b.id === bizId
            ? { ...b, level: b.level + 1, valuation: Math.round(b.valuation * 1.48), reputation: Math.min(100, b.reputation + 8) }
            : b
        ),
        lifeLog: pushLog(res.state, 'Career', `Expanded ${biz.name} to Level ${biz.level + 1}!`),
      },
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      businesses: state.businesses.map((b) => {
        if (b.id !== bizId) return b;
        if (action === 'hire') return { ...b, employees: b.employees + 1 };
        if (action === 'fire') return { ...b, employees: Math.max(0, b.employees - 1) };
        if (action === 'marketing_up') return { ...b, marketingBudget: b.marketingBudget + 300 };
        if (action === 'marketing_down') return { ...b, marketingBudget: Math.max(0, b.marketingBudget - 300) };
        return b;
      }),
    },
  };
}

// ---------- Life & Social Activities ----------

export function performLifeActivity(
  state: GameState,
  activity: 'study' | 'gym' | 'doctor' | 'groom' | 'relax' | 'retire'
): GameState {
  if (activity === 'retire') {
    if (state.character.age < 55 && getNetWorth(state) < 500000) {
      return {
        ...state,
        lifeLog: pushLog(state, 'Life', 'Early retirement requires age 55+ or $500,000+ net worth.'),
      };
    }
    let next: GameState = {
      ...state,
      job: null,
      character: { ...state.character, isRetired: true, happiness: clamp(state.character.happiness + 12, 0, 100) },
      lifeLog: pushLog(state, 'Life', 'Officially retired! Receiving monthly pension & living off assets.', true),
    };
    return checkAchievements(next);
  }

  if (state.character.energy < 15 && activity !== 'relax') {
    return {
      ...state,
      lifeLog: pushLog(state, 'Life', 'Low energy — relax or advance a day to rest.'),
    };
  }

  let next = { ...state };
  const c = { ...next.character };
  const s = { ...c.skills };

  if (activity === 'study') {
    const used = getStudiesUsedThisYear(state);
    if (used >= MAX_STUDIES_PER_YEAR) {
      return {
        ...state,
        lifeLog: pushLog(
          state,
          'Life',
          `Yearly study limit (${MAX_STUDIES_PER_YEAR}/${MAX_STUDIES_PER_YEAR}) reached for ${state.economy.year}. Advance to next year to study again.`
        ),
      };
    }
    const nextUsed = used + 1;
    const remaining = MAX_STUDIES_PER_YEAR - nextUsed;
    c.studiesThisYear = nextUsed;
    c.studyYear = state.economy.year;
    c.intelligence = clamp(c.intelligence + 3, 0, 100);
    s.finance = clamp(s.finance + 3, 0, 100);
    s.tech = clamp(s.tech + 3, 0, 100);
    c.energy = clamp(c.energy - 18, 0, 100);
    next.lifeLog = pushLog(
      next,
      'Life',
      `Studied finance & technology (+3 Intelligence, +3 Skills). (${remaining}/${MAX_STUDIES_PER_YEAR} studies left this year)`
    );
  } else if (activity === 'gym') {
    c.health = clamp(c.health + 4, 0, 100);
    s.fitness = clamp(s.fitness + 4, 0, 100);
    c.looks = clamp(c.looks + 2, 0, 100);
    c.energy = clamp(c.energy - 20, 0, 100);
    next.lifeLog = pushLog(next, 'Life', 'Completed strength & cardio workout (+4 Health, +4 Fitness).');
  } else if (activity === 'doctor') {
    const fee = next.utilities.subscriptions.healthInsurance ? 25 : 180;
    const acc = next.accounts[0];
    if (acc && acc.balance >= fee) {
      const res = chargePaymentSource(next, fee, acc.id, 'Bills', 'Medical checkup');
      next = res.state;
      c.health = clamp(c.health + 12, 0, 100);
      next.lifeLog = pushLog(next, 'Life', `Visited clinic for checkup (${formatMoney(fee)}, +12 Health).`);
    }
  } else if (activity === 'groom') {
    c.looks = clamp(c.looks + 3, 0, 100);
    c.happiness = clamp(c.happiness + 4, 0, 100);
    c.energy = clamp(c.energy - 10, 0, 100);
    next.lifeLog = pushLog(next, 'Life', 'Fresh haircut & personal care (+3 Appearance, +4 Happiness).');
  } else if (activity === 'relax') {
    const hasElec = !next.utilities.electricityDisconnected;
    c.happiness = clamp(c.happiness + (hasElec ? 8 : 3), 0, 100);
    c.energy = clamp(c.energy + 35, 0, 100);
    next.lifeLog = pushLog(
      next,
      'Life',
      hasElec ? 'Unwound at home and recharged (+35 Energy, +8 Happiness).' : 'Rested in the dark (Electricity disconnected!).'
    );
  }

  c.skills = s;
  next.character = c;
  return next;
}

export function interactRelationship(
  state: GameState,
  personId: string,
  action:
    | 'chat'
    | 'deep_talk'
    | 'dinner'
    | 'movie'
    | 'workout'
    | 'vacation'
    | 'breakup'
    | 'gift'
    | 'date'
    | 'marry'
    | 'child'
    | 'ask_money'
    | 'pet_play'
    | 'pet_treat'
    | 'pet_vet'
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const person = state.relationships.find((r) => r.id === personId);
  if (!person || !person.alive) return { ok: false, state, error: 'Relationship unavailable.' };

  let next = { ...state };
  const primaryAccId = next.accounts.find((a) => a.isPrimary)?.id || next.accounts[0]?.id || '';

  if (action === 'chat') {
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 6, 0, 100) } : r
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 4, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Spent quality time with ${person.name}.`);
    return { ok: true, state: next, message: `Hung out with ${person.name}!` };
  }

  if (action === 'deep_talk') {
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 9, 0, 100) } : r
    );
    next.character = {
      ...next.character,
      happiness: clamp(next.character.happiness + 5, 0, 100),
      skills: { ...next.character.skills, communication: clamp(next.character.skills.communication + 2, 0, 100) },
    };
    next.lifeLog = pushLog(next, 'Social', `Had a meaningful heart-to-heart talk with ${person.name} (+2 Communication).`);
    return { ok: true, state: next, message: `Deep conversation with ${person.name}!` };
  }

  if (action === 'dinner' || action === 'movie') {
    const cost = action === 'dinner' ? 55 : 38;
    const res = chargePaymentSource(next, cost, primaryAccId, 'Social', `${action === 'dinner' ? 'Dinner' : 'Cinema'} with ${person.name}`);
    if (!res.ok) return { ok: false, state, error: res.error || `Need $${cost}.` };
    next = res.state;
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 11, 0, 100) } : r
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 7, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Went to ${action === 'dinner' ? 'dinner' : 'a movie'} with ${person.name} ($${cost}).`);
    return { ok: true, state: next, message: `Great ${action === 'dinner' ? 'dinner' : 'movie'} with ${person.name}!` };
  }

  if (action === 'workout') {
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 7, 0, 100) } : r
    );
    next.character = {
      ...next.character,
      health: clamp(next.character.health + 3, 0, 100),
      skills: { ...next.character.skills, fitness: clamp(next.character.skills.fitness + 2, 0, 100) },
    };
    next.lifeLog = pushLog(next, 'Social', `Trained and went for a run with ${person.name} (+3 Health, +2 Fitness).`);
    return { ok: true, state: next, message: `Worked out with ${person.name}!` };
  }

  if (action === 'vacation') {
    const cost = 680;
    const res = chargePaymentSource(next, cost, primaryAccId, 'Social', `Weekend getaway with ${person.name}`);
    if (!res.ok) return { ok: false, state, error: res.error || 'Need $680 for weekend getaway.' };
    next = res.state;
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 20, 0, 100) } : r
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 15, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Took a memorable vacation with ${person.name} ($680).`);
    return { ok: true, state: next, message: `Unforgettable trip with ${person.name}!` };
  }

  if (action === 'breakup') {
    const wasSpouse = person.role === 'Spouse';
    const isRomantic = person.role === 'Partner' || wasSpouse;
    next.relationships = next.relationships.filter((r) => r.id !== personId);
    if (isRomantic) {
      next.exRelationships = [
        {
          id: person.id,
          name: person.name,
          wasSpouse,
          occupation: person.occupation,
          wealthTier: person.wealthTier,
          endedYear: next.economy.year,
          affection: person.affection,
        },
        ...(next.exRelationships ?? []),
      ].slice(0, 12);
    }
    next.character = { ...next.character, happiness: clamp(next.character.happiness - 12, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `${wasSpouse ? 'Divorced' : 'Ended relationship with'} ${person.name}.`, wasSpouse);
    return { ok: true, state: next, message: `${wasSpouse ? 'Divorced' : 'Broke up with'} ${person.name}.` };
  }

  if (action === 'gift') {
    const res = chargePaymentSource(next, 75, primaryAccId, 'Social', `Gift for ${person.name}`);
    if (!res.ok) return { ok: false, state, error: res.error || 'Insufficient funds for gift ($75).' };
    next = res.state;
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 14, 0, 100) } : r
    );
    next.lifeLog = pushLog(next, 'Social', `Sent a thoughtful gift to ${person.name} ($75).`);
    return { ok: true, state: next, message: `Gifted ${person.name} ($75)!` };
  }

  if (action === 'ask_money') {
    if (person.affection < 50) {
      next.relationships = next.relationships.map((r) =>
        r.id === personId ? { ...r, affection: clamp(r.affection - 4, 0, 100) } : r
      );
      return { ok: false, state: next, error: `${person.name} declined — build your relationship first.` };
    }
    const baseGrant: Record<FamilyWealth, number> = {
      Struggling: 65,
      'Working Class': 180,
      'Middle Class': 420,
      Affluent: 1200,
    };
    const giftAmt = Math.round(baseGrant[person.wealthTier] * (0.7 + Math.random() * 0.5));
    next = creditAccount(next, giftAmt, primaryAccId, 'Social', `Financial support from ${person.name}`);
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection - 5, 0, 100) } : r
    );
    next.lifeLog = pushLog(next, 'Social', `${person.name} gave you ${formatMoney(giftAmt)} to help out.`);
    return { ok: true, state: next, message: `Received ${formatMoney(giftAmt)} from ${person.name}!` };
  }

  if (action === 'pet_play') {
    const isDog = person.species === 'Dog';
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, affection: clamp(r.affection + 9, 0, 100) } : r
    );
    next.character = {
      ...next.character,
      happiness: clamp(next.character.happiness + 6, 0, 100),
      skills: isDog
        ? { ...next.character.skills, fitness: clamp(next.character.skills.fitness + 1, 0, 100) }
        : next.character.skills,
    };
    next.lifeLog = pushLog(next, 'Social', `${isDog ? 'Walked and played with' : 'Played with'} ${person.name}.`);
    return { ok: true, state: next, message: `${person.name} loved playing with you!` };
  }

  if (action === 'pet_treat') {
    const res = chargePaymentSource(next, 15, primaryAccId, 'Social', `Treats for ${person.name}`);
    if (!res.ok) return { ok: false, state, error: res.error || 'Need $15 for pet treats.' };
    next = res.state;
    next.relationships = next.relationships.map((r) =>
      r.id === personId
        ? { ...r, affection: clamp(r.affection + 12, 0, 100), petHealth: clamp((r.petHealth ?? 85) + 5, 0, 100) }
        : r
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 4, 0, 100) };
    return { ok: true, state: next, message: `Gave ${person.name} a treat!` };
  }

  if (action === 'pet_vet') {
    const res = chargePaymentSource(next, 95, primaryAccId, 'Social', `Vet checkup for ${person.name}`);
    if (!res.ok) return { ok: false, state, error: res.error || 'Need $95 for vet checkup.' };
    next = res.state;
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, petHealth: 100, affection: clamp(r.affection + 5, 0, 100) } : r
    );
    next.lifeLog = pushLog(next, 'Social', `Took ${person.name} to the vet ($95). Health restored to 100%.`);
    return { ok: true, state: next, message: `${person.name} passed the vet checkup!` };
  }

  if (action === 'date') {
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, role: 'Partner', affection: clamp(r.affection + 10, 0, 100) } : r
    );
    next.lifeLog = pushLog(next, 'Social', `Started dating ${person.name}!`);
    return { ok: true, state: next, message: `You are now dating ${person.name}!` };
  }

  if (action === 'marry') {
    const res = chargePaymentSource(next, 1500, primaryAccId, 'Social', `Wedding ceremony with ${person.name}`);
    if (!res.ok) return { ok: false, state, error: res.error || 'Need $1,500 for wedding ceremony.' };
    next = res.state;
    next.relationships = next.relationships.map((r) =>
      r.id === personId ? { ...r, role: 'Spouse', affection: clamp(r.affection + 15, 0, 100) } : r
    );
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 18, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Married ${person.name}!`, true);
    return { ok: true, state: next, message: `Married ${person.name}!` };
  }

  if (action === 'child') {
    const childNames = ['Maya', 'Liam', 'Aria', 'Noah', 'Zoe', 'Lucas'];
    const child: RelationshipPerson = {
      id: uid('rel'),
      name: `${childNames[Math.floor(Math.random() * childNames.length)]} ${next.character.lastName}`,
      role: 'Child',
      age: 0,
      affection: 95,
      wealthTier: next.character.familyWealth,
      occupation: 'Baby',
      alive: true,
    };
    next.relationships = [...next.relationships, child];
    next.character = { ...next.character, happiness: clamp(next.character.happiness + 20, 0, 100) };
    next.lifeLog = pushLog(next, 'Social', `Welcomed a baby: ${child.name}!`, true);
    return { ok: true, state: next, message: `Welcomed ${child.name}!` };
  }

  return { ok: true, state: next };
}

export function adoptPet(
  state: GameState,
  petDef: PetCatalogItem,
  customName: string,
  sourceId: string
): { ok: boolean; state: GameState; error?: string } {
  const res = chargePaymentSource(state, petDef.adoptionFee, sourceId, 'Social', `Adopted ${petDef.breed}`);
  if (!res.ok) return res;

  const defaultNames: Record<PetCatalogItem['species'], string[]> = {
    Dog: ['Buddy', 'Cooper', 'Bella', 'Max', 'Luna'],
    Cat: ['Milo', 'Cleo', 'Oliver', 'Nala', 'Mochi'],
    Rabbit: ['Clover', 'Hazel', 'Pip', 'Thumper'],
    Parrot: ['Rio', 'Kiwi', 'Echo', 'Sunny'],
    Reptile: ['Rex', 'Spike', 'Slinky', 'Zeke'],
    Exotic: ['Rajah', 'Zephyr', 'Apollo', 'Nyx'],
  };
  const fallbackName = defaultNames[petDef.species][Math.floor(Math.random() * defaultNames[petDef.species].length)];
  const petName = customName.trim() || fallbackName;

  const newPet: RelationshipPerson = {
    id: uid('rel'),
    name: petName,
    role: 'Pet',
    age: 1,
    affection: 82,
    wealthTier: res.state.character.familyWealth,
    occupation: petDef.breed,
    alive: true,
    species: petDef.species,
    petBreed: petDef.breed,
    monthlyUpkeep: petDef.monthlyUpkeep,
    petHealth: 96,
    maxAge: petDef.maxAge,
  };

  return {
    ok: true,
    state: {
      ...res.state,
      relationships: [...res.state.relationships, newPet],
      character: {
        ...res.state.character,
        happiness: clamp(res.state.character.happiness + petDef.happinessBoost, 0, 100),
      },
      lifeLog: pushLog(res.state, 'Social', `Adopted a ${petDef.breed} named ${petName} (${formatMoney(petDef.adoptionFee)}).`),
    },
  };
}

export function addNewFriendOrDate(state: GameState, kind: 'Friend' | 'Partner' | 'Coworker'): GameState {
  const names = ['Chloe Sterling', 'Devon Brooks', 'Sienna Reyes', 'Ethan Vance', 'Nadia Chen', 'Theo Laurent', 'Kieran Diaz'];
  const jobs = ['UX Designer', 'Financial Analyst', 'Architect', 'Chef', 'Nurse', 'Software Engineer'];
  const existingNames = new Set(state.relationships.map((r) => r.name));
  const availableNames = names.filter((n) => !existingNames.has(n));
  const pickedName = (availableNames.length > 0 ? availableNames : names)[
    Math.floor(Math.random() * (availableNames.length > 0 ? availableNames.length : names.length))
  ];
  const person: RelationshipPerson = {
    id: uid('rel'),
    name: pickedName,
    role: kind,
    age: Math.max(8, state.character.age + Math.floor(Math.random() * 5) - 2),
    affection: kind === 'Coworker' ? 58 : 62,
    wealthTier: 'Middle Class',
    occupation:
      kind === 'Coworker' && state.job
        ? `${state.job.company} Staff`
        : state.character.age < 18
        ? 'Student'
        : jobs[Math.floor(Math.random() * jobs.length)],
    alive: true,
  };
  return {
    ...state,
    relationships: [...state.relationships, person],
    lifeLog: pushLog(state, 'Social', `Met ${person.name} (${kind} · ${person.occupation}).`),
  };
}

// ---------- Random Life Events ----------

function generateRandomLifeEvent(state: GameState): ActiveLifeEvent | null {
  return buildExpandedRandomEvent(state);
}

export function resolveLifeEvent(state: GameState, choice: LifeEventChoice): GameState {
  let next: GameState = { ...state, activeEvent: null };
  if (choice.cashDelta && choice.cashDelta > 0) {
    next = creditAccount(next, choice.cashDelta, null, 'Social', choice.label);
  } else if (choice.cashDelta && choice.cashDelta < 0) {
    const acc = next.accounts[0];
    if (acc) {
      const res = chargePaymentSource(next, Math.abs(choice.cashDelta), acc.id, 'Social', choice.label);
      if (res.ok) next = res.state;
    }
  }

  const c = { ...next.character };
  if (choice.healthDelta) c.health = clamp(c.health + choice.healthDelta, 0, 100);
  if (choice.happinessDelta) c.happiness = clamp(c.happiness + choice.happinessDelta, 0, 100);
  if (choice.intelligenceDelta) c.intelligence = clamp(c.intelligence + choice.intelligenceDelta, 0, 100);
  if (choice.looksDelta) c.looks = clamp(c.looks + choice.looksDelta, 0, 100);
  if (choice.fameDelta) c.fame = clamp((c.fame ?? 0) + choice.fameDelta, 0, 100);
  if (choice.stressDelta) c.stress = clamp((c.stress ?? 0) + choice.stressDelta, 0, 100);
  if (choice.karmaDelta) c.karma = clamp((c.karma ?? 50) + choice.karmaDelta, 0, 100);
  if (choice.notorietyDelta) c.notoriety = clamp((c.notoriety ?? 0) + choice.notorietyDelta, 0, 100);
  if (choice.energyDelta) c.energy = clamp(c.energy + choice.energyDelta, 0, 100);
  if (choice.skillBoost) {
    c.skills = {
      ...c.skills,
      [choice.skillBoost.key]: clamp(c.skills[choice.skillBoost.key] + choice.skillBoost.amount, 0, 100),
    };
  }
  if (choice.followersDelta) {
    next.phone = {
      ...next.phone,
      socialFollowers: Math.max(0, (next.phone.socialFollowers ?? 0) + choice.followersDelta),
    };
  }
  if (choice.affectionDelta) {
    next.relationships = next.relationships.map((r) =>
      r.role === 'Partner' || r.role === 'Spouse'
        ? { ...r, affection: clamp(r.affection + (choice.affectionDelta ?? 0), 0, 100) }
        : r
    );
  }
  next.character = c;
  next.lifeLog = pushLog(next, 'Life', choice.outcomeText);
  return checkAchievements(next);
}

// ---------- Time Engine (Day / Month / Year) ----------

function stepSingleDay(state: GameState): GameState {
  if (!state.character.isAlive) return state;

  let eco = { ...state.economy };
  eco.totalDays += 1;
  eco.dayOfMonth += 1;

  const riggedTickerId = state.chaos?.riggedTickerId ?? null;
  let riggedConsumed = false;

  // Daily market price micro-ticks
  const updatedAssets = state.marketAssets.map((asset) => {
    const cycleBias =
      eco.cycle === 'Boom' ? 0.0018 : eco.cycle === 'Expansion' ? 0.0008 : eco.cycle === 'Slowdown' ? -0.0005 : -0.0022;
    const rand = (Math.random() - 0.49) * asset.volatility * 0.45;
    let newPrice = asset.price * (1 + cycleBias + rand);
    if (riggedTickerId && asset.id === riggedTickerId) {
      newPrice = asset.price * (1.28 + Math.random() * 0.2);
      riggedConsumed = true;
    } else if (asset.isScamRisk && Math.random() < 0.004) {
      newPrice *= 0.25; // Sudden altcoin crash
    }
    newPrice = Math.max(0.01, Math.round(newPrice * 100) / 100);
    return {
      ...asset,
      previousPrice: asset.price,
      price: newPrice,
      history: [...asset.history.slice(-19), newPrice],
    };
  });

  // Phone battery, data & order delivery updates
  const phone = { ...state.phone };
  const utils = { ...state.utilities };
  if (phone.ownedPhone) {
    phone.batteryLevel = Math.max(12, phone.batteryLevel - 18);
    if (phone.batteryLevel <= 25) {
      // Auto overnight charge if electricity is connected!
      if (!utils.electricityDisconnected) {
        phone.batteryLevel = 100;
      }
    }
    phone.orders = phone.orders.map((o) =>
      o.status !== 'Delivered' && eco.totalDays >= o.arrivalDay ? { ...o, status: 'Delivered' } : o
    );
    if (utils.mobilePlan && !utils.mobileDisconnected && phone.mobileDataEnabled && !phone.wifiConnected) {
      utils.mobileDataUsedGB = Math.round((utils.mobileDataUsedGB + 0.35) * 100) / 100;
    } else if (utils.mobilePlan && !utils.mobileDisconnected) {
      utils.mobileDataUsedGB = Math.round((utils.mobileDataUsedGB + 0.08) * 100) / 100;
    }
    // Prepaid electricity daily draw
    if (utils.electricityPlan.mode === 'Prepaid' && !utils.electricityDisconnected) {
      const kwhMult = state.ownedProperties[0]?.kwhMultiplier ?? state.rentedProperty?.kwhMultiplier ?? 1;
      utils.prepaidKwhBalance = Math.max(0, Math.round((utils.prepaidKwhBalance - 7.5 * kwhMult) * 10) / 10);
      if (utils.prepaidKwhBalance <= 0) {
        utils.electricityDisconnected = true;
      }
    }
  }

  let next: GameState = {
    ...state,
    economy: eco,
    marketAssets: updatedAssets,
    phone,
    utilities: utils,
    chaos: riggedConsumed ? { ...getChaos(state), riggedTickerId: null } : state.chaos,
    character: {
      ...state.character,
      energy: clamp(state.character.energy + 25, 0, 100),
    },
  };

  next = processDailyLimitOrders(next);

  // Monthly roll-over every 30 days
  if (eco.dayOfMonth > 30) {
    eco.dayOfMonth = 1;
    eco.month += 1;
    next = { ...next, economy: eco };
    next = processMonthlyTick(next);

    // Yearly roll-over every 12 months
    if (next.economy.month > 12) {
      next = {
        ...next,
        economy: { ...next.economy, month: 1, year: next.economy.year + 1 },
      };
      next = processYearlyTick(next);
    }
  }

  return next;
}

function processMonthlyTick(state: GameState): GameState {
  let next = { ...state };
  const eco = { ...next.economy };
  const c = { ...next.character };

  // 1. Salary, Special Career, Prison & Education Progress
  if ((c.prisonMonthsLeft ?? 0) > 0) {
    c.prisonMonthsLeft = (c.prisonMonthsLeft ?? 1) - 1;
    if (c.prisonMonthsLeft <= 0) {
      next.lifeLog = pushLog(next, 'Life', 'Released from prison after serving sentence.', true);
    }
  }

  if (c.enrolledDegree && c.enrolledDegree !== 'None') {
    c.educationMonthsLeft -= 1;
    if (c.educationMonthsLeft <= 0) {
      const finishedLevel = c.enrolledDegree;
      const sys = COUNTRY_SYSTEMS[c.country ?? 'uk'] || COUNTRY_SYSTEMS.uk;
      const localName = sys.stages.find((s) => s.level === finishedLevel)?.localName || finishedLevel;
      c.enrolledDegree = null;
      c.educationMonthsLeft = 0;
      c.pendingGraduationLevel = finishedLevel;
      if (!next.pendingExam) {
        next.pendingExam = buildMajorMilestoneExam(finishedLevel, localName, false);
        next.lifeLog = pushLog(
          next,
          'Career',
          `Completed coursework for ${localName}. Final graduation exam is ready!`,
          true
        );
      } else {
        next.lifeLog = pushLog(
          next,
          'Career',
          `Coursework complete for ${localName} — sit the final graduation exam in Schooling to earn your diploma!`,
          true
        );
      }
    }
  }

  if (c.enrolledStudyId) {
    const left = (c.enrolledStudyMonthsLeft ?? 1) - 1;
    if (left <= 0) {
      const def = FURTHER_STUDIES.find((f) => f.id === c.enrolledStudyId);
      c.enrolledStudyId = null;
      c.enrolledStudyMonthsLeft = 0;
      if (def) {
        c.furtherStudiesCompleted = [...(c.furtherStudiesCompleted ?? []), def.id];
        c.intelligence = clamp(c.intelligence + 5, 0, 100);
        c.skills = {
          ...c.skills,
          [def.skillReward.key]: clamp(c.skills[def.skillReward.key] + def.skillReward.amount, 0, 100),
          ...(def.skillReward.secondKey && def.skillReward.secondAmount
            ? {
                [def.skillReward.secondKey]: clamp(
                  c.skills[def.skillReward.secondKey] + def.skillReward.secondAmount,
                  0,
                  100
                ),
              }
            : {}),
        };
        next.lifeLog = pushLog(next, 'Career', `Completed ${def.name} at ${def.schoolName}!`);
      }
    } else {
      c.enrolledStudyMonthsLeft = left;
    }
  }

  // Active illnesses & diseases monthly impact + health issue notifications
  if (c.conditions && c.conditions.length > 0) {
    let hLoss = 0;
    let hapLoss = 0;
    const untreatedNames: string[] = [];
    let primaryCondId: string | undefined;
    c.conditions = c.conditions.map((cond) => {
      if (!cond.treatedThisMonth) {
        hLoss += cond.monthlyHealthImpact;
        hapLoss += cond.monthlyHappinessImpact;
        untreatedNames.push(cond.name);
        if (!primaryCondId) primaryCondId = cond.id;
      }
      return { ...cond, treatedThisMonth: false };
    });
    if (hLoss > 0) c.health = clamp(c.health - hLoss, 0, 100);
    if (hapLoss > 0) c.happiness = clamp(c.happiness - hapLoss, 0, 100);
    if (untreatedNames.length > 0 && (c.health <= 65 || Math.random() < 0.45)) {
      const summary = untreatedNames.join(', ');
      next.phone = {
        ...next.phone,
        notifications: pushNotification(
          next,
          'fitpulse',
          'Untreated Health Warning',
          `Untreated ${summary} reduced Health by ${hLoss}% (now ${c.health}%). Visit a Clinic!`,
          {
            category: 'Health',
            severity: c.health <= 45 ? 'urgent' : 'warning',
            conditionId: primaryCondId,
          }
        ),
      };
      if (c.health <= 45) {
        next.lifeLog = pushLog(
          next,
          'Life',
          `Health Alert: Untreated ${summary} dropped Health to ${c.health}%. Seek treatment soon!`
        );
      }
    }
  }
  if (c.isAlive && c.health < 35) {
    const hasRecentCrit = next.phone.notifications.some(
      (n) => !n.read && n.title === 'Critical Health Alert' && eco.totalDays - n.day < 30
    );
    if (!hasRecentCrit) {
      next.phone = {
        ...next.phone,
        notifications: pushNotification(
          next,
          'fitpulse',
          'Critical Health Alert',
          `Your overall Health is critically low at ${c.health}%. Visit a clinic immediately.`,
          { category: 'Health', severity: 'urgent' }
        ),
      };
    }
  }

  // Special Career monthly salary + royalties
  const currentSc = next.specialCareer;
  if (currentSc && (c.prisonMonthsLeft ?? 0) <= 0) {
    const royaltyPay = currentSc.releases.reduce((s, r) => s + r.monthlyRoyalty, 0);
    const totalSpecial = currentSc.monthlyBasePay + royaltyPay;
    if (totalSpecial > 0) {
      const tax = totalSpecial * eco.incomeTaxRateEffective;
      const netSp = Math.round((totalSpecial - tax) * 100) / 100;
      next = creditAccount(next, netSp, null, 'Salary', `${currentSc.rankTitle} retainer & royalties`);
      eco.totalTaxesPaidLifetime += tax;
    }
    next.specialCareer = { ...currentSc, monthsActive: currentSc.monthsActive + 1 };
    if (currentSc.id === 'judge' && (next.pendingCourtCases?.length ?? 0) < 3) {
      next.pendingCourtCases = [...(next.pendingCourtCases ?? []), ...generateCourtDocket(2)];
    }
  }

  const currentJob = next.job;
  if (currentJob && (c.prisonMonthsLeft ?? 0) <= 0) {
    const gross = currentJob.annualSalary / 12;
    const tax = gross * eco.incomeTaxRateEffective;
    const netPay = Math.round((gross - tax) * 100) / 100;
    next = creditAccount(next, netPay, null, 'Salary', `Salary from ${currentJob.company} (after ${Math.round(eco.incomeTaxRateEffective * 100)}% tax)`);
    eco.totalTaxesPaidLifetime += tax;
    next.job = { ...currentJob, monthsWorked: currentJob.monthsWorked + 1 };
    next.phone = {
      ...next.phone,
      notifications: pushNotification(next, 'bank', 'Salary Deposited', `${formatMoney(netPay)} received from ${currentJob.company}.`),
    };
  } else if (c.isRetired) {
    next = creditAccount(next, 1650, null, 'Salary', 'Monthly retirement pension payout');
  } else if (c.age >= 13 && c.age < 18) {
    const allowance = c.familyWealth === 'Affluent' ? 180 : c.familyWealth === 'Middle Class' ? 85 : c.familyWealth === 'Working Class' ? 40 : 15;
    next = creditAccount(next, allowance, null, 'Social', 'Monthly family allowance');
  }

  // 2. Bank Interest & Fees
  next.accounts = next.accounts.map((acc) => {
    const interest = acc.balance > 0 ? (acc.balance * acc.apy) / 12 : 0;
    const fee = acc.monthlyFee;
    return {
      ...acc,
      balance: Math.round((acc.balance + interest - fee) * 100) / 100,
    };
  });

  // 3. Investment Dividends & Bond Coupons (supports DRIP)
  let divTotal = 0;
  let reinvestedCount = 0;
  next.portfolio = next.portfolio.map((h) => {
    const asset = next.marketAssets.find((m) => m.id === h.assetId);
    if (!asset || asset.dividendYieldPct <= 0) return h;
    const payout = (h.quantity * asset.price * (asset.dividendYieldPct / 100)) / 12;
    if (next.dripEnabled && payout >= 0.5 && asset.price > 0) {
      reinvestedCount += 1;
      return {
        ...h,
        quantity: h.quantity + payout / asset.price,
        totalDividendsEarned: h.totalDividendsEarned + payout,
      };
    }
    divTotal += payout;
    return { ...h, totalDividendsEarned: h.totalDividendsEarned + payout };
  });
  if (divTotal >= 1) {
    next = creditAccount(next, divTotal, null, 'Investment', 'Monthly dividends & bond coupons');
  }
  if (reinvestedCount > 0) {
    next.lifeLog = pushLog(next, 'Market', `DRIP reinvested dividends into ${reinvestedCount} holdings.`);
  }
  next = processMonthlyInvestingTick(next);

  // 4. Rental Property Income & Maintenance
  let rentalIncome = 0;
  let propMaint = 0;
  next.ownedProperties = next.ownedProperties.map((p) => {
    if (p.isRentedOut) rentalIncome += p.tenantRentMonthly;
    propMaint += p.monthlyMaintenance;
    return { ...p, condition: Math.max(40, p.condition - 0.3) };
  });
  if (rentalIncome > 0) {
    next = creditAccount(next, rentalIncome, null, 'Property', 'Monthly tenant rental income');
  }
  if (propMaint > 0 && next.accounts[0]) {
    const res = chargePaymentSource(next, propMaint, next.accounts[0].id, 'Property', 'Property maintenance & HOA');
    if (res.ok) next = res.state;
  }

  // 5. Business Revenue, Expenses, Morale, Branches, Products & IPO Dividends
  next.businesses = next.businesses.map((b) => {
    const tpl = BUSINESS_TEMPLATES.find((t) => t.id === b.templateId)!;
    const ecoMult = eco.cycle === 'Boom' ? 1.22 : eco.cycle === 'Expansion' ? 1.08 : eco.cycle === 'Slowdown' ? 0.92 : 0.76;
    const branches = b.branches ?? 1;
    const wageTier = b.wageTier ?? 'Competitive';
    const currentMorale = b.morale ?? 76;
    const moraleMult = 0.72 + (currentMorale / 100) * 0.45;
    const wageCostMult = wageTier === 'Frugal' ? 0.78 : wageTier === 'Generous' ? 1.28 : 1.0;
    const productBoost = (b.products ?? []).reduce((s, p) => s + p.monthlyBoost, 0);
    const campaignLeft = b.campaignMonthsLeft ?? 0;
    const campaignMult = campaignLeft > 0 ? 1.22 : 1.0;

    const rev = Math.round(
      (tpl.baseMonthlyRevenue * (1 + (b.level - 1) * 0.55) * (1 + b.employees * 0.25) * (1 + b.marketingBudget / 3000) * (1 + (branches - 1) * 0.42) +
        productBoost) *
        moraleMult *
        campaignMult *
        ecoMult
    );
    const exp = Math.round(
      tpl.baseMonthlyExpenses * (1 + (b.level - 1) * 0.4 + (branches - 1) * 0.35) +
        b.employees * tpl.employeeCostEach * wageCostMult +
        b.marketingBudget
    );
    const grossProfit = rev - exp;
    const corpTaxRate = (COUNTRY_SYSTEMS[c.country ?? 'uk'] || COUNTRY_SYSTEMS.uk).corporateTaxRate;
    const bizTax = grossProfit > 0 ? grossProfit * corpTaxRate : 0;
    const netProfit = Math.round(grossProfit - bizTax);
    eco.totalTaxesPaidLifetime += bizTax;

    if (netProfit >= 0) {
      next = creditAccount(next, netProfit, null, 'Business', `${b.name} monthly net profit`);
    } else if (next.accounts[0]) {
      const res = chargePaymentSource(next, Math.abs(netProfit), next.accounts[0].id, 'Business', `${b.name} operating loss`);
      next = res.state;
    }

    const moraleDrift = wageTier === 'Frugal' ? -2.5 : wageTier === 'Generous' ? 2.5 : 0.5;
    const nextMorale = clamp(Math.round(currentMorale + moraleDrift), 10, 100);
    let nextEmployees = b.employees;
    if (nextMorale < 30 && b.employees > 1 && Math.random() < 0.3) {
      nextEmployees -= 1;
      next.lifeLog = pushLog(next, 'Career', `Low morale at ${b.name} caused an employee resignation.`);
    }

    const nextCampaignLeft = Math.max(0, campaignLeft - 1);
    const nextValuation = Math.max(2000, Math.round(b.valuation * 0.72 + Math.max(0, netProfit) * 24 + productBoost * 12));

    let nextSharePrice = b.sharePrice;
    let nextShareHistory = b.shareHistory;
    if (b.isPublicIPO) {
      const basePrice = b.sharePrice ?? Math.max(12, Math.round((nextValuation / 10000) * 100) / 100);
      const perfDelta = (netProfit > 0 ? 0.03 : -0.025) + (eco.cycle === 'Boom' ? 0.02 : eco.cycle === 'Recession' ? -0.02 : 0) + (Math.random() - 0.45) * 0.05;
      nextSharePrice = Math.max(2, Math.round(basePrice * (1 + perfDelta) * 100) / 100);
      nextShareHistory = [...(b.shareHistory ?? [basePrice]), nextSharePrice].slice(-18);

      if (eco.month % 3 === 0 && netProfit > 0) {
        const divPayout = Math.round(netProfit * 0.35);
        if (divPayout > 0) {
          next = creditAccount(next, divPayout, null, 'Business', `${b.name} ($${b.stockTicker}) quarterly founder dividend`);
        }
      }
    }

    return {
      ...b,
      employees: nextEmployees,
      morale: nextMorale,
      campaignMonthsLeft: nextCampaignLeft,
      activeCampaign: nextCampaignLeft > 0 ? b.activeCampaign : null,
      monthlyRevenue: rev,
      monthlyExpenses: exp,
      lastMonthProfit: netProfit,
      totalProfitEarned: b.totalProfitEarned + netProfit,
      valuation: nextValuation,
      sharePrice: nextSharePrice,
      shareHistory: nextShareHistory,
    };
  });

  // 6. Vehicle Operating Costs
  next.ownedVehicles = next.ownedVehicles.map((v) => ({
    ...v,
    mileage: v.mileage + 650,
    condition: Math.max(30, v.condition - 0.6),
  }));
  const vehMonthly = next.ownedVehicles.reduce((s, v) => s + v.monthlyFuelCost + v.monthlyInsurance + v.monthlyMaintenance, 0);
  if (vehMonthly > 0 && next.accounts[0]) {
    const res = chargePaymentSource(next, vehMonthly, next.accounts[0].id, 'Vehicle', 'Vehicle fuel, insurance & upkeep');
    if (!res.ok) {
      next.pendingBills = [
        ...next.pendingBills,
        { id: uid('bill'), title: 'Vehicle Insurance & Fuel', provider: 'AutoCare', category: 'Insurance', amount: vehMonthly, dueDay: eco.totalDays + 5, overdueMonths: 0, isOverdue: false },
      ];
    } else {
      next = res.state;
    }
  }

  // 7. Credit Card Interest & Autopay
  next.creditCards = next.creditCards.map((card) => {
    if (card.balance <= 0) return card;
    const monthlyInt = card.balance * (card.apr / 12);
    let bal = Math.round((card.balance + monthlyInt) * 100) / 100;
    const minPay = Math.min(bal, Math.max(25, Math.round(bal * 0.04)));
    let missed = card.missedPayments;
    if (card.autopayMin && next.accounts[0] && next.accounts[0].balance >= minPay) {
      const res = chargePaymentSource(next, minPay, next.accounts[0].id, 'Bills', `Auto-min payment: ${card.name}`);
      if (res.ok) {
        next = res.state;
        bal = Math.max(0, Math.round((bal - minPay) * 100) / 100);
      }
    } else {
      missed += 1;
      next.pendingBills = [
        ...next.pendingBills,
        { id: uid('bill'), title: `${card.name} Minimum Due`, provider: card.bankName, category: 'Card', amount: minPay, dueDay: eco.totalDays + 5, overdueMonths: 1, isOverdue: true },
      ];
      next.phone = {
        ...next.phone,
        notifications: pushNotification(next, 'wallet', 'Overdue Card Payment', `${card.name} minimum payment missed!`),
      };
    }
    return { ...card, balance: bal, missedPayments: missed };
  });

  // 8. Loan Monthly Repayments
  const nextLoans: ActiveLoan[] = [];
  for (const loan of next.loans) {
    const acc = next.accounts[0];
    if (acc && acc.balance >= loan.monthlyPayment) {
      const res = chargePaymentSource(next, loan.monthlyPayment, acc.id, 'Loan', `${loan.type} loan payment (${loan.bankName})`);
      if (res.ok) next = res.state;
      const interestPart = loan.remainingBalance * (loan.apr / 12);
      const principalPart = Math.max(0, loan.monthlyPayment - interestPart);
      const remBal = Math.max(0, loan.remainingBalance - principalPart);
      if (remBal > 1 && loan.monthsRemaining > 1) {
        nextLoans.push({ ...loan, remainingBalance: Math.round(remBal * 100) / 100, monthsRemaining: loan.monthsRemaining - 1 });
      }
    } else {
      nextLoans.push({ ...loan, missedPayments: loan.missedPayments + 1 });
      next.pendingBills = [
        ...next.pendingBills,
        { id: uid('bill'), title: `${loan.type} Loan Installment`, provider: loan.bankName, category: 'Loan', amount: loan.monthlyPayment, dueDay: eco.totalDays + 3, overdueMonths: 1, isOverdue: true },
      ];
    }
  }
  next.loans = nextLoans;

  // 9. Household Bills (Rent, Electricity, Internet, Mobile, Water, Subscriptions, Living)
  if (c.age >= 18) {
    const utils = { ...next.utilities };
    utils.mobileDataUsedGB = 0;
    const primaryAcc = next.accounts.find((a) => a.isPrimary) || next.accounts[0];

    const kwhMult = next.ownedProperties[0]?.kwhMultiplier ?? next.rentedProperty?.kwhMultiplier ?? 1;
    const elecCost =
      utils.electricityPlan.mode === 'Monthly'
        ? Math.round((utils.electricityPlan.standingCharge + 220 * kwhMult * utils.electricityPlan.ratePerKwh) * 100) / 100
        : 0;

    const billsToProcess: Omit<PendingBill, 'id' | 'dueDay' | 'overdueMonths' | 'isOverdue'>[] = [];
    if (next.rentedProperty && next.ownedProperties.length === 0) {
      billsToProcess.push({ title: `Monthly Rent (${next.rentedProperty.name})`, provider: 'Meridian Lettings', category: 'Rent', amount: next.rentMonthly });
    }
    if (elecCost > 0) {
      billsToProcess.push({ title: `Electricity (${utils.electricityPlan.provider})`, provider: utils.electricityPlan.provider, category: 'Electricity', amount: elecCost });
    }
    if (utils.internetPlan) {
      billsToProcess.push({ title: `Internet (${utils.internetPlan.name})`, provider: utils.internetPlan.provider, category: 'Internet', amount: utils.internetPlan.monthlyCost });
    }
    if (utils.mobilePlan) {
      billsToProcess.push({ title: `Mobile (${utils.mobilePlan.name})`, provider: utils.mobilePlan.provider, category: 'Mobile', amount: utils.mobilePlan.monthlyCost });
    }
    billsToProcess.push({ title: 'Water & Municipal Supply', provider: 'Metro Water', category: 'Water', amount: Math.round(utils.waterMonthlyBase * kwhMult) });

    const subsTotal =
      (utils.subscriptions.streaming ? 16 : 0) +
      (utils.subscriptions.musicPlus ? 11 : 0) +
      (utils.subscriptions.gym ? 42 : 0) +
      (utils.subscriptions.cloudStorage ? 5 : 0) +
      (utils.subscriptions.healthInsurance ? 145 : 0) +
      (utils.subscriptions.homeInsurance ? 68 : 0);
    if (subsTotal > 0) {
      billsToProcess.push({ title: 'Subscriptions & Insurance', provider: 'Recurring Services', category: 'Subscription', amount: subsTotal });
    }

    // Living groceries
    const groceries = Math.round(320 * (1 + eco.inflationRate));
    if (primaryAcc && primaryAcc.balance >= groceries) {
      const gRes = chargePaymentSource(next, groceries, primaryAcc.id, 'Shopping', 'Monthly groceries & essentials');
      if (gRes.ok) next = gRes.state;
    }

    // Bill settlement: AutoPay when enabled, otherwise queue pending bills for manual settlement
    const autopayOn = primaryAcc?.autopayBills !== false;
    for (const b of billsToProcess) {
      if (autopayOn) {
        const payerAcc =
          next.accounts.find((a) => a.isPrimary && a.balance >= b.amount) ||
          next.accounts.find(
            (a) => (!a.lockedUntilDay || eco.totalDays >= a.lockedUntilDay) && a.balance >= b.amount
          );
        if (payerAcc) {
          const res = chargePaymentSource(next, b.amount, payerAcc.id, 'Bills', `AutoPay: ${b.title}`);
          if (res.ok) {
            next = res.state;
            continue;
          }
        }
      }
      next.pendingBills = [
        ...next.pendingBills,
        {
          id: uid('bill'),
          ...b,
          dueDay: eco.totalDays + 7,
          overdueMonths: 0,
          isOverdue: false,
        },
      ];
    }

    // Age existing unpaid bills -> overdue & service disconnections!
    next.pendingBills = next.pendingBills.map((pb) => {
      if (eco.totalDays > pb.dueDay) {
        const over = pb.overdueMonths + 1;
        if (pb.category === 'Electricity' && over >= 2) utils.electricityDisconnected = true;
        if (pb.category === 'Internet' && over >= 2) utils.internetDisconnected = true;
        if (pb.category === 'Mobile' && over >= 2) utils.mobileDisconnected = true;
        if (pb.category === 'Water' && over >= 2) utils.waterDisconnected = true;
        return { ...pb, overdueMonths: over, isOverdue: true, amount: Math.round((pb.amount * 1.05) * 100) / 100 };
      }
      return pb;
    });

    if (utils.electricityDisconnected) {
      c.happiness = clamp(c.happiness - 6, 0, 100);
      next.phone = {
        ...next.phone,
        notifications: pushNotification(next, 'mail', 'Electricity Disconnected', 'Pay overdue electricity bills to restore power & WiFi.'),
      };
    }

    next.utilities = utils;
  }

  // 9b. Monthly Pet Upkeep (for adults paying their own bills)
  const livingPets = next.relationships.filter((r) => r.role === 'Pet' && r.alive);
  if (livingPets.length > 0 && c.age >= 18) {
    const petCost = livingPets.reduce((s, p) => s + (p.monthlyUpkeep ?? 40), 0);
    const primaryAcc = next.accounts.find((a) => a.isPrimary) || next.accounts[0];
    if (primaryAcc && primaryAcc.balance >= petCost) {
      const pRes = chargePaymentSource(next, petCost, primaryAcc.id, 'Social', 'Monthly pet food & care');
      if (pRes.ok) {
        next = pRes.state;
        c.happiness = clamp(c.happiness + 2, 0, 100);
      }
    } else {
      next.relationships = next.relationships.map((r) =>
        r.role === 'Pet' && r.alive ? { ...r, petHealth: clamp((r.petHealth ?? 90) - 8, 10, 100) } : r
      );
    }
  }

  // 10. Phone wear, battery degradation & living Chatter NPC posts
  if (next.phone.ownedPhone) {
    next.phone = {
      ...next.phone,
      batteryHealth: Math.max(55, Math.round((next.phone.batteryHealth - 0.5) * 10) / 10),
      condition: Math.max(40, Math.round((next.phone.condition - 0.4) * 10) / 10),
      osUpdateAvailable: eco.month === 9 ? true : next.phone.osUpdateAvailable,
    };
    if (Math.random() < 0.015 && !next.phone.screenCracked) {
      next.phone = {
        ...next.phone,
        screenCracked: true,
        condition: Math.max(30, next.phone.condition - 22),
        notifications: pushNotification(next, 'settings', 'Screen Damaged', 'Your smartphone slipped and cracked its glass. Repair available in Settings.'),
      };
    }
    const freshNpcPosts = generateNpcSocialPosts(next, 2);
    if (freshNpcPosts.length > 0) {
      next.phone = {
        ...next.phone,
        socialPosts: [...freshNpcPosts, ...next.phone.socialPosts].slice(0, 45),
      };
    }
  }

  next.character = c;
  next.economy = eco;
  next.creditProfile = recalculateCreditScore({
    ...next,
    creditProfile: { ...next.creditProfile, historyMonths: next.creditProfile.historyMonths + 1 },
  });

  // Occasional random event
  if (!next.activeEvent && Math.random() < 0.28) {
    next.activeEvent = generateRandomLifeEvent(next);
  }

  next = processChaosMonthlyTick(next);

  return checkAchievements(next);
}

function processYearlyTick(state: GameState): GameState {
  let next = { ...state };
  const c = { ...next.character };
  const eco = { ...next.economy };

  c.age += 1;
  c.lifeStage = getLifeStage(c.age);
  c.studiesThisYear = 0;
  c.studyYear = eco.year;

  // Automatic country-aware primary / secondary / high school progression + yearly/milestone quizzes
  const countrySys = COUNTRY_SYSTEMS[c.country ?? 'uk'] || COUNTRY_SYSTEMS.uk;
  const primaryStage = countrySys.stages.find((s) => s.level === 'Primary School');
  const secStage = countrySys.stages.find((s) => s.level === 'Secondary School');
  const highStage = countrySys.stages.find((s) => s.level === 'High School');

  let triggeredMajorExam = false;
  if (c.age >= (primaryStage?.minAge ?? 5) && EDUCATION_RANK[c.education] < EDUCATION_RANK['Primary School']) {
    c.education = 'Primary School';
    next.lifeLog = pushLog(next, 'Life', `Started ${primaryStage?.localName || 'Primary School'} in ${countrySys.name}.`, true);
  } else if (c.age === (secStage?.minAge ?? 11) && EDUCATION_RANK[c.education] < EDUCATION_RANK['Secondary School']) {
    c.education = 'Secondary School';
    next.lifeLog = pushLog(next, 'Life', `Moved up to ${secStage?.localName || 'Secondary School'}!`, true);
    if (!next.pendingExam) {
      next.pendingExam = buildMajorMilestoneExam('Secondary School', secStage?.localName || 'Secondary School', false);
      triggeredMajorExam = true;
    }
  } else if (c.age === (highStage?.minAge ?? 15) && EDUCATION_RANK[c.education] < EDUCATION_RANK['High School']) {
    next.lifeLog = pushLog(next, 'Life', `Entered ${highStage?.localName || 'High School'}!`, true);
    if (!next.pendingExam) {
      next.pendingExam = buildMajorMilestoneExam('High School', highStage?.localName || 'High School', false);
      triggeredMajorExam = true;
    }
  } else if (c.age === 18 && EDUCATION_RANK[c.education] < EDUCATION_RANK['High School']) {
    if (!next.pendingExam) {
      c.pendingGraduationLevel = 'High School';
      next.pendingExam = buildMajorMilestoneExam('High School', highStage?.localName || 'High School', false);
      triggeredMajorExam = true;
      next.lifeLog = pushLog(
        next,
        'Life',
        `Senior year complete at ${highStage?.localName || 'High School'}! Final graduation exam is open.`,
        true
      );
    } else {
      c.education = 'High School';
      next.lifeLog = pushLog(next, 'Life', `Completed ${highStage?.localName || 'High School'}! Higher education and full-time careers are now open.`, true);
    }
  }

  // Annual 5-question school / university progress quiz (3/5 required, progressive difficulty)
  const inSchoolYears = c.age >= 6 && c.age <= 17;
  const activeHigherEd = c.enrolledDegree && c.enrolledDegree !== 'None' ? c.enrolledDegree : null;
  if (!triggeredMajorExam && !next.pendingExam && (inSchoolYears || activeHigherEd)) {
    let tier = 1;
    let stageTitle = primaryStage?.localName || 'Primary School';
    if (activeHigherEd) {
      tier = EDUCATION_TIER_MAP[activeHigherEd] ?? 5;
      stageTitle = countrySys.stages.find((s) => s.level === activeHigherEd)?.localName || activeHigherEd;
    } else if (c.age >= 15) {
      tier = 3;
      stageTitle = highStage?.localName || 'High School';
    } else if (c.age >= 11) {
      tier = 2;
      stageTitle = secStage?.localName || 'Secondary School';
    }
    next.pendingExam = buildAnnualSchoolExam(tier, stageTitle, eco.year, c.age);
  }

  // Health natural curve & age-relevant sickness occurrence
  if (c.age >= 68) {
    c.health = clamp(c.health - (c.age > 80 ? 5 : 2), 0, 100);
  }
  const activeConds = c.conditions ?? [];
  const diseaseChance =
    (c.age >= 60 ? 0.34 : c.age <= 12 ? 0.25 : 0.22) +
    (c.health < 65 ? 0.18 : 0) +
    ((c.burnout ?? 0) >= 75 ? 0.12 : 0);
  if (activeConds.length < 3 && Math.random() < diseaseChance) {
    const eligible = DISEASES_CATALOG.filter(
      (d) => c.age >= d.minAge && c.age <= d.maxAge && !activeConds.some((a) => a.defId === d.id)
    );
    if (eligible.length > 0) {
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      const newCond: ActiveHealthCondition = {
        id: uid('cond'),
        defId: picked.id,
        name: picked.name,
        severity: picked.severity,
        monthlyHealthImpact: picked.monthlyHealthImpact,
        monthlyHappinessImpact: picked.monthlyHappinessImpact,
        treatmentCost: picked.treatmentCost,
        isChronic: picked.isChronic,
        diagnosedAge: c.age,
        description: picked.description,
      };
      c.conditions = [...activeConds, newCond];
      next.lifeLog = pushLog(next, 'Life', `Diagnosed with ${picked.name} (${picked.severity}) — visit Clinic in Life tab to treat.`, picked.severity === 'Serious');
      next.phone = {
        ...next.phone,
        notifications: pushNotification(
          next,
          'fitpulse',
          `Health Diagnosis: ${picked.name}`,
          `Diagnosed with ${picked.name} (${picked.severity}). ${picked.description}`,
          {
            category: 'Health',
            severity: picked.severity === 'Mild' ? 'warning' : 'urgent',
            conditionId: newCond.id,
          }
        ),
        messages: [
          {
            id: uid('msg'),
            senderName: 'Meridian Health Clinic',
            senderRole: 'Medical Alert',
            text: `Diagnosis Alert: ${picked.name} (${picked.severity}). ${picked.description} Visit the clinic in Life or Activities to start treatment.`,
            timeLabel: getDateLabel(eco),
            read: false,
          },
          ...next.phone.messages,
        ],
      };
    }
  }

  // Macro economy cycle shift, Elections & Annual Job Market Refresh
  const cycles: EconomyState['cycle'][] = ['Expansion', 'Boom', 'Slowdown', 'Recession'];
  if (Math.random() < 0.35) {
    eco.cycle = cycles[Math.floor(Math.random() * cycles.length)];
    eco.baseInterestRate = eco.cycle === 'Boom' ? 0.055 : eco.cycle === 'Recession' ? 0.025 : 0.042;
    eco.inflationRate = eco.cycle === 'Boom' ? 0.041 : eco.cycle === 'Recession' ? 0.014 : 0.026;
    eco.housingIndex = Math.max(0.75, Math.round((eco.housingIndex * (eco.cycle === 'Recession' ? 0.96 : 1.045)) * 100) / 100);
    eco.marketNewsHeadline = `Economy enters ${eco.cycle} phase — base rates adjusted to ${(eco.baseInterestRate * 100).toFixed(2)}%.`;
  }
  if (eco.year >= (eco.nextElectionYear ?? 2028)) {
    const policies: Array<'Growth' | 'Austerity' | 'Stimulus'> = ['Growth', 'Austerity', 'Stimulus'];
    const pickedPolicy = policies[Math.floor(Math.random() * policies.length)];
    eco.rulingPolicy = pickedPolicy;
    eco.nextElectionYear = eco.year + 4;
    const taxDelta = pickedPolicy === 'Growth' ? -0.02 : pickedPolicy === 'Austerity' ? 0.02 : 0;
    eco.incomeTaxRateEffective = clamp(Math.round((eco.incomeTaxRateEffective + taxDelta) * 1000) / 1000, 0, 0.55);
    eco.marketNewsHeadline = `National Election Result: ${pickedPolicy} Coalition wins (${Math.round(eco.incomeTaxRateEffective * 100)}% Income Tax).`;
    next.lifeLog = pushLog(next, 'Life', `National Election in ${countrySys.name}: ${pickedPolicy} policy took office (${Math.round(eco.incomeTaxRateEffective * 100)}% tax rate).`, true);
  }
  next.availableJobs = generateAnnualJobMarket(eco.cycle, eco.year);
  next.jobMarketYear = eco.year;

  // Annual landlord tenant check & property manager protection
  const rentedOutProps = next.ownedProperties.filter((p) => p.isRentedOut);
  if (rentedOutProps.length > 0 && Math.random() < 0.25) {
    const targetProp = rentedOutProps[0];
    if (targetProp.hasManager) {
      next.lifeLog = pushLog(next, 'Finance', `Property Manager swiftly resolved a tenant maintenance call at ${targetProp.name}.`);
    } else if (Math.random() < 0.5 && next.accounts[0]) {
      const repair = 480;
      const rRes = chargePaymentSource(next, repair, next.accounts[0].id, 'Property', `Emergency tenant plumbing repair: ${targetProp.name}`);
      if (rRes.ok) next = rRes.state;
      next.lifeLog = pushLog(next, 'Finance', `Unmanaged tenant pipe leak at ${targetProp.name} cost ${formatMoney(repair)}.`);
    }
  }

  // Annual Award Show for high-reputation Fame/Special Careers
  if (next.specialCareer && next.specialCareer.reputation >= 65 && ['music', 'writer', 'actor', 'sports', 'influencer'].includes(next.specialCareer.id) && Math.random() < 0.45) {
    const awardNames: Record<string, string> = {
      music: 'Meridian Music Grammy',
      writer: 'International Literary Prize',
      actor: 'Academy Gold Statue',
      sports: 'League Golden Ball MVP',
      influencer: 'Global Creator Award',
    };
    const sc = next.specialCareer;
    const aName = awardNames[sc.id] || 'Excellence Award';
    const prize = 12500;
    next = creditAccount(next, prize, null, 'Salary', `${aName} winner honorarium`);
    next.specialCareer = { ...sc, awards: (sc.awards ?? 0) + 1, reputation: clamp(sc.reputation + 8, 0, 100) };
    c.fame = clamp((c.fame ?? 0) + 10, 0, 100);
    c.happiness = clamp(c.happiness + 10, 0, 100);
    next.lifeLog = pushLog(next, 'Career', `Won the ${aName}! (+${formatMoney(prize)}, +10% Fame).`, true);
  }

  // Occasional Phishing Scam Email (interactive Mail defense!)
  if (next.phone.ownedPhone && c.age >= 16 && Math.random() < 0.35) {
    next.phone = {
      ...next.phone,
      emails: [
        {
          id: uid('mail'),
          from: 'security-alert@merid1an-verify.com',
          subject: 'URGENT: Verify Account Suspension Within 24h',
          body: 'Click our emergency portal to verify your banking PIN and claim a $1,200 tax rebate immediately.',
          timeLabel: getDateLabel(eco),
          read: false,
          category: 'Bank' as const,
          isScam: true,
          scamHandled: false,
        },
        ...next.phone.emails,
      ].slice(0, 30),
    };
  }

  // Annual property taxes & vehicle licensing
  const propTax = next.ownedProperties.reduce((s, p) => s + p.purchasePrice * eco.housingIndex * p.annualPropertyTaxRate, 0);
  const vehTax = next.ownedVehicles.reduce((s, v) => s + v.annualLicenseFee, 0);
  const annualTaxes = Math.round(propTax + vehTax);
  if (annualTaxes > 0 && next.accounts[0]) {
    const res = chargePaymentSource(next, annualTaxes, next.accounts[0].id, 'Tax', 'Annual property tax & vehicle licensing');
    if (res.ok) {
      next = res.state;
      eco.totalTaxesPaidLifetime += annualTaxes;
    }
  }

  // Karma annual fortune / consequence check
  if (c.age >= 16) {
    const karmaScore = c.karma ?? 50;
    if (karmaScore >= 78 && Math.random() < 0.16) {
      const grantAmt = 1500;
      next = creditAccount(next, grantAmt, null, 'Social', 'Goodwill Community Honorarium');
      c.happiness = clamp(c.happiness + 6, 0, 100);
      next.lifeLog = pushLog(next, 'Life', `Good Karma reward: A community benefactor awarded you ${formatMoney(grantAmt)}!`);
    } else if (karmaScore <= 22 && Math.random() < 0.14 && next.accounts[0]) {
      const fine = 950;
      const pRes = chargePaymentSource(next, fine, next.accounts[0].id, 'Bills', 'Municipal civil infraction penalty');
      if (pRes.ok) next = pRes.state;
      c.happiness = clamp(c.happiness - 5, 0, 100);
      next.lifeLog = pushLog(next, 'Life', `Low Karma catch-up: Slapped with a ${formatMoney(fine)} municipal penalty.`);
    }
  }

  // Age relationships, pets, family probate & autonomous NPC life milestones
  next.relationships = next.relationships.map((r) => {
    if (!r.alive) return r;
    const newAge = r.age + 1;

    if (r.role === 'Pet') {
      const maxA = r.maxAge ?? 14;
      const newHealth = clamp((r.petHealth ?? 90) - (newAge > maxA * 0.75 ? 8 : 2), 0, 100);
      if (newAge >= maxA && Math.random() < 0.45) {
        c.happiness = clamp(c.happiness - 12, 0, 100);
        next.lifeLog = pushLog(next, 'Social', `Your ${r.petBreed || r.species || 'pet'} ${r.name} passed away peacefully at age ${newAge}.`);
        return { ...r, age: newAge, petHealth: 0, alive: false };
      }
      return { ...r, age: newAge, petHealth: newHealth };
    }

    if (r.role === 'Grandparent' && newAge > 78 && Math.random() < 0.28) {
      const gpInherit: Record<FamilyWealth, number> = {
        Struggling: 800,
        'Working Class': 4500,
        'Middle Class': 18000,
        Affluent: 95000,
      };
      const inheritance = gpInherit[r.wealthTier];
      if (!next.pendingProbate && (r.wealthTier === 'Middle Class' || r.wealthTier === 'Affluent') && Math.random() < 0.42) {
        const directPart = Math.round(inheritance * 0.55);
        const contestedPart = inheritance - directPart;
        next = creditAccount(next, directPart, null, 'Social', `Direct estate share from ${r.name}`);
        next.pendingProbate = {
          id: uid('prb'),
          deceasedName: r.name,
          relationship: 'Grandparent',
          contestedAmount: contestedPart,
          rivalClaimant: 'Estranged Cousin',
          summary: `Following ${r.name}'s passing at age ${newAge}, an updated codicil disputes ${formatMoney(contestedPart)} of the estate.`,
        };
        next.lifeLog = pushLog(next, 'Social', `${r.name} (Grandparent) passed away at age ${newAge}. Inherited ${formatMoney(directPart)}; ${formatMoney(contestedPart)} entered Probate Court.`);
      } else {
        next = creditAccount(next, inheritance, null, 'Social', `Inheritance from ${r.name}`);
        next.lifeLog = pushLog(next, 'Social', `${r.name} (Grandparent) passed away at age ${newAge}. You inherited ${formatMoney(inheritance)}.`);
      }
      return { ...r, age: newAge, alive: false };
    }

    if ((r.role === 'Mother' || r.role === 'Father') && newAge > 82 && Math.random() < 0.22) {
      const inheritMap: Record<FamilyWealth, number> = {
        Struggling: 2500,
        'Working Class': 14000,
        'Middle Class': 68000,
        Affluent: 420000,
      };
      const inheritance = inheritMap[r.wealthTier];
      if (!next.pendingProbate && (r.wealthTier === 'Middle Class' || r.wealthTier === 'Affluent') && Math.random() < 0.45) {
        const directPart = Math.round(inheritance * 0.6);
        const contestedPart = inheritance - directPart;
        next = creditAccount(next, directPart, null, 'Social', `Direct inheritance from ${r.name}`);
        next.pendingProbate = {
          id: uid('prb'),
          deceasedName: r.name,
          relationship: r.role,
          contestedAmount: contestedPart,
          rivalClaimant: 'Extended Relatives',
          summary: `${r.name}'s remaining ${formatMoney(contestedPart)} trust was challenged in Probate Court—contest or settle.`,
        };
        next.lifeLog = pushLog(next, 'Social', `${r.name} passed away at age ${newAge}. Received ${formatMoney(directPart)}; ${formatMoney(contestedPart)} pending in Probate Court.`);
      } else {
        next = creditAccount(next, inheritance, null, 'Social', `Inheritance from ${r.name}`);
        next.lifeLog = pushLog(next, 'Social', `${r.name} passed away at age ${newAge}. You inherited ${formatMoney(inheritance)}.`);
      }
      return { ...r, age: newAge, alive: false };
    }

    let updatedOcc = r.occupation;
    if ((r.role === 'Child' || r.role === 'Sibling') && newAge >= 5 && newAge < 18 && (updatedOcc === 'Baby' || updatedOcc === 'Toddler')) {
      updatedOcc = 'Student';
    } else if (r.role === 'Child' && newAge === 18 && updatedOcc === 'Student') {
      updatedOcc = 'Young Professional';
    } else if ((r.role === 'Mother' || r.role === 'Father') && newAge >= 65 && updatedOcc !== 'Retired') {
      updatedOcc = 'Retired';
      next.lifeLog = pushLog(next, 'Social', `${r.name} (${r.role}) retired after decades of hard work!`);
    } else if (r.role === 'Sibling' && newAge >= 22 && newAge <= 45 && Math.random() < 0.08) {
      const siblingCareers = ['Senior Analyst', 'Architect', 'Clinic Nurse', 'Software Lead', 'Small Business Owner'];
      updatedOcc = siblingCareers[Math.floor(Math.random() * siblingCareers.length)];
      const milestones = [
        `promoted to ${updatedOcc}`,
        `celebrating a new apartment downtown`,
        `expanding their career as ${updatedOcc}`,
      ];
      const msgText = `Hey! Big news—I'm ${milestones[Math.floor(Math.random() * milestones.length)]}. Let's catch up soon!`;
      next.lifeLog = pushLog(next, 'Social', `Your sibling ${r.name} became ${updatedOcc}.`);
      if (next.phone.ownedPhone) {
        next.phone = {
          ...next.phone,
          messages: [
            { id: uid('msg'), senderName: r.name, senderRole: 'Sibling', text: msgText, timeLabel: getDateLabel(eco), read: false },
            ...next.phone.messages,
          ].slice(0, 35),
        };
      }
    } else if (r.role === 'Friend' && Math.random() < 0.09 && next.phone.ownedPhone) {
      const friendNotes = [
        'Coffee this week? Been swamped with work lately!',
        'Just saw your latest update—proud of how far you have come!',
        'Want to check out that new restaurant downtown this weekend?',
      ];
      next.phone = {
        ...next.phone,
        messages: [
          {
            id: uid('msg'),
            senderName: r.name,
            senderRole: 'Friend',
            text: friendNotes[Math.floor(Math.random() * friendNotes.length)],
            timeLabel: getDateLabel(eco),
            read: false,
          },
          ...next.phone.messages,
        ].slice(0, 35),
      };
    }

    return { ...r, age: newAge, occupation: updatedOcc };
  });

  // Mortality check in advanced age & End-of-Life Ribbon assignment
  if (c.health <= 0 || (c.age >= 92 && Math.random() < 0.25)) {
    c.isAlive = false;
    c.causeOfDeath = c.health <= 0 ? 'Health complications' : 'Peaceful old age';
    const nwFinal = getNetWorth(next);
    const scId = next.specialCareer?.id;
    let ribbon = END_OF_LIFE_RIBBONS.balanced;
    if (nwFinal >= 10_000_000) ribbon = END_OF_LIFE_RIBBONS.billionaire;
    else if (scId === 'lawyer' || scId === 'judge') ribbon = END_OF_LIFE_RIBBONS.legal_titan;
    else if (scId === 'criminal' || (next.criminalRecord?.convictionsCount ?? 0) >= 2) ribbon = END_OF_LIFE_RIBBONS.criminal;
    else if (['music', 'actor', 'writer', 'influencer', 'sports'].includes(scId || '') || (c.fame ?? 0) >= 65) ribbon = END_OF_LIFE_RIBBONS.superstar;
    else if (['surgeon', 'military', 'astronaut', 'detective', 'fbi', 'cia'].includes(scId || '')) ribbon = END_OF_LIFE_RIBBONS.hero;
    else if (c.education === 'Doctorate') ribbon = END_OF_LIFE_RIBBONS.scholar;
    else if (next.relationships.filter((r) => r.role === 'Child' && r.alive).length >= 2) ribbon = END_OF_LIFE_RIBBONS.family;
    c.endOfLifeRibbon = ribbon;
    next.lifeLog = pushLog(next, 'Life', `${c.firstName} ${c.lastName} passed away at age ${c.age} (${c.causeOfDeath}). Ribbon: ${ribbon.title}.`, true);
  } else {
    next.lifeLog = pushLog(next, 'Life', `Happy ${c.age}th Birthday! (${c.lifeStage})`);
  }

  // Snapshot for financial history chart
  next.character = c;
  next.economy = eco;

  // Annual Random Event (pops up every year if alive and none pending)
  if (c.isAlive && !next.activeEvent) {
    next.activeEvent = generateRandomLifeEvent(next);
  }

  const snapshot = {
    age: c.age,
    year: eco.year,
    netWorth: Math.round(getNetWorth(next)),
    cash: Math.round(getTotalBankBalances(next)),
    investments: Math.round(getInvestmentsValue(next)),
    propertyValue: Math.round(getPropertiesValue(next)),
    debt: Math.round(getTotalDebt(next)),
    creditScore: next.creditProfile.score,
  };
  next.historySnapshots = [...next.historySnapshots, snapshot];

  return checkAchievements(next);
}

export function advanceTime(state: GameState, step: 'day' | 'month' | 'year'): GameState {
  const days = step === 'day' ? 1 : step === 'month' ? 30 : 360;
  let next = state;
  for (let i = 0; i < days; i++) {
    if (!next.character.isAlive) break;
    next = stepSingleDay(next);
  }
  return next;
}
