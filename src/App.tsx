import React, { useEffect, useState } from 'react';
import {
  ActivitiesHub,
  AssetsHub,
  OccupationHub,
  SubRouteTarget,
} from './components/BitLifeHubs';
import { CharacterCreator } from './components/CharacterCreator';
import { CourtroomTrialModal } from './components/CourtroomTrialModal';
import { ExamQuizModal } from './components/ExamQuizModal';
import { LifeEventModal } from './components/LifeEventModal';
import { DockTab, LeftNav } from './components/LeftNav';
import { NotificationTray, TrayCategoryFilter } from './components/NotificationTray';
import { OfflineIndicator } from './components/PWAControls';
import { SmartphoneOverlay } from './components/smartphone/SmartphoneOverlay';
import { TopHud } from './components/TopHud';
import { CareerBusinessView } from './components/views/CareerBusinessView';
import { CasinoAuctionsView } from './components/views/CasinoAuctionsView';
import { ChaosTabId, ChaosUndergroundView } from './components/views/ChaosUndergroundView';
import { EducationView } from './components/views/EducationView';
import { EmpireTabId, EmpireWarRoomView } from './components/views/EmpireWarRoomView';
import { FinancesView } from './components/views/FinancesView';
import { InvestmentsView } from './components/views/InvestmentsView';
import { LegacyView } from './components/views/LegacyView';
import { LifeLogsView } from './components/views/LifeLogsView';
import { LifeView } from './components/views/LifeView';
import { LivingView } from './components/views/LivingView';
import { MarketplaceView } from './components/views/MarketplaceView';
import { MegaExpansionView, MegaSectionId } from './components/views/MegaExpansionView';
import { ShadowOpsView, ShadowTabId } from './components/views/ShadowOpsView';
import { SocialView } from './components/views/SocialView';
import { TravelWellnessView } from './components/views/TravelWellnessView';
import {
  closeCourtroomTrial,
  evaluateChallenges,
  submitCourtroomAction,
} from './engine/expansionEngine';
import { processMegaExpansionMonthlyAndAnnual } from './engine/megaExpansionEngine';
import {
  advanceTime,
  CreateCharacterInput,
  createNewGame,
  getNotificationCategory,
  resolveLifeEvent,
  submitQuizExam,
} from './engine/simulationEngine';
import {
  getMostRecentSave,
  getSaveSlots,
  loadGame,
  saveGame,
  SaveSlotSummary,
} from './engine/storage';
import { GameState } from './types/game';
import { playSound, toggleSoundMuted } from './utils/sound';
import { ArrowLeft, ChevronRight, HeartPulse, X } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(() => getMostRecentSave());
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => getSaveSlots());
  const [dockTab, setDockTab] = useState<DockTab>('life');
  const [subRoute, setSubRoute] = useState<SubRouteTarget | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [trayFilter, setTrayFilter] = useState<TrayCategoryFilter>('All');
  const [healthStripDismissed, setHealthStripDismissed] = useState(false);
  const [toast, setToast] = useState<{
    msg: string;
    isError?: boolean;
    trayFilterOnClick?: TrayCategoryFilter;
  } | null>(null);

  useEffect(() => {
    if (gameState) {
      saveGame(gameState);
      setSaveSlots(getSaveSlots());
    }
  }, [gameState]);

  const showToast = (
    msg: string,
    isError = false,
    trayFilterOnClick?: TrayCategoryFilter
  ) => {
    setToast({ msg, isError, trayFilterOnClick });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, isError ? 4400 : 2600);
  };

  const openTray = (filter: TrayCategoryFilter = 'All') => {
    setTrayFilter(filter);
    setTrayOpen(true);
  };

  const handleStartNew = (input: CreateCharacterInput) => {
    const fresh = createNewGame(input);
    saveGame(fresh);
    setGameState(fresh);
    setSaveSlots(getSaveSlots());
    setDockTab('life');
    setSubRoute(null);
    setPhoneOpen(false);
    setTrayOpen(false);
    setHealthStripDismissed(false);
  };

  const handleLoadSlot = (slotId: string) => {
    const loaded = loadGame(slotId);
    if (loaded) {
      setGameState(loaded);
      setDockTab('life');
      setSubRoute(null);
      setPhoneOpen(false);
      setTrayOpen(false);
      setHealthStripDismissed(false);
    }
  };

  const handleSelectDock = (tab: DockTab) => {
    setDockTab(tab);
    setSubRoute(null);
  };

  const handleOpenLifeLogs = () => {
    setSubRoute({
      view: 'lifelogs',
      title: 'Life Logs & Timeline',
      backLabel: dockTab === 'life' ? 'Life' : 'Activities',
    });
  };

  const handleAdvance = (step: 'day' | 'month' | 'year') => {
    if (!gameState) return;
    if (gameState.pendingExam) {
      showToast('Complete your active exam before advancing time.', true);
      return;
    }
    if (gameState.activeTrial) {
      showToast('Finish your courtroom session before advancing time.', true);
      return;
    }
    if (gameState.activeEvent) {
      showToast('Resolve your active life event decision first.', true);
      return;
    }
    const prev = gameState;
    let next: GameState;
    if (step === 'year') {
      let cur = prev;
      for (let m = 0; m < 12; m++) {
        cur = evaluateChallenges(processMegaExpansionMonthlyAndAnnual(cur, advanceTime(cur, 'month')));
        if (!cur.character.isAlive || cur.pendingExam || cur.activeTrial || cur.activeEvent) {
          break;
        }
      }
      next = cur;
    } else {
      next = evaluateChallenges(processMegaExpansionMonthlyAndAnnual(prev, advanceTime(prev, step)));
    }
    setGameState(next);

    const prevCondIds = new Set((prev.character.conditions ?? []).map((c) => c.id));
    const newConds = (next.character.conditions ?? []).filter((c) => !prevCondIds.has(c.id));
    const prevNotifIds = new Set((prev.phone.notifications ?? []).map((n) => n.id));
    const newNotifs = (next.phone.notifications ?? []).filter((n) => !prevNotifIds.has(n.id));
    const newHealthNotifs = newNotifs.filter((n) => getNotificationCategory(n) === 'Health');

    if (newConds.length > 0 || newHealthNotifs.length > 0) {
      setHealthStripDismissed(false);
    }

    if (!next.character.isAlive || newConds.length > 0) {
      playSound('alert');
    } else if ((next.character.prisonMonthsLeft ?? 0) > (prev.character.prisonMonthsLeft ?? 0)) {
      playSound('gavel');
    } else if (next.character.age > prev.character.age || next.character.education !== prev.character.education) {
      playSound('chime');
    }

    if (newConds.length > 0) {
      showToast(
        `Health Alert: Diagnosed with ${newConds.map((c) => `${c.name} (${c.severity})`).join(', ')}.`,
        true,
        'Health'
      );
    } else if (
      next.character.isAlive &&
      (next.character.conditions ?? []).length > 0 &&
      next.character.health < prev.character.health &&
      next.character.health <= 60
    ) {
      showToast(
        `Health Warning: Untreated condition dropped Health to ${next.character.health}%.`,
        true,
        'Health'
      );
    } else if (next.character.isAlive && next.character.health < 25 && prev.character.health >= 25) {
      showToast(
        `Critical Health Alert: Health fell to ${next.character.health}%!`,
        true,
        'Health'
      );
    } else if (newNotifs.length >= 2) {
      showToast(
        `${newNotifs.length} new alerts arrived (${newHealthNotifs.length} Health).`,
        false,
        newHealthNotifs.length > 0 ? 'Health' : 'All'
      );
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!gameState) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space') {
        if (gameState.pendingExam || gameState.activeTrial || gameState.activeEvent || phoneOpen || trayOpen) return;
        e.preventDefault();
        handleAdvance('month');
      } else if (e.key === 'p' || e.key === 'P') {
        if (gameState.pendingExam || gameState.activeTrial) return;
        e.preventDefault();
        setPhoneOpen((o) => !o);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        const muted = toggleSoundMuted();
        window.dispatchEvent(new Event('meridian-sound-sync'));
        showToast(muted ? 'Audio muted.' : 'Audio enabled.');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <>
      {!gameState ? (
        <CharacterCreator
          saveSlots={saveSlots}
          onStartNew={handleStartNew}
          onLoadSlot={handleLoadSlot}
          onRefreshSlots={() => setSaveSlots(getSaveSlots())}
        />
      ) : (
        <div className="h-[100dvh] w-screen bg-[#F3F5F9] text-slate-900 flex flex-col overflow-hidden select-none sm:select-auto">
          <TopHud
            state={gameState}
            onAdvance={handleAdvance}
            onOpenPhone={() => setPhoneOpen(true)}
            onOpenTray={openTray}
            onSwitchCharacter={() => setGameState(null)}
            onToastError={(msg) => showToast(msg, true)}
          />

          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            <LeftNav activeTab={dockTab} onSelect={handleSelectDock} state={gameState} />

            <main className="flex-1 p-2.5 sm:p-4 lg:p-5 overflow-hidden relative flex flex-col gap-3">
              {/* Inline Health Alert Strip when unread Health alerts or active medical issues exist */}
              {(() => {
                const conds = gameState.character.conditions ?? [];
                const unreadHealth = gameState.phone.notifications.filter(
                  (n) => !n.read && getNotificationCategory(n) === 'Health'
                );
                const lowHp = gameState.character.isAlive && gameState.character.health < 40;
                const alertCount = conds.length + unreadHealth.length + (lowHp ? 1 : 0);
                if (!gameState.character.isAlive || alertCount === 0 || healthStripDismissed) return null;
                return (
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openTray('Health')}
                      className="flex items-center gap-2 min-w-0 text-left flex-1 cursor-pointer"
                    >
                      <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-rose-950 truncate">
                          {alertCount} Active Health Alert{alertCount === 1 ? '' : 's'}
                          {conds.length > 0 ? ` · ${conds.map((c) => c.name).join(', ')}` : ''}
                        </div>
                        <div className="text-[11px] text-rose-700 truncate">
                          Tap to open Health Alerts tray and treat immediately
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-rose-600 shrink-0 ml-auto" />
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss health alert bar"
                      onClick={() => setHealthStripDismissed(true)}
                      className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })()}

              {subRoute ? (
                <>
                  <div className="studio-card rounded-2xl px-3.5 py-2 flex items-center justify-between gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSubRoute(null)}
                      className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{subRoute.backLabel}</span>
                    </button>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 truncate pr-1">
                      <span className="text-slate-400 font-medium hidden sm:inline">{subRoute.backLabel}</span>
                      <span className="text-slate-300 hidden sm:inline">/</span>
                      <span className="truncate">{subRoute.title}</span>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-hidden">
                    {subRoute.view === 'education' && (
                      <EducationView
                        key={`edu-${subRoute.initialTab ?? 'default'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={subRoute.initialTab as 'schooling' | 'studies' | 'licenses' | undefined}
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'career' && (
                      <CareerBusinessView
                        key={`car-${subRoute.initialTab ?? 'default'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={subRoute.initialTab as 'jobs' | 'freelance' | 'special' | 'business' | undefined}
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'finances' && (
                      <FinancesView state={gameState} onUpdate={setGameState} onToast={showToast} />
                    )}
                    {subRoute.view === 'living' && (
                      <LivingView
                        key={`liv-${subRoute.initialTab ?? 'default'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={subRoute.initialTab as 'bills' | 'housing' | 'utilities' | undefined}
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'investments' && (
                      <InvestmentsView state={gameState} onUpdate={setGameState} onToast={showToast} />
                    )}
                    {subRoute.view === 'market' && (
                      <MarketplaceView
                        key={`mkt-${subRoute.initialTab ?? 'default'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={subRoute.initialTab as 'phones' | 'vehicles' | 'lifestyle' | 'owned' | undefined}
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'legacy' && (
                      <LegacyView state={gameState} onUpdate={setGameState} onToast={showToast} />
                    )}
                    {subRoute.view === 'lifelogs' && <LifeLogsView state={gameState} />}
                    {subRoute.view === 'casino' && (
                      <CasinoAuctionsView
                        key={`cas-${subRoute.initialTab ?? 'default'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={subRoute.initialTab as 'casino' | 'auctions' | 'pawn' | undefined}
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'travel' && (
                      <TravelWellnessView
                        key={`trv-${subRoute.initialTab ?? 'default'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={
                          subRoute.initialTab as
                            | 'travel'
                            | 'wellness'
                            | 'wardrobe'
                            | 'rivals'
                            | 'challenges'
                            | undefined
                        }
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'mega' && (
                      <MegaExpansionView
                        key={`meg-${subRoute.initialTab ?? 'angel'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={subRoute.initialTab as MegaSectionId | undefined}
                        lockedSection
                      />
                    )}
                    {subRoute.view === 'chaos' && (
                      <ChaosUndergroundView
                        key={`chs-${subRoute.initialTab ?? 'heists'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={(subRoute.initialTab as ChaosTabId) || 'heists'}
                      />
                    )}
                    {subRoute.view === 'empire' && (
                      <EmpireWarRoomView
                        key={`emp-${subRoute.initialTab ?? 'nemesis'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={(subRoute.initialTab as EmpireTabId) || 'nemesis'}
                      />
                    )}
                    {subRoute.view === 'shadow' && (
                      <ShadowOpsView
                        key={`shd-${subRoute.initialTab ?? 'corporate_ai'}`}
                        state={gameState}
                        onUpdate={setGameState}
                        onToast={showToast}
                        initialTab={(subRoute.initialTab as ShadowTabId) || 'corporate_ai'}
                      />
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 min-h-0 overflow-hidden">
                  {dockTab === 'life' && (
                    <LifeView
                      state={gameState}
                      onUpdate={setGameState}
                      onAdvance={handleAdvance}
                      onToast={showToast}
                      onOpenLifeLogs={handleOpenLifeLogs}
                      onJumpToOccupation={(target) => {
                        setDockTab('occupation');
                        setSubRoute({
                          view: target,
                          title: target === 'career' ? 'Career & Special Tracks' : 'Education & Degrees',
                          backLabel: 'Life',
                        });
                      }}
                    />
                  )}
                  {dockTab === 'occupation' && (
                    <OccupationHub
                      state={gameState}
                      onUpdate={setGameState}
                      onToast={showToast}
                      onNavigate={setSubRoute}
                    />
                  )}
                  {dockTab === 'assets' && (
                    <AssetsHub
                      state={gameState}
                      onUpdate={setGameState}
                      onToast={showToast}
                      onNavigate={setSubRoute}
                    />
                  )}
                  {dockTab === 'social' && (
                    <SocialView state={gameState} onUpdate={setGameState} onToast={showToast} />
                  )}
                  {dockTab === 'activities' && (
                    <ActivitiesHub
                      state={gameState}
                      onUpdate={setGameState}
                      onToast={showToast}
                      onNavigate={setSubRoute}
                      onOpenPhone={() => setPhoneOpen(true)}
                    />
                  )}
                </div>
              )}

              {toast && (
                <div
                  className={`fixed bottom-16 md:bottom-4 right-3 left-3 md:left-auto z-40 px-3.5 py-2.5 rounded-xl text-xs font-semibold shadow-lg flex items-center justify-between gap-3 ${
                    toast.isError ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'
                  }`}
                >
                  <span className="min-w-0">{toast.msg}</span>
                  {toast.trayFilterOnClick && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetFilter = toast.trayFilterOnClick ?? 'All';
                        setToast(null);
                        openTray(targetFilter);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open Tray
                    </button>
                  )}
                </div>
              )}
            </main>
          </div>

          <NotificationTray
            state={gameState}
            isOpen={trayOpen}
            activeFilter={trayFilter}
            onChangeFilter={setTrayFilter}
            onClose={() => setTrayOpen(false)}
            onUpdate={setGameState}
            onToast={showToast}
            onJumpToLife={() => {
              setDockTab('life');
              setSubRoute(null);
            }}
          />

          {phoneOpen && (
            <SmartphoneOverlay
              state={gameState}
              onUpdate={setGameState}
              onClose={() => setPhoneOpen(false)}
              onToast={showToast}
            />
          )}

          {gameState.pendingExam && (
            <ExamQuizModal
              exam={gameState.pendingExam}
              grades={gameState.character.grades}
              smarts={gameState.character.intelligence}
              onComplete={(correctCount) => {
                const res = submitQuizExam(gameState, correctCount);
                playSound(res.passed ? 'chime' : 'alert');
                setGameState(res.state);
                showToast(res.message, !res.passed);
              }}
            />
          )}

          {gameState.activeTrial && (
            <CourtroomTrialModal
              session={gameState.activeTrial}
              onAction={(obj, clueId) =>
                setGameState((curr) => {
                  if (!curr) return curr;
                  const updated = submitCourtroomAction(curr, obj, clueId);
                  playSound(updated.activeTrial?.verdict ? 'gavel' : 'click');
                  return updated;
                })
              }
              onClose={() =>
                setGameState((curr) => (curr ? closeCourtroomTrial(curr) : curr))
              }
            />
          )}

          {gameState.activeEvent && (
            <LifeEventModal
              key={gameState.activeEvent.id}
              event={gameState.activeEvent}
              onResolve={(choice) => {
                playSound('chime');
                setGameState((curr) => (curr ? resolveLifeEvent(curr, choice) : curr));
              }}
            />
          )}
        </div>
      )}
      <OfflineIndicator />
    </>
  );
}
