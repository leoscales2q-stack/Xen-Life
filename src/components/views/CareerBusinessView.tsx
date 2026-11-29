import React, { useState } from 'react';
import {
  FREELANCE_GIGS,
  LICENSES_CATALOG,
  SPECIAL_CAREER_BRANCHES,
  SPECIAL_CAREER_DEFS,
} from '../../data/careersAndEventsData';
import { BUSINESS_TEMPLATES, EDUCATION_RANK } from '../../data/worldData';
import {
  acquireCompetitor,
  expandBusinessBranch,
  investigateLegalClue,
  launchBusinessProduct,
  openLawyerCourtroom,
  performAdvancedBusinessOp,
  performMilitaryAction,
  pitchB2BContract,
  refreshLawyerCases,
  runBusinessMarketingCampaign,
  runTeamMoraleRetreat,
  selectLegalTheory,
  setBusinessWageTier,
  settleLegalCase,
} from '../../engine/expansionEngine';
import {
  applyForJob,
  formatMoney,
  getAvailableJobs,
  joinSpecialCareer,
  leaveSpecialCareer,
  manageBusiness,
  performFreelanceGig,
  performSpecialCareerAction,
  startBusiness,
  workHarderOrPromote,
} from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import { CareerOverhaulsPanel } from './CareerOverhaulsPanel';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  FileSearch,
  Gavel,
  Hammer,
  KeyRound,
  Rocket,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: 'jobs' | 'freelance' | 'special' | 'business';
  lockedSection?: boolean;
}

