export type LifeStage =
  | 'Baby'
  | 'Toddler'
  | 'Child'
  | 'Teenager'
  | 'Young Adult'
  | 'Adult'
  | 'Middle-Aged'
  | 'Elderly';

export type FamilyWealth = 'Struggling' | 'Working Class' | 'Middle Class' | 'Affluent';

export type CountryId =
  | 'uk'
  | 'us'
  | 'ca'
  | 'au'
  | 'de'
  | 'jp'
  | 'fr'
  | 'sg'
  | 'ae'
  | 'ch'
  | 'se'
  | 'br'
  | 'in'
  | 'kr';

export type EducationLevel =
  | 'None'
  | 'Primary School'
  | 'Secondary School'
  | 'High School'
  | 'Vocational Certificate'
  | 'Associate Degree'
  | 'Bachelor Degree'
  | 'Master Degree'
  | 'Doctorate';

export type NavTab =
  | 'life'
  | 'education'
  | 'career'
  | 'finances'
  | 'living'
  | 'investments'
  | 'market'
  | 'social'
  | 'legacy';

export type Gender = 'Male' | 'Female';

export interface CharacterAppearance {
  skinTone: string;
  hairStyle: 'short' | 'curly' | 'long' | 'bob' | 'fade' | 'bun' | 'bald';
  hairColor: string;
  eyeColor: string;
  glasses: boolean;
  outfitColor: string;
  wardrobe?: 'casual' | 'suit' | 'scrubs' | 'robe' | 'uniform' | 'luxury';
  facialHair?: 'none' | 'stubble' | 'beard' | 'goatee';
  eyelashes?: boolean;
  lipTint?: 'natural' | 'rose' | 'crimson' | 'plum';
  accessory?: 'none' | 'earrings' | 'headband';
}

export interface CharacterSkills {
  finance: number;
  tech: number;
  communication: number;
  management: number;
  fitness: number;
  creativity: number;
}

export type LicenseId =
  | 'drivers'
  | 'motorcycle'
  | 'cdl_truck'
  | 'pilot'
  | 'bar_exam'
  | 'medical_board'
  | 'real_estate'
  | 'pi_permit';

export interface LicenseDef {
  id: LicenseId;
  name: string;
  category: 'Transport' | 'Professional';
  fee: number;
  minAge: number;
  requiredEducation: EducationLevel;
  requiredSkill?: { key: keyof CharacterSkills; min: number };
  description: string;
}

export interface HealthConditionDef {
  id: string;
  name: string;
  minAge: number;
  maxAge: number;
  severity: 'Mild' | 'Moderate' | 'Serious';
  monthlyHealthImpact: number;
  monthlyHappinessImpact: number;
  treatmentCost: number;
  recoveryChance: number; // 0 - 1 on treatment
  isChronic: boolean;
  description: string;
}

export interface ActiveHealthCondition {
  id: string;
  defId: string;
  name: string;
  severity: 'Mild' | 'Moderate' | 'Serious';
  monthlyHealthImpact: number;
  monthlyHappinessImpact: number;
  treatmentCost: number;
  isChronic: boolean;
  diagnosedAge: number;
  treatedThisMonth?: boolean;
  description: string;
}

export interface FurtherStudyDef {
  id: string;
  name: string;
  schoolName: string;
  field: string;
  months: number;
  tuition: number;
  minAge: number;
  prereq: EducationLevel;
  skillReward: { key: keyof CharacterSkills; amount: number; secondKey?: keyof CharacterSkills; secondAmount?: number };
  description: string;
}

export interface CharacterProfile {
  firstName: string;
  lastName: string;
  gender?: Gender;
  birthMonth: number;
  birthDay: number;
  age: number;
  lifeStage: LifeStage;
  familyWealth: FamilyWealth;
  appearance: CharacterAppearance;
  traits: string[];
  health: number; // 0 - 100
  happiness: number; // 0 - 100
  intelligence: number; // 0 - 100
  looks: number; // 0 - 100
  energy: number; // 0 - 100
  education: EducationLevel;
  enrolledDegree: EducationLevel | null;
  educationMonthsLeft: number;
  pendingGraduationLevel?: Exclude<EducationLevel, 'None'> | null;
  enrolledStudyId?: string | null;
  enrolledStudyMonthsLeft?: number;
  country?: CountryId;
  grades?: number; // 0 - 100
  studiesThisYear?: number;
  studyYear?: number;
  licenses?: LicenseId[];
  conditions?: ActiveHealthCondition[];
  furtherStudiesCompleted?: string[];
  fame?: number; // 0 - 100
  notoriety?: number; // 0 - 100 (criminal heat)
  prisonMonthsLeft?: number;
  addictions?: string[];
  dualCitizenship?: CountryId[];
  generation?: number;
  inheritedFrom?: string;
  endOfLifeRibbon?: EndOfLifeRibbon;
  stress?: number; // 0 - 100
  burnout?: number; // 0 - 100
  karma?: number; // 0 - 100
  isFugitive?: boolean;
  royalTitle?: string;
  campusClubs?: string[];
  allowanceWeekly?: number;
  skills: CharacterSkills;
  isRetired: boolean;
  isAlive: boolean;
  causeOfDeath?: string;
}

export interface CountryEducationStage {
  level: Exclude<EducationLevel, 'None'>;
  localName: string;
  ageRange: string;
  institutionExample: string;
  description: string;
  tuitionBase: number;
  months: number;
  minAge: number;
  prereq: EducationLevel;
}

