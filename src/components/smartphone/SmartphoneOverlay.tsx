import React, { useState } from 'react';
import { COUNTRY_SYSTEMS, SMARTPHONES, WALLPAPERS } from '../../data/worldData';
import {
  buySmartphone,
  formatMoney,
  getDateLabel,
  getInvestmentsValue,
  getTotalBankBalances,
  hasPhoneInternetAccess,
} from '../../engine/simulationEngine';
import { CountryId, GameState, PhoneAppId, PhoneOSId } from '../../types/game';
import { playSound } from '../../utils/sound';
import { BankPhoneApp, TradePhoneApp, WalletPhoneApp } from './apps/FinanceApps';
import {
  FitPulsePhoneApp,
  MusicPhoneApp,
  NewsPhoneApp,
  ShopPhoneApp,
  SwiftRidePhoneApp,
} from './apps/LifestyleMediaApps';
import {
  ChatterPhoneApp,
  MailPhoneApp,
  MessagesPhoneApp,
  SwipeMatchPhoneApp,
} from './apps/SocialCommsApps';
import {
  BrowserPhoneApp,
  CalculatorPhoneApp,
  NotesPhoneApp,
  SettingsPhoneApp,
  WeatherPhoneApp,
} from './apps/UtilityApps';
import { CyberTerminalPhoneApp } from './apps/CyberTerminalApp';
import { PHONE_APPS_META, PhoneAppProps } from './phoneTypes';
import {
  BatteryCharging,
  BookOpen,
  Calculator,
  Car,
  ChevronLeft,
  CloudSun,
  CreditCard,
  Disc3,
  Globe,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  Moon,
  Newspaper,
  Search,
  Settings,
  Share2,
  ShoppingBag,
  Signal,
  Smartphone,
  Terminal,
  TrendingUp,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onClose: () => void;
  onToast: (msg: string, isError?: boolean) => void;
}

const APP_ICONS: Record<PhoneAppId, React.ReactNode> = {
  bank: <Landmark className="w-5 h-5" />,
  trade: <TrendingUp className="w-5 h-5" />,
  wallet: <CreditCard className="w-5 h-5" />,
  messages: <MessageSquare className="w-5 h-5" />,
  social: <Share2 className="w-5 h-5" />,
  dating: <Heart className="w-5 h-5" />,
  mail: <Mail className="w-5 h-5" />,
  rides: <Car className="w-5 h-5" />,
  fitpulse: <HeartPulse className="w-5 h-5" />,
  music: <Disc3 className="w-5 h-5" />,
  news: <Newspaper className="w-5 h-5" />,
  shop: <ShoppingBag className="w-5 h-5" />,
  browser: <Globe className="w-5 h-5" />,
  weather: <CloudSun className="w-5 h-5" />,
  notes: <BookOpen className="w-5 h-5" />,
  calculator: <Calculator className="w-5 h-5" />,
  cyber: <Terminal className="w-5 h-5" />,
  settings: <Settings className="w-5 h-5" />,
};

