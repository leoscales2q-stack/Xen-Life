import { PropertyCatalogItem } from '../types/game';

export const HEIST_TARGETS = [
  {
    id: 'diamond_exchange',
    name: 'Meridian Diamond Exchange',
    basePot: 95000,
    difficulty: 1,
    summary: 'Laser-protected vault holding uncut Antwerp stones.',
  },
  {
    id: 'gold_bullion_train',
    name: 'Armored Bullion Express',
    basePot: 260000,
    difficulty: 2,
    summary: 'High-speed night freight carrying sovereign gold bars.',
  },
  {
    id: 'crypto_bunker',
    name: 'Zurich Cold-Storage Bunker',
    basePot: 620000,
    difficulty: 3,
    summary: 'Air-gapped titanium vault holding institutional hardware keys.',
  },
  {
    id: 'royal_crown_vault',
    name: 'Imperial Crown Treasury',
    basePot: 1450000,
    difficulty: 4,
    summary: 'Maximum-security royal vault with biometric iris locks.',
  },
];

export const HEIST_CREW_SPECIALISTS = [
  { id: 'hacker_zero', name: 'Vex "Zero" Chen', role: 'Cyber Hacker', cutPct: 12 },
  { id: 'driver_drift', name: 'Nico "Apex" Vega', role: 'Getaway Wheelman', cutPct: 10 },
  { id: 'demo_brick', name: 'Brick Kovacs', role: 'Thermite & Vaults', cutPct: 12 },
  { id: 'insider_silva', name: 'Elena Silva', role: 'Inside Security Chief', cutPct: 15 },
];

export const CAR_PERFORMANCE_MODS = [
  { id: 'twin_turbo', name: 'Twin-Turbo Boost Kit', cost: 4800, hpBoost: 140, speedBoost: 28, desc: '+140 HP · +28 MPH top speed' },
  { id: 'nitrous', name: 'Dual-Stage Nitrous Oxide', cost: 3200, hpBoost: 95, speedBoost: 24, desc: 'Unlocks lethal mid-race Nitrous surge' },
  { id: 'carbon_aero', name: 'Carbon Aero & Slicks', cost: 4200, hpBoost: 55, speedBoost: 20, desc: '+20 MPH · sharper launch grip' },
  { id: 'armored_chassis', name: 'Reinforced Ram & Run-Flats', cost: 6500, hpBoost: 30, speedBoost: 8, desc: 'Shrugs off police spike strips' },
];

export const STREET_RIVAL_DRIVERS = [
  { name: 'Jax "Redline" Cruz', carModel: '2026 Valiant V8 Coupe', carHp: 390, carPrice: 54000, stake: 6000 },
  { name: 'Sora Takahashi', carModel: '2026 Phantom Twin-Turbo', carHp: 560, carPrice: 128000, stake: 18000 },
  { name: 'Viktor "Valkyrie" Volkov', carModel: '2026 Apex Carbon Supercar', carHp: 780, carPrice: 340000, stake: 45000 },
];

export const MAFIA_FRONT_CATALOG = [
  { id: 'front_carwash', name: 'Metro Laser Car Wash', kind: 'Cash Front', cost: 32000, launderRateMonthly: 18000, coverHeatReduction: 4 },
  { id: 'front_nightclub', name: 'Velvet Eclipse Nightclub', kind: 'VIP Lounge', cost: 95000, launderRateMonthly: 55000, coverHeatReduction: 7 },
  { id: 'front_import', name: 'Harbor Freight & Salvage', kind: 'Shipping Front', cost: 240000, launderRateMonthly: 140000, coverHeatReduction: 10 },
  { id: 'front_gallery', name: 'Mayfair Fine Art Holdings', kind: 'Auction Front', cost: 650000, launderRateMonthly: 420000, coverHeatReduction: 14 },
];

export const PRISON_CRAFT_RECIPES = [
  { id: 'craft_shiv', name: 'Sharpened Toothbrush Shiv', desc: 'Boosts riot & yard intimidation survival.' },
  { id: 'craft_burner', name: 'Smuggled Micro-Burner Phone', desc: 'Coordinate outside getaway drivers (+25% escape odds).' },
  { id: 'craft_keycard', name: 'Cloned Guard Keycard', desc: 'Unlocks clean night-shift tunnel bypass.' },
];

export const PRISON_GANGS = [
  { id: 'Iron Syndicate', perk: 'Protection & Commissary cut' },
  { id: 'North Block Ghosts', perk: 'Master Tunnel & Vent network' },
  { id: 'Gold Collar Crew', perk: 'Bribed guard contacts' },
];

