import React from 'react';
import {
  clearNotifications,
  dismissNotification,
  formatMoney,
  getNotificationCategory,
  markAllNotificationsRead,
  markNotificationRead,
  payAllPendingBills,
  performLifeActivity,
  treatHealthCondition,
} from '../engine/simulationEngine';
import { GameState, NotificationCategory, PhoneNotification } from '../types/game';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  HeartPulse,
  Landmark,
  Receipt,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';

export type TrayCategoryFilter = 'All' | 'Health' | 'Finance' | 'Other';

interface Props {
  state: GameState;
  isOpen: boolean;
  activeFilter: TrayCategoryFilter;
  onChangeFilter: (filter: TrayCategoryFilter) => void;
  onClose: () => void;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  onJumpToLife?: () => void;
}

export const NotificationTray: React.FC<Props> = ({
  state,
  isOpen,
  activeFilter,
  onChangeFilter,
  onClose,
  onUpdate,
  onToast,
  onJumpToLife,
}) => {
  if (!isOpen) return null;

  const { character, phone, utilities, pendingBills, activeEvent } = state;
  const notifications = phone.notifications ?? [];
  const conditions = character.conditions ?? [];
  const hasHealthIns = utilities.subscriptions.healthInsurance;
  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
  const totalOwed = pendingBills.reduce((s, b) => s + b.amount, 0);

  const healthNotifs = notifications.filter((n) => getNotificationCategory(n) === 'Health');
  const financeNotifs = notifications.filter((n) => getNotificationCategory(n) === 'Finance');
  const otherNotifs = notifications.filter((n) => {
    const cat = getNotificationCategory(n);
    return cat !== 'Health' && cat !== 'Finance';
  });

  const unreadHealth = healthNotifs.filter((n) => !n.read).length;
  const unreadFinance = financeNotifs.filter((n) => !n.read).length;
  const unreadOther = otherNotifs.filter((n) => !n.read).length;
  const totalHealthAttention =
    unreadHealth + conditions.length + (character.isAlive && character.health < 40 ? 1 : 0);

  const filterMapCategory: Record<TrayCategoryFilter, NotificationCategory | 'All' | undefined> = {
    All: 'All',
    Health: 'Health',
    Finance: 'Finance',
    Other: undefined,
  };

  const handleMarkAllRead = () => {
    if (activeFilter === 'Other') {
      onUpdate({
        ...state,
        phone: {
          ...state.phone,
          notifications: notifications.map((n) => {
            const cat = getNotificationCategory(n);
            return cat !== 'Health' && cat !== 'Finance' ? { ...n, read: true } : n;
          }),
        },
      });
    } else {
      onUpdate(markAllNotificationsRead(state, filterMapCategory[activeFilter]));
    }
  };

  const handleClearRead = () => {
    if (activeFilter === 'Other') {
      onUpdate({
        ...state,
        phone: {
          ...state.phone,
          notifications: notifications.filter((n) => {
            const cat = getNotificationCategory(n);
            const isOther = cat !== 'Health' && cat !== 'Finance';
            return isOther ? !n.read : true;
          }),
        },
      });
    } else {
      onUpdate(clearNotifications(state, filterMapCategory[activeFilter], true));
    }
  };

  const renderNotifRow = (n: PhoneNotification, tone: 'health' | 'finance' | 'other') => {
    const isUrgent = n.severity === 'urgent';
    const cat = getNotificationCategory(n);
    const metaLabel =
      tone === 'health'
        ? `${isUrgent ? 'Urgent Health' : 'Health Warning'} · ${n.timeLabel}`
        : `${cat} · ${n.timeLabel}`;

    return (
      <div
        key={n.id}
        className={`p-3 flex items-start justify-between gap-2.5 transition-colors ${
          !n.read
            ? tone === 'health'
              ? 'bg-white'
              : 'bg-sky-50/40'
            : 'bg-white/60 opacity-75'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono-num">
            <span
              className={
                tone === 'health'
                  ? isUrgent
                    ? 'font-bold text-rose-700'
                    : 'font-semibold text-amber-700'
                  : tone === 'finance'
                  ? 'font-semibold text-emerald-700'
                  : 'font-semibold text-slate-600'
              }
            >
              {metaLabel}
            </span>
            {!n.read && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-sans font-bold text-slate-900">Unread</span>
              </>
            )}
          </div>
          <div className="text-xs font-bold text-slate-900 mt-0.5">{n.title}</div>
          <p className="text-xs text-slate-600 mt-0.5 leading-snug">{n.body}</p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!n.read && (
            <button
              type="button"
              title="Mark as read"
              aria-label="Mark notification as read"
              onClick={() => onUpdate(markNotificationRead(state, n.id))}
              className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Check className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            title="Dismiss notification"
            aria-label="Dismiss notification"
            onClick={() => onUpdate(dismissNotification(state, n.id))}
            className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  const showHealthSection = activeFilter === 'All' || activeFilter === 'Health';
  const showFinanceSection = activeFilter === 'All' || activeFilter === 'Finance';
  const showOtherSection = activeFilter === 'All' || activeFilter === 'Other';

  const hasAnyHealthContent =
    conditions.length > 0 || (character.isAlive && character.health < 40) || healthNotifs.length > 0;
  const hasAnyFinanceContent = pendingBills.length > 0 || financeNotifs.length > 0;
  const hasAnyOtherContent = Boolean(activeEvent) || otherNotifs.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end md:items-stretch md:justify-end"
      onClick={onClose}
    >
      <section
        aria-label="Notification Tray"
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-[440px] max-h-[88dvh] md:max-h-full md:h-full bg-slate-50 rounded-t-3xl md:rounded-t-none md:rounded-l-3xl border-t md:border-t-0 md:border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center bg-white shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Tray Header */}
        <div className="bg-white px-4 py-3 border-b border-slate-200/90 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-900 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 truncate">Notification Tray</h2>
              </div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                {totalHealthAttention} Health
                <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                {unreadFinance + pendingBills.length} Finance
                <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                {unreadOther + (activeEvent ? 1 : 0)} Life &amp; Social
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Notification Tray"
              className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Category Segmented Filter */}
          <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'All' as const, label: 'All', count: notifications.filter((n) => !n.read).length + conditions.length },
              { id: 'Health' as const, label: 'Health', count: totalHealthAttention, urgent: true },
              { id: 'Finance' as const, label: 'Finance', count: unreadFinance + pendingBills.length },
              { id: 'Other' as const, label: 'Life', count: unreadOther + (activeEvent ? 1 : 0) },
            ].map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeFilter(tab.id)}
                  className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? tab.urgent
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white text-slate-900 shadow-xs'
                      : tab.urgent && tab.count > 0
                      ? 'text-rose-700 hover:bg-rose-50'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className="font-mono-num text-[11px] opacity-90">({tab.count})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Categorized Alerts Feed */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3.5">
          {/* 1. DISTINCT HEALTH ALERTS SECTION */}
          {showHealthSection && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-rose-200/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
                  <h3 className="text-xs font-bold text-rose-950">Health Alerts &amp; Medical Care</h3>
                </div>
                <span className="text-[11px] font-mono-num font-semibold text-rose-700">
                  HP {character.health}% · {hasHealthIns ? 'Insured' : 'Uninsured'}
                </span>
              </div>

              {!hasAnyHealthContent ? (
                <div className="p-4 text-xs text-rose-900/75 text-center bg-white/70">
                  No active health alerts. Vitals are stable.
                </div>
              ) : (
                <div className="divide-y divide-rose-200/70">
                  {/* Low Overall Health Card */}
                  {character.isAlive && character.health < 40 && (
                    <div className="p-3 bg-white flex items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-rose-700 font-mono-num">
                          Urgent Health · {character.health}% HP
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          Low Vitality Warning
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Visit the medical clinic for an immediate checkup (+12% Health).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate(performLifeActivity(state, 'doctor'));
                          onToast('Visited medical clinic (+12% Health).');
                        }}
                        className="min-h-[44px] md:min-h-[36px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <Stethoscope className="w-3.5 h-3.5" />
                        <span>Clinic ({hasHealthIns ? '$25' : '$180'})</span>
                      </button>
                    </div>
                  )}

                  {/* Active Conditions with Direct Treat Actions */}
                  {conditions.map((cond) => {
                    const cost = Math.max(20, Math.round(cond.treatmentCost * (hasHealthIns ? 0.25 : 1)));
                    return (
                      <div key={cond.id} className="p-3 bg-white flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-rose-700 font-mono-num">
                            Active Condition · {cond.severity} · -{cond.monthlyHealthImpact} HP/mo
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                            {cond.name}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {cond.description}
                          </p>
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
                          className="min-h-[44px] md:min-h-[36px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold font-mono-num shrink-0 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                        >
                          {cond.treatedThisMonth ? 'Treated' : `Treat ${formatMoney(cost)}`}
                        </button>
                      </div>
                    );
                  })}

                  {/* Historical / Recent Health Notifications */}
                  {healthNotifs.map((n) => renderNotifRow(n, 'health'))}
                </div>
              )}
            </div>
          )}

          {/* 2. FINANCE & BILLS ALERTS */}
          {showFinanceSection && (hasAnyFinanceContent || activeFilter === 'Finance') && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-emerald-700 shrink-0" />
                  <h3 className="text-xs font-bold text-slate-900">Finance, Banking &amp; Bills</h3>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500">
                  {financeNotifs.length} alert{financeNotifs.length === 1 ? '' : 's'}
                </span>
              </div>

              {!hasAnyFinanceContent ? (
                <div className="p-4 text-xs text-slate-500 text-center">
                  No financial alerts or unpaid bills.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingBills.length > 0 && (
                    <div className="p-3 bg-amber-50/50 flex items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-amber-800 font-mono-num">
                          Pending Bills · {pendingBills.length} invoice{pendingBills.length === 1 ? '' : 's'}
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          Unpaid Household Bills ({formatMoney(totalOwed, 2)})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = payAllPendingBills(state, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Payment failed', true);
                          onUpdate(res.state);
                          onToast(`Paid ${res.paidCount} bills (${formatMoney(res.totalPaid, 2)})!`);
                        }}
                        className="min-h-[44px] md:min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-mono-num flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Pay All</span>
                      </button>
                    </div>
                  )}
                  {financeNotifs.map((n) => renderNotifRow(n, 'finance'))}
                </div>
              )}
            </div>
          )}

          {/* 3. LIFE, DECISIONS & SOCIAL ALERTS */}
          {showOtherSection && (hasAnyOtherContent || activeFilter === 'Other') && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                  <h3 className="text-xs font-bold text-slate-900">Life Events &amp; Social</h3>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500">
                  {otherNotifs.length} alert{otherNotifs.length === 1 ? '' : 's'}
                </span>
              </div>

              {!hasAnyOtherContent ? (
                <div className="p-4 text-xs text-slate-500 text-center">
                  No pending life decisions or social alerts.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeEvent && (
                    <div className="p-3 bg-amber-50/50 flex items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-amber-800">
                          {activeEvent.category} Decision Pending
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                          {activeEvent.title}
                        </div>
                      </div>
                      {onJumpToLife && (
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToLife();
                            onClose();
                          }}
                          className="min-h-[44px] md:min-h-[36px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Decide</span>
                        </button>
                      )}
                    </div>
                  )}
                  {otherNotifs.map((n) => renderNotifRow(n, 'other'))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tray Footer Actions */}
        <div className="bg-white border-t border-slate-200/90 px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="min-h-[44px] md:min-h-[38px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Mark All Read</span>
          </button>

          <button
            type="button"
            onClick={handleClearRead}
            className="min-h-[44px] md:min-h-[38px] px-3 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Read</span>
          </button>
        </div>
      </section>
    </div>
  );
};