export const SmartphoneOverlay: React.FC<Props> = ({ state, onUpdate, onClose, onToast }) => {
  const { phone } = state;
  const device = phone.ownedPhone;

  const [activeApp, setActiveApp] = useState<PhoneAppId | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [appSearch, setAppSearch] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const net = hasPhoneInternetAccess(state);
  const primaryAcc = state.accounts.find((a) => a.isPrimary) || state.accounts[0];
  const wallpaper = WALLPAPERS.find((w) => w.id === phone.wallpaperId) || WALLPAPERS[0];

  if (!device) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-xl border border-slate-200">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center text-slate-600">
            <Smartphone className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Smartphone Owned</h3>
          <p className="text-xs text-slate-500">
            {state.character.age < 12
              ? 'You are too young for your own smartphone. Advance to age 12+ to unlock mobile devices.'
              : 'Purchase a starter Lite C1 or flagship smartphone to access mobile banking, trading, SwipeMatch, SwiftRide, and telehealth.'}
          </p>
          {state.character.age >= 12 && primaryAcc && (
            <button
              type="button"
              onClick={() => {
                const res = buySmartphone(state, SMARTPHONES[0], primaryAcc.id, false);
                if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                onUpdate(res.state);
                onToast('Purchased Lite C1 Essential!');
              }}
              className="w-full h-11 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Buy Starter Lite C1 ({formatMoney(SMARTPHONES[0].price)})
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full h-10 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Back to Game
          </button>
        </div>
      </div>
    );
  }

  const os: PhoneOSId = device.os;
  const isFoldUnfolded = device.isFoldable && !phone.isFolded;
  const frameWidth = isFoldUnfolded ? 'w-full max-w-[640px]' : 'w-full max-w-[392px]';
  const isDark = phone.darkMode;
  const bgSurface = isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const cardSurface = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const bezelClass =
    os === 'PrestigeOS'
      ? 'border-[5px] border-amber-500/80 shadow-2xl shadow-amber-950/40 rounded-[32px]'
      : os === 'LiteOS'
      ? 'border-[6px] border-slate-700 shadow-2xl rounded-[18px]'
      : os === 'PearOS'
      ? 'border-[6px] border-slate-800 shadow-2xl rounded-[38px]'
      : os === 'NovaOS'
      ? 'border-[5px] border-cyan-950 shadow-2xl shadow-cyan-950/30 rounded-[26px]'
      : 'border-[5px] border-indigo-950 shadow-2xl rounded-[30px]';

  const getIconContainerClass = (appId: PhoneAppId) => {
    if (os === 'LiteOS') {
      const flatColors: Record<PhoneAppId, string> = {
        bank: 'bg-sky-700 text-white rounded-xl',
        trade: 'bg-emerald-700 text-white rounded-xl',
        shop: 'bg-indigo-700 text-white rounded-xl',
        messages: 'bg-green-700 text-white rounded-xl',
        social: 'bg-rose-700 text-white rounded-xl',
        mail: 'bg-blue-700 text-white rounded-xl',
        browser: 'bg-cyan-700 text-white rounded-xl',
        wallet: 'bg-amber-700 text-white rounded-xl',
        notes: 'bg-yellow-600 text-white rounded-xl',
        calculator: 'bg-slate-700 text-white rounded-xl',
        weather: 'bg-sky-600 text-white rounded-xl',
        settings: 'bg-zinc-700 text-white rounded-xl',
        fitpulse: 'bg-teal-700 text-white rounded-xl',
        music: 'bg-purple-700 text-white rounded-xl',
        rides: 'bg-orange-700 text-white rounded-xl',
        news: 'bg-red-800 text-white rounded-xl',
        dating: 'bg-pink-700 text-white rounded-xl',
        cyber: 'bg-emerald-800 text-white rounded-xl',
      };
      return flatColors[appId];
    }
    if (os === 'FlowOS') {
      return 'rounded-full bg-indigo-100/95 text-indigo-950 border border-white/70 shadow-sm';
    }
    if (os === 'PearOS') {
      const glossy: Record<PhoneAppId, string> = {
        bank: 'bg-gradient-to-br from-sky-400 to-blue-700 text-white rounded-[15px]',
        trade: 'bg-gradient-to-br from-emerald-400 to-teal-700 text-white rounded-[15px]',
        shop: 'bg-gradient-to-br from-indigo-400 to-violet-700 text-white rounded-[15px]',
        messages: 'bg-gradient-to-br from-green-400 to-emerald-600 text-white rounded-[15px]',
        social: 'bg-gradient-to-br from-rose-400 to-pink-700 text-white rounded-[15px]',
        mail: 'bg-gradient-to-br from-blue-400 to-indigo-600 text-white rounded-[15px]',
        browser: 'bg-gradient-to-br from-cyan-400 to-sky-600 text-white rounded-[15px]',
        wallet: 'bg-gradient-to-br from-amber-400 to-orange-600 text-white rounded-[15px]',
        notes: 'bg-gradient-to-br from-yellow-300 to-amber-500 text-slate-900 rounded-[15px]',
        calculator: 'bg-gradient-to-br from-slate-600 to-slate-900 text-white rounded-[15px]',
        weather: 'bg-gradient-to-br from-sky-300 to-blue-500 text-white rounded-[15px]',
        settings: 'bg-gradient-to-br from-zinc-400 to-zinc-700 text-white rounded-[15px]',
        fitpulse: 'bg-gradient-to-br from-lime-400 to-emerald-600 text-slate-950 rounded-[15px]',
        music: 'bg-gradient-to-br from-pink-500 to-rose-600 text-white rounded-[15px]',
        rides: 'bg-gradient-to-br from-orange-400 to-red-600 text-white rounded-[15px]',
        news: 'bg-gradient-to-br from-rose-500 to-red-700 text-white rounded-[15px]',
        dating: 'bg-gradient-to-br from-pink-400 to-rose-600 text-white rounded-[15px]',
        cyber: 'bg-gradient-to-br from-emerald-500 to-slate-900 text-white rounded-[15px]',
      };
      return glossy[appId];
    }
    if (os === 'NovaOS') {
      return 'rounded-2xl bg-slate-900/95 text-cyan-300 border border-cyan-400/50 shadow-md';
    }
    return 'rounded-2xl bg-gradient-to-b from-zinc-900 to-black text-amber-300 border border-amber-400/60 shadow-lg';
  };

  const openApp = (id: PhoneAppId) => {
    setShowDrawer(false);
    playSound('click');
    const drain = activeApp !== id && phone.batteryLevel > 0 ? 1 : 0;
    onUpdate({
      ...state,
      phone: {
        ...phone,
        batteryLevel: Math.max(0, phone.batteryLevel - drain),
        notifications: phone.notifications.map((n) => (n.app === id ? { ...n, read: true } : n)),
        messages: id === 'messages' ? phone.messages.map((m) => ({ ...m, read: true })) : phone.messages,
        emails: id === 'mail' ? phone.emails.map((e) => ({ ...e, read: true })) : phone.emails,
      },
    });
    setActiveApp(id);
  };

  const handleUnlock = (candidatePin?: string) => {
    if (!phone.passcode) {
      onUpdate({ ...state, phone: { ...phone, isLocked: false } });
      return;
    }
    const check = candidatePin ?? pinInput;
    if (check === phone.passcode) {
      setPinError(false);
      setPinInput('');
      playSound('chime');
      onUpdate({ ...state, phone: { ...phone, isLocked: false } });
    } else {
      setPinError(true);
      setPinInput('');
      playSound('alert');
    }
  };

  const handlePinDigit = (digit: string) => {
    if (!phone.passcode) return;
    playSound('click');
    setPinError(false);
    const next = (pinInput + digit).slice(0, 4);
    setPinInput(next);
    if (next.length === 4) {
      handleUnlock(next);
    }
  };

  const countryKey = state.character.country ?? 'us';
  const countryInfo = COUNTRY_SYSTEMS[countryKey];
  const baseTemps: Partial<Record<CountryId, number>> = {
    ae: 33, sg: 30, br: 26, au: 23, in: 28, us: 19, jp: 18,
    fr: 16, uk: 13, de: 14, ca: 10, ch: 11, se: 8, kr: 16,
  };
  const seasonalOffset = Math.round(Math.sin(((state.economy.month - 4) / 12) * Math.PI * 2) * 7);
  const currentTemp = (baseTemps[countryKey] ?? 19) + seasonalOffset;
  const topMover = [...state.marketAssets].sort(
    (a, b) =>
      Math.abs((b.price - b.previousPrice) / Math.max(0.01, b.previousPrice)) -
      Math.abs((a.price - a.previousPrice) / Math.max(0.01, a.previousPrice))
  )[0];
  const topMoverPct = topMover
    ? ((topMover.price - topMover.previousPrice) / Math.max(0.01, topMover.previousPrice)) * 100
    : 0;

  const appProps: PhoneAppProps = {
    state,
    onUpdate,
    onToast,
    onOpenApp: openApp,
    isDark,
    cardSurface,
  };

  const renderActiveApp = () => {
    const meta = PHONE_APPS_META.find((a) => a.id === activeApp);
    if (meta?.requiresNet && !net.online) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
          <WifiOff className="w-10 h-10 text-rose-500" />
          <div className="text-sm font-bold">No Internet Connection</div>
          <p className="text-xs opacity-75">{net.reason}</p>
          <button
            type="button"
            onClick={() => setShowDrawer(true)}
            className="h-10 px-4 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
          >
            Open Control Center
          </button>
        </div>
      );
    }

    switch (activeApp) {
      case 'bank':
        return <BankPhoneApp {...appProps} />;
      case 'trade':
        return <TradePhoneApp {...appProps} />;
      case 'wallet':
        return <WalletPhoneApp {...appProps} />;
      case 'messages':
        return <MessagesPhoneApp {...appProps} />;
      case 'social':
        return <ChatterPhoneApp {...appProps} />;
      case 'dating':
        return <SwipeMatchPhoneApp {...appProps} />;
      case 'mail':
        return <MailPhoneApp {...appProps} />;
      case 'rides':
        return <SwiftRidePhoneApp {...appProps} />;
      case 'fitpulse':
        return <FitPulsePhoneApp {...appProps} />;
      case 'music':
        return <MusicPhoneApp {...appProps} />;
      case 'news':
        return <NewsPhoneApp {...appProps} />;
      case 'shop':
        return <ShopPhoneApp {...appProps} />;
      case 'browser':
        return <BrowserPhoneApp {...appProps} />;
      case 'weather':
        return <WeatherPhoneApp {...appProps} />;
      case 'notes':
        return <NotesPhoneApp {...appProps} />;
      case 'calculator':
        return <CalculatorPhoneApp {...appProps} />;
      case 'cyber':
        return <CyberTerminalPhoneApp {...appProps} />;
      case 'settings':
        return <SettingsPhoneApp {...appProps} />;
      default:
        return null;
    }
  };

  const visibleGridApps = PHONE_APPS_META.filter((app) => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return true;
    return app.name.toLowerCase().includes(q) || app.subtitle.toLowerCase().includes(q);
  });

  const unreadMessages = phone.messages.filter((m) => !m.read).length;
  const unreadMail = phone.emails.filter((e) => !e.read).length;
  const activeConditionsCount = (state.character.conditions ?? []).length;
  const getAppBadgeCount = (appId: PhoneAppId): number => {
    const unreadAlerts = phone.notifications.filter((n) => !n.read && n.app === appId).length;
    if (appId === 'messages') return unreadMessages + unreadAlerts;
    if (appId === 'mail') return unreadMail + unreadAlerts;
    if (appId === 'fitpulse') return activeConditionsCount + unreadAlerts;
    return unreadAlerts;
  };
  const unreadNotifs = phone.notifications.filter((n) => !n.read);
  const readNotifs = phone.notifications.filter((n) => n.read);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="flex flex-col md:flex-row items-center justify-center gap-3 w-full max-w-5xl h-full">
        {/* Compact Side Hardware Strip */}
        <div className="flex md:flex-col items-center md:items-stretch justify-between gap-2 w-full max-w-[392px] md:w-48 text-white text-xs shrink-0">
          <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5 flex-1 md:flex-none min-w-0">
            <div className="font-bold text-xs truncate">{device.brand} {device.model}</div>
            <div className="text-[11px] text-slate-300 font-mono-num truncate">
              {os} · {phone.batteryLevel}% Bat · {net.online ? net.via : 'Offline'}
            </div>
          </div>

          <div className="flex md:flex-col gap-1.5 shrink-0">
            {device.isFoldable && (
              <button
                type="button"
                onClick={() => onUpdate({ ...state, phone: { ...phone, isFolded: !phone.isFolded } })}
                className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {phone.isFolded ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                <span>{phone.isFolded ? 'Unfold' : 'Fold'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDrawer((d) => !d)}
              className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer hidden md:flex items-center justify-center"
            >
              Control Center
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Close Phone</span>
            </button>
          </div>
        </div>

        {/* Phone Screen Chassis */}
        <div className={`${frameWidth} h-[min(86dvh,730px)] relative overflow-hidden flex flex-col transition-all duration-200 ${bezelClass} ${bgSurface}`}>
          {phone.screenCracked && (
            <svg
              viewBox="0 0 300 500"
              className="absolute inset-0 w-full h-full pointer-events-none z-40 opacity-50"
              preserveAspectRatio="none"
            >
              <path
                d="M20 40 L95 150 L60 220 M95 150 L190 190 L265 130 M190 190 L220 340 L280 420 M95 150 L130 310 L40 440"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                fill="none"
              />
            </svg>
          )}

          {/* Status Bar (Tap to toggle Control Center) */}
          <button
            type="button"
            onClick={() => !phone.isLocked && setShowDrawer(!showDrawer)}
            className={`w-full h-8 px-4 flex items-center justify-between text-[11px] font-mono-num shrink-0 cursor-pointer z-30 ${
              activeApp ? 'border-b border-slate-500/10' : 'bg-black/25 text-white'
            }`}
          >
            <span>{getDateLabel(state.economy)}</span>
            {os === 'PearOS' ? (
              <div className="px-3.5 py-0.5 rounded-full bg-black text-white text-[10px] font-sans font-semibold">
                PearOS
              </div>
            ) : os === 'PrestigeOS' ? (
              <div className="w-12 h-1 rounded-full bg-amber-400/80" />
            ) : (
              <div className="w-2.5 h-2.5 rounded-full bg-black ring-1 ring-white/20" />
            )}
            <div className="flex items-center gap-1.5">
              {net.via === 'WiFi' ? <Wifi className="w-3.5 h-3.5" /> : <Signal className="w-3.5 h-3.5" />}
              <span className={phone.batteryLevel < 10 ? 'text-rose-400 font-bold' : ''}>{phone.batteryLevel}%</span>
            </div>
          </button>

          {phone.batteryLevel < 10 && !phone.isLocked && (
            <div className="px-3 py-1 bg-rose-600 text-white text-[10px] font-semibold flex items-center justify-between gap-2 shrink-0">
              <span>Low Battery ({phone.batteryLevel}%) — Charge in Control Center</span>
              <button
                type="button"
                onClick={() => openApp('settings')}
                className="underline font-bold cursor-pointer shrink-0"
              >
                Settings
              </button>
            </div>
          )}

          {/* Control Center & Notification Shade */}
          {showDrawer && (
            <div className={`absolute inset-x-0 top-8 bottom-0 z-30 p-4 overflow-y-auto custom-scroll ${isDark ? 'bg-slate-950/95' : 'bg-white/95'} backdrop-blur-md space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{os} Control Center</span>
                <button type="button" onClick={() => setShowDrawer(false)} className="text-xs text-sky-500 font-semibold cursor-pointer">
                  Done
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => onUpdate({ ...state, phone: { ...phone, wifiConnected: !phone.wifiConnected } })}
                  className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer ${phone.wifiConnected ? 'bg-sky-600 text-white' : 'bg-slate-500/15'}`}
                >
                  <Wifi className="w-4 h-4" /> WiFi
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ ...state, phone: { ...phone, mobileDataEnabled: !phone.mobileDataEnabled } })}
                  className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer ${phone.mobileDataEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-500/15'}`}
                >
                  <Signal className="w-4 h-4" /> 5G
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ ...state, phone: { ...phone, darkMode: !phone.darkMode } })}
                  className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer ${isDark ? 'bg-indigo-600 text-white' : 'bg-slate-500/15'}`}
                >
                  <Moon className="w-4 h-4" /> Theme
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (state.utilities.electricityDisconnected) {
                      return onToast('Cannot charge: Home electricity is disconnected!', true);
                    }
                    onUpdate({ ...state, phone: { ...phone, batteryLevel: 100 } });
                    onToast('Phone charged to 100%!');
                  }}
                  className="h-14 rounded-2xl bg-amber-500 text-slate-950 flex flex-col items-center justify-center gap-1 cursor-pointer font-semibold"
                >
                  <BatteryCharging className="w-4 h-4" /> Charge
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold">
                  Recent Alerts {unreadNotifs.length > 0 ? `(${unreadNotifs.length} new)` : ''}
                </span>
                {phone.notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate({ ...state, phone: { ...phone, notifications: [] } });
                      onToast('Cleared all notifications');
                    }}
                    className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
              {phone.notifications.length === 0 ? (
                <div className="text-xs opacity-60">No notifications.</div>
              ) : (
                <div className="space-y-2">
                  {unreadNotifs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-500">Unread</div>
                      {unreadNotifs.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openApp(n.app)}
                          className={`w-full text-left rounded-2xl border p-3 text-xs cursor-pointer ring-1 ring-sky-500/30 ${cardSurface}`}
                        >
                          <div className="font-bold flex items-center justify-between gap-2">
                            <span className="truncate">{n.title}</span>
                            <span className="text-[10px] font-semibold text-sky-500 shrink-0">NEW</span>
                          </div>
                          <div className="opacity-80 mt-0.5">{n.body}</div>
                        </button>
                      ))}
                    </div>
                  )}
                  {readNotifs.length > 0 && (
                    <div className="space-y-1.5">
                      {unreadNotifs.length > 0 && (
                        <div className="text-[10px] font-semibold uppercase tracking-wider opacity-55">Earlier</div>
                      )}
                      {readNotifs.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openApp(n.app)}
                          className={`w-full text-left rounded-2xl border p-2.5 text-xs cursor-pointer opacity-75 hover:opacity-100 ${cardSurface}`}
                        >
                          <div className="font-bold truncate">{n.title}</div>
                          <div className="opacity-75 mt-0.5">{n.body}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Lock Screen OR Active App OR Home Grid */}
          {phone.isLocked ? (
            <div
              style={{ background: wallpaper.gradient }}
              className="flex-1 flex flex-col items-center justify-between p-4 text-white text-center overflow-y-auto custom-scroll"
            >
              <div className="mt-2 space-y-1 w-full">
                <Lock className="w-4 h-4 mx-auto opacity-85" />
                <div className="text-4xl font-bold font-mono-num tabular-nums">10:39</div>
                <div className="text-xs opacity-85">{getDateLabel(state.economy)} · {os}</div>
                <div className="mt-2 mx-auto max-w-[290px] bg-black/30 backdrop-blur-md rounded-xl px-3 py-1.5 flex items-center justify-between text-[11px] font-mono-num border border-white/15">
                  <span className="truncate">{countryInfo.shortCode} {currentTemp}°C</span>
                  {topMover && (
                    <span className={topMoverPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {topMover.ticker} {topMoverPct >= 0 ? '+' : ''}{topMoverPct.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              {unreadNotifs.length > 0 && (
                <div className="w-full space-y-1.5 my-2">
                  {unreadNotifs.slice(0, 2).map((n) => (
                    <div key={n.id} className="bg-black/40 backdrop-blur-md rounded-2xl p-2.5 text-left text-xs border border-white/10">
                      <div className="font-bold truncate">{n.title}</div>
                      <div className="opacity-85 truncate">{n.body}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="w-full max-w-[260px] space-y-2.5">
                {phone.passcode ? (
                  <>
                    <div className="flex items-center justify-center gap-3 py-1">
                      {[0, 1, 2, 3].map((idx) => (
                        <span
                          key={idx}
                          className={`w-3 h-3 rounded-full border border-white/80 transition-colors ${
                            idx < pinInput.length ? 'bg-white' : 'bg-white/15'
                          }`}
                        />
                      ))}
                    </div>
                    {pinError && <div className="text-xs text-rose-200 font-semibold">Incorrect PIN — try again</div>}
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => handlePinDigit(digit)}
                          className="h-10 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold font-mono-num text-sm cursor-pointer"
                        >
                          {digit}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setPinInput('');
                          setPinError(false);
                        }}
                        className="h-10 rounded-xl bg-black/30 hover:bg-black/45 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePinDigit('0')}
                        className="h-10 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold font-mono-num text-sm cursor-pointer"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        onClick={() => setPinInput((prev) => prev.slice(0, -1))}
                        className="h-10 rounded-xl bg-black/30 hover:bg-black/45 text-white text-sm font-semibold cursor-pointer"
                      >
                        ⌫
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUnlock()}
                    className="w-full h-11 rounded-2xl bg-white/25 hover:bg-white/35 backdrop-blur-md text-white text-xs font-bold cursor-pointer"
                  >
                    Swipe / Tap to Unlock {os}
                  </button>
                )}
              </div>
            </div>
          ) : activeApp ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="h-11 px-3 border-b border-slate-500/15 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveApp(null)}
                  className="h-9 px-2 rounded-lg text-xs font-semibold text-sky-500 flex items-center gap-0.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Apps</span>
                </button>
                <span className="text-xs font-bold">
                  {PHONE_APPS_META.find((a) => a.id === activeApp)?.name}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdate({ ...state, phone: { ...phone, isLocked: true } })}
                  className="h-9 px-2 rounded-lg text-[11px] opacity-65 hover:opacity-100 cursor-pointer"
                >
                  Lock
                </button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scroll p-3.5">{renderActiveApp()}</div>
            </div>
          ) : (
            <div
              style={{ background: wallpaper.gradient }}
              className="flex-1 p-3.5 flex flex-col justify-between gap-2.5 overflow-y-auto custom-scroll"
            >
              {/* Search Bar + OS Wealth Widget */}
              <div className="space-y-2 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-white/70 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search apps..."
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-black/30 backdrop-blur-md text-white placeholder-white/65 text-xs border border-white/15"
                  />
                </div>

                {!appSearch && (
                  <div className="space-y-2">
                    {os !== 'LiteOS' && (
                      <div className={`grid ${isFoldUnfolded ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                        <button
                          type="button"
                          onClick={() => openApp('bank')}
                          className={`backdrop-blur-md rounded-2xl p-3 text-white text-left border cursor-pointer ${
                            os === 'PrestigeOS'
                              ? 'bg-black/60 border-amber-400/40'
                              : os === 'NovaOS'
                              ? 'bg-slate-950/60 border-cyan-400/40'
                              : 'bg-black/35 border-white/15'
                          }`}
                        >
                          <div className="text-[10px] opacity-80 flex justify-between">
                            <span>{os === 'PrestigeOS' ? 'Private Wealth Atelier' : `${os} · Liquid Cash`}</span>
                            <span className="font-mono-num">{device.model}</span>
                          </div>
                          <div className="text-lg font-bold font-mono-num tabular-nums mt-0.5">
                            {formatMoney(getTotalBankBalances(state), 2)}
                          </div>
                        </button>
                        {isFoldUnfolded && (
                          <button
                            type="button"
                            onClick={() => openApp('trade')}
                            className="bg-black/35 backdrop-blur-md rounded-2xl p-3 text-white text-left border border-white/15 cursor-pointer"
                          >
                            <div className="text-[10px] opacity-80">Portfolio Value</div>
                            <div className="text-lg font-bold font-mono-num tabular-nums mt-0.5">
                              {formatMoney(getInvestmentsValue(state), 2)}
                            </div>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Compact Interactive Market Mover + Weather/Pulse Widgets */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openApp('trade')}
                        className="bg-black/35 hover:bg-black/45 backdrop-blur-md rounded-xl px-2.5 py-2 text-white text-left border border-white/15 cursor-pointer"
                      >
                        <div className="text-[10px] opacity-75 flex items-center justify-between">
                          <span>Top Mover</span>
                          <TrendingUp className="w-3 h-3 text-emerald-300" />
                        </div>
                        {topMover ? (
                          <div className="font-mono-num tabular-nums text-[11px] font-bold mt-0.5 truncate">
                            {topMover.ticker} ·{' '}
                            <span className={topMoverPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                              {topMoverPct >= 0 ? '+' : ''}
                              {topMoverPct.toFixed(1)}%
                            </span>
                          </div>
                        ) : (
                          <div className="text-[11px] font-semibold mt-0.5">Markets Live</div>
                        )}
                      </button>

                      <div className="bg-black/35 backdrop-blur-md rounded-xl px-2.5 py-2 text-white text-left border border-white/15 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => openApp('weather')}
                          className="text-left cursor-pointer hover:opacity-85 min-w-0"
                        >
                          <div className="text-[10px] opacity-75 truncate">{countryInfo.shortCode} Forecast</div>
                          <div className="font-mono-num tabular-nums text-[11px] font-bold mt-0.5">{currentTemp}°C</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => openApp('fitpulse')}
                          className="text-right cursor-pointer hover:opacity-85 shrink-0"
                        >
                          <div className="text-[10px] opacity-75">Pulse</div>
                          <div className="font-mono-num tabular-nums text-[11px] font-bold text-emerald-300 mt-0.5">
                            {state.character.health}% · {state.character.energy}%E
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* App Grid */}
              <div className={`grid ${isFoldUnfolded ? 'grid-cols-6' : 'grid-cols-4'} gap-x-2 gap-y-3 my-auto py-1`}>
                {visibleGridApps.map((app) => {
                  const badge = getAppBadgeCount(app.id);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => openApp(app.id)}
                      className="flex flex-col items-center gap-1 cursor-pointer group min-h-[56px]"
                    >
                      <div
                        className={`relative w-12 h-12 ${getIconContainerClass(
                          app.id
                        )} flex items-center justify-center group-hover:scale-105 transition-transform`}
                      >
                        {APP_ICONS[app.id]}
                        {badge > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-rose-500 text-white text-[10px] font-bold font-mono-num flex items-center justify-center shadow">
                            {badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-white font-semibold drop-shadow truncate max-w-full">
                        {app.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Persistent Bottom Dock */}
              <div className="bg-black/35 backdrop-blur-md rounded-2xl px-3 py-2 flex items-center justify-around border border-white/15 shrink-0">
                {(['messages', 'bank', 'social', 'browser'] as PhoneAppId[]).map((dockId) => {
                  const dockBadge = getAppBadgeCount(dockId);
                  return (
                    <button
                      key={dockId}
                      type="button"
                      aria-label={dockId}
                      onClick={() => openApp(dockId)}
                      className={`relative w-11 h-11 ${getIconContainerClass(dockId)} flex items-center justify-center cursor-pointer hover:scale-105 transition-transform`}
                    >
                      {APP_ICONS[dockId]}
                      {dockBadge > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-md bg-rose-500 text-white text-[9px] font-bold font-mono-num flex items-center justify-center shadow">
                          {dockBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hardware Home / Navigation Strip */}
          <div className="h-9 border-t border-slate-500/15 flex items-center justify-around px-6 shrink-0">
            {os === 'LiteOS' ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveApp(null)}
                  className="min-w-[44px] h-8 text-xs opacity-75 hover:opacity-100 cursor-pointer"
                >
                  ◀ Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDrawer(false);
                    setActiveApp(null);
                  }}
                  className="min-w-[44px] h-8 flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowDrawer(!showDrawer)}
                  className="min-w-[44px] h-8 text-xs opacity-75 hover:opacity-100 cursor-pointer"
                >
                  Tray
                </button>
              </>
            ) : (
              <button
                type="button"
                aria-label="Home Gesture"
                onClick={() => {
                  setShowDrawer(false);
                  setActiveApp(null);
                }}
                className="w-28 h-1.5 rounded-full bg-current opacity-40 hover:opacity-80 cursor-pointer"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