export const FIGHT_OPPONENTS = [
  { name: 'Diego "El Martillo" Reyes', style: 'Brawler', weightClass: 'Welterweight', purse: 22000, baseHp: 95 },
  { name: 'Khamzat "Viper" Orlov', style: 'Sambo Grappler', weightClass: 'Middleweight', purse: 65000, baseHp: 112 },
  { name: 'Devon "Titan" Brooks', style: 'Undisputed Heavyweight', weightClass: 'Heavyweight Championship', purse: 185000, baseHp: 132 },
];

export const TRIVIA_PRIZES = [1000, 5000, 25000, 100000, 250000, 500000, 1000000];

export const TRIVIA_LADDER_QUESTIONS = [
  {
    id: 'tq1',
    prompt: 'Which metal is liquid at standard room temperature?',
    options: ['Gallium', 'Mercury', 'Bismuth', 'Tungsten'],
    correctIndex: 1,
  },
  {
    id: 'tq2',
    prompt: 'In finance, what does "EBITDA" measure before subtracting?',
    options: ['Revenue before COGS', 'Earnings before interest, taxes, depreciation & amortization', 'Net equity after dividends', 'Cash yield after debt'],
    correctIndex: 1,
  },
  {
    id: 'tq3',
    prompt: 'Which city hosted the first modern Olympic Games in 1896?',
    options: ['Paris', 'London', 'Athens', 'Rome'],
    correctIndex: 2,
  },
  {
    id: 'tq4',
    prompt: 'What is the only planet in our solar system that spins clockwise (retrograde) alongside Uranus?',
    options: ['Mars', 'Venus', 'Neptune', 'Mercury'],
    correctIndex: 1,
  },
  {
    id: 'tq5',
    prompt: 'Who wrote the 1965 sci-fi epic "Dune"?',
    options: ['Isaac Asimov', 'Arthur C. Clarke', 'Frank Herbert', 'Philip K. Dick'],
    correctIndex: 2,
  },
  {
    id: 'tq6',
    prompt: 'Which blood type is known as the universal red-cell donor?',
    options: ['AB Positive', 'O Negative', 'O Positive', 'A Negative'],
    correctIndex: 1,
  },
  {
    id: 'tq7',
    prompt: 'In blackjack basic strategy, when should you ALWAYS split a pair?',
    options: ['Tens & Face Cards', 'Fives & Tens', 'Aces & Eights', 'Nines vs Ace'],
    correctIndex: 2,
  },
  {
    id: 'tq8',
    prompt: 'Which country contains the deepest known point on Earth (Challenger Deep jurisdiction nearby)?',
    options: ['Mariana Islands / Pacific', 'Chilean Trench', 'Java Sea', 'Red Sea Rift'],
    correctIndex: 0,
  },
  {
    id: 'tq9',
    prompt: 'Approximately what percentage of Earth’s atmosphere is Nitrogen?',
    options: ['21%', '52%', '78%', '91%'],
    correctIndex: 2,
  },
];

export const PI_BLACKMAIL_LEADS = [
  {
    name: 'Senator Marcus Holloway',
    role: 'Chair of Banking Committee',
    secret: 'Recorded accepting offshore yacht kickbacks before a defense vote.',
    monthlyExtortion: 6500,
    lumpSumValue: 55000,
  },
  {
    name: 'Victoria Sterling',
    role: 'APEX Tech CFO',
    secret: 'Doctored Q4 cloud revenue metrics weeks before selling shares.',
    monthlyExtortion: 11000,
    lumpSumValue: 98000,
  },
  {
    name: 'Chief Inspector Harlan Vance',
    role: 'Metro Narcotics Commander',
    secret: 'Quietly auctioning seized luxury watches out of evidence lockup.',
    monthlyExtortion: 4800,
    lumpSumValue: 38000,
  },
  {
    name: 'Julianne Vane',
    role: 'A-List Film Producer',
    secret: 'Secretly sabotaged her co-founder with planted paparazzi leaks.',
    monthlyExtortion: 7200,
    lumpSumValue: 64000,
  },
];

export const CYBER_IMPLANTS_CATALOG = [
  {
    id: 'neural_quant',
    name: 'Kurogane Neural Quant Chip',
    cost: 42000,
    perk: '+14 Intelligence, +12 Finance & Tech skills',
    sideEffect: 'Occasional neon migraine (+6 Stress)',
  },
  {
    id: 'titanium_reflex',
    name: 'Titanium Reflex Sub-Frame',
    cost: 58000,
    perk: '+16 Fitness, +10 Looks & huge Boxing/Heist edge',
    sideEffect: 'Triggers airport metal detectors (-3 Karma)',
  },
  {
    id: 'vocal_synth',
    name: 'Apex Siren Vocal Modulator',
    cost: 36000,
    perk: '+15 Communication, +12 Fame & persuasion',
    sideEffect: 'Uncanny harmonic resonance in whispers',
  },
  {
    id: 'adrenal_overclock',
    name: 'Bio-Adrenal Overclock Gland',
    cost: 49000,
    perk: '+25 Energy recovery & +10 Health resilience',
    sideEffect: 'Elevated resting pulse (+5 Stress)',
  },
];