export interface CountrySystem {
  id: CountryId;
  name: string;
  shortCode: string;
  tuitionMultiplier: number;
  scholarshipThreshold: number;
  incomeTaxRate: number;
  salesTaxRate: number;
  capitalGainsTaxRate: number;
  corporateTaxRate: number;
  taxSummary: string;
  summary: string;
  stages: CountryEducationStage[];
}

export type BankAccountType =
  | 'current'
  | 'basic_savings'
  | 'high_interest_savings'
  | 'fixed_deposit'
  | 'business'
  | 'joint'
  | 'retirement';

export interface BankDefinition {
  id: string;
  name: string;
  tagline: string;
  color: string;
  tier: 'Digital' | 'Community' | 'National' | 'Private';
  minCreditForCards: number;
  baseSavingsApy: number;
  highYieldApy: number;
  fixedDepositApy: number;
  monthlyCurrentFee: number;
  overdraftLimit: number;
  loanRateModifier: number;
}

export interface BankAccount {
  id: string;
  bankId: string;
  bankName: string;
  type: BankAccountType;
  label: string;
  balance: number;
  apy: number;
  monthlyFee: number;
  openedDay: number;
  lockedUntilDay?: number;
  autopayBills: boolean;
  isPrimary: boolean;
}

export type CreditCardTier =
  | 'Starter'
  | 'Standard'
  | 'Cashback'
  | 'Rewards'
  | 'Travel'
  | 'Gold'
  | 'Platinum'
  | 'Black';

export interface CreditCardProduct {
  id: string;
  bankId: string;
  name: string;
  tier: CreditCardTier;
  limit: number;
  apr: number;
  annualFee: number;
  cashbackPct: number;
  minCreditScore: number;
  color: string;
  perks: string;
}

export interface OwnedCreditCard {
  id: string;
  productId: string;
  bankId: string;
  bankName: string;
  name: string;
  tier: CreditCardTier;
  limit: number;
  balance: number;
  apr: number;
  annualFee: number;
  cashbackPct: number;
  rewardsPoints: number;
  color: string;
  missedPayments: number;
  autopayMin: boolean;
  openedDay: number;
}

export type LoanType =
  | 'Personal'
  | 'Car Finance'
  | 'Mortgage'
  | 'Student'
  | 'Business'
  | 'Payday'
  | 'Secured';

export interface ActiveLoan {
  id: string;
  bankId: string;
  bankName: string;
  type: LoanType;
  principal: number;
  remainingBalance: number;
  apr: number;
  termMonths: number;
  monthsRemaining: number;
  monthlyPayment: number;
  missedPayments: number;
  collateralName?: string;
}

export interface CreditScoreProfile {
  score: number; // 300 - 850
  paymentHistoryScore: number; // 0 - 100
  utilizationPct: number;
  totalDebt: number;
  historyMonths: number;
  missedPaymentsCount: number;
  defaultsCount: number;
  lastChange: number;
}

export interface TransactionRecord {
  id: string;
  day: number;
  dateLabel: string;
  category:
    | 'Salary'
    | 'Banking'
    | 'Bills'
    | 'Shopping'
    | 'Investment'
    | 'Property'
    | 'Vehicle'
    | 'Business'
    | 'Tax'
    | 'Social'
    | 'Loan';
  description: string;
  amount: number; // positive = inflow, negative = outflow
  accountId: string;
  balanceAfter: number;
}

export type ElectricityPlanMode = 'Prepaid' | 'Monthly';

export interface ElectricityPlan {
  id: string;
  provider: string;
  name: string;
  mode: ElectricityPlanMode;
  ratePerKwh: number;
  standingCharge: number;
  greenPct: number;
}

export interface InternetPlan {
  id: string;
  provider: string;
  name: string;
  speedMbps: number;
  monthlyCost: number;
  dataCapGB: number | null; // null = unlimited
  installFee: number;
  contractMonths: number;
}

export interface MobilePlan {
  id: string;
  provider: string;
  name: string;
  isPrepaid: boolean;
  monthlyCost: number;
  dataCapGB: number | null; // null = unlimited
  callsMinutes: number | null;
  coverageQuality: number; // 1 - 5
}

export interface UtilityState {
  electricityPlan: ElectricityPlan;
  prepaidKwhBalance: number;
  electricityUnpaidAmount: number;
  electricityOverdueMonths: number;
  electricityDisconnected: boolean;

  internetPlan: InternetPlan | null;
  internetUnpaidAmount: number;
  internetOverdueMonths: number;
  internetDisconnected: boolean;

  mobilePlan: MobilePlan | null;
  mobileDataUsedGB: number;
  mobileExtraDataGB: number;
  mobileUnpaidAmount: number;
  mobileOverdueMonths: number;
  mobileDisconnected: boolean;

  waterMonthlyBase: number;
  waterUnpaidAmount: number;
  waterDisconnected: boolean;

  subscriptions: {
    streaming: boolean;
    musicPlus: boolean;
    gym: boolean;
    cloudStorage: boolean;
    healthInsurance: boolean;
    homeInsurance: boolean;
  };
}

export interface PendingBill {
  id: string;
  title: string;
  provider: string;
  category: 'Electricity' | 'Internet' | 'Mobile' | 'Water' | 'Rent' | 'Loan' | 'Card' | 'Insurance' | 'Subscription' | 'Tax';
  amount: number;
  dueDay: number;
  overdueMonths: number;
  isOverdue: boolean;
}

export type PhoneOSId = 'LiteOS' | 'FlowOS' | 'NovaOS' | 'PearOS' | 'PrestigeOS';

