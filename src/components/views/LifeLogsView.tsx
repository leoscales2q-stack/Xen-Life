import React, { useMemo, useState } from 'react';
import { GameState, LifeLogEntry } from '../../types/game';
import {
  ArrowUpDown,
  Award,
  Briefcase,
  Gavel,
  GraduationCap,
  HeartPulse,
  Landmark,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';

interface Props {
  state: GameState;
}

type TimelineFilter =
  | 'All'
  | 'Major'
  | 'Career'
  | 'Education'
  | 'Health'
  | 'Social'
  | 'Finance'
  | 'Crime';

function isHealthLog(entry: LifeLogEntry): boolean {
  const t = entry.text.toLowerCase();
  return (
    t.includes('diagnosed') ||
    t.includes('health') ||
    t.includes('clinic') ||
    t.includes('recovered') ||
    t.includes('symptoms') ||
    t.includes('workout') ||
    t.includes('passed away')
  );
}

function isCrimeLog(entry: LifeLogEntry): boolean {
  const t = entry.text.toLowerCase();
  return (
    t.includes('arrest') ||
    t.includes('prison') ||
    t.includes('fugitive') ||
    t.includes('heat') ||
    t.includes('crime') ||
    t.includes('busted') ||
    t.includes('parole') ||
    t.includes('sentence')
  );
}

function isEducationLog(entry: LifeLogEntry): boolean {
  const t = entry.text.toLowerCase();
  return (
    t.includes('school') ||
    t.includes('university') ||
    t.includes('exam') ||
    t.includes('degree') ||
    t.includes('graduat') ||
    t.includes('tuition') ||
    t.includes('honor') ||
    t.includes('diploma')
  );
}

function getCategoryIcon(entry: LifeLogEntry) {
  if (entry.category === 'Achievement' || entry.isMajor) {
    return <Award className="w-3.5 h-3.5 text-amber-600" />;
  }
  if (isCrimeLog(entry)) {
    return <Gavel className="w-3.5 h-3.5 text-rose-700" />;
  }
  if (isEducationLog(entry)) {
    return <GraduationCap className="w-3.5 h-3.5 text-sky-700" />;
  }
  if (isHealthLog(entry)) {
    return <HeartPulse className="w-3.5 h-3.5 text-rose-600" />;
  }
  if (entry.category === 'Career') {
    return <Briefcase className="w-3.5 h-3.5 text-sky-700" />;
  }
  if (entry.category === 'Social') {
    return <Users className="w-3.5 h-3.5 text-emerald-700" />;
  }
  if (entry.category === 'Finance' || entry.category === 'Market' || entry.category === 'Bills') {
    return <Landmark className="w-3.5 h-3.5 text-indigo-700" />;
  }
  return <Sparkles className="w-3.5 h-3.5 text-slate-600" />;
}

export const LifeLogsView: React.FC<Props> = ({ state }) => {
  const [filter, setFilter] = useState<TimelineFilter>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [query, setQuery] = useState('');

  const majorCount = useMemo(
    () => state.lifeLog.filter((e) => e.isMajor || e.category === 'Achievement').length,
    [state.lifeLog]
  );

  const careerEduCount = useMemo(
    () => state.lifeLog.filter((e) => e.category === 'Career' || isEducationLog(e)).length,
    [state.lifeLog]
  );

  const crimeCount = useMemo(
    () => state.lifeLog.filter((e) => isCrimeLog(e)).length,
    [state.lifeLog]
  );

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.lifeLog.filter((entry) => {
      if (filter === 'Major' && !entry.isMajor && entry.category !== 'Achievement') return false;
      if (filter === 'Career' && entry.category !== 'Career') return false;
      if (filter === 'Education' && !isEducationLog(entry)) return false;
      if (filter === 'Health' && !isHealthLog(entry)) return false;
      if (filter === 'Social' && entry.category !== 'Social') return false;
      if (filter === 'Crime' && !isCrimeLog(entry)) return false;
      if (
        filter === 'Finance' &&
        entry.category !== 'Finance' &&
        entry.category !== 'Market' &&
        entry.category !== 'Bills'
      ) {
        return false;
      }
      if (q) {
        const matchesText = entry.text.toLowerCase().includes(q);
        const matchesDate = entry.dateLabel.toLowerCase().includes(q);
        const matchesAge = `age ${entry.age}`.includes(q);
        if (!matchesText && !matchesDate && !matchesAge) return false;
      }
      return true;
    });

    if (sortOrder === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [state.lifeLog, filter, sortOrder, query]);

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Header & Single Clean Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Life Logs &amp; Chronological Timeline
            </h2>
            <p className="text-xs text-slate-500 font-mono-num">
              {state.character.firstName} {state.character.lastName} · {state.lifeLog.length} events ·{' '}
              {majorCount} major milestones
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortOrder === 'newest' ? 'Newest First' : 'Birth → Now'}</span>
          </button>
        </div>

        {/* 4-Column Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
            <div className="text-[10px] text-slate-500">Total Entries</div>
            <div className="text-sm font-bold text-slate-900 font-mono-num">{state.lifeLog.length}</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
            <div className="text-[10px] text-slate-500">Major Milestones</div>
            <div className="text-sm font-bold text-amber-700 font-mono-num">{majorCount}</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
            <div className="text-[10px] text-slate-500">Career &amp; Edu</div>
            <div className="text-sm font-bold text-sky-700 font-mono-num">{careerEduCount}</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
            <div className="text-[10px] text-slate-500">Crime &amp; Legal</div>
            <div className="text-sm font-bold text-rose-700 font-mono-num">{crimeCount}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search milestones, jobs, diseases, age..."
              className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </div>

          <select
            aria-label="Filter life timeline"
            value={filter}
            onChange={(e) => setFilter(e.target.value as TimelineFilter)}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 sm:w-52"
          >
            <option value="All">All Events ({state.lifeLog.length})</option>
            <option value="Major">Major Milestones ({majorCount})</option>
            <option value="Career">Career ({state.lifeLog.filter((e) => e.category === 'Career').length})</option>
            <option value="Education">Education &amp; Exams</option>
            <option value="Health">Health &amp; Medical</option>
            <option value="Social">Relationships &amp; Family</option>
            <option value="Finance">Finance &amp; Assets</option>
            <option value="Crime">Crime &amp; Legal ({crimeCount})</option>
          </select>
        </div>
      </div>

      {/* Vertical Timeline Spine */}
      <div className="flex-1 overflow-y-auto custom-scroll bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5">
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center space-y-1.5">
            <div className="text-sm font-bold text-slate-900">No timeline entries match</div>
            <p className="text-xs text-slate-500">
              Try switching filters or clearing your search query.
            </p>
          </div>
        ) : (
          <div className="relative pl-7 sm:pl-9">
            {/* Continuous Vertical Spine */}
            <div
              aria-hidden="true"
              className="absolute left-[11px] sm:left-[13px] top-2 bottom-2 w-px bg-slate-200"
            />

            <div className="space-y-4">
              {filteredLogs.map((entry, idx) => {
                const isMilestone = Boolean(entry.isMajor || entry.category === 'Achievement');
                const showAgeDivider =
                  idx === 0 || filteredLogs[idx - 1].age !== entry.age;

                return (
                  <div key={entry.id} className="space-y-2">
                    {showAgeDivider && (
                      <div className="relative flex items-center pt-1">
                        <div className="text-[11px] font-bold text-slate-900 font-mono-num tracking-wide">
                          Age {entry.age}
                        </div>
                      </div>
                    )}

                    <div className="relative">
                      {/* Node marker on vertical spine */}
                      <div
                        className={`absolute -left-7 sm:-left-9 top-1.5 flex items-center justify-center rounded-full border ${
                          isMilestone
                            ? 'w-6 h-6 bg-amber-50 border-amber-300 shadow-xs'
                            : 'w-5 h-5 left-[-26px] sm:left-[-34px] bg-white border-slate-300'
                        }`}
                      >
                        {isMilestone ? (
                          getCategoryIcon(entry)
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        )}
                      </div>

                      {/* Event Card / Entry */}
                      <div
                        className={`rounded-2xl border p-3 transition-colors ${
                          isMilestone
                            ? 'bg-slate-50/90 border-slate-300/90'
                            : 'bg-white border-slate-200/80'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-mono-num">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-700">{entry.dateLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.category}</span>
                            {isMilestone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-amber-700">Major Milestone</span>
                              </>
                            )}
                          </div>
                          <span>Day {entry.day}</span>
                        </div>
                        <p
                          className={`mt-1 leading-snug ${
                            isMilestone ? 'text-xs sm:text-sm font-semibold text-slate-900' : 'text-xs text-slate-700'
                          }`}
                        >
                          {entry.text}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
