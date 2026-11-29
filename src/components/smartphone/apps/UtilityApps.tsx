import React, { useState } from 'react';
import { COUNTRY_SYSTEMS, SMARTPHONES, WALLPAPERS } from '../../../data/worldData';
import {
  applyForJob,
  buySmartphone,
  chargePaymentSource,
  formatMoney,
  getAvailableJobs,
  getNetWorth,
  getTotalBankBalances,
  getTotalDebt,
  hasPhoneInternetAccess,
  tradeMarketAsset,
} from '../../../engine/simulationEngine';
import { CountryId, PhoneNoteItem } from '../../../types/game';
import { PhoneAppProps } from '../phoneTypes';
import {
  BatteryCharging,
  Bookmark,
  BookOpen,
  Briefcase,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Footprints,
  Globe,
  Landmark,
  Moon,
  Pin,
  Plus,
  Search,
  Smartphone,
  Square,
  Sun,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wrench,
} from 'lucide-react';

const WIKI_ARTICLES = [
  {
    id: 'credit',
    title: 'Credit Score & Loans (300–850)',
    summary: 'How utilization, monthly payments, and mortgage approvals work.',
    body: 'Pay bills and loan minimums on time every month to climb past 740+. Keep credit card balances under 25% of your limit. Scores above 760 unlock prime mortgage APRs and luxury auto leases.',
  },
  {
    id: 'licensing',
    title: 'Licensing & Bar / Medical / Flight Exams',
    summary: 'Preparation threshold and exam pass mechanics.',
    body: 'Special careers like Law, Medicine, and Aviation require passing live licensing tests. Study in Career or University before attempting the exam to raise your Smarts and exam confidence.',
  },
  {
    id: 'law_cases',
    title: 'Courtroom Cases & Objections',
    summary: 'Winning trials with evidence, objections, and witness pressure.',
    body: 'In the Law Special Career, read the witness statement carefully against the case dossier before choosing an Objection (Hearsay, Speculation, Leading, Relevance). Catching contradictions boosts jury persuasion.',
  },
  {
    id: 'business_vc',
    title: 'Corporate Mogul & VC Rounds',
    summary: 'Scaling from Seed to Public Titan without losing board confidence.',
    body: 'Pitch VC rounds early to fund R&D and acquisitions. Deliver strong Quarterly Earnings, manage debt via Stock Buybacks or Special Dividends, and use Crisis PR or Lobbying when regulatory heat spikes.',
  },
  {
    id: 'options_shorts',
    title: 'Options, Shorts & Staking Risk',
    summary: 'Collateral, expiration decay, and margin-call liquidation.',
    body: 'Calls profit above strike and Puts profit below strike; out-of-the-money options expire worthless at maturity. Shorting posts 125% cash collateral and auto-liquidates on margin calls if losses exceed collateral. Crypto Staking compounds APY monthly.',
  },
];

