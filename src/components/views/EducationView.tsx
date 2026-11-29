import React, { useState } from 'react';
import { FURTHER_STUDIES, LICENSES_CATALOG } from '../../data/careersAndEventsData';
import { CAMPUS_CLUBS } from '../../data/megaExpansionData';
import { COUNTRY_SYSTEMS, EDUCATION_RANK } from '../../data/worldData';
import { joinCampusClub } from '../../engine/megaExpansionEngine';
import {
  changeEducationCountry,
  enrollEducation,
  enrollFurtherStudy,
  formatMoney,
  getEffectiveStageTuition,
  getRemainingStudiesThisYear,
  MAX_STUDIES_PER_YEAR,
  performSchoolAction,
  retakePendingMilestoneExam,
  startLicenseExam,
} from '../../engine/simulationEngine';
import { CountryId, EducationLevel, GameState } from '../../types/game';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  FileBadge2,
  Globe2,
  GraduationCap,
  Lock,
  Sparkles,
  Users,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: 'schooling' | 'studies' | 'licenses';
  lockedSection?: boolean;
}

export const EducationView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection = false,
}) => {
  const { character } = state;
  const countryId: CountryId = character.country ?? 'uk';
  const countrySys = COUNTRY_SYSTEMS[countryId] || COUNTRY_SYSTEMS.uk;
  const grades = character.grades ?? 76;
  const [subTab, setSubTab] = useState<'schooling' | 'studies' | 'licenses'>(initialTab ?? 'schooling');
  const [useStudentLoan, setUseStudentLoan] = useState(false);

  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const ownedLicenses = character.licenses ?? [];
  const completedStudies = character.furtherStudiesCompleted ?? [];
  const studiesLeft = getRemainingStudiesThisYear(state);

  const handleEnroll = (level: Exclude<EducationLevel, 'None'>) => {
    const res = enrollEducation(state, level, useStudentLoan, primaryAcc?.id ?? '');
    if (!res.ok) return onToast(res.error || 'Cannot enroll', true);
    onUpdate(res.state);
    onToast(`Enrolled in ${countrySys.stages.find((s) => s.level === level)?.localName || level}!`);
  };

  const handleSchoolAction = (action: 'study' | 'club' | 'dropout') => {
    const res = performSchoolAction(state, action);
    if (!res.ok) return onToast(res.error || 'Action unavailable', true);
    onUpdate(res.state);
    if (res.message) onToast(res.message);
  };

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Top Sub-Tabs (unless locked via MenuRow) & Country System Picker */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-2.5 space-y-2 shrink-0">
        <div
          className={`flex flex-col sm:flex-row sm:items-center ${
            lockedSection ? 'sm:justify-between' : 'sm:justify-between'
          } gap-2`}
        >
          {!lockedSection ? (
            <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar">
              {[
                { id: 'schooling' as const, label: 'Schooling & Degrees' },
                { id: 'studies' as const, label: `Further Studies (${completedStudies.length})` },
                { id: 'licenses' as const, label: `Licenses (${ownedLicenses.length}/${LICENSES_CATALOG.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                    subTab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-xs font-bold text-slate-800">
              {subTab === 'schooling'
                ? 'Schooling, Degrees & Milestone Exams'
                : subTab === 'studies'
                ? `Further Studies & Trade Schools (${completedStudies.length} completed)`
                : `Official Licenses & Permits (${ownedLicenses.length}/${LICENSES_CATALOG.length})`}
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <Globe2 className="w-4 h-4 text-sky-600 shrink-0" />
            <select
              value={countryId}
              onChange={(e) => {
                const nextCountry = e.target.value as CountryId;
                onUpdate(changeEducationCountry(state, nextCountry));
                onToast(`Switched to ${COUNTRY_SYSTEMS[nextCountry].name} (${COUNTRY_SYSTEMS[nextCountry].taxSummary}).`);
              }}
              className="h-8 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 flex-1 sm:flex-none"
            >
              {Object.values(COUNTRY_SYSTEMS).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.shortCode})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-slate-500 leading-snug">
          <span>{countrySys.summary}</span>
          <span className="font-mono-num font-semibold text-slate-700 shrink-0">{countrySys.taxSummary}</span>
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {subTab === 'schooling' && (
          <>
            {character.pendingGraduationLevel && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-950">
                      Milestone Exam Required: {countrySys.stages.find((s) => s.level === character.pendingGraduationLevel)?.localName || character.pendingGraduationLevel}
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5">
                      Pass this 8-question examination (5/8 required) to formally graduate and unlock higher credentials.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!character.isAlive}
                  onClick={() => {
                    const res = retakePendingMilestoneExam(state, primaryAcc?.id ?? '');
                    if (!res.ok) return onToast(res.error || 'Cannot start exam', true);
                    onUpdate(res.state);
                  }}
                  className="h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Sit Graduation Exam
                </button>
              </div>
            )}

            {/* Academic Standing & Actions */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Academic Standing
                  </div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {character.enrolledDegree
                      ? `Studying: ${countrySys.stages.find((s) => s.level === character.enrolledDegree)?.localName || character.enrolledDegree}`
                      : `Completed: ${character.education}`}
                  </div>
                  {character.enrolledDegree && (
                    <div className="text-xs text-sky-700 font-mono-num font-semibold mt-0.5">
                      {character.educationMonthsLeft} months remaining until graduation
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-right">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">Grades / GPA</div>
                  <div className="text-lg font-extrabold font-mono-num text-slate-900">{grades}%</div>
                  <div className="text-[10px] font-medium text-emerald-700">
                    {grades >= countrySys.scholarshipThreshold
                      ? '35% Merit Scholarship Eligible'
                      : `Need ${countrySys.scholarshipThreshold}% for scholarship`}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!character.isAlive || studiesLeft <= 0}
                    onClick={() => handleSchoolAction('study')}
                    className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {studiesLeft > 0
                        ? `Study Harder (${studiesLeft}/${MAX_STUDIES_PER_YEAR})`
                        : `Study Limit (0/${MAX_STUDIES_PER_YEAR})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!character.isAlive}
                    onClick={() => handleSchoolAction('club')}
                    className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Users className="w-3.5 h-3.5 text-sky-600" /> Join Club
                  </button>
                  {character.enrolledDegree && (
                    <button
                      type="button"
                      onClick={() => handleSchoolAction('dropout')}
                      className="h-9 px-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                    >
                      Withdraw
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useStudentLoan}
                    onChange={(e) => setUseStudentLoan(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Pay higher ed with Student Loan
                </label>
              </div>
            </div>

            {character.enrolledDegree && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Users className="w-4 h-4 text-sky-600" />
                    <span>Campus Clubs, Fraternities &amp; Varsity Teams</span>
                  </div>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {(character.campusClubs ?? []).length}/{CAMPUS_CLUBS.length} joined
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CAMPUS_CLUBS.map((club) => {
                    const joined = (character.campusClubs ?? []).includes(club.id);
                    const isUniLevel =
                      character.enrolledDegree === 'Associate Degree' ||
                      character.enrolledDegree === 'Bachelor Degree' ||
                      character.enrolledDegree === 'Master Degree' ||
                      character.enrolledDegree === 'Doctorate';
                    const locked = club.minLevel === 'University' && !isUniLevel;
                    return (
                      <div
                        key={club.id}
                        className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                          joined ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{club.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{club.perk}</div>
                        </div>
                        <button
                          type="button"
                          disabled={joined || locked || !character.isAlive}
                          onClick={() => {
                            const res = joinCampusClub(state, club.id);
                            if (!res.ok) return onToast(res.error || 'Cannot join club', true);
                            onUpdate(res.state);
                            if (res.message) onToast(res.message);
                          }}
                          className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {joined ? 'Joined' : locked ? 'Uni Only' : 'Join'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Country Education Pathway Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {countrySys.stages.map((stage) => {
                const currentRank = EDUCATION_RANK[character.education];
                const stageRank = EDUCATION_RANK[stage.level];
                const completed = currentRank >= stageRank;
                const inProgress = character.enrolledDegree === stage.level;
                const prereqMet = currentRank >= EDUCATION_RANK[stage.prereq];
                const ageMet = character.age >= stage.minAge;
                const canEnroll = !completed && !inProgress && !character.enrolledDegree && prereqMet && ageMet && character.isAlive;

                const { tuition, hasScholarship } = getEffectiveStageTuition(state, stage.level);

                return (
                  <div
                    key={stage.level}
                    className={`bg-white rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      inProgress
                        ? 'border-sky-500 ring-1 ring-sky-500 bg-sky-50/20'
                        : completed
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">{stage.ageRange}</span>
                        <span className="font-mono-num">
                          {tuition === 0 ? 'Public / Free' : `${formatMoney(tuition)}`}
                        </span>
                      </div>

                      <div className="text-sm font-bold text-slate-900 mt-1 flex items-start justify-between gap-2">
                        <span>{stage.localName}</span>
                        {completed && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                        {inProgress && <GraduationCap className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />}
                        {!completed && !inProgress && !canEnroll && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />}
                      </div>

                      <div className="text-[11px] font-medium text-sky-700 mt-0.5">{stage.institutionExample}</div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-snug">{stage.description}</p>

                      {tuition > 0 && hasScholarship && !completed && (
                        <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <Award className="w-3.5 h-3.5" />
                          35% Scholarship Applied
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 font-mono-num">
                        {stage.months} mo · {stage.prereq === 'None' ? 'No prereq' : `Req: ${stage.prereq}`}
                      </span>

                      {completed ? (
                        <span className="text-xs font-bold text-emerald-700">Completed</span>
                      ) : inProgress ? (
                        <span className="text-xs font-bold text-sky-700 font-mono-num">
                          {character.educationMonthsLeft} mo left
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canEnroll}
                          onClick={() => handleEnroll(stage.level)}
                          className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 flex items-center gap-1 shrink-0"
                        >
                          <Sparkles className="w-3 h-3" />
                          {ageMet && prereqMet ? 'Enroll' : !ageMet ? `Age ${stage.minAge}+` : 'Locked'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {subTab === 'studies' && (
          <div className="space-y-3">
            {character.enrolledStudyId && (
              <div className="bg-sky-50 border border-sky-300 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-sky-900">
                    Active Specialized Fellowship:{' '}
                    {FURTHER_STUDIES.find((s) => s.id === character.enrolledStudyId)?.name}
                  </div>
                  <div className="text-[11px] text-sky-700 mt-0.5 font-mono-num">
                    {character.enrolledStudyMonthsLeft} months remaining until credential award
                  </div>
                </div>
                <GraduationCap className="w-6 h-6 text-sky-600 shrink-0" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FURTHER_STUDIES.map((study) => {
                const done = completedStudies.includes(study.id);
                const active = character.enrolledStudyId === study.id;
                const prereqOk = EDUCATION_RANK[character.education] >= EDUCATION_RANK[study.prereq];
                const ageOk = character.age >= study.minAge;
                const canJoin = !done && !character.enrolledStudyId && prereqOk && ageOk && character.isAlive;

                return (
                  <div
                    key={study.id}
                    className={`bg-white rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      active ? 'border-sky-500 ring-1 ring-sky-500' : done ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-sky-700">{study.field}</span>
                        <span className="font-mono-num font-bold text-slate-900">{formatMoney(study.tuition)}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{study.name}</div>
                      <div className="text-[11px] text-slate-500">{study.schoolName}</div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-snug">{study.description}</p>
                      <div className="mt-2 text-[11px] font-semibold text-emerald-700 capitalize">
                        +{study.skillReward.amount} {study.skillReward.key}
                        {study.skillReward.secondKey ? ` · +${study.skillReward.secondAmount} ${study.skillReward.secondKey}` : ''}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 font-mono-num">
                        {study.months} mo · {study.prereq}
                      </span>
                      {done ? (
                        <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Certified
                        </span>
                      ) : active ? (
                        <span className="text-xs font-bold text-sky-700 font-mono-num">
                          {character.enrolledStudyMonthsLeft} mo left
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canJoin}
                          onClick={() => {
                            const res = enrollFurtherStudy(state, study.id, primaryAcc?.id ?? '');
                            if (!res.ok) return onToast(res.error || 'Cannot enroll', true);
                            onUpdate(res.state);
                            onToast(`Enrolled in ${study.name}!`);
                          }}
                          className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {ageOk && prereqOk ? 'Enroll' : !ageOk ? `Age ${study.minAge}+` : 'Locked'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {subTab === 'licenses' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {LICENSES_CATALOG.map((lic) => {
              const hasIt = ownedLicenses.includes(lic.id);
              const ageOk = character.age >= lic.minAge;
              const eduOk = EDUCATION_RANK[character.education] >= EDUCATION_RANK[lic.requiredEducation];
              const skillOk =
                !lic.requiredSkill || character.skills[lic.requiredSkill.key] >= lic.requiredSkill.min;
              const eligible = !hasIt && ageOk && eduOk && skillOk && character.isAlive;

              return (
                <div
                  key={lic.id}
                  className={`bg-white rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                    hasIt ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <FileBadge2 className="w-3.5 h-3.5 text-sky-600" />
                        {lic.category}
                      </span>
                      <span className="font-mono-num font-bold text-slate-900">{formatMoney(lic.fee)}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1 flex items-start justify-between gap-2">
                      <span>{lic.name}</span>
                      {hasIt && <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-snug">{lic.description}</p>
                    <div className="mt-2 text-[11px] text-slate-500 font-mono-num">
                      Age {lic.minAge}+ · {lic.requiredEducation === 'None' ? 'No degree req' : lic.requiredEducation}
                      {lic.requiredSkill ? ` · ${lic.requiredSkill.key} ${lic.requiredSkill.min}+` : ''}
                    </div>
                    {!hasIt && (
                      <div className="mt-1 text-[11px] text-sky-700 font-medium">
                        10-question exam · 7/10 required to pass
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!eligible}
                    onClick={() => {
                      const res = startLicenseExam(state, lic.id, primaryAcc?.id ?? '');
                      if (!res.ok) return onToast(res.error || 'Exam unavailable', true);
                      onUpdate(res.state);
                    }}
                    className={`h-9 w-full rounded-xl text-xs font-semibold cursor-pointer ${
                      hasIt
                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                        : 'bg-slate-900 hover:bg-slate-800 text-white disabled:bg-slate-200 disabled:text-slate-500'
                    }`}
                  >
                    {hasIt ? 'License Active' : eligible ? `Start 10Q Exam (${formatMoney(lic.fee)})` : 'Requirements Not Met'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
