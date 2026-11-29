import {
  AuctionLotItem,
  CountryId,
  CourtroomTestimonyBeat,
  EndOfLifeRibbon,
  InteractiveLegalCase,
} from '../types/game';

export const LEGAL_CASES_BANK: Omit<InteractiveLegalCase, 'status' | 'selectedTheoryIndex'>[] = [
  {
    id: 'case_vault_alibi',
    docketNo: 'CR-4081',
    caseType: 'Criminal Defense',
    title: 'The Midnight Art Vault Heist',
    clientName: 'Elena Vance (Gallery Curator)',
    opposingParty: 'District Prosecutor',
    opposingCounsel: 'ADA Marcus Thorne',
    summary:
      'A $1.8M Basquiat sketch vanished from Meridian Modern Gallery at 11:40 PM. Your client Elena is charged with inside-job larceny after her keycard badge opened the vault door.',
    suspectsOrTheories: [
      'Cloned Badge Used by Night Security Guard (Victor Kroll)',
      'Insider Accomplice Left Fire Exit Unlatched From Inside',
      'Museum Alarm Glitch Without Any Physical Theft',
    ],
    correctTheoryIndex: 0,
    clues: [
      {
        id: 'clue_vault_1',
        method: 'Subpoena Records',
        title: 'RFID Terminal Gate Log',
        detail:
          'Security logs show badge #4412 (Elena) entered at 11:38 PM, yet simultaneously logged a cafeteria coffee purchase 2 miles away on a personal debit card.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_vault_2',
        method: 'Forensic Audit',
        title: 'Badge Duplicator Trace',
        detail:
          'IT forensics found a Proxmark RFID cloner synced to Guard Victor Kroll’s locker workstation 48 hours before the theft.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_vault_3',
        method: 'Depose Witness',
        title: 'Night Patrol Guard Statement',
        detail:
          'Guard Victor Kroll hesitated when asked why he disabled Corridor B CCTV for "routine ballast maintenance" at 11:30 PM.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_vault_4',
        method: 'Scene Inspection',
        title: 'Loading Dock Tire Tread',
        detail:
          'Fresh Michelin cargo van tracks outside the north dock match a white van registered to Kroll’s brother-in-law.',
        discovered: false,
      },
    ],
    settlementOffer: 9500,
    trialReward: 24500,
    difficulty: 2,
    testimonyRounds: [
      {
        id: 'tr_v1',
        speaker: 'ADA Marcus Thorne',
        role: 'Opposing Counsel',
        statement:
          'Isn’t it true, Ms. Vance, that you intentionally walked straight into the vault at 11:38 PM to steal the painting for debt relief?',
        correctObjection: 'Leading',
        bestClueId: 'clue_vault_1',
        explanation: 'Prosecutor assumes guilt inside a leading cross-examination question; RFID logs place Elena 2 miles away.',
      },
      {
        id: 'tr_v2',
        speaker: 'Gallery Receptionist',
        role: 'Prosecution Witness',
        statement:
          'My cousin told me he heard someone at a downtown bar say Elena was desperate for cash last month.',
        correctObjection: 'Hearsay',
        explanation: 'Out-of-court third-hand rumor offered for truth is classic Hearsay.',
      },
      {
        id: 'tr_v3',
        speaker: 'Guard Victor Kroll',
        role: 'Prosecution Witness',
        statement:
          'Only Ms. Vance had physical access to the vault door—no one else in the building knew the RFID frequency.',
        correctObjection: 'Speculation',
        bestClueId: 'clue_vault_2',
        explanation: 'Kroll speculates on exclusive knowledge; Forensic Audit proves an RFID cloner existed in his own locker.',
      },
    ],
  },
  {
    id: 'case_pharma_patent',
    docketNo: 'CP-7712',
    caseType: 'Corporate M&A',
    title: 'Helix BioLabs Patent Sabotage',
    clientName: 'Dr. Aris Chen (Helix Founder)',
    opposingParty: 'Vanguard Pharma Group',
    opposingCounsel: 'Partner Camille Sterling',
    summary:
      'Vanguard Pharma is suing Helix BioLabs for $4.2M claiming Helix stole proprietary peptide synthesis formulas during merger due diligence.',
    suspectsOrTheories: [
      'Clean-Room Timestamp Proves Independent Invention Prior to Merger Talks',
      'Former Intern Uploaded Vanguard Files Without Executive Knowledge',
      'Vanguard Fabricated Lab Notebooks After Merger Collapsed',
    ],
    correctTheoryIndex: 0,
    clues: [
      {
        id: 'clue_bio_1',
        method: 'Forensic Audit',
        title: 'Cryptographic Git & Lab Hash',
        detail:
          'SHA-256 lab timestamps notarized 14 months BEFORE Vanguard NDA talks already contained Helix’s exact synthesis pathway.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_bio_2',
        method: 'Subpoena Records',
        title: 'Merger Data-Room Access Logs',
        detail:
          'Dr. Chen never opened Folder 9 (Peptide Formulations) in Vanguard’s virtual data room—zero download bytes recorded.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_bio_3',
        method: 'Depose Witness',
        title: 'Peer Review Journal Editor',
        detail:
          'Dr. Chen submitted the draft manuscript to Nature BioChemistry two quarters prior to contacting Vanguard.',
        discovered: false,
      },
      {
        id: 'clue_bio_4',
        method: 'Scene Inspection',
        title: 'Helix Clean-Room Notebook Archive',
        detail:
          'Physical bound notebooks signed and dated by three lab techs corroborate pre-merger synthesis trials.',
        discovered: false,
      },
    ],
    settlementOffer: 16500,
    trialReward: 42000,
    difficulty: 3,
    testimonyRounds: [
      {
        id: 'tr_b1',
        speaker: 'Partner Camille Sterling',
        role: 'Opposing Counsel',
        statement:
          'Members of the jury, Dr. Chen once got a parking ticket outside our headquarters—clearly showing reckless disregard for rules!',
        correctObjection: 'Relevance',
        explanation: 'Prior minor traffic tickets have zero relevance to trade secret misappropriation.',
      },
      {
        id: 'tr_b2',
        speaker: 'Vanguard VP of Strategy',
        role: 'Prosecution Witness',
        statement:
          'I believe Dr. Chen probably downloaded our Folder 9 spreadsheets late at night when nobody was watching.',
        correctObjection: 'Speculation',
        bestClueId: 'clue_bio_2',
        explanation: 'Witness is guessing without personal knowledge, and data-room logs show 0 bytes downloaded.',
      },
      {
        id: 'tr_b3',
        speaker: 'Cryptographic Expert',
        role: 'Expert Witness',
        statement:
          'Our audit shows notarized SHA-256 commits matching Helix’s exact chemical pathway dated 14 months before NDA execution.',
        correctObjection: 'No Objection',
        bestClueId: 'clue_bio_1',
        explanation: 'Valid, authenticated expert testimony supporting our defense—let it stand and reinforce with Clue!',
      },
    ],
  },
  {
    id: 'case_skyline_injury',
    docketNo: 'PI-2290',
    caseType: 'Personal Injury',
    title: 'Skyline Crane Structural Failure',
    clientName: 'Mateo Silva (Construction Foreman)',
    opposingParty: 'Titan Crane Rentals LLC',
    opposingCounsel: 'Attorney Richard Vance',
    summary:
      'Representing foreman Mateo Silva after a hydraulic crane boom snapped on Site 4. Titan Crane blames operator error to dodge a $1.4M negligence payout.',
    suspectsOrTheories: [
      'Counterfeit Hydraulic Bolts & Skipped 6-Month Inspection by Titan Crane',
      'Sudden Wind Shear Exceeding City Safety Limits',
      'Foreman Overloaded Crane Beyond Rated Capacity',
    ],
    correctTheoryIndex: 0,
    clues: [
      {
        id: 'clue_crane_1',
        method: 'Scene Inspection',
        title: 'Sheared Grade-2 Unstamped Bolts',
        detail:
          'Metallurgy shows the boom hinge used cheap uncertified Grade-2 bolts instead of mandated Grade-8 alloy pins.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_crane_2',
        method: 'Subpoena Records',
        title: 'Falsified Maintenance Ledger',
        detail:
          'Titan’s service tech logged an inspection on July 14 while GPS shows his truck never left the depot.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_crane_3',
        method: 'Forensic Audit',
        title: 'Crane Black-Box Load Telemetry',
        detail:
          'Load sensor recorded 4.1 tons—well under the crane’s 9-ton rated capacity.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_crane_4',
        method: 'Depose Witness',
        title: 'Junior Mechanic Confession',
        detail:
          'Mechanic admitted Titan management ordered crews to reuse worn hydraulic seals to cut quarterly costs.',
        discovered: false,
      },
    ],
    settlementOffer: 14000,
    trialReward: 34000,
    difficulty: 2,
    testimonyRounds: [
      {
        id: 'tr_c1',
        speaker: 'Attorney Richard Vance',
        role: 'Opposing Counsel',
        statement:
          'You pushed that crane past 10 tons just to finish your shift early for a football game, didn’t you Mr. Silva?',
        correctObjection: 'Leading',
        bestClueId: 'clue_crane_3',
        explanation: 'Improper leading accusation contradicted by 4.1-ton black-box telemetry.',
      },
      {
        id: 'tr_c2',
        speaker: 'Titan Dispatch Clerk',
        role: 'Defense Witness',
        statement:
          'Someone in the breakroom mentioned Mateo always speeds in his pickup truck, so he must be careless on cranes too.',
        correctObjection: 'Hearsay',
        explanation: 'Breakroom rumor is inadmissible Hearsay and irrelevant character attack.',
      },
      {
        id: 'tr_c3',
        speaker: 'Titan Fleet Manager',
        role: 'Defense Witness',
        statement:
          'Our cranes undergo thorough certified inspections every single month without exception.',
        correctObjection: 'No Objection',
        bestClueId: 'clue_crane_2',
        explanation: 'Direct claim you can immediately impeach by presenting the falsified July 14 GPS maintenance record!',
      },
    ],
  },
  {
    id: 'case_insider_wire',
    docketNo: 'HP-9104',
    caseType: 'High-Profile Litigation',
    title: 'Meridian Crypto Exchange Freeze',
    clientName: '240 Retail Depositors (Class Action)',
    opposingParty: 'NovaCoin Holdings Inc.',
    opposingCounsel: 'Senior QC Evelyn Cross',
    summary:
      'Representing 240 depositors after NovaCoin froze $18M in user withdrawals hours before insiders liquidated their own wallets.',
    suspectsOrTheories: [
      'Executives Siphoned User Cold-Wallet Reserves to Cover Hedge Fund Losses',
      'External Northbound API DDoS Triggered Automated Freeze',
      'Routine Cold-Storage Rebalancing Delay',
    ],
    correctTheoryIndex: 0,
    clues: [
      {
        id: 'clue_cry_1',
        method: 'Forensic Audit',
        title: 'On-Chain Wallet Flow Graph',
        detail:
          'Blockchain trace proves $14.2M moved from Customer Reserve Wallet A directly to NovaCoin CEO’s Cayman brokerage 6 hours before the freeze.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_cry_2',
        method: 'Subpoena Records',
        title: 'Encrypted Executive Slack Export',
        detail:
          'CEO texted CFO: "Pause retail withdrawals at 09:00 so our margin call clears first."',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_cry_3',
        method: 'Depose Witness',
        title: 'Lead SRE Whistleblower',
        detail:
          'Site Reliability Lead testified there was NO DDoS attack—the withdrawal switch was toggled manually from the CEO terminal.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_cry_4',
        method: 'Scene Inspection',
        title: 'Hardware Cold-Key Audit',
        detail:
          'Two multi-sig hardware keys were checked out simultaneously to Cayman flight manifests.',
        discovered: false,
      },
    ],
    settlementOffer: 26000,
    trialReward: 68000,
    difficulty: 4,
    testimonyRounds: [
      {
        id: 'tr_x1',
        speaker: 'Senior QC Evelyn Cross',
        role: 'Opposing Counsel',
        statement:
          'Crypto traders know markets are volatile—isn’t complaining about a pause just sour grapes over Bitcoin price drops?',
        correctObjection: 'Relevance',
        explanation: 'Market price volatility does not justify misappropriating segregated client funds.',
      },
      {
        id: 'tr_x2',
        speaker: 'NovaCoin Spokesperson',
        role: 'Defense Witness',
        statement:
          'I assume external hackers must have overloaded our withdrawal gateway that morning.',
        correctObjection: 'Speculation',
        bestClueId: 'clue_cry_3',
        explanation: 'Witness is guessing; SRE whistleblower confirmed the withdrawal switch was manually toggled.',
      },
      {
        id: 'tr_x3',
        speaker: 'Forensic Blockchain Auditor',
        role: 'Expert Witness',
        statement:
          'Every satoshi of the $14.2M customer reserve flowed into the CEO’s private brokerage 6 hours prior to the public halt.',
        correctObjection: 'No Objection',
        bestClueId: 'clue_cry_1',
        explanation: 'Devastating verified testimony—reinforce it by presenting the On-Chain Wallet Flow Graph!',
      },
    ],
  },
  {
    id: 'case_celebrity_defamation',
    docketNo: 'HP-5539',
    caseType: 'High-Profile Litigation',
    title: 'The Tabloid Deepfake Scandal',
    clientName: 'Sienna Vale (Chart-Topping Singer)',
    opposingParty: 'Daily Pulse Media Corp',
    opposingCounsel: 'Barrister Julian Frost',
    summary:
      'Daily Pulse published leaked "audio" claiming Sienna Vale lip-synced her entire world tour. You must prove fabrication and win damages.',
    suspectsOrTheories: [
      'Audio Track Was AI Voice-Cloned From a 2022 Podcast Interview',
      'Backstage Soundboard Experienced Mic Crosstalk',
      'Disgruntled Backup Vocalist Leaked Authentic Rehearsal Stems',
    ],
    correctTheoryIndex: 0,
    clues: [
      {
        id: 'clue_pop_1',
        method: 'Forensic Audit',
        title: 'Spectral Watermark & Phase Analysis',
        detail:
          'Audio forensics detected synthetic neural vocoder artifacts at 16kHz identical to commercial voice-cloning software.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_pop_2',
        method: 'Subpoena Records',
        title: 'Tabloid Editor Invoice Trail',
        detail:
          'Daily Pulse wired $4,500 to an anonymous freelance audio-synthesis contractor two days before publication.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_pop_3',
        method: 'Depose Witness',
        title: 'Arena Sound Engineer',
        detail:
          'Soundboard multi-track stems confirm live dry vocal mic peaks matched every breath on stage.',
        discovered: false,
      },
      {
        id: 'clue_pop_4',
        method: 'Scene Inspection',
        title: 'In-Ear Monitor Telemetry',
        detail:
          'RF logs show live vocal return latency of 1.4ms throughout all 22 arena songs.',
        discovered: false,
      },
    ],
    settlementOffer: 21000,
    trialReward: 52000,
    difficulty: 3,
    testimonyRounds: [
      {
        id: 'tr_p1',
        speaker: 'Tabloid Editor',
        role: 'Defense Witness',
        statement:
          'An anonymous source emailed me saying a stagehand swore Sienna used playback all summer.',
        correctObjection: 'Hearsay',
        explanation: 'Double hearsay from an anonymous unverified email cannot stand as proof.',
      },
      {
        id: 'tr_p2',
        speaker: 'Barrister Julian Frost',
        role: 'Opposing Counsel',
        statement:
          'Wait—didn’t Ms. Vale once cancel a festival appearance in 2021 due to a sore throat, proving she cannot sing live?',
        correctObjection: 'Relevance',
        explanation: 'A past illness has no logical connection to whether the 2026 clip was fabricated.',
      },
      {
        id: 'tr_p3',
        speaker: 'Tabloid Editor',
        role: 'Defense Witness',
        statement:
          'We never paid anyone to alter audio—we merely published raw concert recordings.',
        correctObjection: 'No Objection',
        bestClueId: 'clue_pop_2',
        explanation: 'Let the lie sit on record, then drop the $4,500 contractor wire invoice!',
      },
    ],
  },
  {
    id: 'case_homicide_alibi',
    docketNo: 'CR-8821',
    caseType: 'Criminal Defense',
    title: 'The Harborfront Penthouse Alibi',
    clientName: 'Dr. Liam Mercer (Architect)',
    opposingParty: 'State Attorney Office',
    opposingCounsel: 'Chief Prosecutor H. Brooks',
    summary:
      'Your client’s business partner was poisoned at 8:15 PM in a locked penthouse. Police charged your client after finding his umbrella near the lobby.',
    suspectsOrTheories: [
      'Waiter/Caterer Laced Espresso Decanter Using Stolen Staff Pass',
      'Victim Suffered Accidental Shellfish Anaphylaxis',
      'Penthouse Balcony Intruder Scaled From Roof',
    ],
    correctTheoryIndex: 0,
    clues: [
      {
        id: 'clue_ph_1',
        method: 'Forensic Audit',
        title: 'Toxicology & Gastric Timing',
        detail:
          'Lab confirms poison was mixed into double-shot espresso poured at 7:55 PM—your client doesn’t drink coffee and hadn’t arrived yet.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_ph_2',
        method: 'Subpoena Records',
        title: 'Elevator Keycard & Dashcam Timestamp',
        detail:
          'Toll-bridge dashcam proves Dr. Mercer’s sedan didn’t enter downtown until 8:32 PM.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_ph_3',
        method: 'Depose Witness',
        title: 'Private Caterer Background Check',
        detail:
          'Temporary server "R. Vane" used a forged ID and owed the victim $90k in gambling markers.',
        discovered: false,
        pointsToTheoryIndex: 0,
      },
      {
        id: 'clue_ph_4',
        method: 'Scene Inspection',
        title: 'Service Pantry Espresso Machine',
        detail:
          'Residue on the service-cart sugar jar matches the compound found in toxicology.',
        discovered: false,
      },
    ],
    settlementOffer: 19000,
    trialReward: 54000,
    difficulty: 5,
    testimonyRounds: [
      {
        id: 'tr_h1',
        speaker: 'Chief Prosecutor H. Brooks',
        role: 'Opposing Counsel',
        statement:
          'Dr. Mercer, you rushed into that penthouse at 8:00 PM specifically to silence your partner, correct?',
        correctObjection: 'Leading',
        bestClueId: 'clue_ph_2',
        explanation: 'Leading question asserting an impossible timeline—dashcam proves arrival at 8:32 PM.',
      },
      {
        id: 'tr_h2',
        speaker: 'Penthouse Concierge',
        role: 'Prosecution Witness',
        statement:
          'I didn’t actually see Dr. Mercer go up, I just figured he probably took the freight lift.',
        correctObjection: 'Speculation',
        explanation: 'Concierge is guessing without direct observation.',
      },
      {
        id: 'tr_h3',
        speaker: 'Medical Examiner',
        role: 'Expert Witness',
        statement:
          'The toxin was ingested inside freshly pulled espresso around 7:55 PM, 20 minutes before fatal collapse.',
        correctObjection: 'No Objection',
        bestClueId: 'clue_ph_1',
        explanation: 'Key factual medical timeline that exonerates your client when paired with Toxicology!',
      },
    ],
  },
];