export interface SmartphoneCatalogItem {
  id: string;
  brand: string;
  model: string;
  tier: 'Budget' | 'Mid-Range' | 'Flagship' | 'Foldable' | 'Luxury' | 'Legacy';
  os: PhoneOSId;
  osVersion: string;
  price: number;
  storageGB: number;
  cameraMP: number;
  performanceScore: number; // 1 - 100
  releaseYear: number;
  isFoldable: boolean;
  accentColor: string;
  description: string;
}

export type NotificationCategory = 'Health' | 'Finance' | 'Life' | 'Social' | 'System';
export type NotificationSeverity = 'urgent' | 'warning' | 'info';

export interface PhoneNotification {
  id: string;
  title: string;
  body: string;
  app: PhoneAppId;
  category?: NotificationCategory;
  severity?: NotificationSeverity;
  conditionId?: string;
  timeLabel: string;
  day: number;
  read: boolean;
}

export interface PhoneMessage {
  id: string;
  senderName: string;
  senderRole: string;
  text: string;
  timeLabel: string;
  isFromPlayer?: boolean;
  read: boolean;
  contactId?: string;
  tone?: 'friendly' | 'flirt' | 'work' | 'tease';
  dramaId?: string;
  dramaChoices?: { id: string; label: string }[];
  dramaResolvedLabel?: string;
}

export interface PhoneEmail {
  id: string;
  from: string;
  subject: string;
  body: string;
  timeLabel: string;
  read: boolean;
  category: 'Bill' | 'Bank' | 'Work' | 'Receipt' | 'Market';
  isScam?: boolean;
  scamHandled?: boolean;
}

export interface SocialComment {
  id: string;
  author: string;
  handle: string;
  text: string;
  timeLabel: string;
  isPlayer?: boolean;
}

export interface SocialPost {
  id: string;
  author: string;
  handle: string;
  content: string;
  likes: number;
  comments: number;
  timeLabel: string;
  isPlayer: boolean;
  viralTier?: 'Normal' | 'Trending' | 'Viral' | 'Controversial';
  roleLabel?: string;
  reposts?: number;
  commentsList?: SocialComment[];
  topicTag?: string;
  likedByPlayer?: boolean;
  repostedByPlayer?: boolean;
}

export interface PhoneDirectoryContact {
  id: string;
  name: string;
  handle: string;
  role: string;
  occupation: string;
  bio: string;
  isCelebrity?: boolean;
}

export interface OnlineOrder {
  id: string;
  itemName: string;
  price: number;
  orderedDay: number;
  arrivalDay: number;
  status: 'Processing' | 'Out for Delivery' | 'Delivered';
}

export type PhoneAppId =
  | 'bank'
  | 'trade'
  | 'shop'
  | 'messages'
  | 'social'
  | 'mail'
  | 'browser'
  | 'settings'
  | 'wallet'
  | 'notes'
  | 'calculator'
  | 'weather'
  | 'fitpulse'
  | 'music'
  | 'rides'
  | 'news'
  | 'dating'
  | 'cyber';

export interface PhoneNoteItem {
  id: string;
  text: string;
  done?: boolean;
  pinned?: boolean;
  createdAt: string;
}

export interface PhoneState {
  ownedPhone: SmartphoneCatalogItem | null;
  batteryLevel: number; // 0 - 100
  batteryHealth: number; // 40 - 100
  storageUsedGB: number;
  condition: number; // 0 - 100
  screenCracked: boolean;
  darkMode: boolean;
  wallpaperId: string;
  passcode: string | null;
  isLocked: boolean;
  isFolded: boolean;
  wifiConnected: boolean;
  mobileDataEnabled: boolean;
  osUpdateAvailable: boolean;
  installedApps: PhoneAppId[];
  notifications: PhoneNotification[];
  messages: PhoneMessage[];
  emails: PhoneEmail[];
  socialPosts: SocialPost[];
  socialFollowers: number;
  socialHandle: string;
  notes: string[];
  noteItems?: PhoneNoteItem[];
  orders: OnlineOrder[];
  followedHandles?: string[];
  directoryContacts?: PhoneDirectoryContact[];
  bookmarks?: string[];
}

export type AssetClass = 'Stock' | 'Crypto' | 'ETF' | 'Bond';

export interface MarketAsset {
  id: string;
  ticker: string;
  name: string;
  assetClass: AssetClass;
  sector: string;
  price: number;
  previousPrice: number;
  history: number[];
  volatility: number;
  dividendYieldPct: number;
  description: string;
  isScamRisk?: boolean;
}

export interface PortfolioHolding {
  assetId: string;
  ticker: string;
  name: string;
  assetClass: AssetClass;
  quantity: number;
  avgBuyPrice: number;
  totalDividendsEarned: number;
}

export interface LimitOrder {
  id: string;
  assetId: string;
  ticker: string;
  side: 'buy' | 'sell';
  triggerPrice: number;
  quantity: number;
  accountId: string;
  createdDay: number;
}

export interface OptionContract {
  id: string;
  assetId: string;
  ticker: string;
  type: 'CALL' | 'PUT';
  strikePrice: number;
  entryPrice: number;
  premiumPaid: number;
  contracts: number; // each contract covers 10 shares
  monthsRemaining: number;
}

export interface ShortPosition {
  id: string;
  assetId: string;
  ticker: string;
  quantity: number;
  entryPrice: number;
  collateralLocked: number;
}

export interface CryptoStake {
  assetId: string;
  ticker: string;
  quantity: number;
  apyPct: number;
  totalEarned: number;
}

export interface RealizedTradeRecord {
  id: string;
  ticker: string;
  kind: 'Spot' | 'Short' | 'Option' | 'Stake' | 'Limit';
  pnl: number;
  dateLabel: string;
}

