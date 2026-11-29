import React, { useState } from 'react';
import { WEDDING_VENUES } from '../../data/expansionData';
import { PETS_CATALOG } from '../../data/worldData';
import { getChaos } from '../../engine/chaosEngine';
import {
  clearDivorceCourt,
  familyDynastyOp,
  startDivorceCourt,
  stepDivorceCourt,
} from '../../engine/empireExpansionEngine';
import {
  divorceWithSettlement,
  marryWithVenue,
  networkRelationshipAction,
  supportChildAction,
  trainPetTrick,
} from '../../engine/expansionEngine';
import { relationshipDramaAction } from '../../engine/megaExpansionEngine';
import {
  goOnPlannedDate,
  performRelationshipMilestone,
  reconcileWithEx,
} from '../../engine/businessMogulEngine';
import {
  addNewFriendOrDate,
  adoptPet,
  formatMoney,
  interactRelationship,
} from '../../engine/simulationEngine';
import { GameState, RelationshipPerson } from '../../types/game';
import {
  Baby,
  Briefcase,
  Coins,
  Dumbbell,
  Film,
  Gift,
  Heart,
  HeartHandshake,
  MessageCircle,
  PawPrint,
  Plane,
  Sparkles,
  Stethoscope,
  UserMinus,
  UserPlus,
  Utensils,
} from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

type SocialFilter = 'all' | 'family' | 'pets' | 'friends';

const FAMILY_ROLES: RelationshipPerson['role'][] = ['Mother', 'Father', 'Sibling', 'Grandparent', 'Child'];
const FRIEND_ROLES: RelationshipPerson['role'][] = ['Friend', 'Coworker', 'Partner', 'Spouse'];