export const CITIZEN_TRIAL_ROUNDS: CourtroomTestimonyBeat[] = [
  {
    id: 'ct_1',
    speaker: 'State Prosecutor',
    role: 'Opposing Counsel',
    statement:
      'Let’s be blunt—you only committed this offense because you’ve always disregarded every law in the city, didn’t you?',
    correctObjection: 'Leading',
    explanation: 'Improper compound leading accusation assuming bad character.',
  },
  {
    id: 'ct_2',
    speaker: 'Bystander Witness',
    role: 'Prosecution Witness',
    statement:
      'I didn’t see the incident myself, my neighbor’s cousin told me on WhatsApp that the defendant was there.',
    correctObjection: 'Hearsay',
    explanation: 'Second-hand WhatsApp rumor is inadmissible Hearsay.',
  },
  {
    id: 'ct_3',
    speaker: 'Arresting Officer',
    role: 'Prosecution Witness',
    statement:
      'I assume the defendant intended to launder the proceeds overseas next week.',
    correctObjection: 'Speculation',
    explanation: 'Witness cannot speculate about unexecuted future intent.',
  },
];

export interface VacationPackage {
  id: string;
  destination: string;
  countryCode: string;
  tier: 'Budget' | 'Boutique' | 'Luxury' | 'Private Island';
  cost: number;
  happinessBoost: number;
  healthBoost: number;
  looksBoost: number;
  description: string;
}