export interface RealtorDef {
  id: string;
  name: string;
  specialty: string;
  areas: string[];
  tagline: string;
  feeRate: number;
}

export interface PropertyCatalogItem {
  id: string;
  name: string;
  type: 'Apartment' | 'House' | 'Townhouse' | 'Penthouse' | 'Estate';
  location: string;
  realtorId?: string;
  neighborhoodQuality: number; // 1 - 10
  rooms: number;
  purchasePrice: number;
  monthlyRentValue: number;
  monthlyMaintenance: number;
  annualPropertyTaxRate: number;
  kwhMultiplier: number;
  waterMultiplier: number;
  description: string;
}

export interface OwnedProperty extends PropertyCatalogItem {
  instanceId: string;
  isPrimaryResidence: boolean;
  isRentedOut: boolean;
  tenantRentMonthly: number;
  renovationLevel: number; // 0 - 3
  furnishingScore: number; // 0 - 100
  condition: number; // 0 - 100
  mortgageId?: string;
  hasManager?: boolean;
  isHaunted?: boolean;
  hauntLevel?: number;
}

export interface DealershipDef {
  id: string;
  name: string;
  specialty: string;
  tier: 'Used' | 'Standard' | 'Electric' | 'Prestige';
  tagline: string;
}

export type VehicleBodyType =
  | 'hatchback'
  | 'sedan'
  | 'suv'
  | 'truck'
  | 'semi'
  | 'ev_hatch'
  | 'ev_sedan'
  | 'ev_suv'
  | 'coupe'
  | 'supercar'
  | 'scooter'
  | 'sportbike';

export interface VehicleCatalogItem {
  id: string;
  brand: string;
  model: string;
  category: 'Compact' | 'Sedan' | 'SUV' | 'Motorcycle' | 'Truck' | 'Electric' | 'Luxury' | 'Used';
  dealershipId?: string;
  requiredLicense?: LicenseId;
  horsepower?: number;
  topSpeedMph?: number;
  zeroToSixtySec?: number;
  reliability?: number; // 1 - 100
  seats?: number;
  fuelEconomyLabel?: string;
  bodyType?: VehicleBodyType;
  colorHex?: string;
  price: number;
  fuelType: 'Petrol' | 'Electric' | 'Hybrid';
  monthlyFuelCost: number;
  monthlyInsurance: number;
  monthlyMaintenance: number;
  annualLicenseFee: number;
  prestige: number; // 1 - 10
}

export interface OwnedVehicle extends VehicleCatalogItem {
  instanceId: string;
  mileage: number;
  condition: number; // 0 - 100
  loanId?: string;
  tuningLevel?: number; // 0 - 3
  racesWon?: number;
  installedMods?: string[];
}

export interface ShopItem {
  id: string;
  name: string;
  brand: string;
  category: 'Clothing' | 'Shoes' | 'Electronics' | 'Furniture' | 'Appliances' | 'Watches' | 'Jewellery';
  price: number;
  quality: number; // 1 - 10
  happinessBoost: number;
  looksBoost: number;
  furnishingBoost?: number;
  description: string;
}

export interface OwnedItem extends ShopItem {
  instanceId: string;
  condition: number;
  purchasedDay: number;
}

export interface JobPromotionStep {
  title: string;
  salaryMult: number;
}

export interface JobListing {
  id: string;
  title: string;
  industry: string;
  company: string;
  annualSalary: number;
  minAge: number;
  requiredEducation: EducationLevel;
  requiredSkill?: { key: keyof CharacterSkills; min: number };
  requiredLicense?: LicenseId;
  isPartTime?: boolean;
  signingBonus?: number;
  hoursPerWeek: number;
  stressLevel: number;
  maxRaises?: number;
  promotionLadder?: JobPromotionStep[];
  description: string;
}

export interface ActiveJob extends JobListing {
  monthsWorked: number;
  performance: number; // 0 - 100
  satisfaction: number; // 0 - 100
  promotionTier: number;
  raisesGranted?: number;
  maxRaises?: number;
  maxPromotionTier?: number;
  baseTitle?: string;
}

export interface FreelanceGig {
  id: string;
  title: string;
  client: string;
  category: 'Tech' | 'Creative' | 'Finance' | 'Driving' | 'Legal' | 'Fitness';
  payMin: number;
  payMax: number;
  energyCost: number;
  minAge: number;
  requiredSkill?: { key: keyof CharacterSkills; min: number };
  requiredLicense?: LicenseId;
  description: string;
}

export type SpecialCareerId =
  | 'music'
  | 'writer'
  | 'actor'
  | 'sports'
  | 'influencer'
  | 'politician'
  | 'astronaut'
  | 'surgeon'
  | 'criminal'
  | 'detective'
  | 'fbi'
  | 'cia'
  | 'pi'
  | 'lawyer'
  | 'judge'
  | 'military'
  | 'royalty'
  | 'chef'
  | 'cult'
  | 'business_mogul';

export interface SpecialCareerDef {
  id: SpecialCareerId;
  title: string;
  category:
    | 'Entertainment & Arts'
    | 'Sports'
    | 'Politics & Space'
    | 'Medicine'
    | 'Law & Intelligence'
    | 'Underworld'
    | 'Corporate & Venture';
  minAge: number;
  requiredEducation: EducationLevel;
  requiredLicense?: LicenseId;
  requiredSkill?: { key: keyof CharacterSkills; min: number };
  baseMonthlyRetainer: number;
  description: string;
}

