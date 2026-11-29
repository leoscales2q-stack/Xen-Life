import React, { useState } from 'react';
import {
  AIRCRAFT_YACHT_CATALOG,
  BLACK_MARKET_LOTS,
  COLLECTIBLE_VAULT_CATALOG,
  PODCAST_TOPICS,
  RACEHORSE_CATALOG,
  STARTUP_PITCHES_POOL,
} from '../../data/megaExpansionData';
import {
  blackMarketBid,
  buyJetOrYacht,
  charityFoundationOp,
  collectibleVaultOp,
  forgeFugitiveIdentity,
  horseDerbyOrBreed,
  investStartupAngel,
  mentalHealthAction,
  offshoreBankOp,
  podcastAction,
  retainerTaxCpa,
} from '../../engine/megaExpansionEngine';
import { formatMoney } from '../../engine/simulationEngine';
import { GameState, OffshoreAccountState } from '../../types/game';
import {
  Award,
  Brain,
  Briefcase,
  Gem,
  HeartHandshake,
  Landmark,
  Mic,
  Plane,
  ShieldAlert,
  Trophy,
} from 'lucide-react';

export type MegaSectionId =
  | 'angel'
  | 'blackmarket'
  | 'fleet'
  | 'charity'
  | 'racing'
  | 'vault'
  | 'podcast'
  | 'mental';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: MegaSectionId;
  lockedSection?: boolean;
}

