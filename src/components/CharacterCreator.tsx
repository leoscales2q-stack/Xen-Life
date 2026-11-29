import React, { useRef, useState } from 'react';
import { COUNTRY_SYSTEMS, HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES } from '../data/worldData';
import { CreateCharacterInput, formatMoney } from '../engine/simulationEngine';
import { deleteSaveSlot, exportSaveSlotJson, importSaveSlotJson, SaveSlotSummary } from '../engine/storage';
import { CharacterAppearance, CountryId, FamilyWealth, Gender } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import { FullscreenButton } from './FullscreenButton';
import { PWAInstallButton } from './PWAControls';
import {
  ArrowRight,
  Baby,
  Briefcase,
  Download,
  Eye,
  FolderOpen,
  Globe2,
  GraduationCap,
  Play,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';

interface Props {
  saveSlots: SaveSlotSummary[];
  onStartNew: (input: CreateCharacterInput) => void;
  onLoadSlot: (slotId: string) => void;
  onRefreshSlots: () => void;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const TRAIT_OPTIONS: { id: string; bonus: string }[] = [
  { id: 'Analytical', bonus: '+14 IQ · +10 Finance · 85% Grades' },
  { id: 'Ambitious', bonus: '+10 Management · Career drive' },
  { id: 'Charismatic', bonus: '+9 Communication · Social edge' },
  { id: 'Tech-Savvy', bonus: '+10 Tech · Digital fluency' },
  { id: 'Athletic', bonus: '+10 Fitness · Conditioning' },
  { id: 'Creative', bonus: '+10 Creativity · Arts & media' },
];

const HAIR_STYLES: CharacterAppearance['hairStyle'][] = [
  'short',
  'fade',
  'curly',
  'long',
  'bob',
  'bun',
  'bald',
];

const FACIAL_HAIR_OPTIONS: { id: NonNullable<CharacterAppearance['facialHair']>; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'beard', label: 'Beard' },
  { id: 'goatee', label: 'Goatee' },
];

const LIP_TINT_OPTIONS: { id: NonNullable<CharacterAppearance['lipTint']>; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'rose', label: 'Rose' },
  { id: 'crimson', label: 'Crimson' },
  { id: 'plum', label: 'Plum' },
];

const ACCESSORY_OPTIONS: { id: NonNullable<CharacterAppearance['accessory']>; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'headband', label: 'Headband' },
];

const EYE_COLORS = ['#1E293B', '#2563EB', '#059669', '#78350F', '#475569'];

const MALE_FIRST_NAMES = ['Jordan', 'Liam', 'Marcus', 'Devon', 'Kai', 'Noah', 'Ethan', 'Julian', 'Mateo', 'Caleb'];
const FEMALE_FIRST_NAMES = ['Maya', 'Elena', 'Chloe', 'Nadia', 'Sofia', 'Aria', 'Clara', 'Zoe', 'Amara', 'Hannah'];

const LAST_NAME_POOL = [
  'Vance',
  'Mercer',
  'Sterling',
  'Brooks',
  'Chen',
  'Laurent',
  'Patel',
  'Lindqvist',
  'Sato',
  'Silva',
];

function getStartingCashPreview(wealth: FamilyWealth, age: 0 | 14 | 18): number {
  const map: Record<FamilyWealth, number> = {
    Struggling: age === 18 ? 420 : age === 14 ? 95 : 0,
    'Working Class': age === 18 ? 1450 : age === 14 ? 260 : 50,
    'Middle Class': age === 18 ? 4200 : age === 14 ? 650 : 250,
    Affluent: age === 18 ? 18500 : age === 14 ? 2400 : 1200,
  };
  return map[wealth];
}