export interface CreativeRelease {
  id: string;
  title: string;
  kind:
    | 'Single'
    | 'EP'
    | 'Album'
    | 'Music Video'
    | 'Book'
    | 'Film'
    | 'Championship'
    | 'Case'
    | 'Law'
    | 'Mission'
    | 'Video'
    | 'Surgery'
    | 'Deal';
  year: number;
  qualityScore: number;
  monthlyRoyalty: number;
  earningsTotal: number;
  genre?: string;
  certification?: 'Gold' | 'Platinum' | 'Bestseller' | 'Blockbuster' | 'Landmark';
}

export interface BusinessExecutiveState {
  companyName: string;
  sector: string;
  vcStage: 'Seed' | 'Series A' | 'Series B' | 'Pre-IPO' | 'Public Titan';
  valuation: number;
  stockPrice: number;
  ownershipPct: number;
  cashReserves: number;
  boardConfidence: number; // 0 - 100
  quarterlyRevenue: number;
  quarterlyTarget: number;
  quartersHit: number;
  subsidiaries: string[];
  lastEarningsNote?: string;
}

export interface CourtCase {
  id: string;
  docketNo: string;
  defendantName: string;
  charge: string;
  caseType: 'Criminal' | 'Civil' | 'Corporate' | 'Federal';
  evidenceStrength: number; // 0 - 100
  prosecutionSummary: string;
  defenseSummary: string;
  recommendedFine: number;
  recommendedYears: number;
}

export interface SpecialCareerState {
  id: SpecialCareerId;
  rankTitle: string;
  level: number;
  reputation: number; // 0 - 100
  monthsActive: number;
  monthlyBasePay: number;
  casesSolved: number;
  trialsPresided: number;
  releases: CreativeRelease[];
  subBranch?: string;
  hasAgent?: boolean;
  recordLabel?: string;
  clubOrAgency?: string;
  wins?: number;
  losses?: number;
  awards?: number;
  approvalRating?: number;
}

export interface CriminalRecord {
  offensesCount: number;
  arrestsCount: number;
  convictionsCount: number;
  illegalEarningsTotal: number;
  lastCrimeSummary?: string;
}

export interface BusinessTemplate {
  id: string;
  name: string;
  industry: string;
  startupCost: number;
  baseMonthlyRevenue: number;
  baseMonthlyExpenses: number;
  employeeCostEach: number;
  description: string;
}

export interface BusinessProduct {
  id: string;
  name: string;
  tier: 'MVP' | 'Flagship' | 'Enterprise';
  monthlyBoost: number;
  quality: number;
  launchedYear: number;
}

export interface OwnedBusiness {
  id: string;
  templateId: string;
  name: string;
  industry: string;
  level: number; // 1 - 5
  employees: number;
  marketingBudget: number;
  reputation: number; // 0 - 100
  monthlyRevenue: number;
  monthlyExpenses: number;
  lastMonthProfit: number;
  totalProfitEarned: number;
  valuation: number;
  isPublicIPO?: boolean;
  stockTicker?: string;
  products?: BusinessProduct[];
  morale?: number; // 0 - 100
  wageTier?: 'Frugal' | 'Competitive' | 'Generous';
  branches?: number;
  activeCampaign?: string | null;
  campaignMonthsLeft?: number;
  contractsCompleted?: number;
  sharePrice?: number;
  shareHistory?: number[];
  dividendYieldPct?: number;
}

export interface PetCatalogItem {
  id: string;
  species: 'Dog' | 'Cat' | 'Rabbit' | 'Parrot' | 'Reptile' | 'Exotic';
  breed: string;
  adoptionFee: number;
  monthlyUpkeep: number;
  maxAge: number;
  happinessBoost: number;
  description: string;
}

export interface RelationshipPerson {
  id: string;
  name: string;
  role:
    | 'Mother'
    | 'Father'
    | 'Sibling'
    | 'Grandparent'
    | 'Friend'
    | 'Coworker'
    | 'Partner'
    | 'Spouse'
    | 'Child'
    | 'Pet';
  age: number;
  affection: number; // 0 - 100
  wealthTier: FamilyWealth;
  occupation: string;
  alive: boolean;
  hasPrenup?: boolean;
  interests?: string[];
  relationshipStage?: 'Dating' | 'Exclusive' | 'Live-In' | 'Engaged' | 'Married';
  livingTogether?: boolean;
  engagementRing?: string;
  anniversaryYear?: number;
  memories?: string[];
  species?: 'Dog' | 'Cat' | 'Rabbit' | 'Parrot' | 'Reptile' | 'Exotic';
  petBreed?: string;
  monthlyUpkeep?: number;
  petHealth?: number; // 0 - 100
  maxAge?: number;
  obedience?: number;
  tricksLearned?: string[];
}

export interface ExPartnerRecord {
  id: string;
  name: string;
  wasSpouse: boolean;
  occupation: string;
  wealthTier: FamilyWealth;
  endedYear: number;
  affection: number;
}

export interface LifeEventChoice {
  id: string;
  label: string;
  description: string;
  outcomeText: string;
  cashDelta?: number;
  healthDelta?: number;
  happinessDelta?: number;
  intelligenceDelta?: number;
  looksDelta?: number;
  skillBoost?: { key: keyof CharacterSkills; amount: number };
  followersDelta?: number;
  affectionDelta?: number;
  fameDelta?: number;
  stressDelta?: number;
  karmaDelta?: number;
  notorietyDelta?: number;
  energyDelta?: number;
}

export interface ActiveLifeEvent {
  id: string;
  title: string;
  category: 'Life' | 'Finance' | 'Career' | 'Health' | 'Social' | 'Economy';
  prompt: string;
  subContext?: string;
  isUrgent?: boolean;
  choices: LifeEventChoice[];
}

