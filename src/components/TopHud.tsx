import React, { useEffect, useState } from 'react';
import { COUNTRY_SYSTEMS } from '../data/worldData';
import {
  formatMoney,
  getDateLabel,
  getNetWorth,
  getNotificationCategory,
  getTotalBankBalances,
} from '../engine/simulationEngine';
import { GameState } from '../types/game';
import { isSoundMuted, toggleSoundMuted } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';
import { FullscreenButton } from './FullscreenButton';
import { TrayCategoryFilter } from './NotificationTray';
import { PWAInstallButton } from './PWAControls';
import {
  Bell,
  Calendar,
  FastForward,
  HeartPulse,
  Smartphone,
  StepForward,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface Props {
  state: GameState;
  onAdvance: (step: 'day' | 'month' | 'year') => void;
  onOpenPhone: () => void;
  onOpenTray: (initialFilter?: TrayCategoryFilter) => void;
  onSwitchCharacter: () => void;
  onToastError?: (msg: string) => void;
}

export const TopHud: React.FC<Props> = ({
  state,
  onAdvance,
  onOpenPhone,
  onOpenTray,
  onSwitchCharacter,
  onToastError,
}) => {
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());

  useEffect(() => {
    const sync = () => setMuted(isSoundMuted());
    window.addEventListener('meridian-sound-sync', sync);
    return () => window.removeEventListener('meridian-sound-sync', sync);
  }, []);

  const handleToggleMute = () => {
    const next = toggleSoundMuted();
    setMuted(next);
  };

  const { character, economy, creditProfile, phone } = state;
  const totalCash = getTotalBankBalances(state);
  const netWorth = getNetWorth(state);
  const unreadMessages = phone.messages.filter((m) => !m.read).length;
  const unreadNotifs = phone.notifications.filter((n) => !n.read);
  const unreadHealthNotifs = unreadNotifs.filter((n) => getNotificationCategory(n) === 'Health').length;
  const activeConditionsCount = character.conditions?.length ?? 0;
  const lowHealthFlag = character.isAlive && character.health < 40 ? 1 : 0;
  const healthAlertCount = unreadHealthNotifs + activeConditionsCount + lowHealthFlag;
  const totalAlertCount = unreadNotifs.length + activeConditionsCount + lowHealthFlag;
  const countryCode = COUNTRY_SYSTEMS[character.country ?? 'uk']?.shortCode ?? 'UK';

  return (
    <header className="bg-[#0A1120] text-slate-100 border-b border-slate-800/90 shrink-0 z-20">
      <div className="px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3">
        {/* Left Zone: Citizen Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="rounded-xl ring-1 ring-white/15 bg-slate-800/80 p-0.5 shrink-0">
            <CharacterAvatar
              appearance={character.appearance}
              age={character.age}
              gender={character.gender}
              happiness={character.happiness}
              isPrisoner={(character.prisonMonthsLeft ?? 0) > 0}
              isSick={activeConditionsCount > 0 || character.health < 40}
              isRoyal={state.specialCareer?.id === 'royalty'}
              stress={character.stress ?? 0}
              size={38}
            />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="font-display font-bold text-sm sm:text-[15px] text-white truncate">
              {character.firstName} {character.lastName}
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num whitespace-nowrap">
              Age {character.age} · {getDateLabel(economy)} · {countryCode}
            </div>
          </div>
        </div>

        {/* Center Zone (Desktop): Inline Wealth & Credit Readout */}
        <div className="hidden lg:flex items-center gap-6 px-5 py-1 rounded-xl bg-slate-900/75 border border-slate-800">
          <div className="leading-tight">
            <div className="text-[10px] font-medium text-slate-400">Bank Cash</div>
            <div className="text-xs font-extrabold text-emerald-400 font-mono-num">
              {formatMoney(totalCash)}
            </div>
          </div>
          <div className="h-5 w-px bg-slate-800" />
          <div className="leading-tight">
            <div className="text-[10px] font-medium text-slate-400">Net Worth</div>
            <div className={`text-xs font-bold font-mono-num ${netWorth >= 0 ? 'text-white' : 'text-rose-400'}`}>
              {formatMoney(netWorth)}
            </div>
          </div>
          <div className="h-5 w-px bg-slate-800" />
          <div className="leading-tight">
            <div className="text-[10px] font-medium text-slate-400">Credit Score</div>
            <div className="text-xs font-bold text-sky-400 font-mono-num">{creditProfile.score}</div>
          </div>
          {(character.fame ?? 0) > 0 && (
            <>
              <div className="h-5 w-px bg-slate-800" />
              <div className="leading-tight">
                <div className="text-[10px] font-medium text-slate-400">Fame</div>
                <div className="text-xs font-bold text-amber-400 font-mono-num">{character.fame}%</div>
              </div>
            </>
          )}
        </div>

        {/* Right Zone: Time Stepper + Utilities */}
        <div className="flex items-center gap-1.5 shrink-0">
          {character.isAlive && (
            <div className="hidden md:flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800 mr-1">
              <button
                type="button"
                onClick={() => onAdvance('day')}
                className="h-8 px-2.5 rounded-lg hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <StepForward className="w-3.5 h-3.5" />
                <span>+1D</span>
              </button>
              <button
                type="button"
                onClick={() => onAdvance('month')}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Age +1M</span>
              </button>
              <button
                type="button"
                onClick={() => onAdvance('year')}
                className="h-8 px-2.5 rounded-lg hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>+1Y</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenTray(healthAlertCount > 0 ? 'Health' : 'All')}
            aria-label="Open Notification Tray"
            className={`h-9 px-2.5 sm:px-3 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              healthAlertCount > 0
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : totalAlertCount > 0
                ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40'
                : 'border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200'
            }`}
          >
            {healthAlertCount > 0 ? (
              <HeartPulse className="w-4 h-4 shrink-0" />
            ) : (
              <Bell className="w-4 h-4 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {healthAlertCount > 0 ? 'Health Alerts' : 'Alerts'}
            </span>
            {totalAlertCount > 0 && (
              <span className="font-mono-num font-bold">
                {healthAlertCount > 0 ? healthAlertCount : totalAlertCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPhone}
            className="h-9 px-2.5 sm:px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Phone</span>
            {unreadMessages > 0 && (
              <span className="font-mono-num text-amber-200 font-bold">
                ({unreadMessages > 9 ? '9+' : unreadMessages})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            title={muted ? 'Unmute Sound Cues (M)' : 'Mute Sound Cues (M)'}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            className={`h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
              muted
                ? 'border-slate-800 bg-slate-900 text-slate-500'
                : 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <PWAInstallButton variant="dark" />
          <FullscreenButton variant="dark" onErrorNotice={onToastError} />

          <button
            type="button"
            onClick={onSwitchCharacter}
            title="Save Slots & New Life"
            aria-label="Save Slots and New Life"
            className="h-9 w-9 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <Users className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact Mobile/Tablet Financial Strip (< lg) */}
      <div className="lg:hidden px-3.5 py-1.5 bg-[#111A2E] border-t border-slate-800/80 grid grid-cols-3 divide-x divide-slate-800 text-center">
        <div className="px-1 leading-tight">
          <div className="text-[10px] font-medium text-slate-400">Cash</div>
          <div className="text-xs font-extrabold text-emerald-400 font-mono-num truncate">
            {formatMoney(totalCash)}
          </div>
        </div>
        <div className="px-1 leading-tight">
          <div className="text-[10px] font-medium text-slate-400">Net Worth</div>
          <div className={`text-xs font-bold font-mono-num truncate ${netWorth >= 0 ? 'text-white' : 'text-rose-400'}`}>
            {formatMoney(netWorth)}
          </div>
        </div>
        <div className="px-1 leading-tight">
          <div className="text-[10px] font-medium text-slate-400">Credit</div>
          <div className="text-xs font-bold text-sky-400 font-mono-num truncate">{creditProfile.score}</div>
        </div>
      </div>
    </header>
  );
};
