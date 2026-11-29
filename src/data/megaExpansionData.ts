import { CollectibleVaultItem, OwnedCraft } from '../types/game';

export interface ERPatientScenario {
  id: string;
  patientName: string;
  age: number;
  symptoms: string;
  labClue: string;
  options: string[];
  correctIndex: number;
  fee: number;
}

export const ER_PATIENT_CASES: ERPatientScenario[] = [
  {
    id: 'er_appendicitis',
    patientName: 'Liam Novak',
    age: 24,
    symptoms: 'Sharp RLQ abdominal rebound pain, low-grade fever 38.4°C, nausea.',
    labClue: 'WBC elevated at 15.8k; ultrasound shows inflamed 11mm tubular structure.',
    options: ['Laparoscopic Appendectomy', 'Prescribe Antacids', 'Cervical Spine Fusion'],
    correctIndex: 0,
    fee: 4800,
  },
  {
    id: 'er_aortic',
    patientName: 'Eleanor Vance',
    age: 62,
    symptoms: 'Sudden tearing chest-to-back pain, asymmetric blood pressure in arms.',
    labClue: 'CT Angiogram reveals intimal flap in ascending thoracic aorta.',
    options: ['Emergency Aortic Dissection Repair', 'Routine Physical Therapy', 'Outpatient Bronchodilator'],
    correctIndex: 0,
    fee: 9400,
  },
  {
    id: 'er_subdural',
    patientName: 'Marcus Chen',
    age: 41,
    symptoms: 'Headache worsening 48h after ski fall, dilated left pupil, slurred speech.',
    labClue: 'Head CT demonstrates crescent-shaped hyperdensity with 6mm midline shift.',
    options: ['Burr-Hole Craniotomy Evacuation', 'Sinus Irrigation', 'Vitamin D Injection'],
    correctIndex: 0,
    fee: 8200,
  },
  {
    id: 'er_cholecystitis',
    patientName: 'Sofia Patel',
    age: 37,
    symptoms: 'Post-meal right upper quadrant pain radiating to right shoulder, Murphy sign (+).',
    labClue: 'Gallbladder wall thickening >4mm with impacted neck calculus.',
    options: ['Cholecystectomy', 'Knee Arthroscopy', 'Insulin Bolus Only'],
    correctIndex: 0,
    fee: 5100,
  },
];

export interface SpaceMissionDef {
  id: string;
  title: string;
  target: string;
  minLevel: number;
  hazard: string;
  correctFix: 'Reroute Auxiliary O2' | 'Burn RCS Thrusters' | 'Engage Radiation Shield';
  options: ('Reroute Auxiliary O2' | 'Burn RCS Thrusters' | 'Engage Radiation Shield')[];
  stipend: number;
}

export const SPACE_MISSIONS_POOL: SpaceMissionDef[] = [
  {
    id: 'mis_iss_eva',
    title: 'Orbital Solar Array EVA',
    target: 'Low Earth Orbit Station',
    minLevel: 1,
    hazard: 'Primary suit scrubber pressure drops 18% mid-spacewalk.',
    correctFix: 'Reroute Auxiliary O2',
    options: ['Reroute Auxiliary O2', 'Burn RCS Thrusters', 'Engage Radiation Shield'],
    stipend: 7500,
  },
  {
    id: 'mis_lunar_south',
    title: 'Artemis Lunar Core Drill',
    target: 'Lunar South Pole',
    minLevel: 2,
    hazard: 'Micrometeoroid debris field crosses descent trajectory.',
    correctFix: 'Burn RCS Thrusters',
    options: ['Reroute Auxiliary O2', 'Burn RCS Thrusters', 'Engage Radiation Shield'],
    stipend: 16500,
  },
  {
    id: 'mis_mars_transit',
    title: 'Ares Mars Habitat Deployment',
    target: 'Jezero Crater, Mars',
    minLevel: 4,
    hazard: 'X-Class solar flare spikes cabin dosimeters.',
    correctFix: 'Engage Radiation Shield',
    options: ['Reroute Auxiliary O2', 'Burn RCS Thrusters', 'Engage Radiation Shield'],
    stipend: 34000,
  },
];

export interface PoliticalBillDef {
  id: string;
  title: string;
  summary: string;
  taxDelta: number;
  approvalDelta: number;
  policyResult: 'Growth' | 'Austerity' | 'Stimulus';
}