export interface LifeLogEntry {
  id: string;
  day: number;
  age: number;
  dateLabel: string;
  category: 'Life' | 'Finance' | 'Career' | 'Market' | 'Bills' | 'Social' | 'Achievement';
  text: string;
  isMajor?: boolean;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  difficulty: number; // 1 (Primary) -> 7 (Doctorate)
  subject: string;
}

export interface ActiveQuizExam {
  id: string;
  kind: 'license' | 'annual_school' | 'major_milestone';
  title: string;
  subtitle: string;
  difficultyLabel: string;
  passRequired: number;
  totalQuestions: number;
  questions: QuizQuestion[];
  licenseId?: LicenseId;
  educationLevelTarget?: Exclude<EducationLevel, 'None'>;
  academicTier?: number;
  isResit?: boolean;
}

export type CourtroomObjectionType = 'Hearsay' | 'Relevance' | 'Leading' | 'Speculation' | 'No Objection';

export interface LegalClue {
  id: string;
  method: 'Depose Witness' | 'Subpoena Records' | 'Forensic Audit' | 'Scene Inspection';
  title: string;
  detail: string;
  discovered: boolean;
  pointsToTheoryIndex?: number;
}

export interface CourtroomTestimonyBeat {
  id: string;
  speaker: string;
  role: 'Opposing Counsel' | 'Prosecution Witness' | 'Defense Witness' | 'Expert Witness';
  statement: string;
  correctObjection: CourtroomObjectionType;
  bestClueId?: string;
  explanation: string;
}

export interface InteractiveLegalCase {
  id: string;
  docketNo: string;
  caseType: 'Criminal Defense' | 'Corporate M&A' | 'Personal Injury' | 'High-Profile Litigation';
  title: string;
  clientName: string;
  opposingParty: string;
  opposingCounsel: string;
  summary: string;
  suspectsOrTheories: string[];
  correctTheoryIndex: number;
  clues: LegalClue[];
  settlementOffer: number;
  trialReward: number;
  difficulty: number;
  testimonyRounds: CourtroomTestimonyBeat[];
  selectedTheoryIndex?: number | null;
  status: 'open' | 'settled' | 'won' | 'lost';
}

export interface ActiveCourtroomSession {
  mode: 'lawyer' | 'citizen';
  caseId: string;
  title: string;
  docketNo: string;
  clientOrPlayerName: string;
  opposingCounsel: string;
  chargeOrClaim: string;
  retainerTier?: 'public' | 'private' | 'elite';
  bailCost?: number;
  fineIfGuilty?: number;
  prisonMonthsIfGuilty?: number;
  juryFavor: number;
  roundIndex: number;
  rounds: CourtroomTestimonyBeat[];
  availableClues: LegalClue[];
  theorySolved: boolean;
  trialReward: number;
  log: string[];
  verdict?: 'won' | 'lost' | null;
}

export interface WillConfig {
  spousePct: number;
  childrenPct: number;
  charityPct: number;
}

export interface EndOfLifeRibbon {
  id: string;
  title: string;
  subtitle: string;
  colorClass: string;
}

export interface CareerRival {
  id: string;
  name: string;
  title: string;
  hostility: number;
  skillLevel: number;
  status: 'Active' | 'Truce' | 'Outperformed';
}

export interface AuctionLotItem {
  id: string;
  name: string;
  category: ShopItem['category'];
  brand: string;
  estimatedValue: number;
  openingBid: number;
  quality: number;
  happinessBoost: number;
  looksBoost: number;
  description: string;
}

export interface EconomyState {
  year: number;
  month: number; // 1 - 12
  dayOfMonth: number; // 1 - 30
  totalDays: number;
  inflationRate: number; // e.g. 0.028 (2.8%)
  baseInterestRate: number; // e.g. 0.045 (4.5%)
  unemploymentRate: number; // e.g. 0.042
  cycle: 'Expansion' | 'Boom' | 'Slowdown' | 'Recession';
  housingIndex: number; // 1.0 baseline
  incomeTaxRateEffective: number;
  salesTaxRate: number;
  capitalGainsTaxRate: number;
  totalTaxesPaidLifetime: number;
  marketNewsHeadline: string;
  nextElectionYear?: number;
  rulingPolicy?: 'Growth' | 'Austerity' | 'Stimulus';
}

export interface FinancialSnapshot {
  age: number;
  year: number;
  netWorth: number;
  cash: number;
  investments: number;
  propertyValue: number;
  debt: number;
  creditScore: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'Finance' | 'Career' | 'Lifestyle' | 'Life';
}

export interface AngelInvestment {
  id: string;
  startupName: string;
  sector: string;
  investedAmount: number;
  equityPct: number;
  valuation: number;
  riskTier: 'Low' | 'Medium' | 'High';
  status: 'Active' | 'Exited' | 'Failed';
  exitPayout?: number;
}

export interface OffshoreAccountState {
  balance: number;
  jurisdiction: 'Cayman' | 'Zurich' | 'Singapore' | 'Panama';
  auditHeat: number; // 0 - 100
}

export interface OwnedCraft {
  id: string;
  name: string;
  kind: 'Jet' | 'Yacht';
  price: number;
  monthlyUpkeep: number;
  hasCrew: boolean;
  prestige: number;
}

export interface CollectibleVaultItem {
  id: string;
  name: string;
  category: 'Art' | 'Wine' | 'Watch' | 'Memorabilia';
  purchasePrice: number;
  currentValue: number;
  loanedToMuseum: boolean;
  isContraband?: boolean;
}

export interface RacehorseAsset {
  id: string;
  name: string;
  breed: string;
  age: number;
  speedStat: number;
  staminaStat: number;
  wins: number;
  value: number;
  monthlyUpkeep: number;
}

