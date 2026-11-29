import React, { useState } from 'react';
import { BILLIONAIRE_GC_SEED } from '../../../data/shadowOpsData';
import { DATING_CANDIDATES_POOL } from '../../../data/expansionData';
import { goOnPlannedDate } from '../../../engine/businessMogulEngine';
import { getChaos, resolvePhoneDramaChoice, triggerPhoneDramaText } from '../../../engine/chaosEngine';
import { handleEmailScamAction, swipeDatingApp } from '../../../engine/expansionEngine';
import { relationshipDramaAction } from '../../../engine/megaExpansionEngine';
import { phoneSpyAndChatOp } from '../../../engine/shadowOpsEngine';
import {
  creditAccount,
  formatMoney,
  getDateLabel,
  interactRelationship,
  postToSocial,
  uid,
} from '../../../engine/simulationEngine';
import {
  commentOnChatterPost,
  connectDirectoryPerson,
  getPhoneDirectoryContacts,
  likeChatterPost,
  refreshChatterFeed,
  repostChatterPost,
  sendPhoneChat,
  toggleFollowHandle,
} from '../../../engine/socialPhoneEngine';
import { PhoneAppProps } from '../phoneTypes';
import {
  ChevronLeft,
  Coffee,
  Coins,
  Gift,
  Heart,
  Mail,
  MessageSquare,
  RefreshCw,
  Repeat2,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  Utensils,
} from 'lucide-react';

interface ActiveChatTarget {
  id?: string;
  name: string;
  role: string;
  occupation?: string;
  affection?: number;
  isRelationship: boolean;
  directoryContactId?: string;
}