export const CURSED_RELICS_CATALOG = [
  {
    id: 'weeping_portrait',
    name: '1892 Weeping Countess Oil Portrait',
    curseDescription: 'Whispers market doom at 3 AM — but billionaires obsess over it.',
    purchasePrice: 14000,
  },
  {
    id: 'obsidian_idol',
    name: 'Sunken Obsidian Pharaoh Idol',
    curseDescription: 'Drains lucky streaks unless banished in a midnight séance.',
    purchasePrice: 38000,
  },
  {
    id: 'cursed_typewriter',
    name: 'Holloway’s Haunted Brass Typewriter',
    curseDescription: 'Types cryptic stock tickers on its own before big crashes.',
    purchasePrice: 22000,
  },
  {
    id: 'velvet_mirror',
    name: 'Black-Silver Venetian Mirror',
    curseDescription: 'Refuses to reflect guests; doubles in appraisal once exorcised.',
    purchasePrice: 64000,
  },
];

export const HAUNTED_MANSIONS_CATALOG: (PropertyCatalogItem & { hauntLevel: number })[] = [
  {
    id: 'haunted_manor_blackwood',
    name: 'Blackwood Victorian Manor (Haunted)',
    type: 'Estate',
    location: 'Ravensbrook Hollow',
    neighborhoodQuality: 7,
    rooms: 7,
    purchasePrice: 215000,
    monthlyRentValue: 3800,
    monthlyMaintenance: 950,
    annualPropertyTaxRate: 0.011,
    kwhMultiplier: 1.5,
    waterMultiplier: 1.3,
    description: '45% below market value due to unexplained footsteps and cold spots in the east wing.',
    hauntLevel: 65,
  },
  {
    id: 'haunted_castle_ravenscroft',
    name: 'Ravenscroft Cliffside Chateau (Cursed)',
    type: 'Penthouse',
    location: 'Northwind Cliffs',
    neighborhoodQuality: 9,
    rooms: 11,
    purchasePrice: 540000,
    monthlyRentValue: 9200,
    monthlyMaintenance: 1800,
    annualPropertyTaxRate: 0.013,
    kwhMultiplier: 2.0,
    waterMultiplier: 1.6,
    description: 'Gothic cliffside estate abandoned by three owners. Exorcise to unlock 2.5x billionaire resale.',
    hauntLevel: 88,
  },
];

export const PHONE_DRAMA_TEMPLATES = [
  {
    id: 'extortion_photos',
    senderName: 'Unknown Private #',
    senderRole: 'Blocked Caller',
    text: 'We have crystal-clear photos from last Friday at the Velvet Lounge. Wire $12,000 before midnight or they hit Chatter.',
    choices: [
      { id: 'pay_hush', label: 'Pay $12,000 Hush' },
      { id: 'bluff_threat', label: 'Threaten Back' },
      { id: 'leak_first', label: 'Leak It Myself (+Fame)' },
    ],
  },
  {
    id: 'insider_leak',
    senderName: 'Whiskey & Quants',
    senderRole: 'Encrypted Burner',
    text: 'Merger memo just leaked early on APEX. You want the tip before markets open, or are you too clean for insider alpha?',
    choices: [
      { id: 'take_tip', label: 'Lock In Tip (+$8k Gain)' },
      { id: 'sell_sec', label: 'Report to SEC (+Karma)' },
    ],
  },
  {
    id: 'ex_wedding_crash',
    senderName: 'Anonymous Ex',
    senderRole: 'Drama Alert',
    text: 'Heard you’ve been acting happy lately. Thinking of showing up to your next big dinner with screenshots. Thoughts?',
    choices: [
      { id: 'roast_block', label: 'Roast & Block (+Happy)' },
      { id: 'meet_secret', label: 'Meet Up Tonight (-Karma)' },
    ],
  },
  {
    id: 'shady_crypto_dm',
    senderName: 'Midas Whale Group',
    senderRole: 'VIP Crypto Chat',
    text: 'We’re pumping $MOONRUG in 10 minutes. Put $5,000 in the founder pool and dump on retail with us?',
    choices: [
      { id: 'join_pump', label: 'Join Pump ($5k In)' },
      { id: 'expose_chat', label: 'Screenshot & Expose' },
    ],
  },
];