export interface CharityFoundationState {
  name: string;
  endowment: number;
  landmarksBuilt: number;
  galasHosted: number;
  karmaGenerated: number;
}

export interface PodcastShowState {
  showName: string;
  episodes: number;
  subscribers: number;
  monthlySponsorPay: number;
  controversyScore: number;
  syndicated: boolean;
}

export interface DynastyGenerationRecord {
  generation: number;
  fullName: string;
  ageAtEnd: number;
  careerSummary: string;
  netWorthAtEnd: number;
  ribbonTitle?: string;
}

export interface ProbateDisputeCase {
  id: string;
  deceasedName: string;
  relationship: string;
  contestedAmount: number;
  rivalClaimant: string;
  summary: string;
}

export interface HeistStageChoice {
  id: string;
  label: string;
  riskPct: number;
  lootMod: number;
  outcome: string;
}

export interface ActiveHeistSession {
  id: string;
  targetName: string;
  crewNames: string[];
  stage: number; // 1 = Breach, 2 = Vault, 3 = Escape, 4 = Split/Betray
  potValue: number;
  heatAccumulated: number;
  log: string[];
  finished?: boolean;
  busted?: boolean;
}

export interface ActiveFightSession {
  opponentName: string;
  opponentStyle: string;
  weightClass: string;
  round: number;
  maxRounds: number;
  playerHp: number;
  playerStamina: number;
  opponentHp: number;
  opponentGuard: number;
  purse: number;
  bribeTaken: boolean;
  bribeAmount: number;
  log: string[];
  finished?: boolean;
  result?: 'win_ko' | 'win_dec' | 'loss' | 'fixed_dive';
}

export interface ActiveStreetRace {
  vehicleInstanceId: string;
  rivalName: string;
  rivalCarModel: string;
  rivalCarHp: number;
  rivalCarPrice: number;
  pinkSlip: boolean;
  stakeCash: number;
  turn: number; // 1..3
  playerLead: number; // -30..+30
  nitroUsed: boolean;
  log: string[];
  finished?: boolean;
  won?: boolean;
}

export interface ActiveRealityShow {
  showName: string;
  format: 'Survival' | 'Dating';
  episode: number; // 1..4
  allianceStrength: number;
  viewerFavor: number;
  prizePool: number;
  castRival: string;
  log: string[];
  finished?: boolean;
  won?: boolean;
}

export interface ActiveTriviaSession {
  step: number; // 0..6
  currentPot: number;
  usedFiftyFifty: boolean;
  hiddenIndices: number[];
  questionIds: string[];
  finished?: boolean;
  wonGrand?: boolean;
}

export interface MafiaFront {
  id: string;
  name: string;
  kind: string;
  cost: number;
  launderRateMonthly: number;
  coverHeatReduction: number;
}

export interface BlackmailTarget {
  id: string;
  name: string;
  role: string;
  secret: string;
  monthlyExtortion: number;
  lumpSumValue: number;
  desperation: number; // 0 - 100
  status: 'Active' | 'Settled' | 'Exposed';
}

export interface SecretAffair {
  id: string;
  name: string;
  occupation: string;
  passion: number;
  suspicion: number; // 0 - 100
  exposed: boolean;
}

export interface CursedArtifact {
  id: string;
  name: string;
  curseDescription: string;
  purchasePrice: number;
  currentValue: number;
  banished: boolean;
}

export interface NemesisProfile {
  id: string;
  name: string;
  origin: string;
  hostility: number; // 0 - 100
  wealthTier: string;
  activePlot: string;
  status: 'Active' | 'Ruined' | 'Allied';
}

export interface ActiveDivorceSession {
  spouseId: string;
  spouseName: string;
  maritalAssets: number;
  hiddenOffshorePct: number;
  lawyerTier: 'public' | 'shark' | 'celebrity';
  custodyEdge: number; // 0 - 100
  stage: number; // 1 - 3
  log: string[];
  finished?: boolean;
}

export interface ProSportsFranchise {
  id: string;
  name: string;
  league: string;
  valuation: number;
  starRating: number;
  wins: number;
  losses: number;
  titlesWon: number;
  riggedRefs?: boolean;
}

export interface CartelRoute {
  id: string;
  name: string;
  corridor: string;
  cargoValue: number;
  riskPct: number;
}

export interface ActiveSurvivalCrisis {
  id: string;
  title: string;
  situation: string;
  stage: number; // 1 - 3
  survivalScore: number;
  log: string[];
  finished?: boolean;
  survived?: boolean;
}