export const MegaExpansionView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection,
}) => {
  const [section, setSection] = useState<MegaSectionId>(initialTab ?? 'angel');
  const [offshoreAmt, setOffshoreAmt] = useState('10000');
  const [jurisdiction, setJurisdiction] = useState<OffshoreAccountState['jurisdiction']>('Cayman');
  const [topicIdx, setTopicIdx] = useState(0);
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';

  const notify = (res: { ok: boolean; state: GameState; message?: string; error?: string }) => {
    onUpdate(res.state);
    if (!res.ok) onToast(res.error || 'Action failed', true);
    else if (res.message) onToast(res.message);
  };

  return (
    <div className="h-full overflow-y-auto custom-scroll space-y-3 pr-0.5">
      {!lockedSection && (
        <div className="flex flex-wrap gap-1.5 bg-white rounded-2xl border border-slate-200 p-2">
          {(
            [
              { id: 'angel', label: 'Angel VC' },
              { id: 'blackmarket', label: 'Offshore & Black Market' },
              { id: 'fleet', label: 'Jets & Yachts' },
              { id: 'charity', label: 'Charity' },
              { id: 'racing', label: 'Horse Racing' },
              { id: 'vault', label: 'Museum Vault' },
              { id: 'podcast', label: 'Podcast' },
              { id: 'mental', label: 'Mental Health' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                section === t.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* #8 ANGEL INVESTING */}
      {section === 'angel' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Briefcase className="w-4 h-4 text-emerald-700" />
              <span>Startup Pitch Room (Shark Mode)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STARTUP_PITCHES_POOL.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-200 p-3 space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{p.startupName}</span>
                    <span className="font-mono-num text-emerald-700">{p.equityOfferedPct}% for {formatMoney(p.askAmount)}</span>
                  </div>
                  <div className="text-slate-600">{p.sector} · Risk: {p.riskTier}</div>
                  <div className="text-slate-800">{p.metricsSummary}</div>
                  <div className="text-amber-700 text-[11px]">Due Diligence: {p.redFlagHint}</div>
                  <button
                    type="button"
                    onClick={() => notify(investStartupAngel(state, p.id, primaryAccId))}
                    className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                  >
                    Invest {formatMoney(p.askAmount)}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {(state.angelInvestments ?? []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
              <div className="font-bold text-slate-900">Your Angel Stakes ({state.angelInvestments?.length})</div>
              {(state.angelInvestments ?? []).map((inv) => (
                <div key={inv.id} className="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0">
                  <div>
                    <div className="font-bold">{inv.startupName} ({inv.equityPct}%)</div>
                    <div className="text-slate-500 font-mono-num">
                      Put in {formatMoney(inv.investedAmount)} · Val {formatMoney(inv.valuation)}
                    </div>
                  </div>
                  <span className={`font-bold font-mono-num ${inv.status === 'Exited' ? 'text-emerald-700' : inv.status === 'Failed' ? 'text-rose-600' : 'text-sky-700'}`}>
                    {inv.status === 'Exited' ? `Exited ${formatMoney(inv.exitPayout ?? 0)}` : inv.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* #9 OFFSHORE & BLACK MARKET */}
      {section === 'blackmarket' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <Landmark className="w-4 h-4 text-slate-700" />
                <span>Offshore Tax-Haven Vault</span>
              </div>
              <span className="font-mono-num font-bold text-emerald-700">
                Vault: {formatMoney(state.offshoreAccount?.balance ?? 0)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value as OffshoreAccountState['jurisdiction'])}
                className="h-10 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                {(['Cayman', 'Zurich', 'Singapore', 'Panama'] as const).map((j) => (
                  <option key={j} value={j}>{j} Haven</option>
                ))}
              </select>
              <input
                type="number"
                value={offshoreAmt}
                onChange={(e) => setOffshoreAmt(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-300 font-mono-num"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => notify(offshoreBankOp(state, 'deposit', Number(offshoreAmt) || 0, jurisdiction, primaryAccId))}
                  className="flex-1 h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Wire In
                </button>
                <button
                  type="button"
                  onClick={() => notify(offshoreBankOp(state, 'withdraw', Number(offshoreAmt) || 0, jurisdiction, primaryAccId))}
                  className="flex-1 h-10 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                >
                  Withdraw
                </button>
              </div>
            </div>
            {(() => {
              const auditHeat = state.offshoreAccount?.auditHeat ?? 0;
              const bal = state.offshoreAccount?.balance ?? 0;
              const shelterPct = Math.min(28, Math.round((bal / 250000) * 14));
              return (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[180px] space-y-1">
                    <div className="flex justify-between text-[11px] font-mono-num">
                      <span className="text-slate-600">
                        Tax Shelter Rebate ~{shelterPct}% · Audit Heat
                      </span>
                      <span className={auditHeat >= 60 ? 'font-bold text-rose-600' : 'font-semibold text-slate-800'}>
                        {auditHeat}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          auditHeat >= 65 ? 'bg-rose-600' : auditHeat >= 35 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(0, Math.min(100, auditHeat))}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={bal <= 0}
                    onClick={() => notify(retainerTaxCpa(state, primaryAccId))}
                    className="h-9 px-3.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-semibold font-mono-num cursor-pointer disabled:opacity-40"
                  >
                    Hire Tax CPA ($2,400 · -35% Heat)
                  </button>
                </div>
              );
            })()}
          </div>

          {(state.character.isFugitive || (state.character.notoriety ?? 0) >= 20) && (
            <div className="bg-amber-50/70 rounded-2xl border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-amber-950">Forged Passport &amp; Clean Identity</div>
                <div className="text-amber-900 mt-0.5">
                  Scrub biometric warrants, clear Fugitive status, and slash Police Heat by 45% to pass employer background checks.
                </div>
              </div>
              <button
                type="button"
                onClick={() => notify(forgeFugitiveIdentity(state, primaryAccId))}
                className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold font-mono-num shrink-0 cursor-pointer"
              >
                Acquire Clean ID ($8,500)
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Underground Black Market Lots</span>
            </div>
            {BLACK_MARKET_LOTS.map((lot) => (
              <div key={lot.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900">{lot.name}</div>
                  <div className="text-slate-600">{lot.desc}</div>
                  <div className="text-[11px] font-mono-num text-rose-700 mt-0.5">
                    Price {formatMoney(lot.price)} · Street {formatMoney(lot.estimatedStreetValue)} · {lot.stingRiskPct}% Sting Risk
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => notify(blackMarketBid(state, lot.id, primaryAccId))}
                  className="h-10 px-3.5 rounded-xl bg-rose-700 text-white font-semibold shrink-0 cursor-pointer"
                >
                  Acquire
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* #23 SUPERYACHTS & JETS */}
      {section === 'fleet' && (
        <div className="space-y-3 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Plane className="w-4 h-4 text-sky-700" />
              <span>Private Jets &amp; Superyachts Concierge</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {AIRCRAFT_YACHT_CATALOG.map((craft) => (
                <div key={craft.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{craft.name}</span>
                    <span className="font-mono-num text-emerald-700">{formatMoney(craft.price)}</span>
                  </div>
                  <div className="text-slate-500 font-mono-num">
                    {craft.kind} · Upkeep {formatMoney(craft.monthlyUpkeep)}/mo · Prestige {craft.prestige}/10
                  </div>
                  <button
                    type="button"
                    onClick={() => notify(buyJetOrYacht(state, 'buy', craft.id, primaryAccId))}
                    className="w-full h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                  >
                    Purchase {craft.kind}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {(state.ownedCrafts ?? []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <div className="font-bold text-sm text-slate-900">Your Aviation &amp; Marine Fleet</div>
              {(state.ownedCrafts ?? []).map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{c.name}</div>
                    <div className="text-slate-500 font-mono-num">
                      {c.hasCrew ? 'Captain & Crew On Payroll (+$3.5k/mo)' : 'Self-chartered'}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => notify(buyJetOrYacht(state, 'toggle_crew', c.id, primaryAccId))}
                      className="h-9 px-3 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                    >
                      {c.hasCrew ? 'Dismiss Crew' : 'Hire Crew'}
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(buyJetOrYacht(state, 'vip_party', c.id, primaryAccId))}
                      className="h-9 px-3 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                    >
                      VIP Party ($6.5k)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* #24 CHARITY FOUNDATION */}
      {section === 'charity' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <HeartHandshake className="w-4 h-4 text-emerald-700" />
              <span>{state.charityFoundation?.name ?? 'Philanthropy & Family Foundation'}</span>
            </div>
            <span className="font-mono-num font-bold text-emerald-700">
              Karma {state.character.karma ?? 50}/100
            </span>
          </div>

          {!state.charityFoundation ? (
            <div className="space-y-2.5">
              <p className="text-slate-600">
                Endow a permanent family foundation ($25,000) to host black-tie galas, build memorial hospitals, and elevate your legacy.
              </p>
              <button
                type="button"
                onClick={() => notify(charityFoundationOp(state, 'found', primaryAccId))}
                className="h-11 px-4 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                Endow Foundation ($25,000)
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 font-mono-num text-center bg-slate-50 rounded-xl p-3 border border-slate-200">
                <div>
                  <div className="text-slate-500">Endowment</div>
                  <div className="font-bold">{formatMoney(state.charityFoundation.endowment)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Landmarks</div>
                  <div className="font-bold">{state.charityFoundation.landmarksBuilt}</div>
                </div>
                <div>
                  <div className="text-slate-500">Galas</div>
                  <div className="font-bold">{state.charityFoundation.galasHosted}</div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => notify(charityFoundationOp(state, 'donate', primaryAccId))}
                  className="h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Donate $10,000 (+8 Karma)
                </button>
                <button
                  type="button"
                  onClick={() => notify(charityFoundationOp(state, 'host_gala', primaryAccId))}
                  className="h-10 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Host Gala (+$28k Pledges)
                </button>
                <button
                  type="button"
                  onClick={() => notify(charityFoundationOp(state, 'build_landmark', primaryAccId))}
                  className="h-10 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                >
                  Build Hospital ($50k)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* #22 THOROUGHBRED RACING & BREEDING */}
      {section === 'racing' && (
        <div className="space-y-3 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Trophy className="w-4 h-4 text-amber-700" />
              <span>Thoroughbred Stables &amp; Derby</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {RACEHORSE_CATALOG.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-200 p-3 space-y-1.5">
                  <div className="font-bold text-slate-900">{h.name}</div>
                  <div className="text-slate-500">{h.breed}</div>
                  <div className="font-mono-num text-[11px]">
                    Spd {h.speedStat} · Sta {h.staminaStat} · {formatMoney(h.price)}
                  </div>
                  <button
                    type="button"
                    onClick={() => notify(horseDerbyOrBreed(state, 'buy', h.id, primaryAccId))}
                    className="w-full h-9 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                  >
                    Buy Horse
                  </button>
                </div>
              ))}
            </div>
          </div>

          {(state.racehorses ?? []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="font-bold text-sm text-slate-900">Your Stables ({state.racehorses?.length})</div>
              {(state.racehorses ?? []).map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{h.name} ({h.wins} Wins)</div>
                    <div className="text-slate-500 font-mono-num">
                      Speed {h.speedStat} · Stamina {h.staminaStat} · Value {formatMoney(h.value)}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => notify(horseDerbyOrBreed(state, 'race', h.id, primaryAccId))}
                      className="h-9 px-3 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                    >
                      Enter Derby ($1k)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(horseDerbyOrBreed(state, 'breed', h.id, primaryAccId))}
                      className="h-9 px-3 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                    >
                      Breed Foal ($4.5k)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* #28 RARE COLLECTIONS & MUSEUM VAULT */}
      {section === 'vault' && (
        <div className="space-y-3 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Gem className="w-4 h-4 text-indigo-700" />
              <span>Private Collection Catalog</span>
            </div>
            <div className="space-y-2">
              {COLLECTIBLE_VAULT_CATALOG.map((col) => (
                <div key={col.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{col.name}</div>
                    <div className="text-slate-500 font-mono-num">{col.category} · {formatMoney(col.price)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => notify(collectibleVaultOp(state, 'buy', col.id, primaryAccId))}
                    className="h-9 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                  >
                    Acquire
                  </button>
                </div>
              ))}
            </div>
          </div>

          {(state.collectiblesVault ?? []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="font-bold text-sm text-slate-900">Museum Vault Inventory ({state.collectiblesVault?.length})</div>
              {(state.collectiblesVault ?? []).map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{item.name}</div>
                    <div className="text-slate-500 font-mono-num">
                      Paid {formatMoney(item.purchasePrice)} · Est. {formatMoney(item.currentValue)} {item.loanedToMuseum ? '· On Museum Loan' : ''}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => notify(collectibleVaultOp(state, 'toggle_loan', item.id, primaryAccId))}
                      className="h-9 px-3 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                    >
                      {item.loanedToMuseum ? 'Recall' : 'Loan to Museum'}
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(collectibleVaultOp(state, 'sell', item.id, primaryAccId))}
                      className="h-9 px-3 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Sell {formatMoney(item.currentValue)}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* #27 PODCAST & MEDIA EMPIRE */}
      {section === 'podcast' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Mic className="w-4 h-4 text-rose-600" />
            <span>{state.podcast?.showName ?? 'Podcast & Media Studio'}</span>
          </div>
          {!state.podcast ? (
            <div className="space-y-2.5">
              <p className="text-slate-600">Launch your own weekly show, build subscribers, sign sponsors, and sell network syndication rights.</p>
              <button
                type="button"
                onClick={() => notify(podcastAction(state, 'launch'))}
                className="h-11 px-4 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
              >
                Launch Podcast Studio (Free)
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 font-mono-num text-center bg-slate-50 rounded-xl p-3 border border-slate-200">
                <div>
                  <div className="text-slate-500">Subscribers</div>
                  <div className="font-bold">{state.podcast.subscribers.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-500">Episodes</div>
                  <div className="font-bold">{state.podcast.episodes}</div>
                </div>
                <div>
                  <div className="text-slate-500">Sponsor Pay</div>
                  <div className="font-bold text-emerald-700">{formatMoney(state.podcast.monthlySponsorPay)}/mo</div>
                </div>
              </div>
              <select
                value={topicIdx}
                onChange={(e) => setTopicIdx(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                {PODCAST_TOPICS.map((t, idx) => (
                  <option key={t.id} value={idx}>{t.title}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => notify(podcastAction(state, 'record', topicIdx))}
                  className="h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Record Episode
                </button>
                <button
                  type="button"
                  disabled={state.podcast.syndicated}
                  onClick={() => notify(podcastAction(state, 'syndicate', topicIdx))}
                  className="h-10 rounded-xl bg-emerald-600 text-white font-semibold disabled:opacity-40 cursor-pointer"
                >
                  {state.podcast.syndicated ? 'Syndicated' : 'Sell Syndication ($45k)'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* #21 MENTAL HEALTH, BURNOUT & RETREATS */}
      {section === 'mental' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Brain className="w-4 h-4 text-teal-700" />
              <span>Mental Health, Stress &amp; Burnout</span>
            </div>
            <Award className="w-4 h-4 text-teal-600" />
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono-num bg-slate-50 rounded-xl p-3 border border-slate-200">
            <div>
              <div className="text-slate-500">Stress Level</div>
              <div className="text-lg font-bold text-amber-700">{state.character.stress ?? 15}%</div>
            </div>
            <div>
              <div className="text-slate-500">Burnout Risk</div>
              <div className="text-lg font-bold text-rose-700">{state.character.burnout ?? 0}%</div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => notify(mentalHealthAction(state, 'journal', primaryAccId))}
              className="h-10 rounded-xl border border-slate-300 font-semibold cursor-pointer"
            >
              Mindful Journaling (Free)
            </button>
            <button
              type="button"
              onClick={() => notify(mentalHealthAction(state, 'meditation_retreat', primaryAccId))}
              className="h-10 rounded-xl bg-teal-600 text-white font-semibold cursor-pointer"
            >
              Meditation Retreat ($650)
            </button>
            <button
              type="button"
              onClick={() => notify(mentalHealthAction(state, 'sabbatical', primaryAccId))}
              className="h-10 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
            >
              Wellness Sabbatical ($1,800)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
