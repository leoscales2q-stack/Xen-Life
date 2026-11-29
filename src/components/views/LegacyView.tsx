import React, { useState } from 'react';
import { ACHIEVEMENTS } from '../../data/worldData';
import { continueAsChild, updateWillConfig } from '../../engine/expansionEngine';
import {
  formatMoney,
  getBusinessesValue,
  getInvestmentsValue,
  getNetWorth,
  getPropertiesValue,
  getTotalAssets,
  getTotalBankBalances,
  getTotalDebt,
  getVehiclesValue,
} from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import { Award, CheckCircle2, FileText, Lock, TrendingUp, Users } from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate?: (next: GameState) => void;
  onToast?: (msg: string, isError?: boolean) => void;
}

export const LegacyView: React.FC<Props> = ({ state, onUpdate, onToast }) => {
  const snapshots = state.historySnapshots;
  const nwVals = snapshots.map((s) => s.netWorth);
  const minNw = Math.min(0, ...nwVals);
  const maxNw = Math.max(1000, ...nwVals);
  const range = maxNw - minNw || 1;

  const polyPoints =
    snapshots.length > 1
      ? snapshots
          .map((s, idx) => {
            const x = (idx / (snapshots.length - 1)) * 100;
            const y = 38 - ((s.netWorth - minNw) / range) * 34;
            return `${x},${y}`;
          })
          .join(' ')
      : '0,20 100,20';

  const totalAssets = getTotalAssets(state);
  const totalDebt = getTotalDebt(state);
  const netWorth = getNetWorth(state);
  const will = state.will ?? { spousePct: 50, childrenPct: 50, charityPct: 0 };
  const [spousePct, setSpousePct] = useState(will.spousePct);
  const [childrenPct, setChildrenPct] = useState(will.childrenPct);
  const livingChildren = state.relationships.filter((r) => r.role === 'Child' && r.alive);
  const ribbon = state.character.endOfLifeRibbon;

  return (
    <div className="h-full overflow-y-auto custom-scroll pr-1 space-y-3">
      {/* Generation & End-of-Life Ribbon Banner */}
      {(ribbon || (state.character.generation ?? 1) > 1 || !state.character.isAlive) && (
        <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-num text-slate-300">
              Generation {state.character.generation ?? 1}
              {state.character.inheritedFrom ? ` · Heir of ${state.character.inheritedFrom}` : ''}
            </div>
            <div className="text-base font-bold mt-0.5">
              {ribbon ? `End-of-Life Ribbon: ${ribbon.title}` : `${state.character.firstName} ${state.character.lastName} Dynasty`}
            </div>
            {ribbon && <p className="text-xs text-slate-300 mt-0.5">{ribbon.subtitle}</p>}
          </div>
          {ribbon && (
            <div className={`px-3 py-1.5 rounded-xl text-xs font-bold ${ribbon.colorClass}`}>
              {ribbon.title}
            </div>
          )}
        </div>
      )}

      {/* Last Will & Generational Heir Succession */}
      {onUpdate && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileText className="w-4 h-4 text-sky-600" />
                <span>Last Will &amp; Estate Split</span>
              </div>
              <span className="text-[11px] font-mono-num text-slate-500">12% estate tax &gt;$250k</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Spouse %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={spousePct}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                    setSpousePct(val);
                    if (val + childrenPct > 100) setChildrenPct(100 - val);
                  }}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Children %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={childrenPct}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(100 - spousePct, Number(e.target.value) || 0));
                    setChildrenPct(val);
                  }}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Charity %</label>
                <div className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center font-mono-num font-bold text-slate-700">
                  {Math.max(0, 100 - spousePct - childrenPct)}%
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const charityPct = Math.max(0, 100 - spousePct - childrenPct);
                onUpdate(updateWillConfig(state, { spousePct, childrenPct, charityPct }));
                onToast?.('Updated Last Will allocation!');
              }}
              className="h-10 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Save Last Will
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="w-4 h-4 text-emerald-600" />
                <span>Generational Succession</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Pass down your family name, bank share, homes, vehicles, and businesses to a living child.
              </p>
            </div>
            {livingChildren.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
                No living children yet. Marry and have a child in Relationships to build a multi-generation dynasty.
              </div>
            ) : (
              <div className="space-y-1.5">
                {livingChildren.map((child) => (
                  <div
                    key={child.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{child.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono-num">
                        Age {child.age} · {child.occupation}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = continueAsChild(state, child.id);
                        if (!res.ok) return onToast?.(res.error || 'Cannot switch to heir', true);
                        onUpdate(res.state);
                        onToast?.(res.message || `Continuing as ${child.name}!`);
                      }}
                      className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Continue as Heir
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wealth Summary + History Chart */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">Balance Sheet Breakdown</h3>
          {(() => {
            const gearPhoneVal =
              state.inventory.reduce((s, i) => s + i.price * 0.55, 0) +
              (state.phone.ownedPhone
                ? state.phone.ownedPhone.price * (state.phone.condition / 100) * 0.65
                : 0);
            const craftVal = (state.ownedCrafts ?? []).reduce((s, c) => s + c.price * 0.78, 0);
            const vaultHorseVal =
              (state.collectiblesVault ?? []).reduce((s, c) => s + c.currentValue, 0) +
              (state.racehorses ?? []).reduce((s, h) => s + h.value, 0);
            const offshoreVal = state.offshoreAccount?.balance ?? 0;
            const angelVal = (state.angelInvestments ?? [])
              .filter((a) => a.status === 'Active')
              .reduce((s, a) => s + a.investedAmount, 0);

            return (
              <div className="space-y-1.5 text-xs font-mono-num">
                <div className="flex justify-between">
                  <span className="text-slate-500">Bank Accounts</span>
                  <span className="font-semibold text-slate-900">{formatMoney(getTotalBankBalances(state))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Investment Portfolio</span>
                  <span className="font-semibold text-slate-900">{formatMoney(getInvestmentsValue(state))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Real Estate</span>
                  <span className="font-semibold text-slate-900">{formatMoney(getPropertiesValue(state))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Businesses</span>
                  <span className="font-semibold text-slate-900">{formatMoney(getBusinessesValue(state))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vehicles</span>
                  <span className="font-semibold text-slate-900">{formatMoney(getVehiclesValue(state))}</span>
                </div>
                {gearPhoneVal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Personal Gear &amp; Phone</span>
                    <span className="font-semibold text-slate-900">{formatMoney(gearPhoneVal)}</span>
                  </div>
                )}
                {craftVal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Jets &amp; Yachts</span>
                    <span className="font-semibold text-slate-900">{formatMoney(craftVal)}</span>
                  </div>
                )}
                {vaultHorseVal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Collectibles &amp; Stables</span>
                    <span className="font-semibold text-slate-900">{formatMoney(vaultHorseVal)}</span>
                  </div>
                )}
                {offshoreVal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Offshore Vault</span>
                    <span className="font-semibold text-slate-900">{formatMoney(offshoreVal)}</span>
                  </div>
                )}
                {angelVal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Angel Equity</span>
                    <span className="font-semibold text-slate-900">{formatMoney(angelVal)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-100 flex justify-between">
                  <span className="text-slate-700 font-semibold">Total Assets</span>
                  <span className="font-bold text-emerald-700">{formatMoney(totalAssets)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-700 font-semibold">Total Liabilities</span>
                  <span className="font-bold text-rose-600">-{formatMoney(totalDebt)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm">
                  <span className="font-bold text-slate-900">Net Worth</span>
                  <span className="font-bold text-slate-900">{formatMoney(netWorth)}</span>
                </div>
              </div>
            );
          })()}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px] font-mono-num text-slate-500">
            <div>
              Earned
              <div className="font-bold text-slate-800">{formatMoney(state.lifetimeEarnings)}</div>
            </div>
            <div>
              Spent
              <div className="font-bold text-slate-800">{formatMoney(state.lifetimeSpent)}</div>
            </div>
            <div>
              Taxes Paid
              <div className="font-bold text-slate-800">{formatMoney(state.economy.totalTaxesPaidLifetime)}</div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-600" />
              <h3 className="text-sm font-bold text-slate-900">Lifetime Net Worth Trajectory</h3>
            </div>
            <span className="text-xs font-mono-num text-slate-500">{snapshots.length} yearly snapshots</span>
          </div>
          <svg viewBox="0 0 100 42" className="w-full h-36 sm:h-40 bg-slate-50 rounded-xl border border-slate-100 p-2">
            <polyline
              fill="none"
              stroke="#0284C7"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyPoints}
            />
          </svg>
        </div>
      </div>

      {/* Connected Multi-Generation Lineage Tree (#4) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-slate-900">Family Lineage &amp; Multi-Gen Dynasty</h3>
          </div>
          <span className="text-xs font-mono-num text-slate-500">
            Gen {state.character.generation ?? 1} · {(state.dynastyHistory ?? []).length} Prior Generations
          </span>
        </div>

        {(state.dynastyHistory ?? []).length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(state.dynastyHistory ?? []).map((anc) => (
              <div
                key={`${anc.generation}-${anc.fullName}`}
                className="min-w-[175px] rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs shrink-0"
              >
                <div className="text-[10px] font-mono-num text-slate-500">
                  Gen {anc.generation} · Age {anc.ageAtEnd}
                </div>
                <div className="font-bold text-slate-900 truncate mt-0.5">{anc.fullName}</div>
                <div className="text-[11px] text-slate-600 truncate">{anc.careerSummary}</div>
                <div className="text-[11px] font-mono-num font-semibold text-emerald-700 mt-1">
                  {formatMoney(anc.netWorthAtEnd)}
                  {anc.ribbonTitle ? ` · ${anc.ribbonTitle}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}

        {(() => {
          const grandparents = state.relationships.filter((r) => r.role === 'Grandparent');
          const parents = state.relationships.filter((r) => r.role === 'Mother' || r.role === 'Father');
          const spouseOrPartner = state.relationships.filter((r) => r.role === 'Spouse' || r.role === 'Partner');
          const siblings = state.relationships.filter((r) => r.role === 'Sibling');
          const children = state.relationships.filter((r) => r.role === 'Child');

          const renderNodeCard = (m: (typeof state.relationships)[number]) => (
            <div
              key={m.id}
              className={`rounded-xl border px-3 py-2 text-xs min-w-[160px] ${
                m.alive
                  ? 'bg-white border-slate-200 text-slate-900'
                  : 'bg-slate-100/80 border-slate-200/80 text-slate-500 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold truncate">{m.name}</span>
                <span className={`text-[10px] font-mono-num shrink-0 ${m.alive ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {m.alive ? `Age ${m.age}` : 'Deceased'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                {m.role} · {m.occupation} · Bond {m.affection}%
              </div>
            </div>
          );

          return (
            <div className="flex flex-col items-center space-y-2 py-2 overflow-x-auto">
              {grandparents.length > 0 && (
                <>
                  <div className="text-[11px] font-semibold text-slate-500">Grandparents</div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {grandparents.map(renderNodeCard)}
                  </div>
                  <div className="w-px h-4 bg-slate-300" aria-hidden="true" />
                </>
              )}

              <div className="text-[11px] font-semibold text-slate-500">Parents</div>
              <div className="flex flex-wrap justify-center gap-2">
                {parents.length > 0 ? parents.map(renderNodeCard) : (
                  <div className="text-xs text-slate-400">No recorded parents</div>
                )}
              </div>

              <div className="w-px h-5 bg-slate-300" aria-hidden="true" />

              {/* Center Generation: Player + Spouse + Siblings */}
              <div className="w-full flex flex-col items-center gap-2">
                <div className="text-[11px] font-semibold text-slate-500">Current Generation</div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <div className="rounded-xl border border-slate-900 bg-slate-900 text-white px-3.5 py-2 text-xs min-w-[180px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold truncate">
                        {state.character.firstName} {state.character.lastName}
                      </span>
                      <span className="text-[10px] font-mono-num text-emerald-300">
                        {state.character.isAlive ? `Age ${state.character.age}` : 'Deceased'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-300 truncate mt-0.5">
                      You · {state.specialCareer?.rankTitle || state.job?.title || state.character.lifeStage}
                    </div>
                  </div>

                  {spouseOrPartner.length > 0 && (
                    <>
                      <div className="w-4 h-px bg-slate-300 hidden sm:block" aria-hidden="true" />
                      {spouseOrPartner.map(renderNodeCard)}
                    </>
                  )}

                  {siblings.length > 0 && (
                    <>
                      <div className="w-4 h-px bg-slate-300 hidden sm:block" aria-hidden="true" />
                      {siblings.map(renderNodeCard)}
                    </>
                  )}
                </div>
              </div>

              <div className="w-px h-5 bg-slate-300" aria-hidden="true" />

              <div className="text-[11px] font-semibold text-slate-500">Children &amp; Heirs</div>
              <div className="flex flex-wrap justify-center gap-2">
                {children.length > 0 ? (
                  children.map(renderNodeCard)
                ) : (
                  <div className="text-xs text-slate-400">No children recorded yet</div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Achievements */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">Achievements &amp; Milestones</h3>
          </div>
          <span className="text-xs font-mono-num text-slate-500">
            {state.unlockedAchievements.length} / {ACHIEVEMENTS.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = state.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-3 flex items-start gap-2.5 ${
                  unlocked ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 opacity-60'
                }`}
              >
                {unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900">{ach.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{ach.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