export const VACATION_PACKAGES: VacationPackage[] = [
  {
    id: 'vac_coastal',
    destination: 'Coastal Road Trip & Cabin',
    countryCode: 'Local',
    tier: 'Budget',
    cost: 450,
    happinessBoost: 10,
    healthBoost: 4,
    looksBoost: 1,
    description: 'Refreshing weekend drive along scenic cliffs and beach towns.',
  },
  {
    id: 'vac_kyoto',
    destination: 'Kyoto Zen & Onsen Retreat',
    countryCode: 'JPN',
    tier: 'Boutique',
    cost: 2400,
    happinessBoost: 18,
    healthBoost: 10,
    looksBoost: 3,
    description: 'Hot springs, bamboo groves, and Michelin kaiseki dining.',
  },
  {
    id: 'vac_amalfi',
    destination: 'Amalfi Coast & Riviera',
    countryCode: 'ITA',
    tier: 'Luxury',
    cost: 5200,
    happinessBoost: 24,
    healthBoost: 8,
    looksBoost: 5,
    description: 'Cliffside suites, yacht charters, and Mediterranean sun.',
  },
  {
    id: 'vac_bora',
    destination: 'Private Overwater Atoll',
    countryCode: 'PYF',
    tier: 'Private Island',
    cost: 14500,
    happinessBoost: 34,
    healthBoost: 14,
    looksBoost: 7,
    description: 'All-inclusive turquoise lagoon villa with private chef.',
  },
];