export const POLITICAL_BILLS_POOL: PoliticalBillDef[] = [
  {
    id: 'bill_infra',
    title: 'National High-Speed Rail & Grid Act',
    summary: 'Boosts jobs and infrastructure spending; nudges inflation up slightly.',
    taxDelta: 0.01,
    approvalDelta: 6,
    policyResult: 'Stimulus',
  },
  {
    id: 'bill_smallbiz',
    title: 'Startup & Capital Gains Tax Cut',
    summary: 'Lowers tax burden by 2% to spur private business growth.',
    taxDelta: -0.02,
    approvalDelta: 5,
    policyResult: 'Growth',
  },
  {
    id: 'bill_austerity',
    title: 'Balanced Budget Deficit Freeze',
    summary: 'Cuts public deficits sharply; unpopular with labor unions.',
    taxDelta: -0.01,
    approvalDelta: -5,
    policyResult: 'Austerity',
  },
];

export interface JudgeBenchDocket {
  id: string;
  docketNo: string;
  caseTitle: string;
  objectionType: string;
  statement: string;
  correctRuling: 'Sustained' | 'Overruled';
  recommendedSentence: string;
  severity: 'Low' | 'Medium' | 'High';
}

export const JUDGE_BENCH_CASES: JudgeBenchDocket[] = [
  {
    id: 'jb_hearsay',
    docketNo: 'CR-881',
    caseTitle: 'State v. Kovacs (Embezzlement)',
    objectionType: 'Hearsay',
    statement: 'Witness: "My neighbor told me Kovacs bragged about stealing $200k."',
    correctRuling: 'Sustained',
    recommendedSentence: '3 years prison + $60,000 restitution',
    severity: 'Medium',
  },
  {
    id: 'jb_direct',
    docketNo: 'CV-304',
    caseTitle: 'Apex Logistics v. Harbor Freight',
    objectionType: 'Relevance',
    statement: 'Forensic CPA testifies on audited Q3 warehouse invoices directly tied to the contract.',
    correctRuling: 'Overruled',
    recommendedSentence: '$95,000 civil damages',
    severity: 'Low',
  },
  {
    id: 'jb_speculation',
    docketNo: 'FD-992',
    caseTitle: 'Federal Task Force v. Sterling Syndicate',
    objectionType: 'Speculation',
    statement: 'Witness: "I have no receipts, I just assume he hid gold bars in Zurich."',
    correctRuling: 'Sustained',
    recommendedSentence: '6 years federal prison + asset freeze',
    severity: 'High',
  },
];

export interface StartupPitchDef {
  id: string;
  startupName: string;
  sector: string;
  askAmount: number;
  equityOfferedPct: number;
  valuation: number;
  metricsSummary: string;
  redFlagHint: string;
  riskTier: 'Low' | 'Medium' | 'High';
}

export const STARTUP_PITCHES_POOL: StartupPitchDef[] = [
  {
    id: 'pitch_volt',
    startupName: 'VoltGrid Micro-Storage',
    sector: 'Clean Energy',
    askAmount: 25000,
    equityOfferedPct: 12,
    valuation: 210000,
    metricsSummary: '$42k/mo ARR · 18% MoM growth · 2 utility pilots signed.',
    redFlagHint: 'Hardware capex heavy, solid patent moat.',
    riskTier: 'Low',
  },
  {
    id: 'pitch_bite',
    startupName: 'NibbleAI Pet Translator',
    sector: 'Consumer AI',
    askAmount: 15000,
    equityOfferedPct: 20,
    valuation: 75000,
    metricsSummary: '140k downloads · $4k/mo revenue · Viral TikTok clips.',
    redFlagHint: 'High 90-day user churn (68%).',
    riskTier: 'High',
  },
  {
    id: 'pitch_med',
    startupName: 'Aegis Bio-Diagnostics',
    sector: 'Biotech',
    askAmount: 65000,
    equityOfferedPct: 10,
    valuation: 650000,
    metricsSummary: 'FDA Phase II cleared · $1.2M hospital pre-orders.',
    redFlagHint: 'Clinical approval timeline 12–18 months.',
    riskTier: 'Medium',
  },
  {
    id: 'pitch_fintech',
    startupName: 'LedgerFlow Payroll',
    sector: 'FinTech',
    askAmount: 40000,
    equityOfferedPct: 14,
    valuation: 285000,
    metricsSummary: '$65k/mo ARR · 98% net retention · Profitable.',
    redFlagHint: 'Competitive payroll market, strong margins.',
    riskTier: 'Low',
  },
];

