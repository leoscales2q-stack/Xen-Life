export interface ArtForgeryTarget {
  id: string;
  title: string;
  museum: string;
  replicaCost: number;
  fencePayout: number;
  riskPct: number;
}

export interface ShipwreckSite {
  id: string;
  name: string;
  depthMeters: number;
  charterCost: number;
  potentialMax: number;
  summary: string;
}

export interface RansomScenarioDef {
  title: string;
  baseDemand: number;
}

export const ART_FORGERY_TARGETS: ArtForgeryTarget[] = [
  {
    id: 'monet_lily',
    title: 'Sunset Water Lilies (1914)',
    museum: 'Musée Palais Wing',
    replicaCost: 42000,
    fencePayout: 310000,
    riskPct: 22,
  },
  {
    id: 'dali_clock',
    title: 'Obsidian Chrono-Vision',
    museum: 'Zurich Private Vault',
    replicaCost: 75000,
    fencePayout: 590000,
    riskPct: 28,
  },
  {
    id: 'renaissance_bust',
    title: 'Imperial Crown Triptych',
    museum: 'Royal Vatican Collection',
    replicaCost: 135000,
    fencePayout: 1150000,
    riskPct: 35,
  },
];

export const SHIPWRECK_SITES: ShipwreckSite[] = [
  {
    id: 'spanish_galleon',
    name: 'San Cristóbal Gold Galleon (1684)',
    depthMeters: 1400,
    charterCost: 85000,
    potentialMax: 780000,
    summary: 'Sunken silver & Spanish doubloon fleet resting along volcanic trench ridges.',
  },
  {
    id: 'arctic_sub',
    name: 'K-19 Cold War Bullion Hull',
    depthMeters: 3100,
    charterCost: 195000,
    potentialMax: 1650000,
    summary: 'Crushed stealth hull holding bearer bonds & uncirculated platinum bars.',
  },
  {
    id: 'abyssal_vault',
    name: 'SS Sovereign Express',
    depthMeters: 4600,
    charterCost: 340000,
    potentialMax: 2950000,
    summary: 'Transatlantic treasury liner resting at extreme crush-depth pressure.',
  },
];

export const CONCLAVE_RANKS = ['Outsider', 'Initiate', 'Archon', 'Grand Architect'];

export const SPYWARE_DM_TEMPLATES = [
  'Don’t tell anyone, I moved $400k before the quarterly leak hits.',
  'Dinner at Meridian Rooftop? Keep my name off the reservation.',
  'My broker said NVDX is getting slapped with a supply shock Friday.',
  'Deleting this thread tonight — meet at Terminal 4 lounge at midnight.',
  'Did the PI find the Cayman wire number yet? Burn this chat.',
];

export const BILLIONAIRE_GC_SEED = [
  {
    id: 'gc1',
    sender: 'Viktor Vance',
    handle: '$8.4B · Sovereign Desk',
    text: 'Just bought 4 yachts to dodge Mediterranean berth tariffs lol. Who’s shorting tech this quarter?',
    timeLabel: 'Just now',
  },
  {
    id: 'gc2',
    sender: 'Seraphina Sterling',
    handle: '$3.1B · Apex Venture',
    text: 'Do NOT touch commercial real estate unless you own the central bank chair.',
    timeLabel: 'Earlier',
  },
];

export const RANSOM_SCENARIOS: RansomScenarioDef[] = [
  { title: 'Alpine Ski Villa Extraction', baseDemand: 280000 },
  { title: 'Monaco Harbor Kidnapping', baseDemand: 550000 },
  { title: 'Cartel Retaliation Abduction', baseDemand: 900000 },
];