export const IMMIGRATION_FEES: Record<CountryId, { visaFee: number; minAge: number; perkNote: string }> = {
  uk: { visaFee: 2800, minAge: 18, perkNote: 'NHS subsidized care & A-Level/Russell Group unis' },
  us: { visaFee: 4200, minAge: 18, perkNote: '22% avg tax & massive tech/finance pay' },
  ca: { visaFee: 2600, minAge: 18, perkNote: 'Universal healthcare & skilled Express Entry' },
  au: { visaFee: 3100, minAge: 18, perkNote: 'High quality of life & coastal lifestyle' },
  de: { visaFee: 1900, minAge: 18, perkNote: 'Near-free public universities & strong manufacturing' },
  jp: { visaFee: 2500, minAge: 18, perkNote: 'Ultra-safe cities & 10% consumption tax' },
  fr: { visaFee: 2100, minAge: 18, perkNote: 'Subsidized Grandes Écoles & arts culture' },
  sg: { visaFee: 5500, minAge: 18, perkNote: '11% low income tax & 0% capital gains tax' },
  ae: { visaFee: 6800, minAge: 18, perkNote: '0% personal income tax & 0% capital gains' },
  ch: { visaFee: 7500, minAge: 18, perkNote: '17% low tax & 0% private capital gains' },
  se: { visaFee: 2200, minAge: 18, perkNote: 'Tuition-free Nordic universities & social safety' },
  br: { visaFee: 1600, minAge: 18, perkNote: 'Vibrant culture & growing LatAm hub' },
  in: { visaFee: 1400, minAge: 18, perkNote: 'Low living cost & fast-growing tech economy' },
  kr: { visaFee: 2400, minAge: 18, perkNote: 'Hyper-connected Seoul innovation hub' },
};