export const BLACK_MARKET_LOTS: {
  id: string;
  name: string;
  category: CollectibleVaultItem['category'];
  price: number;
  estimatedStreetValue: number;
  stingRiskPct: number;
  desc: string;
}[] = [
  {
    id: 'bm_painting',
    name: 'Unlisted 17th-Century Dutch Oil Study',
    category: 'Art',
    price: 28000,
    estimatedStreetValue: 64000,
    stingRiskPct: 24,
    desc: 'Provenance papers missing; private collectors pay 2x.',
  },
  {
    id: 'bm_watch',
    name: 'Smuggled Prototype Swiss Tourbillon',
    category: 'Watch',
    price: 16500,
    estimatedStreetValue: 34000,
    stingRiskPct: 18,
    desc: 'Custom serial-scrubbed titanium tourbillon straight off customs.',
  },
  {
    id: 'bm_wine',
    name: '1945 Grand Cru Burgundy Crate (6 Bottles)',
    category: 'Wine',
    price: 11000,
    estimatedStreetValue: 22500,
    stingRiskPct: 12,
    desc: 'Cellar-temperature verified vintage acquired from estate liquidation.',
  },
];

export const AIRCRAFT_YACHT_CATALOG: Omit<OwnedCraft, 'hasCrew'>[] = [
  {
    id: 'craft_cirrus',
    name: 'AeroSwift Vision Personal Jet',
    kind: 'Jet',
    price: 420000,
    monthlyUpkeep: 4800,
    prestige: 7,
  },
  {
    id: 'craft_g650',
    name: 'Sovereign G650 Long-Range Jet',
    kind: 'Jet',
    price: 2400000,
    monthlyUpkeep: 18500,
    prestige: 10,
  },
  {
    id: 'craft_riviera',
    name: 'Riviera 52ft Sport Cruiser',
    kind: 'Yacht',
    price: 310000,
    monthlyUpkeep: 3400,
    prestige: 7,
  },
  {
    id: 'craft_superyacht',
    name: 'Oceanco 180ft Superyacht',
    kind: 'Yacht',
    price: 3900000,
    monthlyUpkeep: 26000,
    prestige: 10,
  },
];

export const COLLECTIBLE_VAULT_CATALOG: {
  id: string;
  name: string;
  category: CollectibleVaultItem['category'];
  price: number;
}[] = [
  { id: 'col_guitar', name: '1959 Sunburst Vintage Electric Guitar', category: 'Memorabilia', price: 24000 },
  { id: 'col_jersey', name: 'Championship Signed Rookie Jersey', category: 'Memorabilia', price: 6500 },
  { id: 'col_wine', name: '1982 Bordeaux Grand Reserve Case', category: 'Wine', price: 9200 },
  { id: 'col_watch', name: 'Heritage Perpetual Calendar Chronograph', category: 'Watch', price: 32000 },
  { id: 'col_art', name: 'Modernist Gallery Canvas (Signed)', category: 'Art', price: 48000 },
];

export const RACEHORSE_CATALOG: {
  id: string;
  name: string;
  breed: string;
  price: number;
  speedStat: number;
  staminaStat: number;
  monthlyUpkeep: number;
}[] = [
  { id: 'rh_comet', name: 'Silver Comet', breed: 'Thoroughbred', price: 14000, speedStat: 74, staminaStat: 70, monthlyUpkeep: 650 },
  { id: 'rh_crown', name: 'Sovereign Crown', breed: 'Arabian Derby', price: 32000, speedStat: 84, staminaStat: 80, monthlyUpkeep: 1100 },
  { id: 'rh_apex', name: 'Midnight Thunder', breed: 'Champion Stallion', price: 68000, speedStat: 93, staminaStat: 89, monthlyUpkeep: 1850 },
];

export const CAMPUS_CLUBS: {
  id: string;
  name: string;
  minLevel: 'High School' | 'University';
  perk: string;
  skillKey: 'tech' | 'communication' | 'fitness' | 'management';
}[] = [
  { id: 'club_robotics', name: 'Robotics & AI Society', minLevel: 'High School', perk: '+6 Tech · STEM Scholarship edge', skillKey: 'tech' },
  { id: 'club_debate', name: 'Mock Trial & Debate Union', minLevel: 'High School', perk: '+6 Comm · Law/Politics boost', skillKey: 'communication' },
  { id: 'club_varsity', name: 'Varsity Athletics Squad', minLevel: 'High School', perk: '+7 Fitness · Pro Draft scouting', skillKey: 'fitness' },
  { id: 'club_greek', name: 'Alpha Sterling Fraternity / Sorority', minLevel: 'University', perk: '+6 Mgmt · Alumni job network', skillKey: 'management' },
];

export const PODCAST_TOPICS = [
  { id: 'pod_markets', title: 'Wall Street & Crypto Weekly Breakdown', safe: true },
  { id: 'pod_truecrime', title: 'Unsolved Syndicate & Courtroom Files', safe: true },
  { id: 'pod_gossip', title: 'Celebrity Feuds & Hot Takes (High Reach / Lawsuit Risk)', safe: false },
];
