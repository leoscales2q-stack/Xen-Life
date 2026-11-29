import React, { useState } from 'react';
import { REALTORS } from '../../data/careersAndEventsData';
import {
  BANKS,
  ELECTRICITY_PLANS,
  INTERNET_PLANS,
  MOBILE_PLANS,
  PROPERTIES_CATALOG,
} from '../../data/worldData';
import { togglePropertyManager } from '../../engine/expansionEngine';
import {
  buyProperty,
  formatMoney,
  manageOwnedProperty,
  payAllPendingBills,
  payPendingBill,
  renovateProperty,
  rentProperty,
  switchElectricityPlan,
  switchInternetPlan,
  switchMobilePlan,
  toggleBillsAutopay,
  togglePropertyRental,
  toggleSubscription,
  topUpMobileData,
  topUpPrepaidElectricity,
} from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import { AlertTriangle, Building, CheckCircle2, Droplets, Home, MapPin, Smartphone, Wifi, Zap } from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: 'bills' | 'housing' | 'utilities';
  lockedSection?: boolean;
}

export const LivingView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection = false,
}) => {
  const [tab, setTab] = useState<'bills' | 'housing' | 'utilities'>(initialTab ?? 'bills');
  const [paySource, setPaySource] = useState(state.accounts[0]?.id ?? '');
  const [useMortgage, setUseMortgage] = useState(true);
  const [selectedRealtor, setSelectedRealtor] = useState<string>('all');

  const primaryAccId = paySource || state.accounts[0]?.id || '';
  const activeRealtor = REALTORS.find((r) => r.id === selectedRealtor);
  const visibleProperties =
    selectedRealtor === 'all'
      ? PROPERTIES_CATALOG
      : PROPERTIES_CATALOG.filter((p) => p.realtorId === selectedRealtor);

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      <div
        className={`flex flex-col sm:flex-row sm:items-center ${
          lockedSection ? 'sm:justify-end' : 'sm:justify-between'
        } gap-2 bg-white rounded-2xl border border-slate-200/90 p-2 shrink-0`}
      >
        {!lockedSection && (
          <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar">
            {[
              { id: 'bills' as const, label: `Bills (${state.pendingBills.length})` },
              { id: 'utilities' as const, label: 'Utilities' },
              { id: 'housing' as const, label: 'Housing & Realtors' },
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
        )}

        <div className="flex items-center justify-between sm:justify-end gap-2 text-xs shrink-0">
          <span className="text-slate-500 font-medium">Pay From:</span>
          <select
            value={primaryAccId}
            onChange={(e) => setPaySource(e.target.value)}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium flex-1 sm:flex-none sm:max-w-[190px]"
          >
            {state.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.bankName} ({formatMoney(a.balance)})
              </option>
            ))}
            {state.creditCards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({formatMoney(c.limit - c.balance)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll pr-1">
        {tab === 'bills' && (
          <div className="space-y-3">
            {(() => {
              const autopayOn =
                state.accounts.find((a) => a.isPrimary)?.autopayBills ??
                state.accounts[0]?.autopayBills ??
                true;
              return (
                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Household Bills AutoPay</div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Automatically settles monthly utility, mobile, and rent invoices from your primary checking account.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = toggleBillsAutopay(state);
                      onUpdate(next);
                      onToast(`Household Bills AutoPay turned ${!autopayOn ? 'ON' : 'OFF'}.`);
                    }}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      autopayOn
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    AutoPay: {autopayOn ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            })()}

            {(state.utilities.electricityDisconnected ||
              state.utilities.internetDisconnected ||
              state.utilities.mobileDisconnected) && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-900">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                <div className="text-xs">
                  <strong>Service Disconnection Active:</strong>{' '}
                  {[
                    state.utilities.electricityDisconnected && 'Electricity',
                    state.utilities.internetDisconnected && 'Home WiFi',
                    state.utilities.mobileDisconnected && 'Mobile SIM',
                  ]
                    .filter(Boolean)
                    .join(', ')}{' '}
                  suspended due to unpaid bills. Pay overdue invoices below to restore service immediately.
                </div>
              </div>
            )}

            {state.pendingBills.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-900">All Caught Up</div>
                <p className="text-xs text-slate-500 mt-1">You have no unpaid household bills or invoices.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(() => {
                  const totalOwed = state.pendingBills.reduce((sum, b) => sum + b.amount, 0);
                  const overdueCount = state.pendingBills.filter((b) => b.isOverdue).length;
                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          Total Balance Due · {state.pendingBills.length} bill{state.pendingBills.length === 1 ? '' : 's'}
                          {overdueCount > 0 ? ` (${overdueCount} overdue)` : ''}
                        </div>
                        <div className="text-lg font-bold text-slate-900 font-mono-num">
                          {formatMoney(totalOwed, 2)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = payAllPendingBills(state, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Payment failed', true);
                          onUpdate(res.state);
                          onToast(`Paid ${res.paidCount} bill${res.paidCount === 1 ? '' : 's'} (${formatMoney(res.totalPaid, 2)})!`);
                        }}
                        className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 cursor-pointer font-mono-num"
                      >
                        Pay All Bills ({formatMoney(totalOwed, 2)})
                      </button>
                    </div>
                  );
                })()}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {state.pendingBills.map((bill) => (
                  <div
                    key={bill.id}
                    className={`bg-white rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                      bill.isOverdue ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">
                        {bill.category} · {bill.provider}
                        {bill.isOverdue && <span className="text-rose-600 ml-1">· OVERDUE</span>}
                      </div>
                      <div className="text-sm font-bold text-slate-900 truncate mt-0.5">{bill.title}</div>
                      <div className="text-base font-bold text-slate-900 font-mono-num mt-1">
                        {formatMoney(bill.amount, 2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = payPendingBill(state, bill.id, primaryAccId);
                        if (!res.ok) return onToast(res.error || 'Payment failed', true);
                        onUpdate(res.state);
                        onToast(`Paid ${bill.title}`);
                      }}
                      className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Pay Bill
                    </button>
                  </div>
                ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'utilities' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Electricity */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-900">Electricity Supply</h3>
                </div>
                <span className={`text-xs font-semibold ${state.utilities.electricityDisconnected ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {state.utilities.electricityDisconnected ? 'Disconnected' : 'Active'}
                </span>
              </div>
              <div className="text-xs text-slate-600">
                Current Plan: <strong>{state.utilities.electricityPlan.provider} — {state.utilities.electricityPlan.name}</strong> ({state.utilities.electricityPlan.mode})
              </div>
              {state.utilities.electricityPlan.mode === 'Prepaid' && (
                <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <div className="text-xs">
                    Prepaid Balance: <strong className="font-mono-num">{state.utilities.prepaidKwhBalance} kWh</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = topUpPrepaidElectricity(state, 35, primaryAccId);
                      if (!res.ok) return onToast(res.error || 'Top-up failed', true);
                      onUpdate(res.state);
                      onToast('Added $35 prepaid electricity!');
                    }}
                    className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Top Up $35
                  </button>
                </div>
              )}
              <div className="space-y-1.5">
                {ELECTRICITY_PLANS.map((plan) => {
                  const active = state.utilities.electricityPlan.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => onUpdate(switchElectricityPlan(state, plan))}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-center justify-between cursor-pointer ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-slate-900">{plan.provider} · {plan.name}</span>
                        <div className="text-slate-500">{plan.mode} · ${plan.ratePerKwh}/kWh · {plan.greenPct}% Green</div>
                      </div>
                      <span className="font-semibold text-sky-700">{active ? 'Active' : 'Switch'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Internet & WiFi */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-sky-600" />
                  <h3 className="text-sm font-bold text-slate-900">Home Internet & WiFi</h3>
                </div>
                <span className={`text-xs font-semibold ${state.utilities.internetDisconnected ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {state.utilities.internetPlan ? (state.utilities.internetDisconnected ? 'Suspended' : `${state.utilities.internetPlan.speedMbps} Mbps`) : 'No Plan'}
                </span>
              </div>
              <div className="space-y-1.5">
                {INTERNET_PLANS.map((plan) => {
                  const active = state.utilities.internetPlan?.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => {
                        const res = switchInternetPlan(state, plan, primaryAccId);
                        if (!res.ok) return onToast(res.error || 'Switch failed', true);
                        onUpdate(res.state);
                        onToast(`Switched internet to ${plan.name}`);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-center justify-between cursor-pointer ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-slate-900">{plan.provider} · {plan.name}</span>
                        <div className="text-slate-500">
                          {plan.speedMbps} Mbps · {plan.dataCapGB ? `${plan.dataCapGB}GB cap` : 'Unlimited'} · Install {formatMoney(plan.installFee)}
                        </div>
                      </div>
                      <span className="font-mono-num font-bold text-slate-900">{formatMoney(plan.monthlyCost)}/mo</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Carrier */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Mobile Phone Plan</h3>
                </div>
                <span className="text-xs font-mono-num text-slate-600">
                  Used {state.utilities.mobileDataUsedGB.toFixed(1)} GB /{' '}
                  {state.utilities.mobilePlan?.dataCapGB
                    ? `${state.utilities.mobilePlan.dataCapGB + state.utilities.mobileExtraDataGB} GB`
                    : 'Unlimited'}
                </span>
              </div>
              {state.utilities.mobilePlan?.dataCapGB !== null && (
                <div className="flex items-center justify-between bg-sky-50 border border-sky-200 rounded-xl p-2.5 text-xs">
                  <span>Need extra 5G data on the go?</span>
                  <button
                    type="button"
                    onClick={() => {
                      const res = topUpMobileData(state, 10, 12, primaryAccId);
                      if (!res.ok) return onToast(res.error || 'Failed', true);
                      onUpdate(res.state);
                      onToast('Added 10 GB mobile data!');
                    }}
                    className="h-8 px-3 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                  >
                    +10 GB ($12)
                  </button>
                </div>
              )}
              <div className="space-y-1.5">
                {MOBILE_PLANS.map((plan) => {
                  const active = state.utilities.mobilePlan?.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => onUpdate(switchMobilePlan(state, plan))}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-center justify-between cursor-pointer ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-slate-900">{plan.provider} · {plan.name}</span>
                        <div className="text-slate-500">
                          {plan.dataCapGB ? `${plan.dataCapGB} GB Data` : 'Unlimited 5G'} · {plan.isPrepaid ? 'Prepaid SIM' : 'Monthly Contract'}
                        </div>
                      </div>
                      <span className="font-mono-num font-bold text-slate-900">{formatMoney(plan.monthlyCost)}/mo</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subscriptions & Insurance */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Subscriptions & Insurance</h3>
              </div>
              <div className="space-y-2">
                {[
                  { key: 'healthInsurance' as const, label: 'Comprehensive Medical Insurance', price: 145 },
                  { key: 'homeInsurance' as const, label: 'Home & Contents Insurance', price: 68 },
                  { key: 'gym' as const, label: 'Apex Fitness Club Membership', price: 42 },
                  { key: 'streaming' as const, label: 'StreamFlix 4K Entertainment', price: 16 },
                  { key: 'musicPlus' as const, label: 'VibeAudio Hi-Fi Streaming', price: 11 },
                  { key: 'cloudStorage' as const, label: '2TB Cloud Backup', price: 5 },
                ].map((sub) => {
                  const active = state.utilities.subscriptions[sub.key];
                  return (
                    <div key={sub.key} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{sub.label}</div>
                        <div className="text-slate-500 font-mono-num">{formatMoney(sub.price)}/mo</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdate(toggleSubscription(state, sub.key))}
                        className={`h-8 px-3 rounded-lg font-semibold cursor-pointer ${
                          active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {active ? 'Active' : 'Subscribe'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'housing' && (
          <div className="space-y-3">
            {/* Current Housing Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Home className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">Current Residence</div>
                  <div className="text-sm font-bold text-slate-900">
                    {state.ownedProperties.length > 0
                      ? `${state.ownedProperties[0].name} (Owned)`
                      : state.rentedProperty
                      ? `${state.rentedProperty.name} (Renting ${formatMoney(state.rentMonthly)}/mo)`
                      : 'Living with Family'}
                  </div>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMortgage}
                  onChange={(e) => setUseMortgage(e.target.checked)}
                />
                Buy using Mortgage (20% Down, Apex Trust)
              </label>
            </div>

            {/* Owned Properties */}
            {state.ownedProperties.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.ownedProperties.map((prop) => (
                  <div key={prop.instanceId} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{prop.name}</span>
                      <span className="text-xs font-mono-num text-emerald-700 font-bold">
                        {formatMoney(prop.purchasePrice * state.economy.housingIndex * (1 + prop.renovationLevel * 0.1))}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {prop.location} · Reno Lv {prop.renovationLevel}/3 · Furnishing {prop.furnishingScore}% · Condition {Math.round(prop.condition)}%
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onUpdate(togglePropertyRental(state, prop.instanceId))}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          prop.isRentedOut ? 'bg-emerald-600 text-white' : 'border border-slate-200 text-slate-700'
                        }`}
                      >
                        {prop.isRentedOut ? `Leased (+${formatMoney(prop.tenantRentMonthly)}/mo)` : 'Rent to Tenant'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = renovateProperty(state, prop.instanceId, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Cannot renovate', true);
                          onUpdate(res.state);
                          onToast('Property renovated!');
                        }}
                        className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                      >
                        Renovate ({formatMoney(prop.purchasePrice * 0.08)})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate(togglePropertyManager(state, prop.instanceId));
                          onToast(prop.hasManager ? 'Removed Property Manager.' : 'Hired Property Manager!');
                        }}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          prop.hasManager ? 'bg-sky-600 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {prop.hasManager ? 'Managed' : 'Hire Manager'}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-600">Landlord Controls</div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { action: 'rent_low' as const, label: '-15% Budget' },
                          { action: 'rent_fair' as const, label: 'Standard Rent' },
                          { action: 'rent_high' as const, label: '+20% Premium' },
                        ].map((tier) => (
                          <button
                            key={tier.action}
                            type="button"
                            onClick={() => {
                              const res = manageOwnedProperty(state, prop.instanceId, tier.action, primaryAccId);
                              onUpdate(res.state);
                              onToast(res.message || res.error || 'Updated rent tier', !res.ok);
                            }}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                          >
                            {tier.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const res = manageOwnedProperty(state, prop.instanceId, 'inspect_repair', primaryAccId);
                            onUpdate(res.state);
                            onToast(res.message || res.error || 'Inspection complete', !res.ok);
                          }}
                          className="h-8 px-2.5 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold font-mono-num cursor-pointer"
                        >
                          Inspect &amp; Fix ($350)
                        </button>
                        {prop.isRentedOut && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = manageOwnedProperty(state, prop.instanceId, 'evict', primaryAccId);
                              onUpdate(res.state);
                              onToast(res.message || res.error || 'Tenant evicted', !res.ok);
                            }}
                            className="h-8 px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                          >
                            Evict Tenant
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Realtors & Neighborhood Selector */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label htmlFor="realtor-select" className="text-xs font-semibold text-slate-600 shrink-0">
                  Brokerage &amp; Neighborhoods:
                </label>
                <select
                  id="realtor-select"
                  value={selectedRealtor}
                  onChange={(e) => setSelectedRealtor(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 flex-1 sm:max-w-sm"
                >
                  <option value="all">All Realtors &amp; Areas ({PROPERTIES_CATALOG.length} listings)</option>
                  {REALTORS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} — {r.specialty}
                    </option>
                  ))}
                </select>
              </div>

              {activeRealtor && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-xs">
                  <div className="font-bold text-slate-900">{activeRealtor.name} — {activeRealtor.specialty}</div>
                  <div className="text-slate-600 mt-0.5">{activeRealtor.tagline}</div>
                  <div className="text-[11px] text-sky-700 font-medium mt-1">
                    Areas served: {activeRealtor.areas.join(' · ')}
                  </div>
                </div>
              )}
            </div>

            {/* Property Market */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleProperties.map((prop) => {
                const price = Math.round(prop.purchasePrice * state.economy.housingIndex);
                const rent = Math.round(prop.monthlyRentValue * state.economy.housingIndex);
                const realtor = REALTORS.find((r) => r.id === prop.realtorId);
                return (
                  <div key={prop.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{prop.type} · {prop.rooms} rooms</span>
                        <span>Quality {prop.neighborhoodQuality}/10</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">{prop.name}</div>
                      <div className="text-[11px] font-medium text-sky-700 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{prop.location}{realtor ? ` · ${realtor.name}` : ''}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5">{prop.description}</p>
                      <div className="mt-3 text-xs font-mono-num space-y-0.5 text-slate-700">
                        <div>Buy: <strong>{formatMoney(price)}</strong></div>
                        <div>Rent: <strong>{formatMoney(rent)}/mo</strong> · Utility factor {prop.kwhMultiplier}x</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate(rentProperty(state, prop));
                          onToast(`Moved into ${prop.name}`);
                        }}
                        className="h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                      >
                        Rent
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = buyProperty(state, prop, useMortgage, 0.2, BANKS[2].id, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Purchase failed', true);
                          onUpdate(res.state);
                          onToast(`Purchased ${prop.name}!`);
                        }}
                        className="h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Building className="w-3.5 h-3.5" />
                        Buy
                      </button>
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