export const MessagesPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const { phone, relationships, character } = state;
  const relContacts = relationships.filter((r) => r.alive && r.role !== 'Pet');
  const directory = getPhoneDirectoryContacts(state);

  const [tab, setTab] = useState<'chats' | 'directory' | 'whales'>('chats');
  const [search, setSearch] = useState('');
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [tone, setTone] = useState<'friendly' | 'flirt' | 'work' | 'tease'>('friendly');
  const [draft, setDraft] = useState('');
  const [whalePost, setWhalePost] = useState('');

  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  // Build unified chat list: relationships + directory people with existing message history
  const relNames = new Set(relContacts.map((r) => r.name));
  const extraChatContacts: ActiveChatTarget[] = directory
    .filter((d) => !relNames.has(d.name) && phone.messages.some((m) => m.senderName === d.name))
    .map((d) => ({
      name: d.name,
      role: d.role,
      occupation: d.occupation,
      isRelationship: false,
      directoryContactId: d.id,
    }));

  const allChatTargets: ActiveChatTarget[] = [
    ...relContacts.map((r) => ({
      id: r.id,
      name: r.name,
      role: r.role,
      occupation: r.occupation,
      affection: r.affection,
      isRelationship: true,
    })),
    ...extraChatContacts,
  ];

  const activeTarget: ActiveChatTarget | null = selectedName
    ? allChatTargets.find((c) => c.name === selectedName) ||
      (() => {
        const dirMatch = directory.find((d) => d.name === selectedName);
        return dirMatch
          ? {
              name: dirMatch.name,
              role: dirMatch.role,
              occupation: dirMatch.occupation,
              isRelationship: false,
              directoryContactId: dirMatch.id,
            }
          : null;
      })()
    : null;

  const sendMessageToTarget = (text: string) => {
    if (!activeTarget || !text.trim()) return;
    const res = sendPhoneChat(
      state,
      { id: activeTarget.id, name: activeTarget.name, role: activeTarget.role },
      text,
      tone
    );
    if (!res.ok) return onToast(res.error || 'Could not send message', true);
    onUpdate(res.state);
    setDraft('');
  };

  if (!activeTarget) {
    const q = search.trim().toLowerCase();
    const visibleChats = allChatTargets.filter(
      (c) => !q || `${c.name} ${c.role} ${c.occupation ?? ''}`.toLowerCase().includes(q)
    );
    const visibleDir = directory.filter(
      (d) => !q || `${d.name} ${d.role} ${d.occupation} ${d.bio}`.toLowerCase().includes(q)
    );

    return (
      <div className="space-y-2.5 text-xs">
        <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('chats')}
            className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
              tab === 'chats' ? 'bg-emerald-600 text-white' : ''
            }`}
          >
            Chats ({allChatTargets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
              tab === 'directory' ? 'bg-emerald-600 text-white' : ''
            }`}
          >
            People ({directory.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('whales')}
            className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
              tab === 'whales' ? 'bg-slate-900 text-white' : ''
            }`}
          >
            Whales & Spy
          </button>
        </div>

        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'chats' ? 'Search conversations...' : 'Search locals, founders, VIPs...'}
              className={`w-full h-9 pl-8 pr-3 rounded-xl border text-xs ${inputCls}`}
            />
          </div>
          <button
            type="button"
            title="Check Burner Alerts"
            onClick={() => {
              onUpdate(triggerPhoneDramaText(state));
              onToast('New incoming drama text received!');
            }}
            className="h-9 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Burner
          </button>
        </div>

        {/* Active Unhinged Drama / Extortion Prompts */}
        {tab === 'chats' &&
          phone.messages
            .filter((m) => m.dramaChoices && m.dramaChoices.length > 0)
            .map((m) => (
              <div key={m.id} className="rounded-2xl border border-rose-400/50 bg-rose-950 text-white p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-rose-300">
                    {m.senderName} · {m.senderRole}
                  </span>
                  <span className="font-mono-num opacity-75">{m.timeLabel}</span>
                </div>
                <p className="text-xs leading-snug">{m.text}</p>
                <div className="flex flex-col gap-1.5">
                  {m.dramaChoices!.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        const accId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
                        const res = resolvePhoneDramaChoice(state, m.id, ch.id, accId);
                        onUpdate(res.state);
                        if (!res.ok) return onToast(res.error || 'Action failed', true);
                        if (res.message) onToast(res.message);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-left text-[11px] font-semibold cursor-pointer"
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

        {tab === 'chats' ? (
          visibleChats.length === 0 ? (
            <div className={`rounded-2xl border p-4 text-center opacity-70 space-y-2 ${cardSurface}`}>
              <div>No chats match yet.</div>
              <button
                type="button"
                onClick={() => setTab('directory')}
                className="h-8 px-3 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
              >
                Browse People Directory
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {visibleChats.map((c) => {
                const thread = phone.messages.filter((m) => m.senderName === c.name);
                const last = thread[thread.length - 1];
                const unreadCount = thread.filter((m) => !m.read && !m.isFromPlayer).length;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedName(c.name)}
                    className={`w-full text-left rounded-2xl border p-3 flex items-center justify-between gap-2 hover:opacity-90 cursor-pointer ${cardSurface}`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        {c.name}{' '}
                        <span className="font-normal opacity-60">
                          · {c.role}
                        </span>
                      </div>
                      <div className="text-[11px] opacity-65 truncate mt-0.5">
                        {last
                          ? last.isFromPlayer
                            ? `You: ${last.text}`
                            : last.text
                          : `Tap to message ${c.name}`}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {c.affection !== undefined ? (
                        <div className="text-[11px] font-mono-num font-bold text-rose-500">
                          {c.affection}%
                        </div>
                      ) : (
                        <div className="text-[10px] font-semibold text-sky-500">New</div>
                      )}
                      {unreadCount > 0 && (
                        <div className="text-[10px] font-mono-num font-bold text-emerald-500">
                          {unreadCount} new
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : tab === 'directory' ? (
          <div className="space-y-2">
            {visibleDir.map((d) => {
              const inCircle = relNames.has(d.name);
              return (
                <div key={d.id} className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        {d.name}{' '}
                        <span className="font-normal opacity-60">{d.handle}</span>
                      </div>
                      <div className="text-[11px] text-sky-500 font-semibold truncate">
                        {d.role} · {d.occupation}
                      </div>
                    </div>
                    {inCircle && (
                      <span className="text-[10px] font-semibold text-emerald-500 shrink-0">
                        In Circle
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] opacity-75 leading-snug">{d.bio}</p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedName(d.name)}
                      className="flex-1 h-8 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Message
                    </button>
                    {!inCircle && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = connectDirectoryPerson(state, d);
                          if (!res.ok) return onToast(res.error || 'Already connected', true);
                          onUpdate(res.state);
                          onToast(res.message || `Connected with ${d.name}!`);
                        }}
                        className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          (() => {
            const ch = getChaos(state);
            const primaryAcc = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
            const whaleLog =
              ch.billionaireChatLog && ch.billionaireChatLog.length > 0
                ? ch.billionaireChatLog
                : BILLIONAIRE_GC_SEED;
            const spyTargetName =
              ch.nemesis?.name ||
              relContacts.find((r) => r.role === 'Spouse' || r.role === 'Partner')?.name ||
              'Rival VIP';
            return (
              <div className="space-y-3">
                {/* Pegasus Phone Spyware Intercepts */}
                <div className="rounded-2xl bg-slate-950 text-white border border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-300">Zero-Click Phone Spyware</span>
                    <span className="text-[10px] font-mono-num text-slate-400">
                      {(ch.spywareIntercepts ?? []).length} logs
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = phoneSpyAndChatOp(state, 'install_spyware', spyTargetName, primaryAcc);
                      onUpdate(res.state);
                      if (!res.ok) return onToast(res.error || 'Failed', true);
                      if (res.message) onToast(res.message);
                    }}
                    className="w-full h-9 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  >
                    Tap {spyTargetName}&apos;s Phone ($8,500)
                  </button>
                  {(ch.spywareIntercepts ?? []).slice(0, 3).map((item) => (
                    <div key={item.id} className="rounded-xl bg-slate-900 border border-slate-800 p-2 text-[11px]">
                      <div className="font-bold text-emerald-300 flex justify-between">
                        <span>{item.targetName}</span>
                        <span className="font-mono-num text-slate-400">{item.dateLabel}</span>
                      </div>
                      <div className="text-slate-200 mt-0.5">&ldquo;{item.snippet}&rdquo;</div>
                      {item.alphaTicker && (
                        <div className="text-amber-300 font-mono-num mt-0.5">
                          Intercepted Alpha: {item.alphaTicker}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Apex Whales Billionaire Group Chat */}
                <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
                  <div className="font-bold">Apex Whales Group Chat</div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scroll">
                    {whaleLog.map((msg) => (
                      <div key={msg.id} className="rounded-xl bg-slate-500/10 p-2 text-[11px]">
                        <div className="font-bold flex justify-between gap-2">
                          <span>{msg.sender}</span>
                          <span className="opacity-60 font-normal">{msg.handle}</span>
                        </div>
                        <div className="mt-0.5">{msg.text}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={whalePost}
                      onChange={(e) => setWhalePost(e.target.value)}
                      placeholder="Drop whale flex or ticker call..."
                      className={`flex-1 h-9 px-2.5 rounded-xl border text-xs ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = phoneSpyAndChatOp(state, 'post_whale_chat', whalePost, primaryAcc);
                        onUpdate(res.state);
                        setWhalePost('');
                        if (res.message) onToast(res.message);
                      }}
                      className="h-9 px-3 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </div>
    );
  }

  const threadMsgs = phone.messages.filter((m) => m.senderName === activeTarget.name);
  const dirEntry = activeTarget.directoryContactId
    ? directory.find((d) => d.id === activeTarget.directoryContactId)
    : undefined;

  return (
    <div className="flex flex-col h-full justify-between gap-2 text-xs">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-500/15 shrink-0">
        <button
          type="button"
          onClick={() => setSelectedName(null)}
          className="h-8 px-2 rounded-lg hover:bg-slate-500/15 font-semibold flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> All
        </button>
        <div className="text-center min-w-0">
          <div className="font-bold truncate">{activeTarget.name}</div>
          <div className="text-[10px] opacity-65 truncate">
            {activeTarget.role}
            {activeTarget.affection !== undefined ? ` · ${activeTarget.affection}% Bond` : ` · ${activeTarget.occupation ?? 'Directory'}`}
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          {activeTarget.isRelationship && activeTarget.id ? (
            <>
              <button
                type="button"
                title="Send Gift"
                onClick={() => {
                  const res = interactRelationship(state, activeTarget.id!, 'gift');
                  if (!res.ok) return onToast(res.error || 'Gift failed', true);
                  onUpdate(res.state);
                  onToast(res.message || `Sent gift to ${activeTarget.name}!`);
                }}
                className="h-8 w-8 rounded-lg bg-rose-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Invite to Dinner"
                onClick={() => {
                  const res = interactRelationship(state, activeTarget.id!, 'dinner');
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  onUpdate(res.state);
                  onToast(res.message || `Invited ${activeTarget.name} to dinner!`);
                }}
                className="h-8 w-8 rounded-lg bg-amber-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Utensils className="w-3.5 h-3.5" />
              </button>
            </>
          ) : dirEntry ? (
            <button
              type="button"
              onClick={() => {
                const res = connectDirectoryPerson(state, dirEntry);
                if (!res.ok) return onToast(res.error || 'Already added', true);
                onUpdate(res.state);
                onToast(res.message || `Added ${dirEntry.name}!`);
              }}
              className="h-8 px-2.5 rounded-lg bg-emerald-600 text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3 h-3" /> Add Friend
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto custom-scroll pr-1">
        {threadMsgs.length === 0 ? (
          <div className="text-center opacity-65 py-6 px-3">
            Start a direct conversation with {activeTarget.name}. Pick a tone below or type anything—{character.firstName} gets real-time replies!
          </div>
        ) : (
          threadMsgs.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-2.5 text-xs ${
                m.isFromPlayer
                  ? 'bg-emerald-600 text-white ml-6'
                  : isDark
                  ? 'bg-slate-800 text-slate-100 mr-5'
                  : 'bg-white border border-slate-200 mr-5'
              }`}
            >
              <div>{m.text}</div>
              <div className="text-[9px] opacity-65 mt-1 font-mono-num">
                {m.timeLabel}
                {m.tone ? ` · ${m.tone}` : ''}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="space-y-1.5 shrink-0">
        {/* Tone Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['friendly', 'flirt', 'work', 'tease'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`h-7 px-2.5 rounded-lg text-[10px] font-semibold capitalize cursor-pointer whitespace-nowrap ${
                tone === t ? 'bg-slate-900 text-white dark:bg-sky-600' : 'bg-slate-500/15 hover:bg-slate-500/25'
              }`}
            >
              Tone: {t}
            </button>
          ))}
        </div>

        {/* Relationship + Quick Message Chips */}
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {activeTarget.isRelationship && activeTarget.id && (
            <>
              <button
                type="button"
                onClick={() => {
                  const res = interactRelationship(state, activeTarget.id!, 'chat');
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  const reply = {
                    id: uid('msg'),
                    senderName: activeTarget.name,
                    senderRole: activeTarget.role,
                    text: 'Appreciate you checking in! Everything is going steady over here.',
                    timeLabel: getDateLabel(res.state.economy),
                    isFromPlayer: false,
                    read: true,
                  };
                  onUpdate({
                    ...res.state,
                    phone: { ...res.state.phone, messages: [...res.state.phone.messages, reply].slice(-80) },
                  });
                  onToast(`Checked in with ${activeTarget.name}!`);
                }}
                className="h-7 px-2.5 rounded-lg bg-sky-600 text-white text-[10px] font-semibold whitespace-nowrap cursor-pointer"
              >
                Check In
              </button>
              <button
                type="button"
                onClick={() => {
                  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
                  const res = relationshipDramaAction(state, activeTarget.id!, 'apologize', primaryAccId);
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  onUpdate(res.state);
                  onToast(res.message || 'Cleared the air!');
                }}
                className="h-7 px-2.5 rounded-lg border border-slate-400/50 text-[10px] font-semibold whitespace-nowrap cursor-pointer"
              >
                Apologize
              </button>
              <button
                type="button"
                onClick={() => {
                  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';
                  const res = relationshipDramaAction(state, activeTarget.id!, 'lend_money', primaryAccId);
                  if (!res.ok) return onToast(res.error || 'Failed', true);
                  onUpdate(res.state);
                  onToast(res.message || 'Lent $150!');
                }}
                className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10px] font-semibold font-mono-num whitespace-nowrap cursor-pointer"
              >
                Lend $150
              </button>
            </>
          )}
          {[
            'Want to grab dinner tonight?',
            'Got any career or project updates?',
            'Appreciate you checking in!',
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessageToTarget(q)}
              className="h-7 px-2.5 rounded-lg bg-slate-500/15 hover:bg-slate-500/25 text-[10px] font-medium whitespace-nowrap cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessageToTarget(draft);
          }}
          className="flex gap-1.5"
        >
          <input
            type="text"
            placeholder={`Text ${activeTarget.name}...`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={`flex-1 h-10 px-3 rounded-xl border text-xs ${inputCls}`}
          />
          <button
            type="submit"
            className="h-10 w-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export const ChatterPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, isDark, cardSurface }) => {
  const { phone } = state;
  const [feedTab, setFeedTab] = useState<'foryou' | 'following' | 'trending'>('foryou');
  const [socialDraft, setSocialDraft] = useState('');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const followedHandles = phone.followedHandles ?? ['@meridianpulse', '@pear_tech', '@mayavance', '@leocast'];
  const inputCls = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  const quickIdeas = [
    `Building momentum in ${state.economy.year}!`,
    state.job ? `Grinding away as ${state.job.title}.` : 'Focused on my next big move.',
    state.businesses.length > 0 ? `Scaling ${state.businesses[0].name} this quarter.` : 'Manifesting big goals.',
  ];

  const visiblePosts = phone.socialPosts.filter((p) => {
    if (feedTab === 'following') return p.isPlayer || followedHandles.includes(p.handle);
    if (feedTab === 'trending') return p.viralTier === 'Viral' || p.viralTier === 'Trending' || p.likes >= 300;
    return true;
  });

  return (
    <div className="space-y-3 text-xs">
      {/* Creator Header */}
      <div className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
        <div className="flex justify-between items-center gap-2">
          <div className="min-w-0">
            <div className="font-bold truncate">{phone.socialHandle}</div>
            <div className="opacity-65 font-mono-num tabular-nums">
              {phone.socialFollowers.toLocaleString()} followers · {followedHandles.length} following
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right font-mono-num text-[11px]">
              <div className="opacity-65">Fame</div>
              <div className="font-bold text-amber-500">{state.character.fame ?? 0}%</div>
            </div>
            <button
              type="button"
              title="Refresh Feed"
              onClick={() => {
                const res = refreshChatterFeed(state);
                if (!res.ok) return onToast(res.error || 'Offline', true);
                onUpdate(res.state);
                onToast('Loaded fresh Chatter posts!');
              }}
              className="h-8 w-8 rounded-lg bg-slate-500/15 hover:bg-slate-500/25 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(() => {
          const followers = phone.socialFollowers;
          const sponsorPay = Math.min(4500, Math.round(240 + followers * 0.015 + (state.character.fame ?? 0) * 12));
          if (followers < 2500) {
            return (
              <div className="pt-2 border-t border-slate-500/15 text-[11px] opacity-75 font-mono-num">
                Creator Monetization unlocks at 2,500 followers ({(2500 - followers).toLocaleString()} to go).
              </div>
            );
          }
          return (
            <div className="pt-2 border-t border-slate-500/15 flex items-center justify-between gap-2">
              <div className="text-[11px]">
                <span className="font-bold text-emerald-500">Creator Tier Active</span>
                <div className="opacity-70 font-mono-num">Deal offer: {formatMoney(sponsorPay)}</div>
              </div>
              <button
                type="button"
                disabled={phone.batteryLevel < 4}
                onClick={() => {
                  const promoPost = {
                    id: uid('post'),
                    author: `${state.character.firstName} ${state.character.lastName}`,
                    handle: phone.socialHandle,
                    content: `Sponsored partnership spotlight with Meridian Lifestyle Brands #ad`,
                    likes: Math.round(140 + followers * 0.08),
                    comments: Math.round(18 + followers * 0.01),
                    reposts: Math.round(12 + followers * 0.005),
                    timeLabel: getDateLabel(state.economy),
                    isPlayer: true,
                    viralTier: 'Trending' as const,
                    topicTag: 'Sponsored',
                  };
                  const paid = creditAccount(state, sponsorPay, null, 'Salary', 'Chatter Brand Sponsorship deal');
                  onUpdate({
                    ...paid,
                    phone: {
                      ...paid.phone,
                      batteryLevel: Math.max(0, paid.phone.batteryLevel - 4),
                      socialPosts: [promoPost, ...paid.phone.socialPosts].slice(0, 45),
                    },
                  });
                  onToast(`Claimed Brand Sponsorship (+${formatMoney(sponsorPay)})!`);
                }}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold font-mono-num flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <Coins className="w-3 h-3" /> Claim {formatMoney(sponsorPay)}
              </button>
            </div>
          );
        })()}
      </div>

      {/* Feed Tabs */}
      <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
        {(
          [
            { id: 'foryou', label: 'For You' },
            { id: 'following', label: 'Following' },
            { id: 'trending', label: 'Trending' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFeedTab(t.id)}
            className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
              feedTab === t.id ? 'bg-rose-600 text-white' : ''
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Post Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!socialDraft.trim()) return;
          onUpdate(postToSocial(state, socialDraft));
          setSocialDraft('');
          onToast('Posted to Chatter!');
        }}
        className="space-y-1.5"
      >
        <div className="flex gap-1.5">
          <input
            type="text"
            placeholder="Share a thought, milestone, or hot take..."
            value={socialDraft}
            onChange={(e) => setSocialDraft(e.target.value)}
            className={`flex-1 h-10 px-3 rounded-xl border ${inputCls}`}
          />
          <button type="submit" className="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer">
            Post
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {quickIdeas.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setSocialDraft(idea)}
              className="h-7 px-2 rounded-lg bg-slate-500/15 text-[10px] whitespace-nowrap cursor-pointer"
            >
              {idea.slice(0, 26)}...
            </button>
          ))}
        </div>
      </form>

      {/* Posts Feed */}
      {visiblePosts.length === 0 ? (
        <div className={`rounded-2xl border p-4 text-center opacity-70 ${cardSurface}`}>
          No posts in this feed yet. Follow people or tap Refresh!
        </div>
      ) : (
        visiblePosts.map((p) => {
          const isFollowing = followedHandles.includes(p.handle);
          const isExpanded = expandedPostId === p.id;
          const commentCount = Math.max(p.comments, (p.commentsList ?? []).length);

          return (
            <div key={p.id} className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {p.author}{' '}
                    <span className="opacity-55 font-normal">{p.handle}</span>
                  </div>
                  <div className="text-[10px] opacity-60 font-mono-num">
                    {p.roleLabel ? `${p.roleLabel} · ` : ''}
                    {p.timeLabel}
                    {p.topicTag ? ` · #${p.topicTag}` : ''}
                    {p.viralTier && p.viralTier !== 'Normal' ? ` · ${p.viralTier}` : ''}
                  </div>
                </div>
                {!p.isPlayer && (
                  <button
                    type="button"
                    onClick={() => onUpdate(toggleFollowHandle(state, p.handle))}
                    className={`h-7 px-2.5 rounded-lg text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer ${
                      isFollowing
                        ? 'bg-slate-500/20 opacity-85'
                        : 'bg-sky-600 text-white'
                    }`}
                  >
                    {isFollowing ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                    <span>{isFollowing ? 'Following' : 'Follow'}</span>
                  </button>
                )}
              </div>

              <p className="leading-relaxed">{p.content}</p>

              <div className="flex items-center justify-between pt-1 border-t border-slate-500/15 font-mono-num text-[11px]">
                <button
                  type="button"
                  onClick={() => onUpdate(likeChatterPost(state, p.id))}
                  className={`h-7 px-2 rounded-lg flex items-center gap-1 font-semibold cursor-pointer ${
                    p.likedByPlayer ? 'text-rose-500 bg-rose-500/10' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>{p.likes.toLocaleString()}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExpandedPostId(isExpanded ? null : p.id)}
                  className={`h-7 px-2 rounded-lg flex items-center gap-1 font-semibold cursor-pointer ${
                    isExpanded ? 'text-sky-500 bg-sky-500/10' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{commentCount.toLocaleString()}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdate(repostChatterPost(state, p.id));
                    if (!p.repostedByPlayer) onToast('Reposted to your followers!');
                  }}
                  className={`h-7 px-2 rounded-lg flex items-center gap-1 font-semibold cursor-pointer ${
                    p.repostedByPlayer ? 'text-emerald-500 bg-emerald-500/10' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <Repeat2 className="w-3.5 h-3.5" />
                  <span>{(p.reposts ?? 0).toLocaleString()}</span>
                </button>
              </div>

              {isExpanded && (
                <div className="pt-2 border-t border-slate-500/15 space-y-2">
                  {(p.commentsList ?? []).length === 0 ? (
                    <div className="text-[11px] opacity-60">Be the first to reply to this post!</div>
                  ) : (
                    <div className="space-y-1.5">
                      {(p.commentsList ?? []).map((cmt) => (
                        <div key={cmt.id} className="rounded-xl bg-slate-500/10 px-2.5 py-2 text-[11px]">
                          <div className="font-bold">
                            {cmt.author}{' '}
                            <span className="font-normal opacity-60">{cmt.handle}</span>
                          </div>
                          <div className="opacity-90 mt-0.5">{cmt.text}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = commentDrafts[p.id] ?? '';
                      const res = commentOnChatterPost(state, p.id, text);
                      if (!res.ok) return onToast(res.error || 'Could not post reply', true);
                      onUpdate(res.state);
                      setCommentDrafts((prev) => ({ ...prev, [p.id]: '' }));
                      onToast('Reply posted!');
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={commentDrafts[p.id] ?? ''}
                      onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      className={`flex-1 h-8 px-2.5 rounded-lg border text-[11px] ${inputCls}`}
                    />
                    <button
                      type="submit"
                      className="h-8 px-2.5 rounded-lg bg-sky-600 text-white font-semibold text-[11px] cursor-pointer"
                    >
                      Reply
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

export const SwipeMatchPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, onOpenApp, cardSurface }) => {
  const [tab, setTab] = useState<'discover' | 'matches'>('discover');
  const [filterMode, setFilterMode] = useState<'all' | 'high_match' | 'affluent'>('all');
  const [datingIdx, setDatingIdx] = useState(0);
  const [selectedSpot, setSelectedSpot] = useState<'coffee' | 'tapas' | 'gallery' | 'yacht'>('coffee');

  if (state.character.age < 18) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-5 text-xs space-y-2">
        <Heart className="w-8 h-8 text-rose-500" />
        <div className="font-bold">SwipeMatch 18+ Only</div>
        <p className="opacity-70">Dating profiles unlock once you turn 18.</p>
      </div>
    );
  }

  const pool = DATING_CANDIDATES_POOL.filter((c) => {
    if (filterMode === 'high_match') return c.compatibility >= 85;
    if (filterMode === 'affluent') return c.wealthTier === 'Affluent';
    return true;
  });
  const activePool = pool.length > 0 ? pool : DATING_CANDIDATES_POOL;
  const cand = activePool[datingIdx % activePool.length];
  const partners = state.relationships.filter((r) => r.alive && (r.role === 'Partner' || r.role === 'Spouse'));

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-1 bg-slate-500/15 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('discover')}
          className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
            tab === 'discover' ? 'bg-rose-600 text-white' : ''
          }`}
        >
          Discover ({activePool.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('matches')}
          className={`flex-1 h-8 rounded-lg font-semibold cursor-pointer ${
            tab === 'matches' ? 'bg-rose-600 text-white' : ''
          }`}
        >
          Matches ({partners.length})
        </button>
      </div>

      {tab === 'discover' ? (
        <>
          <div className="flex gap-1">
            {[
              { id: 'all' as const, label: 'All Vibes' },
              { id: 'high_match' as const, label: '85%+ Match' },
              { id: 'affluent' as const, label: 'Affluent' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilterMode(f.id);
                  setDatingIdx(0);
                }}
                className={`flex-1 h-7 rounded-lg text-[10px] font-semibold cursor-pointer ${
                  filterMode === f.id ? 'bg-slate-900 text-white dark:bg-sky-600' : 'bg-slate-500/15'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
            <div className="flex justify-between items-center text-[11px] opacity-75 font-mono-num">
              <span>Age {Math.max(18, state.character.age + cand.ageOffset)} · {cand.wealthTier}</span>
              <span className="text-rose-500 font-bold">{cand.compatibility}% Match</span>
            </div>
            <div>
              <div className="text-base font-bold">{cand.name}</div>
              <div className="text-sky-500 font-semibold">{cand.occupation}</div>
              <div className="text-[10px] opacity-70 mt-0.5">{cand.vibe} · Looking for {cand.lookingFor}</div>
            </div>
            <p className="opacity-85 leading-relaxed">{cand.bio}</p>

            {/* Prompt Q&A */}
            <div className="rounded-xl bg-slate-500/10 p-2.5 space-y-0.5">
              <div className="text-[10px] font-bold uppercase tracking-wide opacity-65">{cand.promptQuestion}</div>
              <div className="text-xs font-medium italic">“{cand.promptAnswer}”</div>
            </div>

            {/* Interests */}
            <div className="grid grid-cols-2 gap-1 text-[10px] font-medium">
              {cand.interests.map((tag) => (
                <div key={tag} className="px-2 py-1 rounded-md bg-slate-500/10 truncate">
                  {tag}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  swipeDatingApp(state, cand, 'pass');
                  setDatingIdx((i) => i + 1);
                }}
                className="h-11 rounded-xl border border-slate-400 font-semibold cursor-pointer"
              >
                Pass
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = swipeDatingApp(state, cand, 'superlike');
                  onUpdate(res.state);
                  onToast(res.message);
                  setDatingIdx((i) => i + 1);
                }}
                className="h-11 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
              >
                Super Like
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = swipeDatingApp(state, cand, 'like');
                  onUpdate(res.state);
                  onToast(res.message);
                  setDatingIdx((i) => i + 1);
                }}
                className="h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Heart className="w-4 h-4" /> Like
              </button>
            </div>
          </div>
        </>
      ) : partners.length === 0 ? (
        <div className={`rounded-2xl border p-4 text-center opacity-70 ${cardSurface}`}>
          No matches yet. Use Super Like or swipe right in Discover to meet someone!
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Planned Date Spot Picker */}
          <div className={`rounded-2xl border p-2.5 space-y-1.5 ${cardSurface}`}>
            <div className="text-[10px] font-bold opacity-70">Pick Date Spot</div>
            <div className="grid grid-cols-2 gap-1">
              {[
                { id: 'coffee' as const, label: 'Coffee ($24)' },
                { id: 'tapas' as const, label: 'Tapas ($95)' },
                { id: 'gallery' as const, label: 'Gallery ($180)' },
                { id: 'yacht' as const, label: 'Yacht ($720)' },
              ].map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSelectedSpot(sp.id)}
                  className={`h-7 px-2 rounded-lg text-[10px] font-semibold cursor-pointer ${
                    selectedSpot === sp.id ? 'bg-rose-600 text-white' : 'bg-slate-500/15'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          {partners.map((p) => (
            <div key={p.id} className={`rounded-2xl border p-3 space-y-2 ${cardSurface}`}>
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-bold">
                    {p.name} · {p.relationshipStage ?? p.role}
                  </div>
                  <div className="text-[11px] opacity-65">{p.occupation} · Age {p.age}</div>
                </div>
                <span className="font-mono-num font-bold text-rose-500">{p.affection}%</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = goOnPlannedDate(state, p.id, selectedSpot);
                    if (!res.ok) return onToast(res.error || 'Date failed', true);
                    onUpdate(res.state);
                    onToast(res.message || `Went on a date with ${p.name}!`);
                  }}
                  className="h-9 rounded-xl bg-rose-600 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Coffee className="w-3.5 h-3.5" /> Take Out
                </button>
                <button
                  type="button"
                  onClick={() => onOpenApp('messages')}
                  className="h-9 rounded-xl border border-slate-400 font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Message
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MailPhoneApp: React.FC<PhoneAppProps> = ({ state, onUpdate, onToast, cardSurface }) => {
  const { phone } = state;
  const [mailCat, setMailCat] = useState<'All' | 'Bank' | 'Work' | 'Bill' | 'Receipt' | 'Market'>('All');

  const visibleMails = phone.emails.filter((em) => mailCat === 'All' || em.category === mailCat);

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex gap-1 overflow-x-auto pb-0.5">
        {(['All', 'Bank', 'Work', 'Bill', 'Receipt', 'Market'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setMailCat(cat)}
            className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
              mailCat === cat ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {visibleMails.length === 0 ? (
        <div className={`rounded-2xl border p-5 text-center opacity-65 ${cardSurface}`}>
          <Mail className="w-7 h-7 mx-auto mb-1 opacity-50" />
          No emails in {mailCat}.
        </div>
      ) : (
        visibleMails.map((em) => (
          <div key={em.id} className={`rounded-xl border p-3 space-y-1.5 ${cardSurface}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold flex items-center gap-1.5">
                  {em.isScam && !em.scamHandled && <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                  <span className="truncate">{em.subject}</span>
                </div>
                <div className="text-[10px] opacity-60 truncate">
                  {em.from} · {em.timeLabel} · {em.category}
                </div>
              </div>
              <button
                type="button"
                aria-label="Delete email"
                onClick={() =>
                  onUpdate({
                    ...state,
                    phone: { ...phone, emails: phone.emails.filter((item) => item.id !== em.id) },
                  })
                }
                className="h-7 w-7 rounded-lg hover:bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="opacity-85 leading-relaxed">{em.body}</p>
            {em.isScam && !em.scamHandled && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const res = handleEmailScamAction(state, em.id, 'report');
                    onUpdate(res.state);
                    onToast(res.message);
                  }}
                  className="h-9 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Report Phishing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = handleEmailScamAction(state, em.id, 'click');
                    onUpdate(res.state);
                    onToast(res.message, true);
                  }}
                  className="h-9 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                >
                  Click Link
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
};