export interface ChaosState {
  dirtyCash: number;
  casinoHeat: number; // 0 - 100
  casinoBannedYear?: number;
  mafiaFronts: MafiaFront[];
  prisonCraftedItems: string[];
  prisonTunnelProgress: number; // 0 - 100
  prisonGang?: string | null;
  dictatorMode?: boolean;
  blackmailTargets: BlackmailTarget[];
  secretAffair: SecretAffair | null;
  cyberImplants: string[];
  immortalityDoses: number;
  privateIslandOwned: boolean;
  obsidianCircleMember: boolean;
  riggedTickerId?: string | null;
  cursedArtifacts: CursedArtifact[];
  activeHeist: ActiveHeistSession | null;
  activeFight: ActiveFightSession | null;
  activeStreetRace: ActiveStreetRace | null;
  activeRealityShow: ActiveRealityShow | null;
  activeTrivia: ActiveTriviaSession | null;
  // 15 Empire & Drama expansions
  nemesis?: NemesisProfile | null;
  fakeDeathCount?: number;
  activeDivorce?: ActiveDivorceSession | null;
  ownedTeam?: ProSportsFranchise | null;
  shortAttackCooldownMonth?: number;
  loanSharkDebt?: number;
  loanSharkMonthsLeft?: number;
  mediaNetworkName?: string | null;
  mediaPropagandaPower?: number;
  cryoVaultPurchased?: boolean;
  cloneHeirName?: string | null;
  cartelRoutes?: CartelRoute[];
  bodyguardLevel?: number; // 0 - 3
  stalkerThreat?: number; // 0 - 100
  panicRoomInstalled?: boolean;
  campusSociety?: string | null;
  dormStartupValue?: number;
  marsDomes?: number;
  marsSovereign?: boolean;
  activeCrisis?: ActiveSurvivalCrisis | null;
  // 15 Shadow Ops & Endgame expansions
  hostileTakeovers?: string[]; // asset IDs controlled at 51%+
  zeroDayExploitsReady?: number;
  darkWebHackLoot?: number;
  micronationDeclared?: boolean;
  micronationName?: string | null;
  micronationZeroTax?: boolean;
  passportsSold?: number;
  pacInfluence?: number;
  activeImpeachment?: ActiveImpeachmentSession | null;
  artForgeriesPulled?: number;
  conclaveRank?: number; // 0 = None, 1 = Initiate, 2 = Archon, 3 = Grand Architect
  doomsdayBunkers?: number;
  agiOnline?: boolean;
  agiAlignment?: number; // 0 - 100
  defenseContractorLicensed?: boolean;
  armsContractsDone?: number;
  activeDeepSeaDive?: ActiveDeepSeaDive | null;
  salvageTotalHaul?: number;
  designerHeirTuned?: boolean;
  chapter11ScamsCount?: number;
  spywareTargets?: string[];
  spywareIntercepts?: SpywareIntercept[];
  billionaireChatLog?: BillionaireChatPost[];
  activeRansom?: ActiveRansomCrisis | null;
}

export interface ActiveImpeachmentSession {
  charge: string;
  senateFavor: number; // 0 - 100
  round: number; // 1 - 3
  log: string[];
  finished?: boolean;
  acquitted?: boolean;
}

export interface ActiveDeepSeaDive {
  wreckName: string;
  stage: number; // 1 - 3
  hullIntegrity: number; // 0 - 100
  lootFound: number;
  log: string[];
  finished?: boolean;
  survived?: boolean;
}

export interface ActiveRansomCrisis {
  victimName: string;
  ransomDemand: number;
  stage: number; // 1 - 3
  tacticalEdge: number; // 0 - 100
  log: string[];
  finished?: boolean;
  rescued?: boolean;
}

export interface SpywareIntercept {
  id: string;
  targetName: string;
  snippet: string;
  alphaTicker?: string;
  dateLabel: string;
}

export interface BillionaireChatPost {
  id: string;
  sender: string;
  handle: string;
  text: string;
  timeLabel: string;
}

export interface GameState {
  saveSlotId: string;
  createdAt: number;
  lastSavedAt: number;
  character: CharacterProfile;
  economy: EconomyState;
  accounts: BankAccount[];
  creditCards: OwnedCreditCard[];
  loans: ActiveLoan[];
  creditProfile: CreditScoreProfile;
  transactions: TransactionRecord[];
  utilities: UtilityState;
  pendingBills: PendingBill[];
  phone: PhoneState;
  marketAssets: MarketAsset[];
  portfolio: PortfolioHolding[];
  limitOrders?: LimitOrder[];
  optionContracts?: OptionContract[];
  shortPositions?: ShortPosition[];
  cryptoStakes?: CryptoStake[];
  realizedTradeHistory?: RealizedTradeRecord[];
  watchlistTickers?: string[];
  dripEnabled?: boolean;
  rentedProperty: PropertyCatalogItem | null;
  rentMonthly: number;
  rentOverdueMonths: number;
  ownedProperties: OwnedProperty[];
  ownedVehicles: OwnedVehicle[];
  inventory: OwnedItem[];
  job: ActiveJob | null;
  availableJobs?: JobListing[];
  jobMarketYear?: number;
  specialCareer?: SpecialCareerState | null;
  executiveBoard?: BusinessExecutiveState | null;
  criminalRecord?: CriminalRecord;
  pendingCourtCases?: CourtCase[];
  activeLegalCases?: InteractiveLegalCase[];
  activeTrial?: ActiveCourtroomSession | null;
  will?: WillConfig;
  rivals?: CareerRival[];
  completedChallenges?: string[];
  auctionLots?: AuctionLotItem[];
  angelInvestments?: AngelInvestment[];
  offshoreAccount?: OffshoreAccountState;
  ownedCrafts?: OwnedCraft[];
  collectiblesVault?: CollectibleVaultItem[];
  racehorses?: RacehorseAsset[];
  charityFoundation?: CharityFoundationState | null;
  podcast?: PodcastShowState | null;
  dynastyHistory?: DynastyGenerationRecord[];
  pendingProbate?: ProbateDisputeCase | null;
  lastDisasterYear?: number;
  cyberMiners?: number;
  mafiaRank?: string;
  michelinStars?: number;
  cultFollowers?: number;
  chaos?: ChaosState;
  businesses: OwnedBusiness[];
  relationships: RelationshipPerson[];
  exRelationships?: ExPartnerRecord[];
  lifeLog: LifeLogEntry[];
  activeEvent: ActiveLifeEvent | null;
  pendingExam?: ActiveQuizExam | null;
  unlockedAchievements: string[];
  historySnapshots: FinancialSnapshot[];
  lifetimeEarnings: number;
  lifetimeSpent: number;
}
