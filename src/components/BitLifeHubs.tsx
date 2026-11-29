import React, { useState } from 'react';
import { LICENSES_CATALOG } from '../data/careersAndEventsData';
import {
  formatMoney,
  getInvestmentsValue,
  getNetWorth,
  getRemainingStudiesThisYear,
  getTotalBankBalances,
  MAX_STUDIES_PER_YEAR,
  payAllPendingBills,
  performLifeActivity,
  performSchoolAction,
  treatHealthCondition,
  workHarderOrPromote,
} from '../engine/simulationEngine';
import { GameState } from '../types/game';
import {
  AlertTriangle,
  Anchor,
  Award,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Building2,
  Car,
  ChevronRight,
  Cpu,
  CreditCard,
  Dices,
  Dumbbell,
  Eye,
  FileBadge2,
  Flame,
  Gavel,
  Gem,
  Ghost,
  Globe,
  GraduationCap,
  Hammer,
  HeartHandshake,
  HeartPulse,
  History,
  Home,
  Landmark,
  Lock,
  Mic,
  Moon,
  Newspaper,
  Package,
  Plane,
  Receipt,
  Rocket,
  Scale,
  Scissors,
  ScrollText,
  Search,
  ShieldAlert,
  Ship,
  Shirt,
  ShoppingBag,
  Smartphone,
  Snowflake,
  Sparkles,
  Stethoscope,
  Swords,
  TrendingUp,
  Trophy,
  Tv,
  Vault,
  Zap,
} from 'lucide-react';

export interface SubRouteTarget {
  view:
    | 'education'
    | 'career'
    | 'finances'
    | 'living'
    | 'investments'
    | 'market'
    | 'legacy'
    | 'lifelogs'
    | 'casino'
    | 'travel'
    | 'mega'
    | 'chaos'
    | 'empire'
    | 'shadow';
  title: string;
  backLabel: string;
  initialTab?: string;
}

interface HubProps {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  onNavigate: (target: SubRouteTarget) => void;
  onOpenPhone?: () => void;
}

interface HubCardItem {
  id: string;
  group: string;
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  rightText?: string;
  rightTone?: 'default' | 'emerald' | 'rose' | 'sky';
  onClick: () => void;
}