export const AUCTION_LOTS_POOL: AuctionLotItem[] = [
  {
    id: 'auc_patek',
    name: 'Vintage Perpetual Calendar Chronograph',
    category: 'Watches',
    brand: 'Geneve Heritage',
    estimatedValue: 48000,
    openingBid: 29000,
    quality: 10,
    happinessBoost: 16,
    looksBoost: 11,
    description: '1970s Swiss collector timepiece in mint auction condition.',
  },
  {
    id: 'auc_canvas',
    name: 'Signed Post-War Abstract Oil Canvas',
    category: 'Furniture',
    brand: 'Atelier Moreau',
    estimatedValue: 22000,
    openingBid: 12500,
    quality: 10,
    happinessBoost: 14,
    looksBoost: 4,
    description: 'Gallery-authenticated mid-century artwork that elevates any residence.',
  },
  {
    id: 'auc_diamond',
    name: '3.2ct Platinum Emerald-Cut Ring',
    category: 'Jewellery',
    brand: 'Cartier-Grade Estate',
    estimatedValue: 34000,
    openingBid: 19500,
    quality: 10,
    happinessBoost: 15,
    looksBoost: 12,
    description: 'GIA-certified heirloom diamond from a private estate liquidation.',
  },
  {
    id: 'auc_couture',
    name: 'Runway Bespoke Cashmere Overcoat',
    category: 'Clothing',
    brand: 'Milano Alta Moda',
    estimatedValue: 6400,
    openingBid: 3200,
    quality: 9,
    happinessBoost: 9,
    looksBoost: 9,
    description: 'Numbered Milan Fashion Week tailoring.',
  },
];