function evaluateSafeArithmetic(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/().]+$/.test(cleaned)) return null;
  let pos = 0;

  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
      const op = cleaned[pos++];
      const rhs = parseFactor();
      if (op === '/' && rhs === 0) throw new Error('div0');
      val = op === '*' ? val * rhs : val / rhs;
    }
    return val;
  };

  const parseFactor = (): number => {
    if (cleaned[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (cleaned[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (cleaned[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (cleaned[pos] === ')') pos++;
      return val;
    }
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) {
      pos++;
    }
    if (start === pos) throw new Error('syntax');
    const num = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('nan');
    return num;
  };

  try {
    const result = parseExpr();
    if (pos !== cleaned.length || !Number.isFinite(result)) return null;
    return Math.round(result * 100000) / 100000;
  } catch {
    return null;
  }
}

export const BrowserPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const [tab, setTab] = useState<'jobs' | 'markets' | 'countries' | 'wiki'>('jobs');
  const [wikiQuery, setWikiQuery] = useState('');
  const [openArticleId, setOpenArticleId] = useState<string | null>('credit');
  const [savedJobsOnly, setSavedJobsOnly] = useState(false);

  const jobs = getAvailableJobs(state);
  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const bookmarks = state.phone.bookmarks ?? [];

  const toggleBookmark = (key: string, label: string) => {
    const exists = bookmarks.includes(key);
    const next = exists ? bookmarks.filter((b) => b !== key) : [key, ...bookmarks];
    onUpdate({ ...state, phone: { ...state.phone, bookmarks: next } });
    onToast(exists ? `Removed ${label} bookmark` : `Bookmarked ${label}`);
  };

  const visibleJobs = savedJobsOnly
    ? jobs.filter((j) => bookmarks.includes(`job:${j.id}`))
    : jobs;

  const sortedAssets = [...state.marketAssets].sort(
    (a, b) =>
      Math.abs((b.price - b.previousPrice) / Math.max(0.01, b.previousPrice)) -
      Math.abs((a.price - a.previousPrice) / Math.max(0.01, a.previousPrice))
  );

  const filteredWiki = WIKI_ARTICLES.filter((art) => {
    const q = wikiQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      art.title.toLowerCase().includes(q) ||
      art.summary.toLowerCase().includes(q) ||
      art.body.toLowerCase().includes(q)
    );
  });

  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  const urlPath =
    tab === 'jobs'
      ? 'careers'
      : tab === 'markets'
      ? 'market-pulse'
      : tab === 'countries'
      ? 'tax-guide'
      : 'wiki';

  return (
    <div className="space-y-3 text-xs">
      <div className={`rounded-xl border px-3 py-2 flex items-center gap-2 opacity-85 font-mono-num text-[11px] ${cardSurface}`}>
        <Globe className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
        <span className="truncate flex-1">https://meridian.web/{urlPath}</span>
      </div>

      <div className="grid grid-cols-4 gap-1 bg-slate-500/15 p-1 rounded-xl">
        {(
          [
            { id: 'jobs', label: 'Jobs' },
            { id: 'markets', label: 'Markets' },
            { id: 'countries', label: 'Taxes' },
            { id: 'wiki', label: 'Wiki' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-8 rounded-lg font-semibold cursor-pointer ${
              tab === t.id ? 'bg-cyan-600 text-white' : ''
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'jobs' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] opacity-70">{visibleJobs.length} listings</span>
            <button
              type="button"
              onClick={() => setSavedJobsOnly((s) => !s)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                savedJobsOnly ? 'bg-amber-500 text-slate-950' : 'bg-slate-500/15'
              }`}
            >
              {savedJobsOnly ? 'Showing Saved' : 'Saved Only'}
            </button>
          </div>
          {visibleJobs.length === 0 ? (
            <div className={`rounded-xl border p-4 text-center opacity-70 ${cardSurface}`}>
              No matching job postings found.
            </div>
          ) : (
            visibleJobs.slice(0, 8).map((j) => {
              const saved = bookmarks.includes(`job:${j.id}`);
              return (
                <div key={j.id} className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${cardSurface}`}>
                  <div className="min-w-0">
                    <div className="font-bold truncate flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span className="truncate">{j.title}</span>
                    </div>
                    <div className="opacity-65 text-[11px] font-mono-num truncate">
                      {j.company} · {formatMoney(j.annualSalary)}/yr
                    </div>
                    <div className="opacity-55 text-[10px]">Req: {j.requiredEducation}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label="Bookmark job"
                      onClick={() => toggleBookmark(`job:${j.id}`, j.title)}
                      className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        saved ? 'border-amber-500 text-amber-500 bg-amber-500/10' : 'border-slate-500/20 opacity-65'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = applyForJob(state, j);
                        if (!res.ok) return onToast(res.error || 'Application rejected', true);
                        onUpdate(res.state);
                        onToast(`Hired as ${j.title}!`);
                      }}
                      className="h-8 px-3 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'markets' && (
        <div className="space-y-2">
          <div className={`rounded-xl border p-2.5 flex items-center justify-between ${cardSurface}`}>
            <span className="font-bold">Live Market Movers</span>
            <span className="text-[11px] font-mono-num opacity-70">{state.economy.cycle}</span>
          </div>
          {sortedAssets.slice(0, 8).map((asset) => {
            const pct = ((asset.price - asset.previousPrice) / Math.max(0.01, asset.previousPrice)) * 100;
            const up = pct >= 0;
            return (
              <div key={asset.id} className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${cardSurface}`}>
                <div className="min-w-0">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>{asset.ticker}</span>
                    <span className="text-[10px] opacity-60 font-normal truncate">{asset.name}</span>
                  </div>
                  <div className="font-mono-num tabular-nums text-[11px] flex items-center gap-1.5 mt-0.5">
                    <span>{formatMoney(asset.price, 2)}</span>
                    <span className={`inline-flex items-center gap-0.5 font-semibold ${up ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {up ? '+' : ''}{pct.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!primaryAcc}
                  onClick={() => {
                    if (!primaryAcc) return;
                    const res = tradeMarketAsset(state, asset.id, 'buy', 1, primaryAcc.id);
                    if (!res.ok) return onToast(res.error || 'Trade failed', true);
                    onUpdate(res.state);
                    onToast(`Bought 1 ${asset.ticker} @ ${formatMoney(asset.price, 2)}`);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold font-mono-num shrink-0 cursor-pointer disabled:opacity-40"
                >
                  Buy 1
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'countries' &&
        (Object.keys(COUNTRY_SYSTEMS) as CountryId[]).map((cid) => {
          const c = COUNTRY_SYSTEMS[cid];
          const isCurrent = state.character.country === cid;
          return (
            <div key={cid} className={`rounded-xl border p-2.5 space-y-1 ${cardSurface}`}>
              <div className="flex justify-between font-bold">
                <span>
                  {c.name} {isCurrent ? '· Current' : ''}
                </span>
                <span className="font-mono-num text-cyan-500">{c.shortCode}</span>
              </div>
              <div className="text-[11px] opacity-70 font-mono-num">{c.taxSummary}</div>
            </div>
          );
        })}

      {tab === 'wiki' && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 opacity-50 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search Meridian Wiki guides..."
              value={wikiQuery}
              onChange={(e) => setWikiQuery(e.target.value)}
              className={`w-full h-9 pl-8 pr-3 rounded-xl border ${inputCls}`}
            />
          </div>
          {filteredWiki.map((art) => {
            const isOpen = openArticleId === art.id;
            return (
              <div key={art.id} className={`rounded-xl border overflow-hidden ${cardSurface}`}>
                <button
                  type="button"
                  onClick={() => setOpenArticleId(isOpen ? null : art.id)}
                  className="w-full p-3 text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span className="truncate">{art.title}</span>
                    </div>
                    <div className="text-[11px] opacity-65 truncate mt-0.5">{art.summary}</div>
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 pt-1 border-t border-slate-500/15 text-[11px] leading-relaxed opacity-85">
                    {art.body}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const WeatherPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, cardSurface }) => {
  const countryKey = state.character.country ?? 'us';
  const country = COUNTRY_SYSTEMS[countryKey];
  const net = hasPhoneInternetAccess(state);
  const month = state.economy.month;
  const seed = state.economy.dayOfMonth + month * 7 + country.name.length;

  const baseTemps: Partial<Record<CountryId, number>> = {
    ae: 33,
    sg: 30,
    br: 26,
    au: 23,
    in: 28,
    us: 19,
    jp: 18,
    fr: 16,
    uk: 13,
    de: 14,
    ca: 10,
    ch: 11,
    se: 8,
    kr: 16,
  };
  const seasonalOffset = Math.round(Math.sin(((month - 4) / 12) * Math.PI * 2) * 7);
  const currentTemp = (baseTemps[countryKey] ?? 19) + seasonalOffset;
  const conditions = ['Clear Skies', 'Partly Cloudy', 'Breezy', 'Light Showers', 'Sunny'];
  const todayCond = conditions[seed % conditions.length];

  const walkKey = `walk:${state.economy.year}-${state.economy.month}-${state.economy.dayOfMonth}`;
  const walkedToday = (state.phone.bookmarks ?? []).includes(walkKey);

  const days = ['Today', '+1d', '+2d', '+3d', '+4d'];
  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-white p-4 space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{country.name}</span>
          <CloudSun className="w-6 h-6 opacity-90" />
        </div>
        <div className="text-4xl font-bold font-mono-num tabular-nums">{currentTemp}°C</div>
        <div className="font-medium">{todayCond}</div>
        <div className="text-[11px] opacity-85 pt-1">
          Grid Power: {state.utilities.electricityDisconnected ? 'Disconnected' : 'Online'} ·{' '}
          {net.online ? net.via : 'Offline'}
        </div>
      </div>

      <div className={`rounded-2xl border p-3 grid grid-cols-5 gap-1 text-center ${cardSurface}`}>
        {days.map((d, idx) => (
          <div key={d} className="space-y-1">
            <div className="opacity-60 text-[10px]">{d}</div>
            <div className="font-bold font-mono-num">{currentTemp + ((seed + idx * 3) % 5) - 2}°</div>
            <div className="text-[10px] opacity-75 truncate">{conditions[(seed + idx) % conditions.length].split(' ')[0]}</div>
          </div>
        ))}
      </div>

      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="font-bold flex items-center justify-between">
          <span>Outdoor Activity</span>
          <span className="text-[10px] font-mono-num opacity-70">{todayCond}</span>
        </div>
        <p className="text-[11px] opacity-75">
          Take a brisk scenic walk outdoors to clear your head and boost cardiovascular health.
        </p>
        <button
          type="button"
          disabled={walkedToday || state.character.energy < 10}
          onClick={() => {
            if (walkedToday || state.character.energy < 10) return;
            const filteredBookmarks = (state.phone.bookmarks ?? []).filter((b) => !b.startsWith('walk:'));
            onUpdate({
              ...state,
              character: {
                ...state.character,
                energy: Math.max(0, state.character.energy - 10),
                health: Math.min(100, state.character.health + 3),
                happiness: Math.min(100, state.character.happiness + 5),
                skills: {
                  ...state.character.skills,
                  fitness: Math.min(100, state.character.skills.fitness + 1),
                },
              },
              phone: {
                ...state.phone,
                bookmarks: [walkKey, ...filteredBookmarks],
              },
            });
            onToast('Scenic Outdoor Walk complete (+3 Health, +5 Happy, +1 Fit)!');
          }}
          className="w-full h-10 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
        >
          <Footprints className="w-4 h-4" />
          <span>{walkedToday ? 'Walk Completed Today' : 'Scenic Outdoor Walk (-10 Energy)'}</span>
        </button>
      </div>
    </div>
  );
};

export const NotesPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const [noteDraft, setNoteDraft] = useState('');
  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  const items: PhoneNoteItem[] =
    state.phone.noteItems && state.phone.noteItems.length > 0
      ? state.phone.noteItems
      : state.phone.notes.map((text, idx) => ({
          id: `legacy_${idx}_${text.slice(0, 8)}`,
          text,
          done: false,
          pinned: false,
          createdAt: `Age ${state.character.age}`,
        }));

  const commitItems = (nextItems: PhoneNoteItem[]) => {
    onUpdate({
      ...state,
      phone: {
        ...state.phone,
        noteItems: nextItems,
        notes: nextItems.map((n) => n.text),
      },
    });
  };

  const addItem = (text: string) => {
    const newItem: PhoneNoteItem = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      done: false,
      pinned: false,
      createdAt: `Age ${state.character.age}`,
    };
    commitItems([newItem, ...items]);
  };

  const sortedItems = [...items].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

  return (
    <div className="space-y-2.5 text-xs">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!noteDraft.trim()) return;
          addItem(noteDraft.trim());
          setNoteDraft('');
        }}
        className="flex gap-1.5"
      >
        <input
          type="text"
          placeholder="Add checklist item or memo..."
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          className={`flex-1 h-10 px-3 rounded-xl border ${inputCls}`}
        />
        <button type="submit" className="h-10 px-3 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer">
          Add
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          const snap = `Age ${state.character.age}: Net Worth ${formatMoney(getNetWorth(state))} · Cash ${formatMoney(getTotalBankBalances(state))} · Debt ${formatMoney(getTotalDebt(state))}`;
          addItem(snap);
          onToast('Saved Net Worth snapshot to Notes!');
        }}
        className={`w-full h-9 rounded-xl border font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${cardSurface}`}
      >
        <Plus className="w-3.5 h-3.5 text-amber-500" /> Save Net Worth Snapshot
      </button>

      {sortedItems.length === 0 ? (
        <div className={`rounded-2xl border p-4 text-center opacity-65 ${cardSurface}`}>No notes yet.</div>
      ) : (
        sortedItems.map((item) => (
          <div
            key={item.id}
            className={`rounded-xl border p-2.5 flex items-start justify-between gap-2 ${cardSurface} ${
              item.pinned ? 'ring-1 ring-amber-500/40' : ''
            }`}
          >
            <button
              type="button"
              aria-label="Toggle note done"
              onClick={() =>
                commitItems(items.map((n) => (n.id === item.id ? { ...n, done: !n.done } : n)))
              }
              className="pt-0.5 text-amber-500 shrink-0 cursor-pointer"
            >
              {item.done ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 opacity-60" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className={`leading-relaxed break-words ${item.done ? 'line-through opacity-55' : ''}`}>
                {item.text}
              </div>
              <div className="text-[10px] opacity-55 font-mono-num mt-0.5">
                {item.createdAt}{item.pinned ? ' · Pinned' : ''}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Pin note"
                onClick={() =>
                  commitItems(items.map((n) => (n.id === item.id ? { ...n, pinned: !n.pinned } : n)))
                }
                className={`cursor-pointer ${item.pinned ? 'text-amber-500' : 'opacity-45 hover:opacity-85'}`}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Delete note"
                onClick={() => commitItems(items.filter((n) => n.id !== item.id))}
                className="text-rose-500 hover:opacity-80 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export const CalculatorPhoneApp: React.FC<PhoneAppProps> = ({ isDark, cardSurface }) => {
  const [mode, setMode] = useState<'calc' | 'loan' | 'compound'>('calc');
  const [calcExpr, setCalcExpr] = useState('0');
  const [principal, setPrincipal] = useState('25000');
  const [apr, setApr] = useState('6.5');
  const [months, setMonths] = useState('36');

  const [initPrincipal, setInitPrincipal] = useState('10000');
  const [monthlyContrib, setMonthlyContrib] = useState('500');
  const [annualReturn, setAnnualReturn] = useState('8');
  const [years, setYears] = useState('10');

  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  const buttons = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'];
  const press = (b: string) => {
    if (b === '=') {
      const res = evaluateSafeArithmetic(calcExpr);
      setCalcExpr(res !== null ? String(res) : 'Error');
    } else {
      setCalcExpr((prev) => (prev === '0' || prev === 'Error' ? b : prev + b));
    }
  };

  const applyNegate = () => {
    const val = evaluateSafeArithmetic(calcExpr);
    if (val !== null) setCalcExpr(String(-val));
  };

  const applyPercent = () => {
    const val = evaluateSafeArithmetic(calcExpr);
    if (val !== null) setCalcExpr(String(Math.round((val / 100) * 100000) / 100000));
  };

  const pVal = Math.max(0, Number(principal) || 0);
  const rVal = Math.max(0, Number(apr) || 0) / 100 / 12;
  const nVal = Math.max(1, Number(months) || 1);
  const emi =
    rVal === 0 ? pVal / nVal : (pVal * rVal * Math.pow(1 + rVal, nVal)) / (Math.pow(1 + rVal, nVal) - 1);
  const totalRepayment = emi * nVal;
  const totalLoanInterest = Math.max(0, totalRepayment - pVal);

  const compInit = Math.max(0, Number(initPrincipal) || 0);
  const compMonthly = Math.max(0, Number(monthlyContrib) || 0);
  const compYears = Math.max(1, Math.min(60, Number(years) || 1));
  const compRateM = Math.max(0, Number(annualReturn) || 0) / 100 / 12;
  const compMonths = compYears * 12;
  const compFutureValue =
    compRateM === 0
      ? compInit + compMonthly * compMonths
      : compInit * Math.pow(1 + compRateM, compMonths) +
        compMonthly * ((Math.pow(1 + compRateM, compMonths) - 1) / compRateM);
  const compTotalContributed = compInit + compMonthly * compMonths;
  const compGains = Math.max(0, compFutureValue - compTotalContributed);

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-3 gap-1 bg-slate-500/15 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setMode('calc')}
          className={`h-8 rounded-lg font-semibold cursor-pointer ${mode === 'calc' ? 'bg-slate-900 text-white' : ''}`}
        >
          Standard
        </button>
        <button
          type="button"
          onClick={() => setMode('loan')}
          className={`h-8 rounded-lg font-semibold cursor-pointer ${mode === 'loan' ? 'bg-slate-900 text-white' : ''}`}
        >
          Loan EMI
        </button>
        <button
          type="button"
          onClick={() => setMode('compound')}
          className={`h-8 rounded-lg font-semibold cursor-pointer ${mode === 'compound' ? 'bg-slate-900 text-white' : ''}`}
        >
          Compound
        </button>
      </div>

      {mode === 'calc' ? (
        <>
          <div className={`rounded-2xl border p-4 text-right text-2xl font-bold font-mono-num tabular-nums truncate ${cardSurface}`}>
            {calcExpr}
          </div>
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setCalcExpr('0')}
              className="h-10 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
            >
              AC
            </button>
            <button
              type="button"
              onClick={applyNegate}
              className="h-10 rounded-xl bg-slate-600 text-white font-bold font-mono-num cursor-pointer"
            >
              +/-
            </button>
            <button
              type="button"
              onClick={applyPercent}
              className="h-10 rounded-xl bg-slate-600 text-white font-bold font-mono-num cursor-pointer"
            >
              %
            </button>
            <button
              type="button"
              onClick={() => setCalcExpr((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'))}
              className="h-10 rounded-xl bg-slate-600 text-white font-bold cursor-pointer"
            >
              ⌫
            </button>
            {buttons.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => press(b)}
                className={`h-11 rounded-xl font-bold font-mono-num cursor-pointer ${
                  ['/', '*', '-', '+', '='].includes(b)
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </>
      ) : mode === 'loan' ? (
        <div className={`rounded-2xl border p-3.5 space-y-2.5 ${cardSurface}`}>
          <div className="font-bold flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-sky-500" />
            <span>Monthly Loan Estimator</span>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] opacity-70">Amount ($)</span>
            <input
              type="number"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] opacity-70">APR (%)</span>
              <input
                type="number"
                step="0.5"
                value={apr}
                onChange={(e) => setApr(e.target.value)}
                className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] opacity-70">Months</span>
              <input
                type="number"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
              />
            </label>
          </div>
          <div className="pt-2 border-t border-slate-500/20 space-y-1.5 font-mono-num tabular-nums">
            <div className="flex justify-between items-center">
              <span className="opacity-70 font-sans">Est. Monthly Payment</span>
              <span className="text-base font-bold text-emerald-500">{formatMoney(emi, 2)}/mo</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="opacity-70 font-sans">Total Interest</span>
              <span className="font-semibold text-rose-500">{formatMoney(totalLoanInterest, 2)}</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="opacity-70 font-sans">Total Repayment</span>
              <span className="font-semibold">{formatMoney(totalRepayment, 2)}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className={`rounded-2xl border p-3.5 space-y-2.5 ${cardSurface}`}>
          <div className="font-bold flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <span>Compound Wealth Planner</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] opacity-70">Starting ($)</span>
              <input
                type="number"
                value={initPrincipal}
                onChange={(e) => setInitPrincipal(e.target.value)}
                className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] opacity-70">Monthly ($)</span>
              <input
                type="number"
                value={monthlyContrib}
                onChange={(e) => setMonthlyContrib(e.target.value)}
                className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] opacity-70">Return (%/yr)</span>
              <input
                type="number"
                step="0.5"
                value={annualReturn}
                onChange={(e) => setAnnualReturn(e.target.value)}
                className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] opacity-70">Years</span>
              <input
                type="number"
                value={years}
                onChange={(e) => setYears(e.target.value)}
                className={`w-full h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
              />
            </label>
          </div>
          <div className="pt-2 border-t border-slate-500/20 space-y-1.5 font-mono-num tabular-nums">
            <div className="flex justify-between items-center">
              <span className="opacity-70 font-sans">Projected Value</span>
              <span className="text-base font-bold text-emerald-500">{formatMoney(compFutureValue, 0)}</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="opacity-70 font-sans">Total Contributed</span>
              <span className="font-semibold">{formatMoney(compTotalContributed, 0)}</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="opacity-70 font-sans">Investment Gains</span>
              <span className="font-semibold text-sky-500">+{formatMoney(compGains, 0)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SettingsPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const { phone } = state;
  const device = phone.ownedPhone!;
  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const [newPin, setNewPin] = useState('');
  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';
  const storagePct = Math.min(100, Math.round((phone.storageUsedGB / Math.max(1, device.storageGB)) * 100));

  return (
    <div className="space-y-3 text-xs">
      <div className={`rounded-2xl border p-3.5 space-y-2 ${cardSurface}`}>
        <div className="font-bold">{device.brand} {device.model}</div>
        <div className="opacity-70">{device.os} ({device.osVersion}) · Perf {device.performanceScore}/100</div>
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono-num">
            <span>Storage</span>
            <span>{phone.storageUsedGB} / {device.storageGB} GB</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
            <div className="h-full bg-sky-500 rounded-full" style={{ width: `${storagePct}%` }} />
          </div>
        </div>
        <div className="font-mono-num text-[11px]">
          Battery: <strong>{phone.batteryLevel}%</strong> · Health: <strong>{phone.batteryHealth}%</strong> · Condition: <strong>{Math.round(phone.condition)}%</strong>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            disabled={phone.batteryLevel >= 100}
            onClick={() => {
              if (state.utilities.electricityDisconnected) {
                return onToast('Cannot charge: Home electricity is disconnected!', true);
              }
              onUpdate({ ...state, phone: { ...phone, batteryLevel: 100 } });
              onToast('Phone charged to 100%!');
            }}
            className="h-9 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <BatteryCharging className="w-3.5 h-3.5" /> Charge 100%
          </button>
          <button
            type="button"
            disabled={phone.storageUsedGB <= 3}
            onClick={() => {
              const nextStorage = Math.max(2.4, Math.round((phone.storageUsedGB - 1.2) * 10) / 10);
              onUpdate({ ...state, phone: { ...phone, storageUsedGB: nextStorage } });
              onToast(`Cleared cache (${nextStorage} GB used).`);
            }}
            className="h-9 px-2.5 rounded-xl border border-slate-300 font-semibold cursor-pointer disabled:opacity-40"
          >
            Clear Cache (-1.2GB)
          </button>
        </div>

        {phone.screenCracked && (
          <button
            type="button"
            onClick={() => {
              if (!primaryAcc) return;
              const res = chargePaymentSource(state, 140, primaryAcc.id, 'Shopping', 'Smartphone screen repair');
              if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
              onUpdate({
                ...res.state,
                phone: { ...res.state.phone, screenCracked: false, condition: 95 },
              });
              onToast('Screen repaired ($140)!');
            }}
            className="w-full h-9 rounded-xl bg-rose-600 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" /> Repair Cracked Screen ($140)
          </button>
        )}

        {phone.osUpdateAvailable && (
          <button
            type="button"
            onClick={() => {
              onUpdate({ ...state, phone: { ...phone, osUpdateAvailable: false } });
              onToast(`${device.os} updated cleanly!`);
            }}
            className="w-full h-9 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
          >
            Install {device.os} Security Update
          </button>
        )}
      </div>

      <div className={`rounded-2xl border p-3.5 space-y-2.5 ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <span className="font-semibold">Appearance</span>
          <button
            type="button"
            onClick={() => onUpdate({ ...state, phone: { ...phone, darkMode: !phone.darkMode } })}
            className="h-9 px-3 rounded-xl bg-slate-800 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {isDark ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>

        <div>
          <div className="font-semibold mb-1.5">Wallpaper</div>
          <div className="flex gap-2 flex-wrap">
            {WALLPAPERS.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-label={w.name}
                onClick={() => onUpdate({ ...state, phone: { ...phone, wallpaperId: w.id } })}
                style={{ background: w.gradient }}
                className={`w-9 h-9 rounded-full border-2 cursor-pointer flex items-center justify-center ${
                  phone.wallpaperId === w.id ? 'border-white ring-2 ring-sky-500' : 'border-transparent'
                }`}
              >
                {phone.wallpaperId === w.id && <Check className="w-4 h-4 text-white" />}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-500/20">
          <div className="font-semibold mb-1.5">Lock Passcode</div>
          <div className="flex gap-1.5">
            <input
              type="password"
              maxLength={4}
              placeholder="4-digit PIN"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className={`flex-1 h-9 px-2.5 rounded-lg border font-mono-num ${inputCls}`}
            />
            <button
              type="button"
              onClick={() => {
                onUpdate({ ...state, phone: { ...phone, passcode: newPin.length === 4 ? newPin : null } });
                setNewPin('');
                onToast(newPin.length === 4 ? 'Passcode enabled!' : 'Passcode cleared');
              }}
              className="h-9 px-3 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
            >
              {newPin.length === 4 ? 'Set PIN' : 'Clear'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
