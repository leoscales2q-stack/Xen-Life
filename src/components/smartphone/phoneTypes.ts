import { GameState, PhoneAppId } from '../../types/game';

export interface PhoneAppProps {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  onOpenApp: (id: PhoneAppId) => void;
  isDark: boolean;
  cardSurface: string;
}

export interface PhoneAppMeta {
  id: PhoneAppId;
  name: string;
  subtitle: string;
  requiresNet?: boolean;
}

export const PHONE_APPS_META: PhoneAppMeta[] = [
  { id: 'bank', name: 'Bank', subtitle: 'Accounts, bills & loans', requiresNet: true },
  { id: 'trade', name: 'Trade', subtitle: 'Stocks, crypto & P&L', requiresNet: true },
  { id: 'wallet', name: 'Wallet', subtitle: 'Cards & credit score' },
  { id: 'messages', name: 'Messages', subtitle: 'Text contacts & gifts' },
  { id: 'social', name: 'Chatter', subtitle: 'Posts & followers', requiresNet: true },
  { id: 'dating', name: 'SwipeMatch', subtitle: 'Dates & matches', requiresNet: true },
  { id: 'mail', name: 'Mail', subtitle: 'Inbox & scam defense', requiresNet: true },
  { id: 'rides', name: 'SwiftRide', subtitle: 'Rides, driver & food', requiresNet: true },
  { id: 'fitpulse', name: 'FitPulse', subtitle: 'Vitals, gym & clinic' },
  { id: 'music', name: 'Music', subtitle: 'Radio & artist catalog' },
  { id: 'news', name: 'News', subtitle: 'World & local press', requiresNet: true },
  { id: 'shop', name: 'Shop', subtitle: 'Store, phones & orders', requiresNet: true },
  { id: 'browser', name: 'Web', subtitle: 'Jobs, tax guide & specs', requiresNet: true },
  { id: 'weather', name: 'Weather', subtitle: 'Country forecast' },
  { id: 'notes', name: 'Notes', subtitle: 'Memos & net worth log' },
  { id: 'calculator', name: 'Calc', subtitle: 'Calculator & loan EMI' },
  { id: 'cyber', name: 'Terminal', subtitle: 'Mining & audits', requiresNet: true },
  { id: 'settings', name: 'Settings', subtitle: 'OS, PIN & hardware' },
];