export interface WellnessProcedureDef {
  id: string;
  name: string;
  category: 'Therapy' | 'Rehab' | 'Cosmetic' | 'Fitness';
  cost: number;
  healthDelta: number;
  happinessDelta: number;
  looksDelta: number;
  clearsAddiction?: boolean;
  description: string;
}

export const WELLNESS_PROCEDURES: WellnessProcedureDef[] = [
  {
    id: 'well_therapy',
    name: 'Cognitive Behavioral Therapy Session',
    category: 'Therapy',
    cost: 160,
    healthDelta: 4,
    happinessDelta: 14,
    looksDelta: 0,
    description: 'Work with a licensed psychologist to overcome stress and burnout.',
  },
  {
    id: 'well_rehab',
    name: 'Meridian Recovery & Rehab Clinic',
    category: 'Rehab',
    cost: 2800,
    healthDelta: 16,
    happinessDelta: 12,
    looksDelta: 2,
    clearsAddiction: true,
    description: 'Structured inpatient program that cures gambling or substance addictions.',
  },
  {
    id: 'well_dental',
    name: 'Porcelain Smile & Teeth Whitening',
    category: 'Cosmetic',
    cost: 1400,
    healthDelta: 2,
    happinessDelta: 9,
    looksDelta: 10,
    description: 'Studio-grade cosmetic dentistry for an instant confidence boost.',
  },
  {
    id: 'well_sculpt',
    name: 'Elite Aesthetic & Dermatology Refresh',
    category: 'Cosmetic',
    cost: 4500,
    healthDelta: 0,
    happinessDelta: 12,
    looksDelta: 16,
    description: 'Board-certified cosmetic treatment to dramatically raise Looks.',
  },
  {
    id: 'well_trainer',
    name: 'Celebrity Personal Trainer Camp',
    category: 'Fitness',
    cost: 950,
    healthDelta: 14,
    happinessDelta: 8,
    looksDelta: 6,
    description: '4-week high-intensity conditioning + nutrition overhaul.',
  },
];

export const WEDDING_VENUES = [
  { id: 'courthouse', name: 'City Courthouse Elopement', cost: 450, happinessBoost: 12, note: 'Intimate legal ceremony' },
  { id: 'garden', name: 'Botanical Garden Estate', cost: 3800, happinessBoost: 22, note: 'Outdoor pavilion & banquet' },
  { id: 'grand', name: 'Grand Meridian Ballroom', cost: 16500, happinessBoost: 32, note: 'Black-tie orchestra & 200 guests' },
  { id: 'castle', name: 'European Vineyard Chateau', cost: 48000, happinessBoost: 45, note: 'Destination luxury weekend' },
];

export interface LifeChallengeDef {
  id: string;
  title: string;
  rewardText: string;
  description: string;
}

export const LIFE_CHALLENGES: LifeChallengeDef[] = [
  {
    id: 'ch_rags_to_riches',
    title: 'Rags to Riches',
    rewardText: 'Silver Mogul Crown',
    description: 'Reach $2,500,000 Net Worth after starting in Struggling or Working Class.',
  },
  {
    id: 'ch_no_degree_tycoon',
    title: 'Dropout Tycoon',
    rewardText: 'Self-Made Founder Seal',
    description: 'Own a business valued over $250,000 without holding a Bachelor Degree or higher.',
  },
  {
    id: 'ch_master_litigator',
    title: 'Master Litigator',
    rewardText: 'Golden Gavel Citation',
    description: 'Win 3+ interactive courtroom cases or reach Managing Partner / Judge Tier 4.',
  },
  {
    id: 'ch_global_nomad',
    title: 'Global Citizen',
    rewardText: 'Diplomatic Passport Stamp',
    description: 'Hold Dual Citizenship or emigrate to a new country during adulthood.',
  },
  {
    id: 'ch_dynasty',
    title: 'Generational Dynasty',
    rewardText: 'Heirloom Crest',
    description: 'Build a family with 2+ children and $500,000+ net worth.',
  },
  {
    id: 'ch_track_king',
    title: 'Apex Track Legend',
    rewardText: 'Checkered Flag Trophy',
    description: 'Win 3+ Track Day or Street Races with an owned tuned vehicle.',
  },
  {
    id: 'ch_celebrity',
    title: 'Household Name',
    rewardText: 'Platinum Star Award',
    description: 'Reach 75%+ Fame and 100,000+ Chatter followers.',
  },
  {
    id: 'ch_clean_slate',
    title: 'Squeaky Clean 850',
    rewardText: 'Prime Sovereign Rating',
    description: 'Achieve an 820+ Credit Score with zero unpaid pending bills.',
  },
];

