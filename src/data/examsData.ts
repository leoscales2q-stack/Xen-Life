import { ActiveQuizExam, EducationLevel, LicenseId, QuizQuestion } from '../types/game';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const LICENSE_QUESTION_BANKS: Record<LicenseId, QuizQuestion[]> = {
  drivers: [
    {
      id: 'drv_1',
      prompt: 'When approaching an uncontrolled four-way intersection at the same time as a vehicle to your right, who has the right of way?',
      options: ['The vehicle to your right', 'Your vehicle', 'Whichever vehicle is larger', 'The faster vehicle'],
      correctIndex: 0,
      difficulty: 2,
      subject: 'Road Rules',
    },
    {
      id: 'drv_2',
      prompt: 'If your car begins to hydroplane on a wet highway, what should you do first?',
      options: [
        'Slam on the brakes immediately',
        'Ease off the accelerator and steer straight without sudden braking',
        'Shift into reverse',
        'Turn the steering wheel sharply toward the shoulder',
      ],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Vehicle Control',
    },
    {
      id: 'drv_3',
      prompt: 'What does a flashing red traffic signal mean at an intersection?',
      options: [
        'Proceed with caution without stopping',
        'Yield only to pedestrians',
        'Come to a complete stop, then proceed when safe',
        'Speed up to clear the intersection',
      ],
      correctIndex: 2,
      difficulty: 1,
      subject: 'Signals',
    },
    {
      id: 'drv_4',
      prompt: 'In normal dry conditions, what is the standard minimum safe following distance behind another vehicle?',
      options: ['1 car length', 'At least 3 seconds', '0.5 seconds', '10 feet regardless of speed'],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Defensive Driving',
    },
    {
      id: 'drv_5',
      prompt: 'Before changing lanes on a multi-lane road, you should:',
      options: [
        'Signal, check mirrors, and glance over your shoulder at your blind spot',
        'Honk twice and merge immediately',
        'Check only the rearview mirror',
        'Brake hard before signaling',
      ],
      correctIndex: 0,
      difficulty: 2,
      subject: 'Lane Discipline',
    },
    {
      id: 'drv_6',
      prompt: 'When parking facing downhill alongside a curb, which way should your front wheels be turned?',
      options: ['Away from the curb', 'Straight ahead', 'Toward the curb', 'Does not matter if handbrake is off'],
      correctIndex: 2,
      difficulty: 2,
      subject: 'Parking',
    },
    {
      id: 'drv_7',
      prompt: 'What does a solid yellow line on your side of a two-lane highway indicate?',
      options: [
        'Passing is prohibited from your lane',
        'Passing is encouraged',
        'Minimum speed zone of 60 mph',
        'Dedicated bicycle lane',
      ],
      correctIndex: 0,
      difficulty: 2,
      subject: 'Road Markings',
    },
    {
      id: 'drv_8',
      prompt: 'When an emergency vehicle approaches with sirens and flashing lights, drivers must:',
      options: [
        'Maintain current speed in the fast lane',
        'Pull over safely to the edge of the road and stop',
        'Follow closely behind it to avoid traffic',
        'Stop in the middle of the intersection',
      ],
      correctIndex: 1,
      difficulty: 1,
      subject: 'Emergency Protocol',
    },
    {
      id: 'drv_9',
      prompt: 'If your vehicle has Anti-Lock Braking System (ABS) during an emergency stop, you should:',
      options: [
        'Pump the brake pedal rapidly',
        'Press and hold the brake pedal firmly while steering',
        'Pull the parking brake at 60 mph',
        'Turn off the ignition',
      ],
      correctIndex: 1,
      difficulty: 3,
      subject: 'Braking',
    },
    {
      id: 'drv_10',
      prompt: 'When entering a roundabout, who must yield?',
      options: [
        'Vehicles already inside the roundabout',
        'Entering traffic must yield to traffic circulating in the roundabout',
        'Only trucks',
        'No one yields in a roundabout',
      ],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Intersections',
    },
  ],

  motorcycle: [
    {
      id: 'moto_1',
      prompt: 'On a motorcycle at speeds above 15 mph, pushing forward slightly on the right handlebar causes the bike to:',
      options: ['Lean and turn right (counter-steering)', 'Stop immediately', 'Turn sharply left', 'Stand upright'],
      correctIndex: 0,
      difficulty: 3,
      subject: 'Motorcycle Dynamics',
    },
    {
      id: 'moto_2',
      prompt: 'Which brake provides roughly 70% of a motorcycle’s stopping power?',
      options: ['Rear brake', 'Front brake', 'Engine compression alone', 'Clutch lever'],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Braking',
    },
    {
      id: 'moto_3',
      prompt: 'What does the riding safety acronym ATGATT stand for?',
      options: [
        'All Tires Grip All The Time',
        'All The Gear, All The Time',
        'Always Throttle Gently At Turns',
        'Auto Transmission Gear Assisted Turning',
      ],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Protective Gear',
    },
    {
      id: 'moto_4',
      prompt: 'When riding across wet painted road lines or metal manhole covers, you should:',
      options: [
        'Lean hard and apply heavy front brake',
        'Keep the bike as upright as possible and avoid abrupt throttle or braking',
        'Accelerate sharply to spin the rear tire',
        'Switch off the headlight',
      ],
      correctIndex: 1,
      difficulty: 3,
      subject: 'Surface Hazards',
    },
    {
      id: 'moto_5',
      prompt: 'Where is the safest lane position in a single lane for visibility and escape routes?',
      options: [
        'Riding directly on the center oil strip at all times',
        'Adjusting between left, center, or right tire tracks based on traffic and sightlines',
        'Riding on the highway shoulder',
        'Hugging the bumper of the car ahead',
      ],
      correctIndex: 1,
      difficulty: 3,
      subject: 'Lane Positioning',
    },
    {
      id: 'moto_6',
      prompt: 'Before entering a curve on a motorcycle, you should:',
      options: [
        'Slow down and select the right gear BEFORE leaning into the turn',
        'Brake hard mid-corner while leaned over',
        'Look at the front fender instead of through the turn',
        'Pull in the clutch through the entire turn',
      ],
      correctIndex: 0,
      difficulty: 3,
      subject: 'Cornering',
    },
    {
      id: 'moto_7',
      prompt: 'What is the most common collision hazard involving cars and motorcycles?',
      options: [
        'Rear-ending parked cars in garages',
        'An oncoming car turning left across the motorcycle’s path',
        'Slipping on gravel driveways',
        'Mechanical chain failure',
      ],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Traffic Awareness',
    },
    {
      id: 'moto_8',
      prompt: 'During a staggered group ride on a multi-lane road, riders maintain:',
      options: [
        'Side-by-side formation inches apart',
        'A 1-second gap to the rider diagonally ahead and 2 seconds to the rider directly ahead',
        'A 10-car single-file tailgating line',
        'No spacing rules',
      ],
      correctIndex: 1,
      difficulty: 3,
      subject: 'Group Riding',
    },
    {
      id: 'moto_9',
      prompt: 'If a rear tire blows out while riding straight, you should:',
      options: [
        'Hold the handlebars firmly, ease off throttle, and avoid rear braking until stabilized',
        'Slam the rear brake pedal',
        'Lean violently to the side',
        'Jump off immediately',
      ],
      correctIndex: 0,
      difficulty: 3,
      subject: 'Emergencies',
    },
    {
      id: 'moto_10',
      prompt: 'Why should riders perform a T-CLOCS inspection before riding?',
      options: [
        'To tune the stereo equalizer',
        'To check Tires, Controls, Lights, Oil, Chassis, and Stands for safety',
        'To calculate fuel taxes',
        'To register toll transponders',
      ],
      correctIndex: 1,
      difficulty: 2,
      subject: 'Pre-Ride Check',
    },
  ],

  cdl_truck: [
    {
      id: 'cdl_1',
      prompt: 'At what approximate air pressure does the low-air-pressure warning activate in a standard CDL air-brake system?',
      options: ['120 psi', '60 psi', '15 psi', '5 psi'],
      correctIndex: 1,
      difficulty: 4,
      subject: 'Air Brakes',
    },
    {
      id: 'cdl_2',
      prompt: 'Why must heavy trucks descend long steep mountain grades in a lower gear?',
      options: [
        'To prevent brake fade and overheating via engine braking',
        'To burn more diesel fuel faster',
        'To unlock the fifth wheel coupling',
        'To disable ABS',
      ],
      correctIndex: 0,
      difficulty: 3,
      subject: 'Mountain Driving',
    },
    {
      id: 'cdl_3',
      prompt: 'When making a right turn in a 53-foot tractor-trailer, what is "off-tracking"?',
      options: [
        'The trailer wheels follow a tighter inner path than the tractor’s front wheels',
        'The front wheels slide outward on ice',
        'GPS signal loss in tunnels',
        'Cargo shifting toward the roof',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Trailer Geometry',
    },
    {
      id: 'cdl_4',
      prompt: 'Before driving a commercial motor vehicle, a driver must perform a pre-trip inspection and check:',
      options: [
        'Only the cab radio and seat belt',
        'Brakes, tires, steering, coupling devices, lights, and emergency equipment',
        'Only fuel level',
        'Only rear trailer doors',
      ],
      correctIndex: 1,
      difficulty: 3,
      subject: 'Inspections',
    },
    {
      id: 'cdl_5',
      prompt: 'What causes a tractor-trailer "jackknife" on slippery roads?',
      options: [
        'Drive axle wheels locking up and sliding sideways relative to the trailer',
        'Driving below 25 mph',
        'Using cruise control uphill',
        'Overinflated spare tires',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Stability',
    },
    {
      id: 'cdl_6',
      prompt: 'When backing a commercial truck, if no spotter is present, you should:',
      options: [
        'Back quickly using only the center mirror',
        'Get Out And Look (G.O.A.L.) before and during backing',
        'Rely on hazard lights alone',
        'Sound the air horn continuously and reverse blind',
      ],
      correctIndex: 1,
      difficulty: 3,
      subject: 'Backing Safety',
    },
    {
      id: 'cdl_7',
      prompt: 'How do Hours of Service (HOS) regulations protect commercial drivers?',
      options: [
        'By capping consecutive driving hours and mandating off-duty rest periods',
        'By requiring non-stop 24-hour runs',
        'By waiving speed limits at night',
        'By banning weigh-station stops',
      ],
      correctIndex: 0,
      difficulty: 3,
      subject: 'Compliance',
    },
    {
      id: 'cdl_8',
      prompt: 'Total stopping distance for an 80,000-lb truck at 65 mph compared to a passenger car is:',
      options: [
        'Shorter because trucks have bigger tires',
        'Roughly equal',
        'Significantly longer due to mass and brake lag',
        'Exactly 20 feet',
      ],
      correctIndex: 2,
      difficulty: 3,
      subject: 'Stopping Distance',
    },
    {
      id: 'cdl_9',
      prompt: 'When coupling a tractor to a semi-trailer, after locking the fifth-wheel jaws you should perform a:',
      options: [
        'Tug test gently against the locked trailer brakes and visually verify the locking lever',
        'High-speed reverse slam',
        'Air-line disconnect test',
        'Tire deflation check',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Coupling',
    },
    {
      id: 'cdl_10',
      prompt: 'What must be verified whenever hauling placardable hazardous materials?',
      options: [
        'Shipping papers, proper diamond placards on all 4 sides, and emergency response guide',
        'Only the driver’s home address',
        'Removing all exterior reflectors',
        'Leaving the trailer unlocked',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Hazmat',
    },
  ],

  pilot: [
    {
      id: 'plt_1',
      prompt: 'Which four aerodynamic forces act on an aircraft in steady, unaccelerated level flight?',
      options: [
        'Lift, Weight, Thrust, and Drag',
        'Torque, Friction, Gravity, and Momentum',
        'Pressure, Density, Pitch, and Yaw',
        'Bank, Stall, Flaps, and Trim',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Aerodynamics',
    },
    {
      id: 'plt_2',
      prompt: 'What causes an aerodynamic wing stall?',
      options: [
        'Engine failure in flight',
        'Exceeding the wing’s critical angle of attack',
        'Flying above 10,000 feet',
        'Retracting landing gear too early',
      ],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Flight Mechanics',
    },
    {
      id: 'plt_3',
      prompt: 'In aviation radio communication, what does transponder squawk code 7700 signify?',
      options: ['Radio failure', 'Hijacking', 'General in-flight emergency', 'VFR cruise climb'],
      correctIndex: 2,
      difficulty: 5,
      subject: 'Avionics',
    },
    {
      id: 'plt_4',
      prompt: 'Which flight instrument operates from the aircraft’s pitot-static pressure system?',
      options: ['Attitude Indicator', 'Heading Indicator', 'Airspeed Indicator', 'Magnetic Compass'],
      correctIndex: 2,
      difficulty: 5,
      subject: 'Instruments',
    },
    {
      id: 'plt_5',
      prompt: 'Under standard atmospheric conditions (ISA), sea-level pressure and temperature are:',
      options: ['29.92 inHg (1013.25 hPa) and 15°C', '25.00 inHg and 0°C', '31.50 inHg and 30°C', '1000 hPa and 25°C'],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Meteorology',
    },
    {
      id: 'plt_6',
      prompt: 'What does a METAR report provide to pilots?',
      options: [
        'Long-range 7-day airline scheduling',
        'Current routine surface aviation weather observation at an airport',
        'Fuel tank capacity specs',
        'Runway asphalt thickness',
      ],
      correctIndex: 1,
      difficulty: 4,
      subject: 'Weather',
    },
    {
      id: 'plt_7',
      prompt: 'When two aircraft converge at approximately the same altitude (not head-on), which has the right-of-way?',
      options: [
        'The faster aircraft',
        'The aircraft to the other’s right',
        'The heavier aircraft regardless of direction',
        'The aircraft on the left',
      ],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Air Law',
    },
    {
      id: 'plt_8',
      prompt: 'If an aircraft center of gravity (CG) is loaded aft of the certified rear limit, what occurs?',
      options: [
        'Increased longitudinal stability and sluggish nose-up pitch',
        'Decreased longitudinal stability and harder stall recovery',
        'Higher fuel efficiency with zero risk',
        'Automatic landing gear deployment',
      ],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Weight & Balance',
    },
    {
      id: 'plt_9',
      prompt: 'Which runway markings indicate the beginning of the portion of runway usable for landing when displaced?',
      options: ['Yellow chevron markings', 'Displaced threshold white arrows and bar', 'Blue edge taxi lights', 'Hold-short double dashed lines'],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Airport Ops',
    },
    {
      id: 'plt_10',
      prompt: 'Wait-and-see wake turbulence from a departing heavy jet is strongest when the jet is:',
      options: [
        'Heavy, clean (flaps up), and slow',
        'Empty and cruising at 35,000 ft',
        'Parked at the gate',
        'Taxiing at 10 knots',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Safety',
    },
  ],

  real_estate: [
    {
      id: 're_1',
      prompt: 'A real estate broker’s fiduciary duties to a client are often remembered by the acronym OLD CAR. What does the "L" stand for?',
      options: ['Liability', 'Loyalty', 'Leverage', 'Leasehold'],
      correctIndex: 1,
      difficulty: 4,
      subject: 'Agency Law',
    },
    {
      id: 're_2',
      prompt: 'How is a rental property’s Capitalization Rate (Cap Rate) calculated?',
      options: [
        'Gross Rent / Mortgage Balance',
        'Net Operating Income (NOI) / Property Value (Purchase Price)',
        'Property Tax / Down Payment',
        'Monthly Mortgage x 12',
      ],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Valuation',
    },
    {
      id: 're_3',
      prompt: 'What is "earnest money" in a residential purchase contract?',
      options: [
        'A broker’s personal commission bonus',
        'A good-faith deposit held in escrow showing the buyer’s intent to close',
        'Annual municipal property tax',
        'Mortgage lender origination penalty',
      ],
      correctIndex: 1,
      difficulty: 4,
      subject: 'Contracts',
    },
    {
      id: 're_4',
      prompt: 'Steering homebuyers toward or away from neighborhoods based on protected characteristics violates:',
      options: ['Fair Housing Laws', 'Building Fire Codes', 'The Statute of Frauds', 'Eminent Domain'],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Ethics & Compliance',
    },
    {
      id: 're_5',
      prompt: 'Which deed offers the buyer the greatest legal protection and covenants of title?',
      options: ['Quitclaim Deed', 'General Warranty Deed', 'Sheriff’s Deed', 'Tax Lien Certificate'],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Title & Deeds',
    },
    {
      id: 're_6',
      prompt: 'Under the Statute of Frauds, real estate sales contracts generally must be:',
      options: [
        'Witnessed by a neighbor verbally',
        'In writing and signed by the party to be charged',
        'Notarized only for commercial malls',
        'Recorded on social media',
      ],
      correctIndex: 1,
      difficulty: 4,
      subject: 'Contract Law',
    },
    {
      id: 're_7',
      prompt: 'What does an escrow closing agent do?',
      options: [
        'Appraises furniture',
        'Acts as a neutral third party holding funds and documents until all contract conditions are satisfied',
        'Sets central bank interest rates',
        'Insures roofs against hail',
      ],
      correctIndex: 1,
      difficulty: 4,
      subject: 'Closing',
    },
    {
      id: 're_8',
      prompt: 'Which appraisal approach is most reliable for valuing single-family residential homes?',
      options: ['Sales Comparison Approach', 'Cost Replacement Approach', 'Liquidation Auction Approach', 'Stock Multiplier Approach'],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Appraisal',
    },
    {
      id: 're_9',
      prompt: 'A cloud on title—such as an unreleased contractor’s mechanic’s lien—is best described as:',
      options: [
        'A weather insurance policy',
        'An encumbrance or claim affecting marketable ownership until cleared',
        'A zoning permit for rooftop solar',
        'An HOA amenity fee',
      ],
      correctIndex: 1,
      difficulty: 5,
      subject: 'Encumbrances',
    },
    {
      id: 're_10',
      prompt: 'What is "commingling" in real estate trust accounting?',
      options: [
        'Illegal mixing of client escrow funds with a broker’s personal or operating funds',
        'Showing two homes on the same street',
        'Co-listing a property with a partner brokerage',
        'Bundling home and auto insurance',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Trust Accounts',
    },
  ],

  pi_permit: [
    {
      id: 'pi_1',
      prompt: 'Which of the following is legal for a licensed Private Investigator during surveillance?',
      options: [
        'Photographing a subject on a public street where there is no reasonable expectation of privacy',
        'Placing an illegal wiretap on a private home landline',
        'Impersonating a sworn police detective',
        'Opening sealed postal mail addressed to the subject',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Surveillance Law',
    },
    {
      id: 'pi_2',
      prompt: 'Why is maintaining an unbroken "Chain of Custody" essential for physical or digital evidence?',
      options: [
        'To guarantee evidence admissibility and prove it was not tampered with',
        'To increase hourly billing rates',
        'To avoid writing an investigation report',
        'To conceal evidence from court discovery',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Evidence Handling',
    },
    {
      id: 'pi_3',
      prompt: 'In Open-Source Intelligence (OSINT), investigators gather information primarily from:',
      options: [
        'Publicly available records, corporate registries, court filings, and open web sources',
        'Unauthorized hacking of bank servers',
        'Bribed telecom employees',
        'Unmarked police warrant databases',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'OSINT',
    },
    {
      id: 'pi_4',
      prompt: 'What is "pretexting" that violates federal privacy laws (e.g., GLBA)?',
      options: [
        'Obtaining private bank or phone records by impersonating the account holder',
        'Checking public property tax records at city hall',
        'Interviewing a consenting witness at a cafe',
        'Reviewing published court dockets',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Privacy Statutes',
    },
    {
      id: 'pi_5',
      prompt: 'When interviewing a reluctant witness, the most effective initial technique is:',
      options: [
        'Building rapport with open-ended, non-leading questions',
        'Making false threats of arrest',
        'Blocking the exit door',
        'Promising immunity from prosecution',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Interviews',
    },
    {
      id: 'pi_6',
      prompt: 'During moving vehicular surveillance, what does "rolling a tail" mean?',
      options: [
        'Coordinating multiple units to rotate lead position and avoid detection',
        'Turning off headlights at night',
        'Ramming the subject’s bumper',
        'Running red lights continuously',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Fieldcraft',
    },
    {
      id: 'pi_7',
      prompt: 'A licensed PI serves a subpoena on behalf of a law firm. Proof of delivery is documented with:',
      options: [
        'An Affidavit / Proof of Service detailing date, time, place, and recipient',
        'A verbal text message',
        'Leaving it on a public bus bench',
        'Nothing if the witness looked busy',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Process Serving',
    },
    {
      id: 'pi_8',
      prompt: 'If a client asks a PI to locate a stalking victim who has a protective restraining order against the client, the PI must:',
      options: [
        'Decline the assignment immediately on legal and ethical grounds',
        'Accept double pay and deliver the address',
        'Install a hidden GPS tracker secretly',
        'Share only the workplace address',
      ],
      correctIndex: 0,
      difficulty: 4,
      subject: 'Ethics',
    },
    {
      id: 'pi_9',
      prompt: 'What metadata inside an unedited digital photograph helps verify when and where it was captured?',
      options: ['EXIF metadata (timestamp, camera model, optional GPS)', 'MP3 ID3 tags', 'DNS MX records', 'CSS stylesheets'],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Digital Forensics',
    },
    {
      id: 'pi_10',
      prompt: 'Before publishing or submitting a background check for employment screening, what law governs consumer credit/background reports?',
      options: [
        'Fair Credit Reporting Act (FCRA) / statutory data protection consent rules',
        'Maritime Salvage Act',
        'Patent Term Act',
        'Clean Air Act',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Compliance',
    },
  ],

  bar_exam: [
    {
      id: 'bar_1',
      prompt: 'Which four elements are required to establish a prima facie claim of Negligence in Tort Law?',
      options: [
        'Duty, Breach, Causation, and Damages',
        'Intent, Malice, Motive, and Arrest',
        'Offer, Acceptance, Consideration, and Seal',
        'Notice, Hearing, Appeal, and Verdict',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Torts',
    },
    {
      id: 'bar_2',
      prompt: 'Under Contract Law, what makes an agreement legally enforceable beyond mutual assent (offer & acceptance)?',
      options: [
        'Bargained-for Consideration (unless a substitute like promissory estoppel applies)',
        'A handshake in public',
        'Minimum 20 pages of text',
        'Presence of two judges',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Contracts',
    },
    {
      id: 'bar_3',
      prompt: 'In Criminal Procedure, when must Miranda warnings be administered?',
      options: [
        'Whenever police subject a suspect to custodial interrogation',
        'Before any traffic stop',
        'Before a suspect volunteers a spontaneous confession before questioning',
        'During civil small-claims mediation',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Criminal Procedure',
    },
    {
      id: 'bar_4',
      prompt: 'Under Evidence Law, "Hearsay" is generally defined as:',
      options: [
        'An out-of-court statement offered in evidence to prove the truth of the matter asserted',
        'Any eyewitness testimony from the crime scene',
        'Expert forensic testimony by a medical examiner',
        'Physical DNA exhibits',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Evidence',
    },
    {
      id: 'bar_5',
      prompt: 'What standard of proof is required for a conviction in a criminal trial?',
      options: [
        'Beyond a reasonable doubt',
        'Preponderance of the evidence',
        'Reasonable suspicion',
        'Clear and convincing hunch',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Criminal Law',
    },
    {
      id: 'bar_6',
      prompt: 'Under Constitutional Law, Strict Scrutiny requires the government to prove a law is:',
      options: [
        'Narrowly tailored (least restrictive means) to achieve a compelling government interest',
        'Rationally related to any conceivable legitimate interest',
        'Approved by at least 40% of voters',
        'In effect for under 10 years',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Constitutional Law',
    },
    {
      id: 'bar_7',
      prompt: 'In Civil Procedure, what does "res judicata" (claim preclusion) prevent?',
      options: [
        'Relitigating the same claim between the same parties after a valid final judgment on the merits',
        'Filing an appeal within statutory deadlines',
        'Settling a dispute out of court',
        'Serving summons by certified process',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Civil Procedure',
    },
    {
      id: 'bar_8',
      prompt: 'When does Attorney-Client Privilege attach to a communication?',
      options: [
        'When a client confidentially communicates with a lawyer for the purpose of seeking legal advice',
        'When a lawyer discusses business gossip at a dinner party',
        'When a client asks an attorney to help destroy active evidence',
        'In any public courtroom speech',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Legal Ethics',
    },
    {
      id: 'bar_9',
      prompt: 'Under the "Exclusionary Rule" (Fruit of the Poisonous Tree), evidence obtained from an unconstitutional search is:',
      options: [
        'Generally inadmissible at criminal trial against the victim of the search, subject to narrow exceptions',
        'Doubled in probative weight',
        'Automatically admitted if helpful',
        'Sent to civil arbitration',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Constitutional Criminal',
    },
    {
      id: 'bar_10',
      prompt: 'What is "Mens Rea" in substantive criminal law?',
      options: [
        'The culpable mental state (intent, knowledge, recklessness, or negligence) required for a crime',
        'The physical weapon used',
        'The appellate sentencing guideline',
        'The statute of limitations',
      ],
      correctIndex: 0,
      difficulty: 5,
      subject: 'Criminal Law',
    },
  ],

  medical_board: [
    {
      id: 'med_1',
      prompt: 'What is the immediate first-line medication for a patient experiencing severe anaphylactic shock?',
      options: [
        'Intramuscular Epinephrine (adrenaline)',
        'Oral Ibuprofen',
        'Sublingual Nitroglycerin',
        'Oral Antibiotics',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Emergency Medicine',
    },
    {
      id: 'med_2',
      prompt: 'ST-segment elevation in contiguous ECG leads II, III, and aVF most classically indicates:',
      options: [
        'Inferior wall myocardial infarction',
        'Mild seasonal bronchitis',
        'Acute appendicitis',
        'Simple tension headache',
      ],
      correctIndex: 0,
      difficulty: 7,
      subject: 'Cardiology',
    },
    {
      id: 'med_3',
      prompt: 'In acute ischemic stroke within the therapeutic window (after ruling out hemorrhage via non-contrast CT), standard thrombolytic therapy uses:',
      options: ['IV Alteplase (tPA) / Tenecteplase', 'High-dose Vitamin C', 'Atropine', 'Warfarin bolus'],
      correctIndex: 0,
      difficulty: 7,
      subject: 'Neurology',
    },
    {
      id: 'med_4',
      prompt: 'Which triad (Beck’s Triad) suggests acute cardiac tamponade?',
      options: [
        'Hypotension, muffled heart sounds, and jugular venous distension',
        'Fever, rash, and joint pain',
        'Bradycardia, hypertension, and irregular respirations',
        'Right lower quadrant pain, nausea, and rebound tenderness',
      ],
      correctIndex: 0,
      difficulty: 7,
      subject: 'Critical Care',
    },
    {
      id: 'med_5',
      prompt: 'In sepsis management (1-Hour Bundle), immediate priorities include blood cultures, lactate measurement, fluid resuscitation, and:',
      options: [
        'Broad-spectrum IV antibiotics promptly',
        'Scheduling an elective outpatient MRI in 2 weeks',
        'Discharging home with bed rest',
        'Withholding fluids until fever subsides',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Infectious Disease',
    },
    {
      id: 'med_6',
      prompt: 'What is the specific antidote for acute acetaminophen (paracetamol) overdose hepatotoxicity?',
      options: ['N-acetylcysteine (NAC)', 'Naloxone', 'Flumazenil', 'Protamine sulfate'],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Pharmacology',
    },
    {
      id: 'med_7',
      prompt: 'A tension pneumothorax requires immediate emergency treatment with:',
      options: [
        'Needle decompression followed by chest tube thoracostomy',
        'Oral bronchodilator inhaler only',
        'Trendelenburg positioning',
        'Heparin infusion',
      ],
      correctIndex: 0,
      difficulty: 7,
      subject: 'Trauma Surgery',
    },
    {
      id: 'med_8',
      prompt: 'Under the principle of Patient Autonomy in medical ethics, a competent adult patient has the legal right to:',
      options: [
        'Refuse any medical treatment even if refusal may lead to serious harm or death',
        'Be treated without informed consent',
        'Override surgical sterility rules',
        'Hide controlled prescription records from the pharmacy',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Medical Ethics',
    },
    {
      id: 'med_9',
      prompt: 'Which electrolyte abnormality produces tall, peaked T waves and widened QRS complexes on ECG?',
      options: ['Severe Hyperkalemia', 'Mild Hyponatremia', 'Hypocalcemia', 'Hypermagnesemia only'],
      correctIndex: 0,
      difficulty: 7,
      subject: 'Nephrology',
    },
    {
      id: 'med_10',
      prompt: 'Before performing any elective surgical procedure, the WHO Surgical Safety Checklist "Time Out" verifies:',
      options: [
        'Correct patient identity, exact procedure, and marked surgical site before incision',
        'Hospital cafeteria hours',
        'Patient’s credit score',
        'Parking validation only',
      ],
      correctIndex: 0,
      difficulty: 6,
      subject: 'Surgical Safety',
    },
  ],
};

// Progressively harder academic question bank across Tiers 1..7
export const ACADEMIC_QUESTION_BANK: QuizQuestion[] = [
  // TIER 1: Primary School (Difficulty 1)
  {
    id: 'ac_1_1',
    prompt: 'What is 8 × 7?',
    options: ['54', '56', '64', '49'],
    correctIndex: 1,
    difficulty: 1,
    subject: 'Arithmetic',
  },
  {
    id: 'ac_1_2',
    prompt: 'Which planet is closest to the Sun?',
    options: ['Venus', 'Mars', 'Mercury', 'Earth'],
    correctIndex: 2,
    difficulty: 1,
    subject: 'Science',
  },
  {
    id: 'ac_1_3',
    prompt: 'How many minutes are in 2 and a half hours?',
    options: ['120', '140', '150', '180'],
    correctIndex: 2,
    difficulty: 1,
    subject: 'Math',
  },
  {
    id: 'ac_1_4',
    prompt: 'Plants absorb which gas from the air to make food during photosynthesis?',
    options: ['Carbon Dioxide', 'Nitrogen', 'Helium', 'Argon'],
    correctIndex: 0,
    difficulty: 1,
    subject: 'Nature',
  },
  {
    id: 'ac_1_5',
    prompt: 'Which continent is home to the Sahara Desert?',
    options: ['Asia', 'Africa', 'Australia', 'South America'],
    correctIndex: 1,
    difficulty: 1,
    subject: 'Geography',
  },
  {
    id: 'ac_1_6',
    prompt: 'What is the perimeter of a square whose sides are each 9 cm long?',
    options: ['18 cm', '27 cm', '36 cm', '81 cm'],
    correctIndex: 2,
    difficulty: 1,
    subject: 'Geometry',
  },
  {
    id: 'ac_1_7',
    prompt: 'In grammar, which word in "The bright stars shine" is an adjective?',
    options: ['The', 'bright', 'stars', 'shine'],
    correctIndex: 1,
    difficulty: 1,
    subject: 'English',
  },

  // TIER 2: Secondary School (Difficulty 2)
  {
    id: 'ac_2_1',
    prompt: 'Solve for x: 4x + 9 = 33',
    options: ['5', '6', '7', '8'],
    correctIndex: 1,
    difficulty: 2,
    subject: 'Pre-Algebra',
  },
  {
    id: 'ac_2_2',
    prompt: 'Which organelle is known as the powerhouse of a eukaryotic cell because it generates ATP?',
    options: ['Ribosome', 'Nucleus', 'Mitochondrion', 'Golgi apparatus'],
    correctIndex: 2,
    difficulty: 2,
    subject: 'Biology',
  },
  {
    id: 'ac_2_3',
    prompt: 'If a jacket costs $80 and is discounted by 25%, what is the sale price?',
    options: ['$55', '$60', '$65', '$70'],
    correctIndex: 1,
    difficulty: 2,
    subject: 'Percentages',
  },
  {
    id: 'ac_2_4',
    prompt: 'What is the chemical symbol for Gold on the periodic table?',
    options: ['Gd', 'Ag', 'Au', 'Go'],
    correctIndex: 2,
    difficulty: 2,
    subject: 'Chemistry',
  },
  {
    id: 'ac_2_5',
    prompt: 'In which year did the Magna Carta get sealed in England?',
    options: ['1066', '1215', '1492', '1776'],
    correctIndex: 1,
    difficulty: 2,
    subject: 'History',
  },
  {
    id: 'ac_2_6',
    prompt: 'Two angles in a triangle measure 48° and 67°. What is the third angle?',
    options: ['55°', '65°', '75°', '85°'],
    correctIndex: 1,
    difficulty: 2,
    subject: 'Geometry',
  },
  {
    id: 'ac_2_7',
    prompt: 'Which literary device gives human qualities to non-human objects?',
    options: ['Personification', 'Alliteration', 'Onomatopoeia', 'Hyperbole'],
    correctIndex: 0,
    difficulty: 2,
    subject: 'Literature',
  },

  // TIER 3: High School (Difficulty 3)
  {
    id: 'ac_3_1',
    prompt: 'What are the roots of the quadratic equation x² - 7x + 12 = 0?',
    options: ['x = 2 and x = 6', 'x = 3 and x = 4', 'x = -3 and x = -4', 'x = 1 and x = 12'],
    correctIndex: 1,
    difficulty: 3,
    subject: 'Algebra II',
  },
  {
    id: 'ac_3_2',
    prompt: 'According to Newton’s Second Law of Motion, force equals:',
    options: ['Mass × Acceleration (F = ma)', 'Mass / Velocity', 'Velocity × Time', 'Work × Distance'],
    correctIndex: 0,
    difficulty: 3,
    subject: 'Physics',
  },
  {
    id: 'ac_3_3',
    prompt: 'In a neutral solution at 25°C, what is the pH value?',
    options: ['0', '5', '7', '14'],
    correctIndex: 2,
    difficulty: 3,
    subject: 'Chemistry',
  },
  {
    id: 'ac_3_4',
    prompt: 'In a right triangle with legs 5 and 12, what is the length of the hypotenuse?',
    options: ['13', '15', '17', '14'],
    correctIndex: 0,
    difficulty: 3,
    subject: 'Trigonometry',
  },
  {
    id: 'ac_3_5',
    prompt: 'During DNA replication, which nitrogenous base always pairs with Cytosine (C)?',
    options: ['Adenine (A)', 'Thymine (T)', 'Guanine (G)', 'Uracil (U)'],
    correctIndex: 2,
    difficulty: 3,
    subject: 'Biology',
  },
  {
    id: 'ac_3_6',
    prompt: 'In economics, what happens to equilibrium price when demand rises sharply while supply remains fixed?',
    options: ['Equilibrium price decreases', 'Equilibrium price increases', 'Supply becomes infinite', 'Price drops to zero'],
    correctIndex: 1,
    difficulty: 3,
    subject: 'Economics',
  },
  {
    id: 'ac_3_7',
    prompt: 'What is the derivative of f(x) = 3x² with respect to x?',
    options: ['3x', '6x', 'x³', '6'],
    correctIndex: 1,
    difficulty: 3,
    subject: 'Pre-Calculus',
  },

  // TIER 4: Vocational / Associate (Difficulty 4)
  {
    id: 'ac_4_1',
    prompt: 'In accounting, the fundamental balance sheet equation states that Assets equal:',
    options: [
      'Liabilities + Shareholders’ Equity',
      'Revenue - Taxes',
      'Cash + Inventory',
      'Expenses + Dividends',
    ],
    correctIndex: 0,
    difficulty: 4,
    subject: 'Accounting',
  },
  {
    id: 'ac_4_2',
    prompt: 'Using Ohm’s Law (V = I × R), if a 24V circuit has a resistance of 6 ohms, what is the current?',
    options: ['4 Amps', '18 Amps', '30 Amps', '144 Amps'],
    correctIndex: 0,
    difficulty: 4,
    subject: 'Electrical Tech',
  },
  {
    id: 'ac_4_3',
    prompt: 'In relational databases, which SQL clause filters grouped rows AFTER aggregation (e.g., COUNT > 5)?',
    options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
    correctIndex: 1,
    difficulty: 4,
    subject: 'Information Systems',
  },
  {
    id: 'ac_4_4',
    prompt: 'What is the median of the dataset [14, 9, 22, 18, 11]?',
    options: ['11', '14', '14.8', '18'],
    correctIndex: 1,
    difficulty: 4,
    subject: 'Applied Statistics',
  },
  {
    id: 'ac_4_5',
    prompt: 'In networking, which protocol translates human-readable domain names into IP addresses?',
    options: ['DNS', 'FTP', 'SMTP', 'ARP'],
    correctIndex: 0,
    difficulty: 4,
    subject: 'Networking',
  },
  {
    id: 'ac_4_6',
    prompt: 'Which financial statement summarizes cash inflows and outflows from operating, investing, and financing activities?',
    options: ['Statement of Cash Flows', 'Trial Balance', 'Statement of Retained Earnings', 'Depreciation Schedule'],
    correctIndex: 0,
    difficulty: 4,
    subject: 'Bookkeeping',
  },
  {
    id: 'ac_4_7',
    prompt: 'In HTTP REST APIs, which status code indicates a resource was successfully created?',
    options: ['201 Created', '304 Not Modified', '403 Forbidden', '502 Bad Gateway'],
    correctIndex: 0,
    difficulty: 4,
    subject: 'Software Systems',
  },

  // TIER 5: Bachelor Degree (Difficulty 5)
  {
    id: 'ac_5_1',
    prompt: 'What is the worst-case time complexity of Merge Sort on an array of n elements?',
    options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
    correctIndex: 1,
    difficulty: 5,
    subject: 'Computer Science',
  },
  {
    id: 'ac_5_2',
    prompt: 'Evaluate the definite integral ∫₀² (3x²) dx:',
    options: ['4', '6', '8', '12'],
    correctIndex: 2,
    difficulty: 5,
    subject: 'Calculus II',
  },
  {
    id: 'ac_5_3',
    prompt: 'In corporate finance, a project with a positive Net Present Value (NPV > 0) means:',
    options: [
      'Its projected cash flows exceed the cost of capital in present-value terms',
      'It is guaranteed to have zero risk',
      'Its IRR is below the discount rate',
      'It has negative operating margin',
    ],
    correctIndex: 0,
    difficulty: 5,
    subject: 'Corporate Finance',
  },
  {
    id: 'ac_5_4',
    prompt: 'In organic chemistry, an SN2 nucleophilic substitution reaction proceeds with:',
    options: [
      'A single concerted step and inversion of stereochemical configuration',
      'Carbocation rearrangement in two steps',
      'Zero dependence on nucleophile strength',
      'Retention of configuration only',
    ],
    correctIndex: 0,
    difficulty: 5,
    subject: 'Organic Chemistry',
  },
  {
    id: 'ac_5_5',
    prompt: 'Under macroeconomics IS-LM analysis, expansionary monetary policy shifts the LM curve to the right, causing:',
    options: [
      'Lower interest rates and higher equilibrium output',
      'Higher interest rates and lower investment',
      'Zero change in money supply',
      'Immediate hyperdeflation',
    ],
    correctIndex: 0,
    difficulty: 5,
    subject: 'Macroeconomics',
  },
  {
    id: 'ac_5_6',
    prompt: 'In linear algebra, an n×n matrix A is invertible if and only if its determinant is:',
    options: ['Equal to 0', 'Non-zero (det(A) ≠ 0)', 'Greater than n', 'Negative'],
    correctIndex: 1,
    difficulty: 5,
    subject: 'Linear Algebra',
  },
  {
    id: 'ac_5_7',
    prompt: 'What does the Central Limit Theorem establish for sufficiently large independent sample means?',
    options: [
      'The sampling distribution of the mean approaches a normal distribution',
      'Variance doubles with sample size',
      'Outliers always dominate the mean',
      'Population skewness becomes zero',
    ],
    correctIndex: 0,
    difficulty: 5,
    subject: 'Probability Theory',
  },

  // TIER 6: Master Degree (Difficulty 6)
  {
    id: 'ac_6_1',
    prompt: 'In the CAPM (Capital Asset Pricing Model), an asset’s systematic market risk relative to the market portfolio is measured by:',
    options: ['Beta (β)', 'Alpha (α)', 'Sharpe Skew', 'Duration'],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Quantitative Finance',
  },
  {
    id: 'ac_6_2',
    prompt: 'According to the CAP theorem in distributed systems, during a network partition (P), a datastore must choose between:',
    options: [
      'Consistency (C) and Availability (A)',
      'Encryption and Compression',
      'Latency and Disk Size',
      'SQL and GraphQL',
    ],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Distributed Systems',
  },
  {
    id: 'ac_6_3',
    prompt: 'In econometrics, omitted variable bias occurs in OLS regression when an omitted factor:',
    options: [
      'Both affects the dependent variable and correlates with an included regressor',
      'Is completely uncorrelated with all regressors',
      'Has constant mean zero',
      'Is measured in percentages',
    ],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Econometrics',
  },
  {
    id: 'ac_6_4',
    prompt: 'In modern cryptography, RSA asymmetric encryption relies primarily on the computational hardness of:',
    options: [
      'Factoring the product of two very large prime numbers',
      'Sorting binary trees',
      'Computing SHA-1 collisions of 8-bit strings',
      'Multiplying 2×2 matrices',
    ],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Applied Cryptography',
  },
  {
    id: 'ac_6_5',
    prompt: 'In clinical trials, a Double-Blind Randomized Controlled Trial ensures that:',
    options: [
      'Neither the participants nor the administering clinicians know who receives treatment vs. placebo',
      'Two separate control groups are given the active drug',
      'Results are published before data collection',
      'Only the patient is unaware of group assignment',
    ],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Research Methodology',
  },
  {
    id: 'ac_6_6',
    prompt: 'Under Bayes’ Theorem, P(A|B) equals:',
    options: [
      '[P(B|A) · P(A)] / P(B)',
      'P(A) + P(B)',
      'P(A ∩ B) · P(B)',
      'P(B|A) / P(A)',
    ],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Bayesian Inference',
  },
  {
    id: 'ac_6_7',
    prompt: 'In corporate M&A valuation, Enterprise Value (EV) equals Equity Value plus Total Debt minus:',
    options: ['Cash and cash equivalents', 'Annual EBITDA', 'Accounts payable', 'Goodwill amortization'],
    correctIndex: 0,
    difficulty: 6,
    subject: 'Valuation',
  },

  // TIER 7: Doctorate (Difficulty 7)
  {
    id: 'ac_7_1',
    prompt: 'In stochastic calculus, Itô’s Lemma introduces a second-order Taylor term because Brownian motion has non-zero:',
    options: ['Quadratic variation (dt)', 'Mean drift only', 'Deterministic derivative', 'Zero variance'],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Stochastic Calculus',
  },
  {
    id: 'ac_7_2',
    prompt: 'In computational complexity theory, proving that an NP-Complete problem can be solved in polynomial time would establish:',
    options: ['P = NP', 'NP ⊂ BPP only', 'Halting Problem decidability', 'Space complexity O(1)'],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Complexity Theory',
  },
  {
    id: 'ac_7_3',
    prompt: 'Under the Black-Scholes PDE, risk-neutral option pricing eliminates individual risk preferences because of:',
    options: [
      'Continuous dynamic delta-hedging creating a riskless replicating portfolio',
      'Fixed 0% risk-free interest rates',
      'Zero underlying volatility',
      'Infinite transaction fees',
    ],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Financial Engineering',
  },
  {
    id: 'ac_7_4',
    prompt: 'In CRISPR-Cas9 gene editing, the Cas9 endonuclease creates a double-stranded break targeted to a specific genomic locus by:',
    options: [
      'A programmable guide RNA (gRNA) adjacent to a PAM sequence',
      'Random thermal cleavage',
      'Ribosomal tRNA elongation',
      'Lipid bilayer osmosis',
    ],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Molecular Genetics',
  },
  {
    id: 'ac_7_5',
    prompt: 'In convex optimization, the Karush-Kuhn-Tucker (KKT) conditions generalize Lagrange multipliers to handle:',
    options: [
      'Inequality constraints alongside equality constraints',
      'Unconstrained linear functions only',
      'Purely discrete integer lattices',
      'Non-differentiable random noise',
    ],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Optimization',
  },
  {
    id: 'ac_7_6',
    prompt: 'In constitutional jurisprudence, the Chevron deference doctrine historically addressed judicial deference to:',
    options: [
      'Administrative agencies interpreting ambiguous statutory provisions they administer',
      'Municipal parking ordinances',
      'Private arbitration clauses',
      'Foreign treaty translations only',
    ],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Jurisprudence',
  },
  {
    id: 'ac_7_7',
    prompt: 'In statistical mechanics, the partition function Z(β) directly encodes a canonical ensemble’s:',
    options: [
      'Thermodynamic state variables such as free energy, entropy, and average energy',
      'Electromagnetic wavelength alone',
      'Planetary orbital eccentricity',
      'Solid-state crystal color only',
    ],
    correctIndex: 0,
    difficulty: 7,
    subject: 'Statistical Physics',
  },
];

export const EDUCATION_TIER_MAP: Record<Exclude<EducationLevel, 'None'>, number> = {
  'Primary School': 1,
  'Secondary School': 2,
  'High School': 3,
  'Vocational Certificate': 4,
  'Associate Degree': 4,
  'Bachelor Degree': 5,
  'Master Degree': 6,
  Doctorate: 7,
};

const TIER_LABELS: Record<number, string> = {
  1: 'Level 1 · Primary Foundations',
  2: 'Level 2 · Secondary Curriculum',
  3: 'Level 3 · High School Honors',
  4: 'Level 4 · College / Technical',
  5: 'Level 5 · University Undergraduate',
  6: 'Level 6 · Postgraduate / Master’s',
  7: 'Level 7 · Doctoral Rigor',
};

function shuffleQuestionOptions(q: QuizQuestion): QuizQuestion {
  const indexed = q.options.map((opt, idx) => ({ opt, isCorrect: idx === q.correctIndex }));
  const mixed = shuffle(indexed);
  const nextCorrect = Math.max(0, mixed.findIndex((entry) => entry.isCorrect));
  return {
    ...q,
    options: mixed.map((entry) => entry.opt),
    correctIndex: nextCorrect,
  };
}

export function buildLicenseExam(licenseId: LicenseId, licenseName: string): ActiveQuizExam {
  const bank = LICENSE_QUESTION_BANKS[licenseId] ?? LICENSE_QUESTION_BANKS.drivers;
  const picked = shuffle(bank).slice(0, 10).map(shuffleQuestionOptions);
  return {
    id: `exam_${licenseId}_${Date.now()}`,
    kind: 'license',
    title: `${licenseName} Exam`,
    subtitle: 'Official licensing board examination. Answer at least 7 of 10 questions correctly to pass.',
    difficultyLabel: 'Licensing Board · 7/10 Required',
    passRequired: 7,
    totalQuestions: picked.length,
    questions: picked,
    licenseId,
  };
}

export function buildAnnualSchoolExam(
  tier: number,
  stageName: string,
  year: number,
  age: number
): ActiveQuizExam {
  const clampedTier = Math.max(1, Math.min(7, tier));
  // Questions escalate progressively across years: pull majority from current tier + upper challenge questions
  const primaryPool = ACADEMIC_QUESTION_BANK.filter((q) => q.difficulty === clampedTier);
  const adjacentLower = ACADEMIC_QUESTION_BANK.filter((q) => q.difficulty === Math.max(1, clampedTier - 1));
  const stretchUpper = ACADEMIC_QUESTION_BANK.filter((q) => q.difficulty === Math.min(7, clampedTier + 1));

  const picked: QuizQuestion[] = [
    ...shuffle(primaryPool).slice(0, 4),
    ...shuffle(stretchUpper.length > 0 && age >= 12 ? stretchUpper : adjacentLower).slice(0, 1),
  ];

  // Fill to 5 safely if needed
  const usedIds = new Set(picked.map((q) => q.id));
  for (const q of shuffle(ACADEMIC_QUESTION_BANK)) {
    if (picked.length >= 5) break;
    if (!usedIds.has(q.id) && Math.abs(q.difficulty - clampedTier) <= 1) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  return {
    id: `exam_annual_${year}_${Date.now()}`,
    kind: 'annual_school',
    title: `${stageName} Annual Exam (${year})`,
    subtitle: `Annual grade check at age ${age}. Get at least 3 of 5 right to pass this academic year!`,
    difficultyLabel: TIER_LABELS[clampedTier] || 'Academic',
    passRequired: 3,
    totalQuestions: 5,
    questions: shuffle(picked).slice(0, 5).map(shuffleQuestionOptions),
    academicTier: clampedTier,
  };
}

export function buildMajorMilestoneExam(
  level: Exclude<EducationLevel, 'None'>,
  localName: string,
  isResit = false
): ActiveQuizExam {
  const tier = EDUCATION_TIER_MAP[level] ?? 3;
  const targetPool = ACADEMIC_QUESTION_BANK.filter((q) => q.difficulty === tier);
  const supportPool = ACADEMIC_QUESTION_BANK.filter((q) => q.difficulty === Math.max(1, tier - 1));
  const challengePool = ACADEMIC_QUESTION_BANK.filter((q) => q.difficulty === Math.min(7, tier + 1));

  const combined = shuffle([
    ...shuffle(targetPool).slice(0, 5),
    ...shuffle(challengePool).slice(0, 2),
    ...shuffle(supportPool).slice(0, 2),
  ]);

  const unique: QuizQuestion[] = [];
  const seen = new Set<string>();
  for (const q of combined) {
    if (!seen.has(q.id)) {
      unique.push(q);
      seen.add(q.id);
    }
    if (unique.length >= 8) break;
  }
  if (unique.length < 8) {
    for (const q of shuffle(ACADEMIC_QUESTION_BANK)) {
      if (!seen.has(q.id)) {
        unique.push(q);
        seen.add(q.id);
      }
      if (unique.length >= 8) break;
    }
  }

  const isHigherEd = tier >= 4;
  return {
    id: `exam_major_${level}_${Date.now()}`,
    kind: 'major_milestone',
    title: `${localName} ${isHigherEd ? 'University Final Exam' : 'Major Grade Exam'}${isResit ? ' (Resit)' : ''}`,
    subtitle: isHigherEd
      ? `Comprehensive graduation defense for ${level}. Score at least 5 of 8 to graduate with your credential.`
      : `Major national transition exam for ${localName}. Score at least 5 of 8 to advance with honors.`,
    difficultyLabel: `Major Milestone · ${TIER_LABELS[tier]}`,
    passRequired: 5,
    totalQuestions: 8,
    questions: unique.slice(0, 8).map(shuffleQuestionOptions),
    educationLevelTarget: level,
    academicTier: tier,
    isResit,
  };
}