const HubTile: React.FC<HubCardItem> = ({
  icon,
  iconBg,
  title,
  subtitle,
  rightText,
  rightTone = 'default',
  onClick,
}) => {
  const toneClass =
    rightTone === 'emerald'
      ? 'text-emerald-700'
      : rightTone === 'rose'
      ? 'text-rose-600'
      : rightTone === 'sky'
      ? 'text-sky-700'
      : 'text-slate-600';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full min-h-[76px] p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-400 hover:shadow-sm active:scale-[0.995] transition-all text-left flex items-start justify-between gap-3 cursor-pointer"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ring-1 ring-black/5 ${iconBg}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-slate-900 leading-snug truncate">{title}</div>
          <div className="text-[11px] text-slate-500 leading-snug line-clamp-2 mt-0.5">{subtitle}</div>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0 pt-0.5">
        {rightText && (
          <span className={`text-[11px] font-bold font-mono-num whitespace-nowrap ${toneClass}`}>
            {rightText}
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors" />
      </div>
    </button>
  );
};

export const OccupationHub: React.FC<HubProps> = ({ state, onUpdate, onToast, onNavigate }) => {
  const { character, job, specialCareer, businesses } = state;
  const ownedLicenses = character.licenses ?? [];
  const [search, setSearch] = useState('');

  const items: HubCardItem[] = [
    {
      id: 'jobs',
      group: 'Employment & Ventures',
      icon: <Briefcase className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'Jobs & Career Board',
      subtitle: 'Full-time and part-time openings refreshed each year',
      rightText: job ? job.title.split(' ')[0] : `${state.availableJobs?.length ?? 18} open`,
      onClick: () =>
        onNavigate({ view: 'career', title: 'Jobs & Career Board', backLabel: 'Occupation', initialTab: 'jobs' }),
    },
    {
      id: 'special',
      group: 'Employment & Ventures',
      icon: <Sparkles className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Special Careers & Underworld',
      subtitle: 'Music, Author, Actor, Sports, Royalty, Chef, Cult, Politics, Law & Crime',
      rightText: specialCareer ? specialCareer.rankTitle : '17 paths',
      rightTone: specialCareer ? 'emerald' : 'default',
      onClick: () =>
        onNavigate({ view: 'career', title: 'Special Careers', backLabel: 'Occupation', initialTab: 'special' }),
    },
    {
      id: 'freelance',
      group: 'Employment & Ventures',
      icon: <Hammer className="w-5 h-5 text-emerald-700" />,
      iconBg: 'bg-emerald-100',
      title: 'Freelance & Side Gigs',
      subtitle: 'Instant cash work from couriering to security audits',
      rightText: 'Instant pay',
      onClick: () =>
        onNavigate({ view: 'career', title: 'Freelance Gigs', backLabel: 'Occupation', initialTab: 'freelance' }),
    },
    {
      id: 'business',
      group: 'Employment & Ventures',
      icon: <Building2 className="w-5 h-5 text-slate-700" />,
      iconBg: 'bg-slate-200',
      title: 'Businesses & Startups',
      subtitle: 'Incorporate companies, manage staff, launch products & IPO',
      rightText: `${businesses.length} owned`,
      onClick: () =>
        onNavigate({ view: 'career', title: 'Businesses', backLabel: 'Occupation', initialTab: 'business' }),
    },
    {
      id: 'rivals',
      group: 'Influence & Media',
      icon: <Swords className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Career Rivals & Office Politics',
      subtitle: 'Outmaneuver, outwork or ally with workplace competitors',
      rightText: `${(state.rivals ?? []).length} rivals`,
      onClick: () =>
        onNavigate({ view: 'travel', title: 'Career Rivals', backLabel: 'Occupation', initialTab: 'rivals' }),
    },
    {
      id: 'podcast',
      group: 'Influence & Media',
      icon: <Mic className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Podcast & Media Studio',
      subtitle: 'Record episodes, sign sponsors & sell network syndication',
      rightText: state.podcast ? `${state.podcast.episodes} eps` : 'Launch',
      onClick: () =>
        onNavigate({ view: 'mega', title: 'Podcast & Media Studio', backLabel: 'Occupation', initialTab: 'podcast' }),
    },
    {
      id: 'schooling',
      group: 'Education & Licensing',
      icon: <GraduationCap className="w-5 h-5 text-indigo-700" />,
      iconBg: 'bg-indigo-100',
      title: 'School & University Degrees',
      subtitle: 'Primary through Doctorate with country-specific grading & exams',
      rightText: character.enrolledDegree ? `${character.educationMonthsLeft}m left` : character.education,
      onClick: () =>
        onNavigate({ view: 'education', title: 'School & Degrees', backLabel: 'Occupation', initialTab: 'schooling' }),
    },
    {
      id: 'studies',
      group: 'Education & Licensing',
      icon: <BookOpen className="w-5 h-5 text-violet-700" />,
      iconBg: 'bg-violet-100',
      title: 'Further Studies & Trade Schools',
      subtitle: 'Specialized bootcamps, fellowships, culinary & executive academies',
      rightText: `${character.furtherStudiesCompleted?.length ?? 0} done`,
      onClick: () =>
        onNavigate({ view: 'education', title: 'Further Studies', backLabel: 'Occupation', initialTab: 'studies' }),
    },
    {
      id: 'licenses',
      group: 'Education & Licensing',
      icon: <FileBadge2 className="w-5 h-5 text-teal-700" />,
      iconBg: 'bg-teal-100',
      title: 'Licenses & Certifications',
      subtitle: '10-question licensing exams for Driver, CDL, Pilot, Bar & Medical Board',
      rightText: `${ownedLicenses.length}/${LICENSES_CATALOG.length}`,
      onClick: () =>
        onNavigate({ view: 'education', title: 'Licenses & Permits', backLabel: 'Occupation', initialTab: 'licenses' }),
    },
  ];

  const q = search.trim().toLowerCase();
  const visible = items.filter((i) => !q || `${i.title} ${i.subtitle} ${i.group}`.toLowerCase().includes(q));
  const groups = Array.from(new Set(visible.map((i) => i.group)));

  return (
    <div className="h-full overflow-y-auto custom-scroll space-y-4 pr-0.5">
      {/* Executive Career Banner */}
      <div className="studio-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-500">Current Occupation & Study</div>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 truncate mt-0.5">
              {specialCareer
                ? `${specialCareer.rankTitle} (Tier ${specialCareer.level}/5)`
                : job
                ? `${job.title} · ${job.company}`
                : character.enrolledDegree
                ? `Student · ${character.enrolledDegree}`
                : character.isRetired
                ? 'Retired'
                : 'Unemployed / Open Market'}
            </div>
            <div className="text-xs text-slate-500 font-mono-num mt-0.5">
              Education: {character.education} · Grades {character.grades ?? 76}%
              {job ? ` · ${formatMoney(job.annualSalary)}/yr` : ''}
              {specialCareer ? ` · ${formatMoney(specialCareer.monthlyBasePay)}/mo` : ''}
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search careers, school, biz..."
              className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900"
            />
          </div>
        </div>

        {(job || character.enrolledDegree) && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {job && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const res = workHarderOrPromote(state, 'work');
                    if (!res.ok) return onToast(res.error || 'Action unavailable', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Work Harder ({job.performance}%)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = workHarderOrPromote(state, 'raise');
                    if (!res.ok) return onToast(res.error || 'Raise denied', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold font-mono-num cursor-pointer"
                >
                  Raise ({job.raisesGranted ?? 0}/{job.maxRaises ?? (job.isPartTime ? 1 : 2)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = workHarderOrPromote(state, 'promote');
                    if (!res.ok) return onToast(res.error || 'Promotion unavailable', true);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Promote (T{job.promotionTier}/{job.maxPromotionTier ?? 3})
                </button>
              </>
            )}
            {character.enrolledDegree && (
              <button
                type="button"
                disabled={getRemainingStudiesThisYear(state) <= 0}
                onClick={() => {
                  const res = performSchoolAction(state, 'study');
                  if (!res.ok) return onToast(res.error || 'Action unavailable', true);
                  onUpdate(res.state);
                  if (res.message) onToast(res.message);
                }}
                className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                {getRemainingStudiesThisYear(state) > 0
                  ? `Study Hard (${getRemainingStudiesThisYear(state)}/${MAX_STUDIES_PER_YEAR} left)`
                  : `Study Limit Reached (0/${MAX_STUDIES_PER_YEAR})`}
              </button>
            )}
          </div>
        )}
      </div>

      {groups.map((grp) => (
        <section key={grp} className="space-y-2">
          <h3 className="text-xs font-bold text-slate-600 px-1">{grp}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {visible
              .filter((i) => i.group === grp)
              .map((item) => (
                <HubTile key={item.id} {...item} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export const AssetsHub: React.FC<HubProps> = ({ state, onUpdate, onToast, onNavigate }) => {
  const totalCash = getTotalBankBalances(state);
  const netWorth = getNetWorth(state);
  const totalOwed = state.pendingBills.reduce((s, b) => s + b.amount, 0);
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'All' | 'Core Finance' | 'Markets & Empire' | 'Luxury & Underground'>('All');

  const items: HubCardItem[] = [
    // Core Finance
    {
      id: 'banks',
      group: 'Core Finance',
      icon: <Landmark className="w-5 h-5 text-emerald-700" />,
      iconBg: 'bg-emerald-100',
      title: 'Banks, Credit Cards & Loans',
      subtitle: 'Manage checking/savings accounts, credit lines & loans',
      rightText: `${state.accounts.length} accts`,
      rightTone: 'emerald',
      onClick: () => onNavigate({ view: 'finances', title: 'Banking & Credit', backLabel: 'Assets' }),
    },
    {
      id: 'bills',
      group: 'Core Finance',
      icon: <Receipt className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Pending Bills',
      subtitle: 'Review and settle overdue or upcoming household invoices',
      rightText: state.pendingBills.length > 0 ? `${formatMoney(totalOwed)} due` : 'All clear',
      rightTone: state.pendingBills.length > 0 ? 'rose' : 'emerald',
      onClick: () => onNavigate({ view: 'living', title: 'Pending Bills', backLabel: 'Assets', initialTab: 'bills' }),
    },
    {
      id: 'utilities',
      group: 'Core Finance',
      icon: <Zap className="w-5 h-5 text-amber-600" />,
      iconBg: 'bg-amber-100',
      title: 'Utilities, Mobile & Insurance',
      subtitle: 'Switch electricity, fiber WiFi, mobile SIM & health/home policies',
      rightText: state.utilities.subscriptions.healthInsurance ? 'Insured' : 'Plans',
      onClick: () =>
        onNavigate({ view: 'living', title: 'Utilities & Insurance', backLabel: 'Assets', initialTab: 'utilities' }),
    },
    {
      id: 'housing',
      group: 'Core Finance',
      icon: <Home className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'Real Estate & Realtors',
      subtitle: 'Rent flats, buy homes, renovate & collect tenant rent',
      rightText:
        state.ownedProperties.length > 0
          ? `${state.ownedProperties.length} owned`
          : state.rentedProperty
          ? 'Renting'
          : 'Family',
      onClick: () =>
        onNavigate({ view: 'living', title: 'Housing & Realtors', backLabel: 'Assets', initialTab: 'housing' }),
    },
    {
      id: 'legacy',
      group: 'Core Finance',
      icon: <ScrollText className="w-5 h-5 text-emerald-700" />,
      iconBg: 'bg-emerald-100',
      title: 'Last Will & Generational Heir',
      subtitle: 'Allocate estate split to spouse, children & charity',
      rightText: state.will ? `${state.will.childrenPct}% kids` : 'Configure',
      onClick: () => onNavigate({ view: 'legacy', title: 'Will & Legacy', backLabel: 'Assets' }),
    },

    // Markets & Empire
    {
      id: 'investments',
      group: 'Markets & Empire',
      icon: <TrendingUp className="w-5 h-5 text-indigo-700" />,
      iconBg: 'bg-indigo-100',
      title: 'Investments, Shorts & Crypto',
      subtitle: 'Trade stocks, options, activist short reports, squeezes & staking',
      rightText: formatMoney(getInvestmentsValue(state)),
      rightTone: 'sky',
      onClick: () => onNavigate({ view: 'investments', title: 'Stock Market & Crypto', backLabel: 'Assets' }),
    },
    {
      id: 'angel',
      group: 'Markets & Empire',
      icon: <Briefcase className="w-5 h-5 text-emerald-700" />,
      iconBg: 'bg-emerald-100',
      title: 'Angel Investing (Shark Mode)',
      subtitle: 'Back startup pitches, run due diligence & chase high-multiple exits',
      rightText: `${(state.angelInvestments ?? []).filter((a) => a.status === 'Active').length} active`,
      onClick: () => onNavigate({ view: 'mega', title: 'Angel Investing', backLabel: 'Assets', initialTab: 'angel' }),
    },
    {
      id: 'corporate_ai',
      group: 'Markets & Empire',
      icon: <Bot className="w-5 h-5 text-cyan-700" />,
      iconBg: 'bg-cyan-100',
      title: 'Hostile Takeovers, Ch.11 & AGI',
      subtitle: 'Seize 51% public board control, run Phoenix scams & train autonomous AGI',
      rightText: `${(state.chaos?.hostileTakeovers ?? []).length} controlled`,
      onClick: () =>
        onNavigate({
          view: 'shadow',
          title: 'Hostile Takeovers & AGI',
          backLabel: 'Assets',
          initialTab: 'corporate_ai',
        }),
    },
    {
      id: 'sports_media',
      group: 'Markets & Empire',
      icon: <Newspaper className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'Pro Sports Franchise & Media',
      subtitle: 'Buy pro clubs, draft generational stars, bribe refs & run Apex News',
      rightText: state.chaos?.ownedTeam ? '1 club' : '0 clubs',
      onClick: () =>
        onNavigate({
          view: 'empire',
          title: 'Sports Franchise & Media Empire',
          backLabel: 'Assets',
          initialTab: 'sports_media',
        }),
    },
    {
      id: 'fleet',
      group: 'Markets & Empire',
      icon: <Plane className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'Private Jets & Superyachts',
      subtitle: 'Acquire exotic aircraft & yachts, hire crew and throw VIP parties',
      rightText: `${(state.ownedCrafts ?? []).length} fleet`,
      onClick: () =>
        onNavigate({ view: 'mega', title: 'Jets & Superyachts', backLabel: 'Assets', initialTab: 'fleet' }),
    },

    // Luxury & Underground
    {
      id: 'vehicles',
      group: 'Luxury & Underground',
      icon: <Car className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Vehicles & Dealerships',
      subtitle: 'Browse 4 dealerships, compare car specs, finance or buy',
      rightText: `${state.ownedVehicles.length} cars`,
      onClick: () =>
        onNavigate({ view: 'market', title: 'Cars & Dealerships', backLabel: 'Assets', initialTab: 'vehicles' }),
    },
    {
      id: 'phones',
      group: 'Luxury & Underground',
      icon: <Smartphone className="w-5 h-5 text-slate-900" />,
      iconBg: 'bg-slate-200',
      title: 'Smartphones & OS Devices',
      subtitle: 'Upgrade devices across multiple operating systems and tiers',
      rightText: state.phone.ownedPhone ? state.phone.ownedPhone.model : 'Buy phone',
      onClick: () => onNavigate({ view: 'market', title: 'Smartphones', backLabel: 'Assets', initialTab: 'phones' }),
    },
    {
      id: 'lifestyle',
      group: 'Luxury & Underground',
      icon: <ShoppingBag className="w-5 h-5 text-purple-700" />,
      iconBg: 'bg-purple-100',
      title: 'Lifestyle Shop & Items',
      subtitle: 'Buy luxury watches, electronics, fashion & home furnishings',
      rightText: 'Catalog',
      onClick: () => onNavigate({ view: 'market', title: 'Lifestyle Shop', backLabel: 'Assets', initialTab: 'lifestyle' }),
    },
    {
      id: 'owned',
      group: 'Luxury & Underground',
      icon: <Package className="w-5 h-5 text-teal-700" />,
      iconBg: 'bg-teal-100',
      title: 'Garage & Owned Possessions',
      subtitle: 'Inspect vehicles, resale valuations & sell used possessions',
      rightText: `${state.ownedVehicles.length + state.inventory.length} owned`,
      onClick: () =>
        onNavigate({ view: 'market', title: 'Garage & Possessions', backLabel: 'Assets', initialTab: 'owned' }),
    },
    {
      id: 'auctions',
      group: 'Luxury & Underground',
      icon: <Gavel className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Estate Auctions',
      subtitle: 'Bid on rare collectibles, art, antiques & exotic hardware',
      rightText: 'Live lots',
      onClick: () =>
        onNavigate({ view: 'casino', title: 'Estate Auctions', backLabel: 'Assets', initialTab: 'auctions' }),
    },
    {
      id: 'pawn',
      group: 'Luxury & Underground',
      icon: <Scale className="w-5 h-5 text-slate-700" />,
      iconBg: 'bg-slate-200',
      title: 'Pawn Shop Appraisal',
      subtitle: 'Sell watches, electronics & luxury goods for quick cash',
      rightText: `${state.inventory.length} items`,
      onClick: () => onNavigate({ view: 'casino', title: 'Pawn Shop', backLabel: 'Assets', initialTab: 'pawn' }),
    },
    {
      id: 'vault',
      group: 'Luxury & Underground',
      icon: <Gem className="w-5 h-5 text-indigo-700" />,
      iconBg: 'bg-indigo-100',
      title: 'Rare Collections & Museum Vault',
      subtitle: 'Hold appreciating fine art, rare watches & earn museum loan fees',
      rightText: `${(state.collectiblesVault ?? []).length} vaulted`,
      onClick: () => onNavigate({ view: 'mega', title: 'Museum Vault', backLabel: 'Assets', initialTab: 'vault' }),
    },
    {
      id: 'blackmarket',
      group: 'Luxury & Underground',
      icon: <ShieldAlert className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Offshore Vault & Black Market',
      subtitle: 'Transfer funds to tax havens & bid on underground contraband lots',
      rightText: formatMoney(state.offshoreAccount?.balance ?? 0),
      onClick: () =>
        onNavigate({ view: 'mega', title: 'Offshore & Black Market', backLabel: 'Assets', initialTab: 'blackmarket' }),
    },
    {
      id: 'haunted',
      group: 'Luxury & Underground',
      icon: <Ghost className="w-5 h-5 text-indigo-700" />,
      iconBg: 'bg-indigo-100',
      title: 'Haunted Estates & Cursed Vault',
      subtitle: 'Buy haunted mansions below market, exorcise spirits & flip 2.5x value',
      rightText: `${state.ownedProperties.filter((p) => p.isHaunted).length} haunted`,
      onClick: () =>
        onNavigate({ view: 'chaos', title: 'Haunted Estates & Vault', backLabel: 'Assets', initialTab: 'haunted' }),
    },
    {
      id: 'racing',
      group: 'Luxury & Underground',
      icon: <Car className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Pink-Slip Street Racing & Tuning',
      subtitle: 'Install Twin-Turbo/NOS mods & duel rivals to steal exotic rides',
      rightText: 'Night meets',
      onClick: () =>
        onNavigate({ view: 'chaos', title: 'Pink-Slip Street Racing', backLabel: 'Assets', initialTab: 'racing' }),
    },
    {
      id: 'cartel_sharks',
      group: 'Luxury & Underground',
      icon: <Ship className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Cartel Pipelines & Loan Sharks',
      subtitle: 'Open cross-border smuggling corridors or tap high-risk shark loans',
      rightText: (state.chaos?.loanSharkDebt ?? 0) > 0 ? `${formatMoney(state.chaos?.loanSharkDebt ?? 0)} debt` : 'Underworld',
      rightTone: (state.chaos?.loanSharkDebt ?? 0) > 0 ? 'rose' : 'default',
      onClick: () =>
        onNavigate({
          view: 'empire',
          title: 'Cartel Pipelines & Loan Sharks',
          backLabel: 'Assets',
          initialTab: 'cartel_sharks',
        }),
    },
    {
      id: 'salvage_forgery',
      group: 'Luxury & Underground',
      icon: <Anchor className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'Deep-Sea Salvage, Art & Bunkers',
      subtitle: 'Hunt sunken Spanish bullion, swap museum masterpieces & build missile silos',
      rightText: `${state.chaos?.doomsdayBunkers ?? 0} silos`,
      onClick: () =>
        onNavigate({
          view: 'shadow',
          title: 'Salvage, Forgery & Bunkers',
          backLabel: 'Assets',
          initialTab: 'salvage_forgery',
        }),
    },
  ];

  const q = search.trim().toLowerCase();
  const visible = items.filter((i) => {
    if (groupFilter !== 'All' && i.group !== groupFilter) return false;
    if (!q) return true;
    return `${i.title} ${i.subtitle} ${i.group}`.toLowerCase().includes(q);
  });
  const groups = Array.from(new Set(visible.map((i) => i.group)));

  return (
    <div className="h-full overflow-y-auto custom-scroll space-y-4 pr-0.5">
      {/* Wealth Hero Strip + Quick Search & Category Filter */}
      <div className="studio-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-[11px] text-slate-500 font-medium">Liquid Bank Cash</div>
              <div className="text-lg font-extrabold text-emerald-700 font-mono-num">{formatMoney(totalCash)}</div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <div className="text-[11px] text-slate-500 font-medium">Total Net Worth</div>
              <div className={`text-lg font-bold font-mono-num ${netWorth >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                {formatMoney(netWorth)}
              </div>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search banks, crypto, fleet..."
              className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          {(['All', 'Core Finance', 'Markets & Empire', 'Luxury & Underground'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setGroupFilter(tab)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                groupFilter === tab ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {state.pendingBills.length > 0 && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 flex items-center justify-between gap-2">
            <div className="text-xs text-rose-900">
              <strong>{state.pendingBills.length} unpaid bill{state.pendingBills.length === 1 ? '' : 's'}</strong>{' '}
              <span className="font-mono-num">({formatMoney(totalOwed, 2)})</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const res = payAllPendingBills(state, primaryAccId);
                if (!res.ok) return onToast(res.error || 'Payment failed', true);
                onUpdate(res.state);
                onToast(`Paid ${res.paidCount} bills (${formatMoney(res.totalPaid, 2)})!`);
              }}
              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-mono-num shrink-0 cursor-pointer"
            >
              Pay All ({formatMoney(totalOwed, 2)})
            </button>
          </div>
        )}
      </div>

      {groups.map((grp) => (
        <section key={grp} className="space-y-2">
          <h3 className="text-xs font-bold text-slate-600 px-1">{grp}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {visible
              .filter((i) => i.group === grp)
              .map((item) => (
                <HubTile key={item.id} {...item} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export const ActivitiesHub: React.FC<HubProps> = ({
  state,
  onUpdate,
  onToast,
  onNavigate,
  onOpenPhone,
}) => {
  const { character, utilities } = state;
  const conditions = character.conditions ?? [];
  const hasHealthIns = utilities.subscriptions.healthInsurance;
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const [showSkills, setShowSkills] = useState(false);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'All' | 'Crime & Black Ops' | 'Empire, Fame & Crisis' | 'Life & Self-Mastery'>('All');
  const studiesLeft = getRemainingStudiesThisYear(state);

  const runSelfActivity = (act: 'study' | 'gym' | 'doctor' | 'groom' | 'relax' | 'retire', label: string) => {
    if (!character.isAlive) return onToast('Character has passed away.', true);
    if (act === 'study' && studiesLeft <= 0) {
      return onToast(
        `Yearly study limit (${MAX_STUDIES_PER_YEAR}/${MAX_STUDIES_PER_YEAR}) reached for ${state.economy.year}.`,
        true
      );
    }
    onUpdate(performLifeActivity(state, act));
    onToast(label);
  };

  const items: HubCardItem[] = [
    // Crime & Black Ops
    {
      id: 'casino',
      group: 'Crime & Black Ops',
      icon: <Dices className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Casino, Crash & Backroom Poker',
      subtitle: 'Play Blackjack (Card Counting), Crash Multiplier, VIP Poker & Roulette',
      rightText: 'Tables open',
      onClick: () => onNavigate({ view: 'casino', title: 'Casino & Lotto', backLabel: 'Activities', initialTab: 'casino' }),
    },
    {
      id: 'heists',
      group: 'Crime & Black Ops',
      icon: <Vault className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Vault Heists & Mafia Laundering',
      subtitle: 'Assemble 4-stage heist crews, double-cross & wash dirty cash',
      rightText: 'High stakes',
      rightTone: 'rose',
      onClick: () =>
        onNavigate({ view: 'chaos', title: 'Vault Heists & Underworld', backLabel: 'Activities', initialTab: 'heists' }),
    },
    {
      id: 'cabal',
      group: 'Crime & Black Ops',
      icon: <Lock className="w-5 h-5 text-slate-900" />,
      iconBg: 'bg-slate-200',
      title: 'Obsidian Cabal & Bio-Lab',
      subtitle: 'Insider stock rigging, Cybernetics, Immortality Serum & Private Islands',
      rightText: 'Underground',
      onClick: () =>
        onNavigate({ view: 'chaos', title: 'Shadow Cabal & Bio-Lab', backLabel: 'Activities', initialTab: 'cabal' }),
    },
    {
      id: 'blackmail',
      group: 'Crime & Black Ops',
      icon: <Cpu className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'PIs, Extortion & Secret Affairs',
      subtitle: 'Dig up blackmail dirt on VIPs or manage a secret double life',
      rightText: `${(state.chaos?.blackmailTargets ?? []).filter((t) => t.status === 'Active').length} targets`,
      onClick: () =>
        onNavigate({ view: 'chaos', title: 'PIs & Secret Affairs', backLabel: 'Activities', initialTab: 'blackmail' }),
    },
    {
      id: 'cyber_politics',
      group: 'Crime & Black Ops',
      icon: <ShieldAlert className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Zero-Day Cyber Lab, PAC & Tabloids',
      subtitle: 'Crash stocks via breaches, fight Senate hearings & drop PR showmances',
      rightText: `${state.chaos?.zeroDayExploitsReady ?? 0} exploits`,
      onClick: () =>
        onNavigate({
          view: 'shadow',
          title: 'Cyber Lab, PAC & Tabloids',
          backLabel: 'Activities',
          initialTab: 'cyber_politics',
        }),
    },
    {
      id: 'heirs_ransom',
      group: 'Crime & Black Ops',
      icon: <AlertTriangle className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Ransom Rescues & CRISPR Genetics',
      subtitle: 'Extract abducted VIPs with merc squads & optimize dynasty genetics',
      rightText: state.chaos?.activeRansom ? 'Alert!' : 'Ready',
      rightTone: state.chaos?.activeRansom ? 'rose' : 'default',
      onClick: () =>
        onNavigate({
          view: 'shadow',
          title: 'Ransom Ops & Genetics',
          backLabel: 'Activities',
          initialTab: 'heirs_ransom',
        }),
    },

    // Empire, Fame & Crisis
    {
      id: 'nemesis',
      group: 'Empire, Fame & Crisis',
      icon: <Snowflake className="w-5 h-5 text-cyan-700" />,
      iconBg: 'bg-cyan-100',
      title: 'Nemesis AI, Witness Protection & Cryo',
      subtitle: 'Duel lifelong rivals, fake your death, hire tactical squads & reserve cryo',
      rightText:
        state.chaos?.nemesis && state.chaos.nemesis.status === 'Active'
          ? state.chaos.nemesis.name.split(' ')[0]
          : 'Command',
      onClick: () =>
        onNavigate({
          view: 'empire',
          title: 'Nemesis, Protection & Cryo',
          backLabel: 'Activities',
          initialTab: 'nemesis',
        }),
    },
    {
      id: 'mars_party',
      group: 'Empire, Fame & Crisis',
      icon: <Rocket className="w-5 h-5 text-indigo-700" />,
      iconBg: 'bg-indigo-100',
      title: 'Mars Colony, VIP Parties & Campus',
      subtitle: 'Fund orbital rockets, build Mars domes, throw yacht ragers & secret guilds',
      rightText: state.chaos?.marsSovereign || (state.chaos?.marsDomes ?? 0) > 0 ? 'Mars Colony' : 'Launchpad',
      onClick: () =>
        onNavigate({
          view: 'empire',
          title: 'Mars, VIP Parties & Campus',
          backLabel: 'Activities',
          initialTab: 'mars_party',
        }),
    },
    {
      id: 'crisis',
      group: 'Empire, Fame & Crisis',
      icon: <AlertTriangle className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Interactive Survival Crises',
      subtitle: 'Survive 3-stage jet emergencies, rogue yacht waves & VIP gala standoffs',
      rightText: state.chaos?.activeCrisis ? 'Active!' : 'Ready',
      rightTone: state.chaos?.activeCrisis ? 'rose' : 'default',
      onClick: () =>
        onNavigate({ view: 'empire', title: 'Survival Crises', backLabel: 'Activities', initialTab: 'crisis' }),
    },
    {
      id: 'conclave_nation',
      group: 'Empire, Fame & Crisis',
      icon: <Eye className="w-5 h-5 text-slate-900" />,
      iconBg: 'bg-slate-200',
      title: 'Shadow Conclave, Micronation & Defense',
      subtitle: 'Trigger global market Booms/Recessions, sell passports & defense contracts',
      rightText: `Rank ${state.chaos?.conclaveRank ?? 0}/3`,
      onClick: () =>
        onNavigate({
          view: 'shadow',
          title: 'Shadow Conclave & Micronation',
          backLabel: 'Activities',
          initialTab: 'conclave_nation',
        }),
    },
    {
      id: 'shows',
      group: 'Empire, Fame & Crisis',
      icon: <Tv className="w-5 h-5 text-pink-700" />,
      iconBg: 'bg-pink-100',
      title: 'Reality TV & $1M Live Trivia',
      subtitle: 'Star on Apex Island / Diamond Mansion or climb the 7-step $1M Trivia Ladder',
      rightText: 'Casting',
      onClick: () =>
        onNavigate({ view: 'chaos', title: 'Reality TV & $1M Trivia', backLabel: 'Activities', initialTab: 'shows' }),
    },
    {
      id: 'horses',
      group: 'Empire, Fame & Crisis',
      icon: <Trophy className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Thoroughbred Racing & Stables',
      subtitle: 'Buy championship racehorses, enter Derbies & breed prized foals',
      rightText: `${(state.racehorses ?? []).length} horses`,
      onClick: () =>
        onNavigate({ view: 'mega', title: 'Thoroughbred Racing', backLabel: 'Activities', initialTab: 'racing' }),
    },

    // Life & Self-Mastery
    {
      id: 'lifelogs',
      group: 'Life & Self-Mastery',
      icon: <History className="w-5 h-5 text-emerald-700" />,
      iconBg: 'bg-emerald-100',
      title: 'Life Logs & Timeline',
      subtitle: 'Chronological vertical timeline of milestones, health, career & family',
      rightText: `${state.lifeLog.length} events`,
      rightTone: 'emerald',
      onClick: () => onNavigate({ view: 'lifelogs', title: 'Life Logs & Timeline', backLabel: 'Activities' }),
    },
    ...(onOpenPhone
      ? [
          {
            id: 'phone',
            group: 'Life & Self-Mastery',
            icon: <Smartphone className="w-5 h-5 text-slate-900" />,
            iconBg: 'bg-slate-200',
            title: 'Smartphone OS & Spyware',
            subtitle: 'Messages, Whales GC, Spyware, Chatter social, SwiftRide, Trade & Bank',
            rightText: state.phone.ownedPhone ? state.phone.ownedPhone.os : 'No phone',
            onClick: onOpenPhone,
          } satisfies HubCardItem,
        ]
      : []),
    {
      id: 'special_act',
      group: 'Life & Self-Mastery',
      icon: <Flame className="w-5 h-5 text-rose-700" />,
      iconBg: 'bg-rose-100',
      title: 'Crime & Special Careers',
      subtitle: 'Underworld rackets, heist ops, acting, music, politics & judge',
      rightText: state.specialCareer ? state.specialCareer.rankTitle : 'Explore',
      onClick: () =>
        onNavigate({ view: 'career', title: 'Special Careers', backLabel: 'Activities', initialTab: 'special' }),
    },
    {
      id: 'travel',
      group: 'Life & Self-Mastery',
      icon: <Plane className="w-5 h-5 text-sky-700" />,
      iconBg: 'bg-sky-100',
      title: 'Vacations & Emigration',
      subtitle: 'Book holiday getaways or emigrate to another country',
      rightText: (state.character.country ?? 'uk').toUpperCase(),
      onClick: () =>
        onNavigate({ view: 'travel', title: 'Travel & Emigration', backLabel: 'Activities', initialTab: 'travel' }),
    },
    {
      id: 'wellness',
      group: 'Life & Self-Mastery',
      icon: <Globe className="w-5 h-5 text-teal-700" />,
      iconBg: 'bg-teal-100',
      title: 'Therapy, Rehab & Cosmetic Clinic',
      subtitle: 'Treat addictions, attend therapy, fitness camp or cosmetic sculpting',
      rightText: (character.addictions ?? []).length > 0 ? `${character.addictions?.length} active` : 'Clinic',
      rightTone: (character.addictions ?? []).length > 0 ? 'rose' : 'default',
      onClick: () =>
        onNavigate({ view: 'travel', title: 'Wellness & Rehab Clinic', backLabel: 'Activities', initialTab: 'wellness' }),
    },
    {
      id: 'wardrobe',
      group: 'Life & Self-Mastery',
      icon: <Shirt className="w-5 h-5 text-indigo-700" />,
      iconBg: 'bg-indigo-100',
      title: 'Wardrobe & Dress Style',
      subtitle: 'Equip casual, suit, scrubs, robe, uniform or luxury outfits',
      rightText: character.appearance?.wardrobe ?? 'casual',
      onClick: () =>
        onNavigate({ view: 'travel', title: 'Wardrobe Styling', backLabel: 'Activities', initialTab: 'wardrobe' }),
    },
    {
      id: 'challenges',
      group: 'Life & Self-Mastery',
      icon: <Trophy className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Life Challenges Checklist',
      subtitle: 'Complete milestone challenges and earn lifetime ribbons',
      rightText: `${(state.completedChallenges ?? []).length} done`,
      rightTone: 'emerald',
      onClick: () =>
        onNavigate({ view: 'travel', title: 'Life Challenges', backLabel: 'Activities', initialTab: 'challenges' }),
    },
    {
      id: 'charity',
      group: 'Life & Self-Mastery',
      icon: <HeartHandshake className="w-5 h-5 text-emerald-700" />,
      iconBg: 'bg-emerald-100',
      title: 'Charity Foundation & Philanthropy',
      subtitle: 'Endow a family foundation, build hospital wings & raise Karma',
      rightText: `Karma ${character.karma ?? 50}`,
      rightTone: 'emerald',
      onClick: () =>
        onNavigate({ view: 'mega', title: 'Charity Foundation', backLabel: 'Activities', initialTab: 'charity' }),
    },
    {
      id: 'mental',
      group: 'Life & Self-Mastery',
      icon: <Brain className="w-5 h-5 text-teal-700" />,
      iconBg: 'bg-teal-100',
      title: 'Mental Health, Stress & Retreats',
      subtitle: 'Track stress & burnout, journal, meditate or take a sabbatical',
      rightText: `${character.stress ?? 15}% Stress`,
      onClick: () =>
        onNavigate({ view: 'mega', title: 'Mental Health & Retreats', backLabel: 'Activities', initialTab: 'mental' }),
    },
    {
      id: 'legacy_act',
      group: 'Life & Self-Mastery',
      icon: <Award className="w-5 h-5 text-amber-700" />,
      iconBg: 'bg-amber-100',
      title: 'Legacy, Net Worth & Achievements',
      subtitle: 'View lifetime balance sheet, will allocation & unlocked trophies',
      rightText: `${state.unlockedAchievements.length} badges`,
      onClick: () => onNavigate({ view: 'legacy', title: 'Legacy & Achievements', backLabel: 'Activities' }),
    },
    {
      id: 'retire',
      group: 'Life & Self-Mastery',
      icon: <CreditCard className="w-5 h-5 text-slate-700" />,
      iconBg: 'bg-slate-100',
      title: character.isRetired ? 'Already Retired' : 'Retire',
      subtitle: 'Requires Age 55+ or $500,000+ net worth',
      rightText: character.isRetired ? 'Retired' : 'Pension',
      onClick: () => runSelfActivity('retire', 'Processed retirement request.'),
    },
  ];

  const q = search.trim().toLowerCase();
  const visible = items.filter((i) => {
    if (groupFilter !== 'All' && i.group !== groupFilter) return false;
    if (!q) return true;
    return `${i.title} ${i.subtitle} ${i.group}`.toLowerCase().includes(q);
  });
  const groups = Array.from(new Set(visible.map((i) => i.group)));

  return (
    <div className="h-full overflow-y-auto custom-scroll space-y-4 pr-0.5">
      {/* Active Illnesses Inline Medical Desk */}
      {conditions.length > 0 && (
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-rose-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Active Medical Conditions ({conditions.length})
            </span>
            <span className="text-rose-700 font-medium">
              {hasHealthIns ? 'Insured (75% off)' : 'Uninsured'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {conditions.map((cond) => {
              const cost = Math.max(20, Math.round(cond.treatmentCost * (hasHealthIns ? 0.25 : 1)));
              return (
                <div
                  key={cond.id}
                  className="bg-white rounded-xl border border-rose-200 p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {cond.name} ({cond.severity})
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{cond.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={!character.isAlive || cond.treatedThisMonth}
                    onClick={() => {
                      const res = treatHealthCondition(state, cond.id, primaryAccId);
                      if (!res.ok) return onToast(res.error || 'Treatment failed', true);
                      onUpdate(res.state);
                      onToast(res.cured ? `Cured ${cond.name}!` : `Treated ${cond.name}.`);
                    }}
                    className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold font-mono-num shrink-0 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {cond.treatedThisMonth ? 'Treated' : `Treat ${formatMoney(cost)}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mind & Body Quick Self-Care Deck + Search */}
      <div className="studio-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-xs font-bold text-slate-900">1-Tap Mind &amp; Body Self-Care</h3>
            <p className="text-[11px] text-slate-500">Boost Health, Smarts, Looks &amp; Energy instantly</p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setShowSkills((v) => !v)}
              className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Stethoscope className="w-3.5 h-3.5 text-sky-700" />
              <span>{showSkills ? 'Hide Skills' : 'View Skills'}</span>
            </button>
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search activities..."
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => runSelfActivity('doctor', 'Visited medical clinic (+12 Health)!')}
            className="min-h-[54px] p-2.5 rounded-xl bg-rose-50/60 hover:bg-rose-50 border border-rose-200/80 text-left flex items-center gap-2.5 cursor-pointer"
          >
            <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">Doctor</div>
              <div className="text-[10px] font-mono-num text-rose-700">{character.health}% HP</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => runSelfActivity('gym', 'Completed workout (+4 Health, +4 Fitness)!')}
            className="min-h-[54px] p-2.5 rounded-xl bg-emerald-50/60 hover:bg-emerald-50 border border-emerald-200/80 text-left flex items-center gap-2.5 cursor-pointer"
          >
            <Dumbbell className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">Gym</div>
              <div className="text-[10px] font-mono-num text-emerald-700">Fit {character.skills.fitness}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              runSelfActivity(
                'study',
                `Studied finance & tech (+3 Smarts)! (${Math.max(0, studiesLeft - 1)}/${MAX_STUDIES_PER_YEAR} left)`
              )
            }
            className="min-h-[54px] p-2.5 rounded-xl bg-sky-50/60 hover:bg-sky-50 border border-sky-200/80 text-left flex items-center gap-2.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-sky-700 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">Study</div>
              <div className="text-[10px] font-mono-num text-sky-700">
                {character.intelligence}% IQ · {studiesLeft}/{MAX_STUDIES_PER_YEAR}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => runSelfActivity('groom', 'Fresh grooming (+3 Looks, +4 Happy)!')}
            className="min-h-[54px] p-2.5 rounded-xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200/80 text-left flex items-center gap-2.5 cursor-pointer"
          >
            <Scissors className="w-4 h-4 text-amber-700 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">Salon</div>
              <div className="text-[10px] font-mono-num text-amber-700">{character.looks}% Looks</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => runSelfActivity('relax', 'Rested (+35% Energy)!')}
            className="min-h-[54px] p-2.5 rounded-xl bg-indigo-50/60 hover:bg-indigo-50 border border-indigo-200/80 text-left flex items-center gap-2.5 cursor-pointer col-span-2 sm:col-span-1"
          >
            <Moon className="w-4 h-4 text-indigo-700 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">Rest</div>
              <div className="text-[10px] font-mono-num text-indigo-700">{character.energy}% Energy</div>
            </div>
          </button>
        </div>

        {showSkills && (
          <div className="pt-2 border-t border-slate-100 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {Object.entries(character.skills).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-500 capitalize">{k}</div>
                <div className="text-sm font-bold text-slate-900 font-mono-num">{v}</div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          {(['All', 'Crime & Black Ops', 'Empire, Fame & Crisis', 'Life & Self-Mastery'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setGroupFilter(tab)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                groupFilter === tab ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {groups.map((grp) => (
        <section key={grp} className="space-y-2">
          <h3 className="text-xs font-bold text-slate-600 px-1">{grp}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {visible
              .filter((i) => i.group === grp)
              .map((item) => (
                <HubTile key={item.id} {...item} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
};