export const END_OF_LIFE_RIBBONS: Record<string, EndOfLifeRibbon> = {
  billionaire: {
    id: 'billionaire',
    title: 'Loaded Titan',
    subtitle: 'Built an extraordinary multi-million or billion-dollar fortune.',
    colorClass: 'bg-amber-600 text-white',
  },
  legal_titan: {
    id: 'legal_titan',
    title: 'Scales of Justice',
    subtitle: 'Commanded the courtroom as an elite Trial Lawyer or High Court Judge.',
    colorClass: 'bg-indigo-700 text-white',
  },
  criminal: {
    id: 'criminal',
    title: 'Wicked Mastermind',
    subtitle: 'Lived dangerously on the wrong side of the law.',
    colorClass: 'bg-rose-700 text-white',
  },
  scholar: {
    id: 'scholar',
    title: 'Academic Luminary',
    subtitle: 'Pursued highest scholarship and lifelong intellectual mastery.',
    colorClass: 'bg-sky-700 text-white',
  },
  superstar: {
    id: 'superstar',
    title: 'Famous Icon',
    subtitle: 'Captivated millions as a world-famous artist, athlete, or creator.',
    colorClass: 'bg-purple-700 text-white',
  },
  hero: {
    id: 'hero',
    title: 'Honored Servant',
    subtitle: 'Protected and healed others through medicine, military, or public service.',
    colorClass: 'bg-emerald-700 text-white',
  },
  family: {
    id: 'family',
    title: 'Family Matriarch / Patriarch',
    subtitle: 'Cherished deep bonds, marriage, children, and enduring loyalty.',
    colorClass: 'bg-teal-700 text-white',
  },
  balanced: {
    id: 'balanced',
    title: 'Successful Citizen',
    subtitle: 'Lived a steady, respected, and fulfilling life.',
    colorClass: 'bg-slate-800 text-white',
  },
};

export interface DatingCandidate {
  id: string;
  name: string;
  ageOffset: number;
  occupation: string;
  wealthTier: 'Struggling' | 'Working Class' | 'Middle Class' | 'Affluent';
  bio: string;
  compatibility: number;
  interests: string[];
  vibe: string;
  lookingFor: 'Long-term' | 'Power Couple' | 'Spontaneous';
  promptQuestion: string;
  promptAnswer: string;
}