export const CharacterCreator: React.FC<Props> = ({
  saveSlots,
  onStartNew,
  onLoadSlot,
  onRefreshSlots,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [mobileSection, setMobileSection] = useState<'create' | 'saves'>('create');
  const [gender, setGender] = useState<Gender>('Male');
  const [firstName, setFirstName] = useState('Jordan');
  const [lastName, setLastName] = useState('Vance');
  const [birthMonth, setBirthMonth] = useState(3);
  const [birthDay, setBirthDay] = useState(15);
  const [startingAge, setStartingAge] = useState<0 | 14 | 18>(18);
  const [familyWealth, setFamilyWealth] = useState<FamilyWealth>('Working Class');
  const [country, setCountry] = useState<CountryId>('uk');
  const [traits, setTraits] = useState<string[]>(['Ambitious', 'Tech-Savvy']);
  const [appearance, setAppearance] = useState<CharacterAppearance>({
    skinTone: SKIN_TONES[2],
    hairStyle: 'short',
    hairColor: HAIR_COLORS[0],
    eyeColor: EYE_COLORS[0],
    glasses: false,
    outfitColor: OUTFIT_COLORS[0],
    facialHair: 'none',
    eyelashes: false,
    lipTint: 'natural',
    accessory: 'none',
  });

  const countrySys = COUNTRY_SYSTEMS[country] || COUNTRY_SYSTEMS.uk;
  const startingCash = getStartingCashPreview(familyWealth, startingAge);
  const startingIq = traits.includes('Analytical') ? 76 : 62;
  const startingGrades = traits.includes('Analytical') ? 85 : 76;

  const handleSelectGender = (nextGender: Gender) => {
    setGender(nextGender);
    if (nextGender === 'Female') {
      if (MALE_FIRST_NAMES.includes(firstName)) {
        setFirstName(FEMALE_FIRST_NAMES[Math.floor(Math.random() * FEMALE_FIRST_NAMES.length)]);
      }
      setAppearance((prev) => ({
        ...prev,
        hairStyle: prev.hairStyle === 'short' || prev.hairStyle === 'fade' ? 'long' : prev.hairStyle,
        facialHair: 'none',
        eyelashes: true,
        lipTint: prev.lipTint === 'natural' ? 'rose' : prev.lipTint,
        accessory: prev.accessory === 'none' ? 'earrings' : prev.accessory,
      }));
    } else {
      if (FEMALE_FIRST_NAMES.includes(firstName)) {
        setFirstName(MALE_FIRST_NAMES[Math.floor(Math.random() * MALE_FIRST_NAMES.length)]);
      }
      setAppearance((prev) => ({
        ...prev,
        hairStyle: prev.hairStyle === 'long' || prev.hairStyle === 'bob' ? 'short' : prev.hairStyle,
        eyelashes: false,
        lipTint: 'natural',
        accessory: prev.accessory === 'earrings' ? 'none' : prev.accessory,
      }));
    }
  };

  const randomizeIdentity = (targetGender: Gender = gender) => {
    const pool = targetGender === 'Female' ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
    setFirstName(pool[Math.floor(Math.random() * pool.length)]);
    setLastName(LAST_NAME_POOL[Math.floor(Math.random() * LAST_NAME_POOL.length)]);
  };

  const randomizeAll = () => {
    const nextGender: Gender = Math.random() > 0.5 ? 'Female' : 'Male';
    setGender(nextGender);
    randomizeIdentity(nextGender);
    setBirthMonth(Math.floor(Math.random() * 12) + 1);
    setBirthDay(Math.floor(Math.random() * 28) + 1);
    const countries = Object.keys(COUNTRY_SYSTEMS) as CountryId[];
    setCountry(countries[Math.floor(Math.random() * countries.length)]);
    const shuffledTraits = [...TRAIT_OPTIONS].sort(() => Math.random() - 0.5);
    setTraits([shuffledTraits[0].id, shuffledTraits[1].id]);
    const maleHair: CharacterAppearance['hairStyle'][] = ['short', 'fade', 'curly', 'bald'];
    const femaleHair: CharacterAppearance['hairStyle'][] = ['long', 'bob', 'bun', 'curly'];
    const hairPool = nextGender === 'Female' ? femaleHair : maleHair;
    setAppearance({
      skinTone: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
      hairStyle: hairPool[Math.floor(Math.random() * hairPool.length)],
      hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      eyeColor: EYE_COLORS[Math.floor(Math.random() * EYE_COLORS.length)],
      glasses: Math.random() > 0.65,
      outfitColor: OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)],
      facialHair:
        nextGender === 'Male' && Math.random() > 0.55
          ? (['stubble', 'beard', 'goatee'][Math.floor(Math.random() * 3)] as CharacterAppearance['facialHair'])
          : 'none',
      eyelashes: nextGender === 'Female' ? true : Math.random() > 0.85,
      lipTint:
        nextGender === 'Female' && Math.random() > 0.4
          ? (['rose', 'crimson', 'plum'][Math.floor(Math.random() * 3)] as CharacterAppearance['lipTint'])
          : 'natural',
      accessory:
        nextGender === 'Female' && Math.random() > 0.45
          ? (Math.random() > 0.5 ? 'earrings' : 'headband')
          : 'none',
    });
  };

  const toggleTrait = (t: string) => {
    if (traits.includes(t)) {
      if (traits.length > 1) setTraits(traits.filter((x) => x !== t));
    } else if (traits.length < 2) {
      setTraits([...traits, t]);
    } else {
      setTraits([traits[1], t]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew({
      firstName,
      lastName,
      gender,
      startingAge,
      familyWealth,
      country,
      appearance,
      traits,
      birthMonth,
      birthDay,
    });
  };

  const handleExportSlot = (slot: SaveSlotSummary) => {
    const json = exportSaveSlotJson(slot.slotId);
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slot.characterName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_save.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportFeedback(`Exported ${slot.characterName} backup JSON.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = importSaveSlotJson(text);
    if (!res.ok) {
      setImportFeedback(res.error || 'Import failed.');
      return;
    }
    onRefreshSlots();
    setImportFeedback('Backup imported cleanly! Click Play to resume.');
  };

  const renderSavedLivesList = () => {
    return (
      <div className="space-y-2">
        {importFeedback && (
          <div className="rounded-xl bg-slate-800 border border-emerald-500/40 px-3 py-2 text-[11px] text-emerald-300">
            {importFeedback}
          </div>
        )}
        {saveSlots.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4 text-xs text-slate-400">
            No saved lives yet. Customize your character or import a `.json` save backup.
          </div>
        ) : (
          <div className="space-y-2 max-h-72 lg:max-h-60 overflow-y-auto custom-scroll pr-1">
            {saveSlots.map((slot) => (
              <div
                key={slot.slotId}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/90 border border-slate-700/70 p-2.5 hover:border-emerald-500/60 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onLoadSlot(slot.slotId)}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                >
                  <div className="font-semibold text-xs text-white truncate">{slot.characterName}</div>
                  <div className="text-[11px] text-slate-400 font-mono-num">
                    Age {slot.age} · {slot.year} · {formatMoney(slot.netWorth)}
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadSlot(slot.slotId)}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </button>
                  <button
                    type="button"
                    title="Export JSON backup"
                    aria-label="Export save backup"
                    onClick={() => handleExportSlot(slot)}
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-700/80 hover:bg-sky-600 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete save"
                    onClick={() => {
                      deleteSaveSlot(slot.slotId);
                      onRefreshSlots();
                    }}
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-700/80 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-[100dvh] w-full text-slate-900 overflow-y-auto custom-scroll">
      <div className="max-w-6xl mx-auto p-3 sm:p-5 lg:p-7 space-y-4">
        {/* Top Studio Bar */}
        <header className="studio-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center font-display font-extrabold text-xs tracking-tight shrink-0">
                ML
              </div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
                Meridian Life
              </h1>
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Life, Banking, Markets &amp; Career Simulator
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <div className="flex items-center gap-2">
            {/* Mobile Switcher between Creator & Saved Lives */}
            <div className="flex lg:hidden bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setMobileSection('create')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  mobileSection === 'create'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                New Life
              </button>
              <button
                type="button"
                onClick={() => setMobileSection('saves')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  mobileSection === 'saves'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Saves ({saveSlots.length})
              </button>
            </div>

            <PWAInstallButton variant="light" />
            <FullscreenButton variant="light" />

            <button
              type="button"
              onClick={randomizeAll}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Randomize All</span>
            </button>
          </div>
        </header>

        {/* Mobile Saved Lives View */}
        {mobileSection === 'saves' && (
          <section className="lg:hidden bg-slate-900 text-white rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold">Saved Lives ({saveSlots.length})</h2>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import .json</span>
              </button>
            </div>
            {renderSavedLivesList()}
          </section>
        )}

        {/* Main 2-Column Creation Grid */}
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 gap-4 items-start ${
            mobileSection === 'saves' ? 'hidden lg:grid' : 'grid'
          }`}
        >
          {/* Left Column: Live Citizen Passport Preview & Desktop Save Slots */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
            {/* Live Passport Card */}
            <div className="bg-slate-950 text-white rounded-2xl border border-slate-800/90 shadow-lg p-5 space-y-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Citizen Passport</span>
                <span className="text-emerald-400 font-mono-num">{countrySys.shortCode}</span>
              </div>

              <div className="flex items-center gap-4">
                <CharacterAvatar
                  appearance={appearance}
                  age={startingAge}
                  gender={gender}
                  happiness={84}
                  size={84}
                  className="ring-2 ring-emerald-500/30 shadow-md"
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-emerald-400 font-mono-num">
                    {MONTHS[birthMonth - 1].slice(0, 3)} {birthDay} · {countrySys.name}
                  </div>
                  <h2 className="font-display text-xl font-extrabold text-white truncate mt-0.5">
                    {firstName.trim() || 'Alex'} {lastName.trim() || 'Mercer'}
                  </h2>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Age {startingAge} · {gender} · {familyWealth}
                  </div>
                </div>
              </div>

              {/* Starting Projections (Tabular Numerals, Unboxed Metadata) */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/90 text-center">
                <div>
                  <div className="text-[11px] text-slate-400">Starting Cash</div>
                  <div className="text-sm font-bold text-emerald-400 font-mono-num mt-0.5">
                    {formatMoney(startingCash)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Income Tax</div>
                  <div className="text-sm font-bold text-white font-mono-num mt-0.5">
                    {Math.round(countrySys.incomeTaxRate * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Start Smarts</div>
                  <div className="text-sm font-bold text-sky-400 font-mono-num mt-0.5">
                    {startingIq}%
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/90 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Traits</span>
                  <span className="font-semibold text-white">{traits.join(' · ')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Starting Grades</span>
                  <span className="font-mono-num font-semibold text-white">{startingGrades}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">VAT / Cap Gains</span>
                  <span className="font-mono-num font-semibold text-white">
                    {Math.round(countrySys.salesTaxRate * 1000) / 10}% / {Math.round(countrySys.capitalGainsTaxRate * 1000) / 10}%
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop Saved Lives Panel */}
            <div className="hidden lg:block bg-slate-950 text-white rounded-2xl border border-slate-800/90 shadow-lg p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold">Saved Lives</h3>
                  <span className="text-xs text-slate-400 font-mono-num">({saveSlots.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import .json</span>
                </button>
              </div>
              {renderSavedLivesList()}
            </div>
          </aside>

          {/* Right Column: Creation Controls */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-4">
            {/* 1. Identity, Birthday & Starting Stage */}
            <section className="studio-card rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">01. Identity &amp; Birth Details</h2>
                  <p className="text-xs text-slate-500">Choose your full name, birthday, and starting life stage.</p>
                </div>
                <button
                  type="button"
                  onClick={() => randomizeIdentity()}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random Name</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sex / Gender</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Male', 'Female'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleSelectGender(g)}
                      className={`h-11 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                        gender === g
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                  <input
                    type="text"
                    placeholder="First Name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    maxLength={18}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-medium outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Surname</label>
                  <input
                    type="text"
                    placeholder="Surname"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    maxLength={18}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-medium outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Birth Month</label>
                  <select
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
                  >
                    {MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Birth Day</label>
                  <select
                    value={birthDay}
                    onChange={(e) => setBirthDay(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold font-mono-num text-slate-900"
                  >
                    {Array.from({ length: 30 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Starting Life Stage</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { age: 0 as const, label: 'Baby (0)', icon: <Baby className="w-3.5 h-3.5" /> },
                      { age: 14 as const, label: 'Teen (14)', icon: <GraduationCap className="w-3.5 h-3.5" /> },
                      { age: 18 as const, label: 'Adult (18)', icon: <Briefcase className="w-3.5 h-3.5" /> },
                    ].map((opt) => (
                      <button
                        key={opt.age}
                        type="button"
                        onClick={() => setStartingAge(opt.age)}
                        className={`h-11 px-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                          startingAge === opt.age
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Appearance Studio */}
            <section className="studio-card rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">02. Appearance Studio</h2>
                  <p className="text-xs text-slate-500">Customize complexion, hairstyle, eye color, eyewear, and attire.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAppearance((a) => ({ ...a, glasses: !a.glasses }))}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    appearance.glasses
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{appearance.glasses ? 'Glasses: On' : 'Glasses: Off'}</span>
                </button>
              </div>

              {/* Hair Style Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Hairstyle</label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs}
                      type="button"
                      onClick={() => setAppearance((a) => ({ ...a, hairStyle: hs }))}
                      className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border capitalize cursor-pointer transition-colors ${
                        appearance.hairStyle === hs
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {hs}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Swatches */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Skin Tone</label>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        aria-label={`Skin tone ${tone}`}
                        onClick={() => setAppearance((a) => ({ ...a, skinTone: tone }))}
                        style={{ backgroundColor: tone }}
                        className={`w-9 h-9 rounded-xl border cursor-pointer transition-transform ${
                          appearance.skinTone === tone
                            ? 'ring-2 ring-slate-900 ring-offset-2 border-white scale-105'
                            : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Hair Color</label>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`Hair color ${col}`}
                        onClick={() => setAppearance((a) => ({ ...a, hairColor: col }))}
                        style={{ backgroundColor: col }}
                        className={`w-9 h-9 rounded-xl border cursor-pointer transition-transform ${
                          appearance.hairColor === col
                            ? 'ring-2 ring-slate-900 ring-offset-2 border-white scale-105'
                            : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Eye Color</label>
                  <div className="flex flex-wrap gap-2">
                    {EYE_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`Eye color ${col}`}
                        onClick={() => setAppearance((a) => ({ ...a, eyeColor: col }))}
                        style={{ backgroundColor: col }}
                        className={`w-9 h-9 rounded-xl border cursor-pointer transition-transform ${
                          appearance.eyeColor === col
                            ? 'ring-2 ring-slate-900 ring-offset-2 border-white scale-105'
                            : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Outfit Color</label>
                  <div className="flex flex-wrap gap-2">
                    {OUTFIT_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`Outfit color ${col}`}
                        onClick={() => setAppearance((a) => ({ ...a, outfitColor: col }))}
                        style={{ backgroundColor: col }}
                        className={`w-9 h-9 rounded-xl border cursor-pointer transition-transform ${
                          appearance.outfitColor === col
                            ? 'ring-2 ring-slate-900 ring-offset-2 border-white scale-105'
                            : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Extended Facial & Style Features */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Facial Hair {startingAge < 16 ? '(Shown Age 16+)' : ''}
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {FACIAL_HAIR_OPTIONS.map((fh) => (
                      <button
                        key={fh.id}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, facialHair: fh.id }))}
                        className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (appearance.facialHair ?? 'none') === fh.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {fh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Lip Tint</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIP_TINT_OPTIONS.map((lt) => (
                      <button
                        key={lt.id}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, lipTint: lt.id }))}
                        className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (appearance.lipTint ?? 'natural') === lt.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {lt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Accessories</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ACCESSORY_OPTIONS.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, accessory: acc.id }))}
                        className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (appearance.accessory ?? 'none') === acc.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Eyelashes</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { val: false, label: 'Standard' },
                      { val: true, label: 'Defined Lashes' },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, eyelashes: opt.val }))}
                        className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          Boolean(appearance.eyelashes) === opt.val
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Country, Tax System & Family Background */}
            <section className="studio-card rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="pb-2 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900">03. Country, Taxes &amp; Family Background</h2>
                <p className="text-xs text-slate-500">
                  Every country enforces real-life income, VAT/sales, capital gains, and business tax rates.
                </p>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Globe2 className="w-3.5 h-3.5 text-sky-600" />
                  <span>Country of Birth &amp; Residency</span>
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value as CountryId)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-900"
                >
                  {Object.values(COUNTRY_SYSTEMS).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortCode}) — {Math.round(c.incomeTaxRate * 100)}% Income ·{' '}
                      {Math.round(c.salesTaxRate * 1000) / 10}% VAT
                    </option>
                  ))}
                </select>

                {/* Country Economic & Schooling Breakdown */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="bg-white rounded-xl border border-slate-200/70 py-2 px-2">
                      <div className="text-[11px] text-slate-500">Income Tax</div>
                      <div className="text-xs font-bold text-slate-900 font-mono-num">
                        {Math.round(countrySys.incomeTaxRate * 100)}%
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200/70 py-2 px-2">
                      <div className="text-[11px] text-slate-500">Sales / VAT</div>
                      <div className="text-xs font-bold text-slate-900 font-mono-num">
                        {Math.round(countrySys.salesTaxRate * 1000) / 10}%
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200/70 py-2 px-2">
                      <div className="text-[11px] text-slate-500">Cap Gains</div>
                      <div className="text-xs font-bold text-slate-900 font-mono-num">
                        {Math.round(countrySys.capitalGainsTaxRate * 1000) / 10}%
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200/70 py-2 px-2">
                      <div className="text-[11px] text-slate-500">Corporate</div>
                      <div className="text-xs font-bold text-slate-900 font-mono-num">
                        {Math.round(countrySys.corporateTaxRate * 1000) / 10}%
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">{countrySys.summary}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Family Wealth Tier</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Struggling', 'Working Class', 'Middle Class', 'Affluent'] as FamilyWealth[]).map((fw) => {
                    const cash = getStartingCashPreview(fw, startingAge);
                    const active = familyWealth === fw;
                    return (
                      <button
                        key={fw}
                        type="button"
                        onClick={() => setFamilyWealth(fw)}
                        className={`min-h-[56px] p-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{fw}</div>
                        <div
                          className={`text-[11px] font-mono-num mt-0.5 ${
                            active ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                        >
                          Start {formatMoney(cash)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 4. Core Personality Traits */}
            <section className="studio-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">04. Core Traits (Pick 2)</h2>
                  <p className="text-xs text-slate-500">Shapes your starting stats, grades, and career aptitudes.</p>
                </div>
                <span className="text-xs font-mono-num font-bold text-slate-700">
                  {traits.length}/2 selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {TRAIT_OPTIONS.map((t) => {
                  const active = traits.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTrait(t.id)}
                      className={`min-h-[56px] p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold">{t.id}</span>
                        {active && <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 leading-snug ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {t.bonus}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Launch Footer */}
            <div className="studio-card rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {firstName.trim() || 'Alex'} {lastName.trim() || 'Mercer'} · {gender} · {countrySys.name}
                </div>
                <div className="text-[11px] text-slate-500 font-mono-num">
                  Age {startingAge} · {familyWealth} ({formatMoney(startingCash)}) · {traits.join(' + ')}
                </div>
              </div>

              <button
                type="submit"
                className="min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Start New Life</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