export const SocialView: React.FC<Props> = ({ state, onUpdate, onToast }) => {
  const { relationships, character } = state;
  const [filter, setFilter] = useState<SocialFilter>('all');
  const [petNameDraft, setPetNameDraft] = useState('');
  const [weddingPartnerId, setWeddingPartnerId] = useState<string | null>(null);
  const [weddingVenueId, setWeddingVenueId] = useState<string>(WEDDING_VENUES[0].id);
  const [withPrenup, setWithPrenup] = useState<boolean>(false);
  const [proposePartnerId, setProposePartnerId] = useState<string | null>(null);
  const [ringTier, setRingTier] = useState<'silver' | 'solitaire' | 'heirloom'>('silver');

  const primaryAccId = state.accounts.find((a) => a.isPrimary)?.id || state.accounts[0]?.id || '';

  const filtered = relationships.filter((r) => {
    if (filter === 'family') return FAMILY_ROLES.includes(r.role);
    if (filter === 'pets') return r.role === 'Pet';
    if (filter === 'friends') return FRIEND_ROLES.includes(r.role);
    return true;
  });

  const handleAction = (
    personId: string,
    action:
      | 'chat'
      | 'deep_talk'
      | 'dinner'
      | 'movie'
      | 'workout'
      | 'vacation'
      | 'breakup'
      | 'gift'
      | 'date'
      | 'marry'
      | 'child'
      | 'ask_money'
      | 'pet_play'
      | 'pet_treat'
      | 'pet_vet'
  ) => {
    const res = interactRelationship(state, personId, action);
    if (!res.ok) return onToast(res.error || 'Action failed', true);
    onUpdate(res.state);
    if (res.message) onToast(res.message);
  };

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      {/* Top Filter & Meet Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-2 space-y-2 shrink-0">
        <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar">
          {[
            { id: 'all' as const, label: `All (${relationships.length})` },
            { id: 'family' as const, label: `Family (${relationships.filter((r) => FAMILY_ROLES.includes(r.role)).length})` },
            { id: 'pets' as const, label: `Pets (${relationships.filter((r) => r.role === 'Pet').length})` },
            { id: 'friends' as const, label: `Circle (${relationships.filter((r) => FRIEND_ROLES.includes(r.role)).length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                filter === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500 truncate">
            <strong className="font-mono-num text-slate-800">{state.phone.socialFollowers.toLocaleString()}</strong> followers · {state.phone.socialHandle}
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUpdate(addNewFriendOrDate(state, 'Friend'));
                onToast('Made a new friend!');
              }}
              className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Friend
            </button>
            {state.job && (
              <button
                type="button"
                onClick={() => {
                  onUpdate(addNewFriendOrDate(state, 'Coworker'));
                  onToast('Connected with a coworker!');
                }}
                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5" /> Coworker
              </button>
            )}
            {character.age >= 18 && (
              <button
                type="button"
                onClick={() => {
                  onUpdate(addNewFriendOrDate(state, 'Partner'));
                  onToast('Started a romantic connection!');
                }}
                className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5" /> Date
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Relationships + Pet Adoption Content */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-0.5 space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
            {filter === 'pets'
              ? 'You do not have any pets yet. Adopt a companion below!'
              : 'No relationships in this category yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((person) => {
              const isPet = person.role === 'Pet';
              const canAskMoney =
                person.role === 'Mother' || person.role === 'Father' || person.role === 'Grandparent';
              const isAdultOrTeen = character.age >= 14;
              const canBreakup = person.role === 'Partner' || person.role === 'Spouse';

              return (
                <div
                  key={person.id}
                  className={`bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between ${
                    !person.alive ? 'opacity-60' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        {isPet && <PawPrint className="w-3.5 h-3.5 text-amber-600" />}
                        {isPet
                          ? `${person.species || 'Pet'} · ${person.petBreed || person.occupation}`
                          : person.relationshipStage
                          ? `${person.role} · ${person.relationshipStage}`
                          : person.role}
                      </span>
                      <span className="font-mono-num">
                        {person.alive ? `Age ${person.age}` : 'Passed away'}
                      </span>
                    </div>

                    <div className="text-base font-bold text-slate-900 mt-1">{person.name}</div>
                    <div className="text-xs text-slate-500">
                      {isPet
                        ? `Upkeep: ${formatMoney(person.monthlyUpkeep ?? 40)}/mo`
                        : `${person.occupation} · ${person.wealthTier}`}
                    </div>

                    {person.interests && person.interests.length > 0 && (
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        Interests: {person.interests.join(' · ')}
                      </div>
                    )}
                    {person.engagementRing && (
                      <div className="text-[11px] font-semibold text-indigo-700 mt-0.5">
                        Ring: {person.engagementRing}
                      </div>
                    )}
                    {person.memories && person.memories.length > 0 && (
                      <div className="mt-1.5 text-[11px] text-slate-600 bg-slate-50 rounded-lg px-2 py-1 border border-slate-100 truncate">
                        Latest: {person.memories[0]}
                      </div>
                    )}

                    <div className="mt-3 space-y-2">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">{isPet ? 'Bond' : 'Relationship'}</span>
                          <span className="font-mono-num font-bold text-slate-900">{person.affection}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isPet ? 'bg-amber-500' : 'bg-rose-500'}`}
                            style={{ width: `${person.affection}%` }}
                          />
                        </div>
                      </div>

                      {isPet && person.alive && (
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500">Pet Health</span>
                            <span className="font-mono-num font-bold text-emerald-700">
                              {person.petHealth ?? 95}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${person.petHealth ?? 95}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {person.alive && (
                    <div className="flex flex-wrap gap-1.5 mt-3.5">
                      {isPet ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(person.id, 'pet_play')}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-amber-600" />
                            {person.species === 'Dog' ? 'Walk / Play' : 'Play'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(person.id, 'pet_treat')}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Gift className="w-3 h-3 text-sky-600" /> Treat ($15)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(person.id, 'pet_vet')}
                            className="h-8 px-2.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Stethoscope className="w-3 h-3" /> Vet ($95)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = trainPetTrick(state, person.id);
                              if (!res.ok) return onToast(res.error || 'Training failed', true);
                              onUpdate(res.state);
                              if (res.message) onToast(res.message);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            Train Trick ({person.tricksLearned?.length ?? 0}/5)
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(person.id, 'chat')}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <MessageCircle className="w-3 h-3" /> Hang Out
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(person.id, 'deep_talk')}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <HeartHandshake className="w-3 h-3 text-indigo-600" /> Deep Talk
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(person.id, 'gift')}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Gift className="w-3 h-3" /> Gift ($75)
                          </button>
                          {isAdultOrTeen && person.age >= 12 && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleAction(person.id, 'dinner')}
                                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Utensils className="w-3 h-3 text-amber-600" /> Dinner ($55)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAction(person.id, 'movie')}
                                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Film className="w-3 h-3 text-sky-600" /> Movie ($38)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAction(person.id, 'workout')}
                                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Dumbbell className="w-3 h-3 text-emerald-600" /> Workout
                              </button>
                            </>
                          )}
                          {character.age >= 18 && person.age >= 12 && (
                            <button
                              type="button"
                              onClick={() => handleAction(person.id, 'vacation')}
                              className="h-8 px-2.5 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Plane className="w-3 h-3" /> Trip ($680)
                            </button>
                          )}
                          {canAskMoney && (
                            <button
                              type="button"
                              onClick={() => handleAction(person.id, 'ask_money')}
                              className="h-8 px-2.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Coins className="w-3 h-3" /> Ask Money
                            </button>
                          )}
                          {(person.role === 'Friend' || person.role === 'Coworker') && character.age >= 18 && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleAction(person.id, 'date')}
                                className="h-8 px-2.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer"
                              >
                                Ask Out
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = networkRelationshipAction(state, person.id, 'job_referral');
                                  if (!res.ok) return onToast(res.error || 'Requires 60%+ bond', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold cursor-pointer"
                              >
                                Job Referral
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = networkRelationshipAction(state, person.id, 'emergency_loan');
                                  if (!res.ok) return onToast(res.error || 'Requires 60%+ bond', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold cursor-pointer"
                              >
                                Borrow $600
                              </button>
                            </>
                          )}
                          {person.role === 'Child' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = supportChildAction(state, person.id, 'pay_tuition', primaryAccId);
                                  if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Tuition ($1.2k)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = supportChildAction(state, person.id, 'youth_camp', primaryAccId);
                                  if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 text-xs font-semibold cursor-pointer"
                              >
                                Camp ($350)
                              </button>
                              {person.age >= 18 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = supportChildAction(state, person.id, 'career_launch', primaryAccId);
                                    if (!res.ok) return onToast(res.error || 'Insufficient funds', true);
                                    onUpdate(res.state);
                                    if (res.message) onToast(res.message);
                                  }}
                                  className="h-8 px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Career Launch ($2.5k)
                                </button>
                              )}
                            </>
                          )}
                          {(person.role === 'Partner' || person.role === 'Spouse') && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = goOnPlannedDate(state, person.id, 'tapas');
                                  if (!res.ok) return onToast(res.error || 'Date failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer"
                              >
                                Rooftop Tapas ($95)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = goOnPlannedDate(state, person.id, 'yacht');
                                  if (!res.ok) return onToast(res.error || 'Date failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 text-xs font-semibold cursor-pointer"
                              >
                                Yacht Date ($720)
                              </button>
                              {!person.livingTogether && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = performRelationshipMilestone(state, person.id, 'move_in');
                                    if (!res.ok) return onToast(res.error || 'Failed', true);
                                    onUpdate(res.state);
                                    if (res.message) onToast(res.message);
                                  }}
                                  className="h-8 px-2.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold cursor-pointer"
                                >
                                  Move In
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const res = performRelationshipMilestone(state, person.id, 'counseling');
                                  if (!res.ok) return onToast(res.error || 'Failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold cursor-pointer"
                              >
                                Counseling ($240)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = performRelationshipMilestone(state, person.id, 'anniversary');
                                  if (!res.ok) return onToast(res.error || 'Failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 text-xs font-semibold cursor-pointer"
                              >
                                Anniversary ($320)
                              </button>
                            </>
                          )}
                          {person.role === 'Partner' && person.relationshipStage !== 'Engaged' && person.affection >= 75 && (
                            <button
                              type="button"
                              onClick={() => setProposePartnerId(proposePartnerId === person.id ? null : person.id)}
                              className="h-8 px-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              {proposePartnerId === person.id ? 'Close Ring' : 'Propose'}
                            </button>
                          )}
                          {person.role === 'Partner' && person.affection >= 75 && (
                            <button
                              type="button"
                              onClick={() => setWeddingPartnerId(weddingPartnerId === person.id ? null : person.id)}
                              className="h-8 px-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                            >
                              {weddingPartnerId === person.id ? 'Close Wedding Planner' : 'Plan Wedding'}
                            </button>
                          )}
                          {person.role === 'Spouse' && (
                            <button
                              type="button"
                              onClick={() => handleAction(person.id, 'child')}
                              className="h-8 px-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Baby className="w-3 h-3" /> Have Child
                            </button>
                          )}
                          {canBreakup && (
                            <button
                              type="button"
                              onClick={() => {
                                if (person.role === 'Spouse') {
                                  const res = divorceWithSettlement(state, person.id);
                                  if (!res.ok) return onToast(res.error || 'Divorce failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                } else {
                                  handleAction(person.id, 'breakup');
                                }
                              }}
                              className="h-8 px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <UserMinus className="w-3 h-3" /> {person.role === 'Spouse' ? (person.hasPrenup ? 'Divorce (Prenup)' : 'Divorce') : 'Break Up'}
                            </button>
                          )}
                          {person.age >= 12 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = relationshipDramaAction(state, person.id, 'apologize', primaryAccId);
                                  if (!res.ok) return onToast(res.error || 'Action failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                              >
                                Apologize
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = relationshipDramaAction(state, person.id, 'lend_money', primaryAccId);
                                  if (!res.ok) return onToast(res.error || 'Action failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold font-mono-num cursor-pointer"
                              >
                                Lend $150
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = relationshipDramaAction(state, person.id, 'spread_rumor', primaryAccId);
                                  if (!res.ok) return onToast(res.error || 'Action failed', true);
                                  onUpdate(res.state);
                                  if (res.message) onToast(res.message);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 text-xs font-semibold cursor-pointer"
                              >
                                Spread Rumor
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {proposePartnerId === person.id && person.role === 'Partner' && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <select
                        value={ringTier}
                        onChange={(e) => setRingTier(e.target.value as 'silver' | 'solitaire' | 'heirloom')}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                      >
                        <option value="silver">1.0ct Platinum Solitaire ($1,400 · +12% Bond)</option>
                        <option value="solitaire">2.2ct Cushion Diamond ($5,200 · +18% Bond)</option>
                        <option value="heirloom">4.0ct Royal Sapphire Halo ($18,500 · +25% Bond)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const res = performRelationshipMilestone(state, person.id, 'propose_ring', ringTier);
                          if (!res.ok) return onToast(res.error || 'Proposal failed', true);
                          onUpdate(res.state);
                          setProposePartnerId(null);
                          if (res.message) onToast(res.message);
                        }}
                        className="w-full h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                      >
                        Confirm Proposal
                      </button>
                    </div>
                  )}

                  {weddingPartnerId === person.id && person.role === 'Partner' && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <select
                        value={weddingVenueId}
                        onChange={(e) => setWeddingVenueId(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                      >
                        {WEDDING_VENUES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({formatMoney(v.cost)} · +{v.happinessBoost} Happy)
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={withPrenup}
                          onChange={(e) => setWithPrenup(e.target.checked)}
                        />
                        Sign Prenuptial Agreement (+$650 legal fee)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const res = marryWithVenue(state, person.id, weddingVenueId, withPrenup, primaryAccId);
                          if (!res.ok) return onToast(res.error || 'Wedding failed', true);
                          onUpdate(res.state);
                          setWeddingPartnerId(null);
                          if (res.message) onToast(res.message);
                        }}
                        className="w-full h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                      >
                        Confirm Marriage
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pet Adoption Shelter */}
        {(filter === 'pets' || filter === 'all') && character.age >= 10 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2">
                <PawPrint className="w-4 h-4 text-amber-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Adopt a Pet</h3>
                  <p className="text-[11px] text-slate-500">Dogs, cats, rabbits & parrots boost daily happiness.</p>
                </div>
              </div>
              <input
                type="text"
                maxLength={18}
                placeholder="Optional pet name..."
                value={petNameDraft}
                onChange={(e) => setPetNameDraft(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 text-xs sm:w-48 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PETS_CATALOG.map((pet) => (
                <div
                  key={pet.id}
                  className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-amber-700">{pet.species}</span>
                      <span className="font-mono-num">{formatMoney(pet.monthlyUpkeep)}/mo care</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{pet.breed}</div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{pet.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-bold text-slate-900 font-mono-num">
                      {formatMoney(pet.adoptionFee)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = adoptPet(state, pet, petNameDraft, primaryAccId);
                        if (!res.ok) return onToast(res.error || 'Adoption failed', true);
                        onUpdate(res.state);
                        setPetNameDraft('');
                        onToast(`Adopted a ${pet.breed}!`);
                      }}
                      className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Adopt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Ex-Partners History & Reconciliation */}
        {(state.exRelationships ?? []).length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="text-sm font-bold text-slate-900">
              Ex-Partners ({(state.exRelationships ?? []).length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {(state.exRelationships ?? []).map((ex) => (
                <div key={ex.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{ex.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {ex.wasSpouse ? 'Former Spouse' : 'Former Partner'} · {ex.occupation} · Ended {ex.endedYear}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = reconcileWithEx(state, ex.id);
                      if (!res.ok) return onToast(res.error || 'Reconcile failed', true);
                      onUpdate(res.state);
                      if (res.message) onToast(res.message);
                    }}
                    className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Reconcile
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Interactive Divorce Courtroom & Family Dynasty Drama */}
        {(() => {
          const ch = getChaos(state);
          const spouse = relationships.find((r) => r.alive && (r.role === 'Spouse' || r.role === 'Partner'));
          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-slate-900">
                  Family Dynasty &amp; Divorce Courtroom
                </div>
                {spouse && !ch.activeDivorce && (
                  <div className="flex gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        const res = startDivorceCourt(state, spouse.id, 'shark', primaryAccId);
                        onUpdate(res.state);
                        if (!res.ok) return onToast(res.error || 'Cannot file', true);
                        if (res.message) onToast(res.message);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                    >
                      Divorce {spouse.name} (Shark $9.5k)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = startDivorceCourt(state, spouse.id, 'celebrity', primaryAccId);
                        onUpdate(res.state);
                        if (!res.ok) return onToast(res.error || 'Cannot file', true);
                        if (res.message) onToast(res.message);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                    >
                      Celebrity Firm ($35k)
                    </button>
                  </div>
                )}
              </div>

              {ch.activeDivorce && (
                <div className="rounded-xl bg-slate-950 text-white p-3 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-rose-300">
                      Divorce Case vs {ch.activeDivorce.spouseName} (Stage {ch.activeDivorce.stage}/3)
                    </span>
                    <span className="font-mono-num text-amber-300">
                      Pot {formatMoney(ch.activeDivorce.maritalAssets)} · Hidden {ch.activeDivorce.hiddenOffshorePct}% · Edge {ch.activeDivorce.custodyEdge}%
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-900 p-2 space-y-1 text-slate-200">
                    {ch.activeDivorce.log.map((l, idx) => (
                      <div key={idx}>{l}</div>
                    ))}
                  </div>
                  {!ch.activeDivorce.finished ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = stepDivorceCourt(state, 'hide_assets', primaryAccId);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
                      >
                        Hide Offshore (-30%)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = stepDivorceCourt(state, 'custody_push', primaryAccId);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-sky-600 text-white font-bold cursor-pointer"
                      >
                        Push Custody
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = stepDivorceCourt(state, 'smear', primaryAccId);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        Discovery Smear
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = stepDivorceCourt(state, 'settle', primaryAccId);
                          onUpdate(res.state);
                          if (res.message) onToast(res.message);
                        }}
                        className="h-9 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        Finalize Decree
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdate(clearDivorceCourt(state))}
                      className="w-full h-9 rounded-lg bg-white text-slate-900 font-bold cursor-pointer"
                    >
                      Close Case Docket
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const res = familyDynastyOp(state, 'long_lost_sibling', primaryAccId);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold cursor-pointer"
                >
                  Secret Half-Sibling
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = familyDynastyOp(state, 'bail_rebel_kid', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Need $9.5k', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-2.5 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                >
                  Bail Rebel Kid ($9.5k)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = familyDynastyOp(state, 'arranged_match', primaryAccId);
                    onUpdate(res.state);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-2.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Dynasty Match (+$250k)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = familyDynastyOp(state, 'trust_fund', primaryAccId);
                    onUpdate(res.state);
                    if (!res.ok) return onToast(res.error || 'Need $50k', true);
                    if (res.message) onToast(res.message);
                  }}
                  className="h-9 px-2.5 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Family Trust ($50k)
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