export const DATING_CANDIDATES_POOL: DatingCandidate[] = [
  {
    id: 'dc_1',
    name: 'Clara Ashford',
    ageOffset: -1,
    occupation: 'Principal Architect',
    wealthTier: 'Middle Class',
    bio: 'Coffee snob, minimalist interiors, and sunrise coastal hikes.',
    compatibility: 88,
    interests: ['Architecture', 'Espresso', 'Coastal Trails', 'Vinyl'],
    vibe: 'Warm Minimalist',
    lookingFor: 'Long-term',
    promptQuestion: 'Ideal Sunday morning',
    promptAnswer: 'Pour-over coffee, sketching on a balcony, and zero alarms.',
  },
  {
    id: 'dc_2',
    name: 'Julian Sterling',
    ageOffset: 2,
    occupation: 'Venture Capital Partner',
    wealthTier: 'Affluent',
    bio: 'Chasing bold founders by day and late-night vinyl jazz lounges by night.',
    compatibility: 81,
    interests: ['Venture Tech', 'Jazz Lounges', 'Sailing', 'Fine Wine'],
    vibe: 'Sharp & Driven',
    lookingFor: 'Power Couple',
    promptQuestion: 'The quickest way to win me over',
    promptAnswer: 'Tell me about something you built from scratch.',
  },
  {
    id: 'dc_3',
    name: 'Maya Tanaka',
    ageOffset: 0,
    occupation: 'Pediatric Surgeon',
    wealthTier: 'Middle Class',
    bio: 'Rescue dog mom looking for someone grounded, witty, and genuinely kind.',
    compatibility: 92,
    interests: ['Medicine', 'Golden Retrievers', 'Matcha', 'Travel'],
    vibe: 'Grounded & Bright',
    lookingFor: 'Long-term',
    promptQuestion: 'Non-negotiable in a partner',
    promptAnswer: 'Someone who treats waiters and strangers with real warmth.',
  },
  {
    id: 'dc_4',
    name: 'Rafael Costa',
    ageOffset: 3,
    occupation: 'Executive Chef',
    wealthTier: 'Middle Class',
    bio: 'I will roll handmade truffle pasta if you handle the evening playlist.',
    compatibility: 85,
    interests: ['Culinary Arts', 'Night Markets', 'Latin Soul', 'Biking'],
    vibe: 'Passionate & Fun',
    lookingFor: 'Long-term',
    promptQuestion: 'Together we could',
    promptAnswer: 'Turn every Friday into a private tasting menu night.',
  },
  {
    id: 'dc_5',
    name: 'Zara Al-Mansoor',
    ageOffset: 1,
    occupation: 'Aerospace Propulsion Lead',
    wealthTier: 'Affluent',
    bio: 'Private pilot license in progress. Looking for ambition & dry humor.',
    compatibility: 84,
    interests: ['Aviation', 'Stargazing', 'F1 Racing', 'Modern Art'],
    vibe: 'Bold Explorer',
    lookingFor: 'Power Couple',
    promptQuestion: 'My proudest wild move',
    promptAnswer: 'Flew solo over the coast before turning twenty-six.',
  },
  {
    id: 'dc_6',
    name: 'Leo Lindqvist',
    ageOffset: -2,
    occupation: 'Indie Game Director',
    wealthTier: 'Working Class',
    bio: 'Building cozy worlds by day, reigning retro arcade champion by night.',
    compatibility: 78,
    interests: ['Game Design', 'Synthwave', 'Ramen', 'Retro Arcades'],
    vibe: 'Creative & Chill',
    lookingFor: 'Spontaneous',
    promptQuestion: 'Guilty pleasure',
    promptAnswer: 'Midnight ramen runs and 90-minute sci-fi lore deep dives.',
  },
  {
    id: 'dc_7',
    name: 'Camille Laurent',
    ageOffset: 1,
    occupation: 'Art Gallery Director',
    wealthTier: 'Affluent',
    bio: 'Curating contemporary sculptures in Paris & New York. Fluent in sarcasm.',
    compatibility: 89,
    interests: ['Fine Art', 'Opera', 'Champagne', 'Cinema'],
    vibe: 'Cultured & Chic',
    lookingFor: 'Power Couple',
    promptQuestion: 'Best first date spot',
    promptAnswer: 'Secret courtyard gallery followed by espresso martinis.',
  },
  {
    id: 'dc_8',
    name: 'Marcus Brooks',
    ageOffset: 2,
    occupation: 'Corporate Trial Attorney',
    wealthTier: 'Affluent',
    bio: 'Sharp in the courtroom, softie for Sunday farmers markets and golden hour runs.',
    compatibility: 86,
    interests: ['Law', 'Marathon Running', 'Bourbon', 'History'],
    vibe: 'Confident & Loyal',
    lookingFor: 'Long-term',
    promptQuestion: 'What friends say about me',
    promptAnswer: 'Always has a backup plan and never misses an anniversary.',
  },
  {
    id: 'dc_9',
    name: 'Nora Lindholm',
    ageOffset: -1,
    occupation: 'Clean-Tech Founder',
    wealthTier: 'Affluent',
    bio: 'Scaling solar microgrids and training for my first Olympic triathlon.',
    compatibility: 91,
    interests: ['Climate Tech', 'Triathlon', 'Nordic Saunas', 'Books'],
    vibe: 'High-Energy Optimist',
    lookingFor: 'Power Couple',
    promptQuestion: 'Dream weekend',
    promptAnswer: 'Lakeside cabin, cold plunge, and big life planning.',
  },
  {
    id: 'dc_10',
    name: 'Dante Moretti',
    ageOffset: 4,
    occupation: 'Film Cinematographer',
    wealthTier: 'Middle Class',
    bio: 'Always chasing good natural light, vintage motorcycles, and honest conversation.',
    compatibility: 83,
    interests: ['35mm Film', 'Motorcycles', 'Espresso', 'Documentary'],
    vibe: 'Artistic Soul',
    lookingFor: 'Spontaneous',
    promptQuestion: 'I appreciate people who',
    promptAnswer: 'Actually put their phone face-down at dinner.',
  },
  {
    id: 'dc_11',
    name: 'Priya Kapoor',
    ageOffset: 0,
    occupation: 'Quant Macro Strategist',
    wealthTier: 'Affluent',
    bio: 'Equities by morning, salsa dancing by night. Looking for someone fearless.',
    compatibility: 90,
    interests: ['Macro Markets', 'Salsa', 'Chess', 'Street Food'],
    vibe: 'Electric & Sharp',
    lookingFor: 'Power Couple',
    promptQuestion: 'Two truths and a vibe',
    promptAnswer: 'Beat a chess master once, never say no to spicy tacos.',
  },
  {
    id: 'dc_12',
    name: 'Hannah Alvarez',
    ageOffset: -2,
    occupation: 'Botanical Florist & Baker',
    wealthTier: 'Working Class',
    bio: 'My apartment smells like eucalyptus and sourdough. Let us adopt a cat.',
    compatibility: 87,
    interests: ['Gardening', 'Sourdough', 'Ceramics', 'Acoustic Indie'],
    vibe: 'Cozy & Genuine',
    lookingFor: 'Long-term',
    promptQuestion: 'Simple joy I swear by',
    promptAnswer: 'Fresh croissants on a rainy Sunday morning walk.',
  },
];