export const CareerBusinessView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection = false,
}) => {
  const [tab, setTab] = useState<'jobs' | 'freelance' | 'special' | 'business'>(initialTab ?? 'jobs');
  const [jobFilter, setJobFilter] = useState<'all' | 'full' | 'part'>('all');
  const [jobSearch, setJobSearch] = useState('');
  const [jobQualifiedOnly, setJobQualifiedOnly] = useState(false);
  const [freelanceSearch, setFreelanceSearch] = useState('');
  const [freelanceQualifiedOnly, setFreelanceQualifiedOnly] = useState(false);
  const [specialSearch, setSpecialSearch] = useState('');
  const [specialQualifiedOnly, setSpecialQualifiedOnly] = useState(false);
  const [bizName, setBizName] = useState('');
  const [selectedTpl, setSelectedTpl] = useState(BUSINESS_TEMPLATES[0].id);
  const [bizSubTabs, setBizSubTabs] = useState<Record<string, 'ops' | 'rd' | 'growth' | 'staff'>>({});
  const [productNames, setProductNames] = useState<Record<string, string>>({});
  const [productTiers, setProductTiers] = useState<Record<string, 'MVP' | 'Flagship' | 'Enterprise'>>({});
  const [creativeTitle, setCreativeTitle] = useState('');
  const [specialFilter, setSpecialFilter] = useState<string>('All');

  const primaryAcc = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const availableJobs = getAvailableJobs(state);
  const ownedLicenses = state.character.licenses ?? [];
  const filteredJobs = availableJobs.filter((j) => {
    if (jobFilter === 'full' && j.isPartTime) return false;
    if (jobFilter === 'part' && !j.isPartTime) return false;
    if (jobSearch.trim()) {
      const q = jobSearch.trim().toLowerCase();
      if (!`${j.title} ${j.company} ${j.industry}`.toLowerCase().includes(q)) return false;
    }
    if (jobQualifiedOnly) {
      const ageOk = state.character.age >= j.minAge;
      const eduOk = EDUCATION_RANK[state.character.education] >= EDUCATION_RANK[j.requiredEducation];
      const skillOk = !j.requiredSkill || state.character.skills[j.requiredSkill.key] >= j.requiredSkill.min;
      const licOk = !j.requiredLicense || ownedLicenses.includes(j.requiredLicense);
      if (!ageOk || !eduOk || !skillOk || !licOk) return false;
    }
    return true;
  });

  const sc = state.specialCareer;

  const handleSpecialAction = (
    action: string,
    payload?: {
      title?: string;
      opId?: string;
      caseId?: string;
      verdict?: 'guilty' | 'not_guilty' | 'dismiss';
      branch?: string;
      severity?: 'lenient' | 'standard' | 'maximum';
    }
  ) => {
    const res = performSpecialCareerAction(state, action, payload);
    if (!res.ok) {
      if (res.state !== state) onUpdate(res.state);
      return onToast(res.error || 'Action failed', true);
    }
    onUpdate(res.state);
    if (payload?.title !== undefined) setCreativeTitle('');
    if (res.message) onToast(res.message);
  };

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {!lockedSection && (
        <div className="flex items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200/90 p-1.5 shrink-0">
          <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar flex-1 sm:flex-none">
            {[
              { id: 'jobs' as const, label: `Jobs (${availableJobs.length})` },
              { id: 'freelance' as const, label: `Freelance (${FREELANCE_GIGS.length})` },
              { id: 'special' as const, label: sc ? `Special · ${sc.rankTitle}` : 'Special Careers' },
              { id: 'business' as const, label: `Businesses (${state.businesses.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                  tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="hidden sm:block text-xs text-slate-500 px-2 truncate">
            Edu: <strong className="text-slate-800">{state.character.education}</strong>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto custom-scroll pr-1">
        {tab === 'jobs' && (
          <div className="space-y-3">
            {/* Active Job Card */}
            {state.job ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {state.job.company} · {state.job.industry} · Rank {state.job.promotionTier}/{state.job.maxPromotionTier ?? 3}
                    {state.job.isPartTime ? ' · Part-Time' : ' · Full-Time'}
                  </div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">{state.job.title}</div>
                  <div className="text-xs font-mono-num text-slate-700 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>Salary: <strong className="text-emerald-700">{formatMoney(state.job.annualSalary)}/yr</strong></span>
                    <span>·</span>
                    <span>Performance: <strong>{state.job.performance}%</strong></span>
                    <span>·</span>
                    <span>Tenure: <strong>{state.job.monthsWorked} mo</strong></span>
                    <span>·</span>
                    <span>
                      Raises Used:{' '}
                      <strong>
                        {state.job.raisesGranted ?? 0}/{state.job.maxRaises ?? (state.job.isPartTime ? 1 : 2)}
                      </strong>
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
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
                    Work Harder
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
                    Ask for Raise ({state.job.raisesGranted ?? 0}/{state.job.maxRaises ?? (state.job.isPartTime ? 1 : 2)})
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
                    Seek Promotion
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate({ ...state, job: null });
                      onToast('Resigned from position.');
                    }}
                    className="h-9 px-3.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                  >
                    Resign
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 text-xs text-slate-600">
                <Briefcase className="w-5 h-5 text-slate-400 shrink-0" />
                <span>You are currently unemployed. Browse this year&apos;s open full-time &amp; part-time roles below.</span>
              </div>
            )}

            {/* Annual Job Market Header, Search & Filter */}
            <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                <strong className="text-slate-900 font-mono-num">{state.jobMarketYear ?? state.economy.year} Job Market</strong>{' '}
                · {state.economy.cycle} Cycle · Edu: <strong className="text-slate-800">{state.character.education}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Search title or company..."
                    className="h-8 pl-8 pr-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-44"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setJobQualifiedOnly((q) => !q)}
                  className={`h-8 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    jobQualifiedOnly
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Qualified Only
                </button>
                <select
                  aria-label="Filter job type"
                  value={jobFilter}
                  onChange={(e) => setJobFilter(e.target.value as 'all' | 'full' | 'part')}
                  className="h-8 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
                >
                  <option value="all">All Roles ({availableJobs.length})</option>
                  <option value="full">Full-Time Only</option>
                  <option value="part">Part-Time Only</option>
                </select>
              </div>
            </div>

            {/* Job Board */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredJobs.length === 0 && (
                <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-5 text-center text-xs text-slate-500">
                  No jobs match your search &amp; qualification filter.
                </div>
              )}
              {filteredJobs.map((job) => {
                const ageOk = state.character.age >= job.minAge;
                const eduOk = EDUCATION_RANK[state.character.education] >= EDUCATION_RANK[job.requiredEducation];
                const skillOk =
                  !job.requiredSkill || state.character.skills[job.requiredSkill.key] >= job.requiredSkill.min;
                const licOk = !job.requiredLicense || ownedLicenses.includes(job.requiredLicense);
                const licName = job.requiredLicense
                  ? LICENSES_CATALOG.find((l) => l.id === job.requiredLicense)?.name
                  : null;
                const qualified = ageOk && eduOk && skillOk && licOk && (state.character.prisonMonthsLeft ?? 0) <= 0;
                const isCurrent = state.job?.id === job.id;

                return (
                  <div key={job.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{job.industry}</span>
                        <span className="font-mono-num">
                          {job.isPartTime ? 'Part-Time · ' : ''}
                          {job.hoursPerWeek}h/wk
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{job.title}</div>
                      <div className="text-xs text-slate-500">{job.company}</div>
                      <p className="text-xs text-slate-600 mt-2">{job.description}</p>
                      <div className="mt-3 text-xs font-mono-num space-y-0.5">
                        <div className="font-bold text-emerald-700">
                          {formatMoney(job.annualSalary)} / year
                          {job.signingBonus ? ` (+${formatMoney(job.signingBonus)} bonus)` : ''}
                        </div>
                        <div className="text-slate-500">
                          Age {job.minAge}+ · {job.requiredEducation}
                          {job.requiredSkill ? ` · ${job.requiredSkill.key} ${job.requiredSkill.min}+` : ''}
                        </div>
                        {licName && (
                          <div className={`flex items-center gap-1 ${licOk ? 'text-emerald-700' : 'text-rose-600'}`}>
                            <KeyRound className="w-3 h-3 shrink-0" />
                            <span>{licName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isCurrent || !qualified}
                      onClick={() => {
                        const res = applyForJob(state, job);
                        if (!res.ok) return onToast(res.error || 'Application rejected', true);
                        onUpdate(res.state);
                        onToast(`Hired as ${job.title}!`);
                      }}
                      className="mt-3 h-9 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {isCurrent ? 'Current Job' : qualified ? 'Apply & Accept' : 'Requirements Not Met'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'freelance' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                On-demand freelance gigs anytime without quitting your main job. ·{' '}
                <strong className="font-mono-num text-slate-900">Energy: {state.character.energy}%</strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={freelanceSearch}
                    onChange={(e) => setFreelanceSearch(e.target.value)}
                    placeholder="Search gig..."
                    className="h-8 pl-8 pr-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-40"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setFreelanceQualifiedOnly((q) => !q)}
                  className={`h-8 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    freelanceQualifiedOnly
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Qualified Only
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FREELANCE_GIGS.filter((gig) => {
                if (freelanceSearch.trim()) {
                  const q = freelanceSearch.trim().toLowerCase();
                  if (!`${gig.title} ${gig.client} ${gig.category}`.toLowerCase().includes(q)) return false;
                }
                if (freelanceQualifiedOnly) {
                  const ageOk = state.character.age >= gig.minAge;
                  const skillOk =
                    !gig.requiredSkill || state.character.skills[gig.requiredSkill.key] >= gig.requiredSkill.min;
                  const licOk = !gig.requiredLicense || ownedLicenses.includes(gig.requiredLicense);
                  if (!ageOk || !skillOk || !licOk) return false;
                }
                return true;
              }).map((gig) => {
                const ageOk = state.character.age >= gig.minAge;
                const skillOk =
                  !gig.requiredSkill || state.character.skills[gig.requiredSkill.key] >= gig.requiredSkill.min;
                const licOk = !gig.requiredLicense || ownedLicenses.includes(gig.requiredLicense);
                const energyOk = state.character.energy >= gig.energyCost;
                const licName = gig.requiredLicense
                  ? LICENSES_CATALOG.find((l) => l.id === gig.requiredLicense)?.name
                  : null;
                const ready = ageOk && skillOk && licOk && energyOk && (state.character.prisonMonthsLeft ?? 0) <= 0;

                return (
                  <div key={gig.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-sky-700">{gig.category}</span>
                        <span className="font-mono-num">-{gig.energyCost} Energy</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{gig.title}</div>
                      <div className="text-xs text-slate-500">{gig.client}</div>
                      <p className="text-xs text-slate-600 mt-1.5">{gig.description}</p>
                      <div className="mt-2.5 text-xs font-mono-num space-y-0.5">
                        <div className="font-bold text-emerald-700">
                          Pay: {formatMoney(gig.payMin)} – {formatMoney(gig.payMax)}
                        </div>
                        <div className="text-slate-500">
                          Age {gig.minAge}+
                          {gig.requiredSkill ? ` · ${gig.requiredSkill.key} ${gig.requiredSkill.min}+` : ''}
                          {licName ? ` · ${licName}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        const res = performFreelanceGig(state, gig.id);
                        if (!res.ok) return onToast(res.error || 'Gig unavailable', true);
                        onUpdate(res.state);
                        onToast(`Completed gig for ${formatMoney(res.payout ?? 0)}!`);
                      }}
                      className="mt-3 h-9 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      {!ageOk || !skillOk || !licOk ? 'Locked' : !energyOk ? 'Low Energy' : 'Work Gig'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'special' && (
          <div className="space-y-3">
            {/* Active Special Career Studio */}
            {sc && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                      Active Special Career · Tier {sc.level}/5
                    </div>
                    <div className="text-lg font-bold text-slate-900">{sc.rankTitle}</div>
                    <div className="text-xs font-mono-num text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>Retainer: <strong className="text-emerald-700">{formatMoney(sc.monthlyBasePay)}/mo</strong></span>
                      <span>· Rep <strong>{sc.reputation}%</strong></span>
                      <span>· Active {sc.monthsActive} mo</span>
                      {sc.subBranch && <span>· {sc.subBranch}</span>}
                      {sc.id === 'judge' && <span>· Trials {sc.trialsPresided}</span>}
                      {['detective', 'pi', 'fbi', 'cia', 'lawyer', 'astronaut', 'surgeon', 'business_mogul'].includes(sc.id) && (
                        <span>· Ops/Deals {sc.casesSolved}</span>
                      )}
                      {sc.id === 'sports' && <span>· Record {sc.wins ?? 0}W-{sc.losses ?? 0}L</span>}
                      {(sc.awards ?? 0) > 0 && <span>· Awards {sc.awards}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {['music', 'writer', 'actor', 'influencer', 'sports'].includes(sc.id) && (
                      <button
                        type="button"
                        disabled={!!sc.hasAgent}
                        onClick={() => handleSpecialAction('hire_agent')}
                        className={`h-8 px-3 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                          sc.hasAgent
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 cursor-default'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        {sc.hasAgent ? 'Agent Signed (+20%)' : 'Hire Agent ($2,500)'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate(leaveSpecialCareer(state));
                        onToast('Stepped down from special career.');
                      }}
                      className="h-8 px-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                    >
                      Leave Career
                    </button>
                  </div>
                </div>

                <CareerOverhaulsPanel state={state} onUpdate={onUpdate} onToast={onToast} />

                {/* BOOK WRITER */}
                {sc.id === 'writer' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor="book-genre-select" className="font-semibold text-slate-500 shrink-0">
                        Genre:
                      </label>
                      <select
                        id="book-genre-select"
                        value={sc.subBranch || 'Thriller / Crime'}
                        onChange={(e) => handleSpecialAction('set_branch', { branch: e.target.value })}
                        className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 sm:max-w-xs flex-1"
                      >
                        {SPECIAL_CAREER_BRANCHES.bookGenres.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Novel or non-fiction title..."
                        value={creativeTitle}
                        onChange={(e) => setCreativeTitle(e.target.value)}
                        className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleSpecialAction('draft_book', { title: creativeTitle, branch: sc.subBranch })}
                        className="h-9 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Publish Book
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpecialAction('book_tour')}
                        className="h-9 px-3 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Signing Tour
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpecialAction('film_rights')}
                        className="h-9 px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Sell Film Rights
                      </button>
                    </div>
                  </div>
                )}

                {/* LAWYER — INTERACTIVE CASE SOLVING & COURTROOM TRIALS */}
                {sc.id === 'lawyer' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                        <label htmlFor="law-practice-select" className="font-semibold text-slate-500 shrink-0">
                          Practice Area:
                        </label>
                        <select
                          id="law-practice-select"
                          value={sc.subBranch || 'Criminal Defense'}
                          onChange={(e) => handleSpecialAction('set_branch', { branch: e.target.value })}
                          className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 sm:max-w-xs flex-1"
                        >
                          {SPECIAL_CAREER_BRANCHES.lawPractices.map((lp) => (
                            <option key={lp} value={lp}>
                              {lp}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate(refreshLawyerCases(state));
                          onToast('Pulled fresh legal client briefs onto your desk.');
                        }}
                        className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                      >
                        Take New Cases
                      </button>
                    </div>

                    {(() => {
                      const legalCases = state.activeLegalCases ?? [];
                      const openCases = legalCases.filter((lc) => lc.status === 'open');
                      const pastCases = legalCases.filter((lc) => lc.status !== 'open');
                      return (
                        <div className="space-y-2.5">
                          {openCases.length === 0 ? (
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">
                              Your active docket is clear! Click <strong>Take New Cases</strong> above to accept fresh briefs.
                            </div>
                          ) : (
                            openCases.map((lcase) => {
                              const discoveredCount = lcase.clues.filter((cl) => cl.discovered).length;
                              return (
                                <div key={lcase.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num">
                                    <span className="font-bold text-indigo-700">
                                      {lcase.docketNo} · {lcase.caseType} · Difficulty {lcase.difficulty}/5
                                    </span>
                                    <span className="font-bold text-emerald-700">
                                      Trial Fee {formatMoney(lcase.trialReward)} · Clues {discoveredCount}/4
                                    </span>
                                  </div>

                                  <div>
                                    <div className="text-sm font-bold text-slate-900">{lcase.title}</div>
                                    <div className="text-[11px] text-slate-500">
                                      Client: <strong>{lcase.clientName}</strong> · Opposing: {lcase.opposingCounsel}
                                    </div>
                                    <p className="text-xs text-slate-700 mt-1 leading-snug">{lcase.summary}</p>
                                  </div>

                                  {/* Pre-Trial Investigation / Clues */}
                                  <div className="space-y-1.5">
                                    <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                                      <FileSearch className="w-3.5 h-3.5 text-sky-600" />
                                      <span>Pre-Trial Investigation &amp; Discovery (-12 Energy per action)</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                      {lcase.clues.map((clue) => (
                                        <div
                                          key={clue.id}
                                          className={`rounded-xl border p-2.5 text-xs ${
                                            clue.discovered ? 'border-emerald-200 bg-white' : 'border-slate-200 bg-slate-100/70'
                                          }`}
                                        >
                                          {clue.discovered ? (
                                            <div className="space-y-0.5">
                                              <div className="font-bold text-emerald-800 flex items-center gap-1">
                                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                                <span>{clue.title}</span>
                                              </div>
                                              <div className="text-[11px] text-slate-600">{clue.detail}</div>
                                            </div>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const res = investigateLegalClue(state, lcase.id, clue.id);
                                                if (!res.ok) return onToast(res.error || 'Discovery failed', true);
                                                onUpdate(res.state);
                                                if (res.message) onToast(res.message);
                                              }}
                                              className="w-full min-h-[36px] text-left font-semibold text-slate-800 hover:text-sky-700 flex items-center justify-between cursor-pointer"
                                            >
                                              <span>Run {clue.method}</span>
                                              <span className="text-[10px] font-mono-num text-slate-500">Uncover Clue</span>
                                            </button>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Case Theory Deduction */}
                                  <div className="space-y-1.5">
                                    <div className="text-[11px] font-bold text-slate-600">
                                      Deduce Key Case Theory (+14% Jury Favor &amp; +25% Bonus if solved)
                                    </div>
                                    <div className="grid grid-cols-1 gap-1.5">
                                      {lcase.suspectsOrTheories.map((theory, idx) => {
                                        const selected = lcase.selectedTheoryIndex === idx;
                                        return (
                                          <button
                                            key={theory}
                                            type="button"
                                            onClick={() => onUpdate(selectLegalTheory(state, lcase.id, idx))}
                                            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-left text-xs font-medium cursor-pointer ${
                                              selected
                                                ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-semibold'
                                                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                            }`}
                                          >
                                            {idx + 1}. {theory}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Settlement vs Live Courtroom Trial */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = settleLegalCase(state, lcase.id);
                                        if (!res.ok) return onToast(res.error || 'Settlement failed', true);
                                        onUpdate(res.state);
                                        if (res.message) onToast(res.message);
                                      }}
                                      className="h-10 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold font-mono-num cursor-pointer"
                                    >
                                      Accept Settlement ({formatMoney(Math.round(lcase.settlementOffer * (1 + discoveredCount * 0.12)))})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = openLawyerCourtroom(state, lcase.id);
                                        if (!res.ok) return onToast(res.error || 'Cannot open trial', true);
                                        onUpdate(res.state);
                                      }}
                                      className="h-10 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <Gavel className="w-4 h-4" />
                                      <span>Enter Live Courtroom Trial</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}

                          {pastCases.length > 0 && (
                            <div className="text-[11px] text-slate-500 pt-1">
                              Closed Dockets: {pastCases.map((p) => `${p.docketNo} (${p.status.toUpperCase()})`).join(' · ')}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* MILITARY SERVICE TRACK */}
                {sc.id === 'military' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor="mil-branch-select" className="font-semibold text-slate-500 shrink-0">
                        Branch:
                      </label>
                      <select
                        id="mil-branch-select"
                        value={sc.subBranch || 'Army Infantry'}
                        onChange={(e) => handleSpecialAction('set_branch', { branch: e.target.value })}
                        className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 sm:max-w-xs flex-1"
                      >
                        {(SPECIAL_CAREER_BRANCHES.militaryBranches ?? ['Army Infantry', 'Air Force Flight', 'Naval Fleet', 'Cyber Defense']).map((mb) => (
                          <option key={mb} value={mb}>
                            {mb}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = performMilitaryAction(state, 'drill');
                          if (!res.ok) return onToast(res.error || 'Action failed', true);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                      >
                        Tactical Drill (+4 Fit)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = performMilitaryAction(state, 'deploy');
                          if (!res.ok) return onToast(res.error || 'Action failed', true);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Deploy Tour (+Pay)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = performMilitaryAction(state, 'officer_commission');
                          if (!res.ok) return onToast(res.error || 'Denied', true);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                      >
                        Officer School
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = performMilitaryAction(state, 'gi_benefit');
                          if (!res.ok) return onToast(res.error || 'Denied', true);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-10 px-3 rounded-xl bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        GI Grant (+$1.8k)
                      </button>
                    </div>
                  </div>
                )}

                {/* Releases / Career Milestones Catalog */}
                {sc.releases.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-600" />
                      <span>Career Credits &amp; Royalties ({formatMoney(sc.releases.reduce((s, r) => s + r.monthlyRoyalty, 0))}/mo)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {sc.releases.slice(0, 6).map((rel) => (
                        <div key={rel.id} className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-xs">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-slate-900 truncate">{rel.title}</span>
                            {rel.certification && (
                              <span className="text-[10px] font-bold text-amber-700 shrink-0">{rel.certification}</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono-num">
                            {rel.kind}{rel.genre ? ` · ${rel.genre}` : ''} ({rel.year})
                            {rel.monthlyRoyalty > 0 ? ` · +${formatMoney(rel.monthlyRoyalty)}/mo` : ` · +${formatMoney(rel.earningsTotal)}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Category Filter, Search & Qualified Only for All Special Careers */}
            <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {SPECIAL_CAREER_DEFS.length} Special Career Tracks
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={specialSearch}
                    onChange={(e) => setSpecialSearch(e.target.value)}
                    placeholder="Search career track..."
                    className="h-8 pl-8 pr-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-44"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSpecialQualifiedOnly((q) => !q)}
                  className={`h-8 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    specialQualifiedOnly
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Qualified Only
                </button>
                <select
                  aria-label="Filter special career category"
                  value={specialFilter}
                  onChange={(e) => setSpecialFilter(e.target.value)}
                  className="h-8 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
                >
                  {[
                    'All',
                    'Corporate & Venture',
                    'Entertainment & Arts',
                    'Sports',
                    'Politics & Space',
                    'Medicine',
                    'Law & Intelligence',
                    'Underworld',
                  ].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? `All Categories (${SPECIAL_CAREER_DEFS.length})` : cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Browse All Special Careers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SPECIAL_CAREER_DEFS.filter((def) => {
                if (specialFilter !== 'All' && def.category !== specialFilter) return false;
                if (specialSearch.trim()) {
                  const q = specialSearch.trim().toLowerCase();
                  if (!`${def.title} ${def.category} ${def.description}`.toLowerCase().includes(q)) return false;
                }
                if (specialQualifiedOnly) {
                  const ageOk = state.character.age >= def.minAge;
                  const eduOk = EDUCATION_RANK[state.character.education] >= EDUCATION_RANK[def.requiredEducation];
                  const skillOk =
                    !def.requiredSkill || state.character.skills[def.requiredSkill.key] >= def.requiredSkill.min;
                  const licOk = !def.requiredLicense || ownedLicenses.includes(def.requiredLicense);
                  if (!ageOk || !eduOk || !skillOk || !licOk) return false;
                }
                return true;
              }).map((def) => {
                const isActive = sc?.id === def.id;
                const ageOk = state.character.age >= def.minAge;
                const eduOk = EDUCATION_RANK[state.character.education] >= EDUCATION_RANK[def.requiredEducation];
                const skillOk =
                  !def.requiredSkill || state.character.skills[def.requiredSkill.key] >= def.requiredSkill.min;
                const licOk = !def.requiredLicense || ownedLicenses.includes(def.requiredLicense);
                const licName = def.requiredLicense
                  ? LICENSES_CATALOG.find((l) => l.id === def.requiredLicense)?.name
                  : null;
                const qualified = ageOk && eduOk && skillOk && licOk && (state.character.prisonMonthsLeft ?? 0) <= 0;

                return (
                  <div
                    key={def.id}
                    className={`bg-white rounded-2xl border p-3.5 flex flex-col justify-between ${
                      isActive ? 'border-sky-500 ring-1 ring-sky-500' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-sky-700 flex items-center gap-1">
                          {def.id === 'judge' ? (
                            <Scale className="w-3.5 h-3.5" />
                          ) : def.id === 'criminal' ? (
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                          ) : def.id === 'astronaut' ? (
                            <Rocket className="w-3.5 h-3.5 text-indigo-600" />
                          ) : def.id === 'surgeon' ? (
                            <Stethoscope className="w-3.5 h-3.5 text-rose-600" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          {def.category}
                        </span>
                        <span className="font-mono-num">
                          {def.baseMonthlyRetainer > 0 ? `${formatMoney(def.baseMonthlyRetainer)}/mo` : 'Commission / Haul'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{def.title}</div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-snug">{def.description}</p>
                      <div className="mt-2.5 text-[11px] font-mono-num text-slate-500 space-y-0.5">
                        <div>
                          Age {def.minAge}+ · {def.requiredEducation === 'None' ? 'Any Edu' : def.requiredEducation}
                          {def.requiredSkill ? ` · ${def.requiredSkill.key} ${def.requiredSkill.min}+` : ''}
                        </div>
                        {licName && (
                          <div className={licOk ? 'text-emerald-700' : 'text-rose-600'}>
                            License: {licName}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isActive || !qualified}
                      onClick={() => {
                        const res = joinSpecialCareer(state, def.id);
                        if (!res.ok) return onToast(res.error || 'Cannot enter career', true);
                        onUpdate(res.state);
                        onToast(`Entered ${def.title}!`);
                      }}
                      className="mt-3 h-9 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {isActive ? 'Active Track' : qualified ? `Enter ${def.title}` : 'Requirements Not Met'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'business' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 space-y-3">
              {state.businesses.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 text-center text-xs text-slate-500">
                  <Building2 className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                  <div className="font-bold text-slate-800 text-sm mb-1">No Ventures Yet</div>
                  Launch a company on the right to oversee R&amp;D product lines, B2B contracts, regional branches, staff morale, M&amp;A buyouts, and IPO listings.
                </div>
              ) : (
                state.businesses.map((biz) => {
                  const subTab = bizSubTabs[biz.id] ?? 'ops';
                  const morale = biz.morale ?? 76;
                  const branches = biz.branches ?? 1;
                  const wageTier = biz.wageTier ?? 'Competitive';
                  const products = biz.products ?? [];
                  const prodName = productNames[biz.id] ?? '';
                  const prodTier = productTiers[biz.id] ?? 'Flagship';
                  const branchCost = Math.round(16000 * Math.pow(1.4, branches - 1));
                  const buyoutCost = Math.max(24000, Math.round(biz.valuation * 0.42));

                  return (
                    <div key={biz.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-slate-500 font-mono-num">
                            {biz.industry} · Lvl {biz.level} · {branches} {branches === 1 ? 'Branch' : 'Branches'} · Val {formatMoney(biz.valuation)}
                          </div>
                          <div className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                            <span>{biz.name}</span>
                            {biz.isPublicIPO && (
                              <span className="text-xs font-mono-num font-bold text-indigo-700">
                                ${biz.stockTicker} ${(biz.sharePrice ?? 25).toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className={`text-sm font-bold font-mono-num ${biz.lastMonthProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {biz.lastMonthProfit >= 0 ? '+' : ''}
                          {formatMoney(biz.lastMonthProfit)}/mo
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num bg-slate-50 rounded-xl p-2.5 border border-slate-200/60">
                        <div>
                          <span className="text-slate-500 block text-[10px] font-sans">Revenue</span>
                          <strong className="text-slate-900">{formatMoney(biz.monthlyRevenue)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] font-sans">Expenses</span>
                          <strong className="text-slate-900">{formatMoney(biz.monthlyExpenses)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] font-sans">Staff · Morale</span>
                          <strong className={morale >= 65 ? 'text-emerald-700' : morale < 35 ? 'text-rose-600' : 'text-amber-700'}>
                            {biz.employees} · {morale}%
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] font-sans">Rep · Contracts</span>
                          <strong className="text-slate-900">
                            {biz.reputation}% · {biz.contractsCompleted ?? 0}
                          </strong>
                        </div>
                      </div>

                      {biz.isPublicIPO && (biz.shareHistory?.length ?? 0) >= 2 && (
                        <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-xl p-2.5 flex items-center justify-between gap-3">
                          <div className="text-[11px] text-indigo-950">
                            <div className="font-bold">Public Equity · ${biz.stockTicker}</div>
                            <div className="font-mono-num text-indigo-700">
                              Quarterly founder dividend active (35% profit share)
                            </div>
                          </div>
                          <svg viewBox="0 0 120 32" className="w-28 h-8 shrink-0">
                            {(() => {
                              const pts = biz.shareHistory!;
                              const minP = Math.min(...pts);
                              const maxP = Math.max(...pts);
                              const span = Math.max(1, maxP - minP);
                              const poly = pts
                                .map((p, idx) => {
                                  const x = (idx / (pts.length - 1)) * 116 + 2;
                                  const y = 28 - ((p - minP) / span) * 24;
                                  return `${x},${y}`;
                                })
                                .join(' ');
                              return (
                                <polyline
                                  fill="none"
                                  stroke="#4338ca"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  points={poly}
                                />
                              );
                            })()}
                          </svg>
                        </div>
                      )}

                      {/* Executive HQ Sub-Tabs */}
                      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                        {(
                          [
                            { id: 'ops', label: 'Ops & M&A' },
                            { id: 'rd', label: `R&D (${products.length})` },
                            { id: 'growth', label: 'Growth & B2B' },
                            { id: 'staff', label: 'Staff & Pay' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setBizSubTabs((prev) => ({ ...prev, [biz.id]: t.id }))}
                            className={`flex-1 h-8 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                              subTab === t.id ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {subTab === 'ops' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const res = manageBusiness(state, biz.id, 'expand', primaryAcc);
                              if (!res.ok) return onToast(res.error || 'Cannot expand', true);
                              onUpdate(res.state);
                              onToast(`${biz.name} leveled up!`);
                            }}
                            className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <TrendingUp className="w-3.5 h-3.5" /> Level Up ({formatMoney(biz.valuation * 0.35)})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = expandBusinessBranch(state, biz.id, primaryAcc);
                              if (!res.ok) return onToast(res.error || 'Cannot open branch', true);
                              onUpdate(res.state);
                              onToast(res.message || 'Branch opened!');
                            }}
                            className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            +Branch ({formatMoney(branchCost)})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = acquireCompetitor(state, biz.id, primaryAcc);
                              if (!res.ok) return onToast(res.error || 'M&A failed', true);
                              onUpdate(res.state);
                              onToast(res.message || 'Competitor acquired!');
                            }}
                            className="h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            M&amp;A Buyout ({formatMoney(buyoutCost)})
                          </button>
                          <button
                            type="button"
                            disabled={!!biz.isPublicIPO}
                            onClick={() => {
                              const res = performAdvancedBusinessOp(state, biz.id, 'take_public_ipo', primaryAcc);
                              if (!res.ok) return onToast(res.error || 'IPO requirements not met', true);
                              onUpdate(res.state);
                              if (res.message) onToast(res.message);
                            }}
                            className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer disabled:bg-indigo-50 disabled:text-indigo-800"
                          >
                            {biz.isPublicIPO ? `Listed $${biz.stockTicker}` : 'Take Public (IPO)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = manageBusiness(state, biz.id, 'sell', primaryAcc);
                              onUpdate(res.state);
                              onToast(`Sold ${biz.name}!`);
                            }}
                            className="h-9 px-3 rounded-xl border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold cursor-pointer"
                          >
                            Exit / Sell
                          </button>
                        </div>
                      )}

                      {subTab === 'rd' && (
                        <div className="space-y-2.5">
                          <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-2.5 space-y-2">
                            <div className="text-xs font-bold text-slate-800">R&amp;D Product Pipeline</div>
                            <div className="flex flex-wrap gap-2">
                              <input
                                type="text"
                                placeholder={`e.g. ${biz.industry} Pro Suite`}
                                value={prodName}
                                onChange={(e) => setProductNames((p) => ({ ...p, [biz.id]: e.target.value }))}
                                className="flex-1 min-w-[140px] h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                              />
                              <select
                                aria-label="Product launch tier"
                                value={prodTier}
                                onChange={(e) =>
                                  setProductTiers((p) => ({
                                    ...p,
                                    [biz.id]: e.target.value as 'MVP' | 'Flagship' | 'Enterprise',
                                  }))
                                }
                                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                              >
                                <option value="MVP">MVP ($2,500)</option>
                                <option value="Flagship">Flagship ($6,500)</option>
                                <option value="Enterprise">Enterprise ($14,000)</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = launchBusinessProduct(state, biz.id, prodName, prodTier, primaryAcc);
                                  if (!res.ok) return onToast(res.error || 'Launch failed', true);
                                  onUpdate(res.state);
                                  setProductNames((p) => ({ ...p, [biz.id]: '' }));
                                  onToast(res.message || 'Launched product!');
                                }}
                                className="h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                Ship Product
                              </button>
                            </div>
                          </div>
                          {products.length > 0 && (
                            <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scroll pr-1">
                              {products.map((prod) => (
                                <div
                                  key={prod.id}
                                  className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2"
                                >
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 truncate">{prod.name}</div>
                                    <div className="text-[11px] text-slate-500 font-mono-num">
                                      {prod.tier} · {prod.quality}% Quality · Yr {prod.launchedYear}
                                    </div>
                                  </div>
                                  <span className="font-mono-num font-bold text-emerald-700 shrink-0">
                                    +{formatMoney(prod.monthlyBoost)}/mo
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {subTab === 'growth' && (
                        <div className="space-y-2.5">
                          {(biz.campaignMonthsLeft ?? 0) > 0 && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 font-mono-num">
                              Active: <strong>{biz.activeCampaign}</strong> · {biz.campaignMonthsLeft}m left
                            </div>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const res = runBusinessMarketingCampaign(state, biz.id, 'Social', primaryAcc);
                                if (!res.ok) return onToast(res.error || 'Campaign failed', true);
                                onUpdate(res.state);
                                onToast(res.message || 'Social Blitz live!');
                              }}
                              className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                            >
                              Social Blitz ($2.2k)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = runBusinessMarketingCampaign(state, biz.id, 'Billboard', primaryAcc);
                                if (!res.ok) return onToast(res.error || 'Campaign failed', true);
                                onUpdate(res.state);
                                onToast(res.message || 'Billboards live!');
                              }}
                              className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                            >
                              Billboards ($5.2k)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = runBusinessMarketingCampaign(state, biz.id, 'Global', primaryAcc);
                                if (!res.ok) return onToast(res.error || 'Campaign failed', true);
                                onUpdate(res.state);
                                onToast(res.message || 'Global launch live!');
                              }}
                              className="h-9 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                            >
                              Global ($11.5k)
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const res = pitchB2BContract(state, biz.id);
                                if (!res.ok) {
                                  if (res.state !== state) onUpdate(res.state);
                                  return onToast(res.error || 'Pitch lost', true);
                                }
                                onUpdate(res.state);
                                onToast(res.message || 'Won B2B Contract!');
                              }}
                              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                            >
                              Pitch B2B Contract (-16 Energy)
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdate(manageBusiness(state, biz.id, 'marketing_up', primaryAcc).state)}
                              className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold font-mono-num cursor-pointer"
                            >
                              +$300/mo Ads (${biz.marketingBudget})
                            </button>
                          </div>
                        </div>
                      )}

                      {subTab === 'staff' && (
                        <div className="space-y-2.5">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-slate-700">Team Morale &amp; Productivity</span>
                              <span className="font-mono-num font-bold text-slate-900">{morale}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  morale >= 65 ? 'bg-emerald-500' : morale >= 35 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${morale}%` }}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            {(['Frugal', 'Competitive', 'Generous'] as const).map((tier) => (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => {
                                  onUpdate(setBusinessWageTier(state, biz.id, tier));
                                  onToast(`Pay tier set to ${tier}!`);
                                }}
                                className={`h-9 rounded-xl border text-xs font-semibold cursor-pointer ${
                                  wageTier === tier
                                    ? 'bg-slate-900 border-slate-900 text-white'
                                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                {tier} Pay
                              </button>
                            ))}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => onUpdate(manageBusiness(state, biz.id, 'hire', primaryAcc).state)}
                              className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" /> Hire (+1)
                            </button>
                            <button
                              type="button"
                              disabled={biz.employees <= 1}
                              onClick={() => onUpdate(manageBusiness(state, biz.id, 'fire', primaryAcc).state)}
                              className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer disabled:opacity-40"
                            >
                              Downsize (-1)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = runTeamMoraleRetreat(state, biz.id, primaryAcc);
                                if (!res.ok) return onToast(res.error || 'Retreat failed', true);
                                onUpdate(res.state);
                                onToast(res.message || 'Morale boosted!');
                              }}
                              className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-mono-num cursor-pointer"
                            >
                              Team Retreat ({formatMoney(900 + biz.employees * 180)})
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 h-fit">
              <h3 className="text-sm font-bold text-slate-900">Launch New Business</h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Company Name</label>
                <input
                  type="text"
                  placeholder="e.g. Mercer Tech Labs"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto custom-scroll pr-1">
                {BUSINESS_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTpl(tpl.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer ${
                      selectedTpl === tpl.id ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{tpl.name}</span>
                      <span className="font-mono-num">{formatMoney(tpl.startupCost)}</span>
                    </div>
                    <div className="text-slate-500 mt-0.5">{tpl.description}</div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = startBusiness(state, selectedTpl, bizName, primaryAcc);
                  if (!res.ok) return onToast(res.error || 'Cannot start business', true);
                  onUpdate(res.state);
                  setBizName('');
                  onToast('Business launched!');
                }}
                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Incorporate &amp; Fund Business
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
