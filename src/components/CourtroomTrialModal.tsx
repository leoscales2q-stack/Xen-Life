import React, { useState } from 'react';
import { formatMoney } from '../engine/simulationEngine';
import { ActiveCourtroomSession, CourtroomObjectionType } from '../types/game';
import { CheckCircle2, FileSearch, Gavel, Scale, ShieldAlert, XCircle } from 'lucide-react';

interface Props {
  session: ActiveCourtroomSession;
  onAction: (objection: CourtroomObjectionType, clueId?: string) => void;
  onClose: () => void;
}

const OBJECTIONS: { id: CourtroomObjectionType; hint: string }[] = [
  { id: 'Hearsay', hint: 'Second-hand rumor / unverified statement' },
  { id: 'Leading', hint: 'Cross-exam question forcing an accusation' },
  { id: 'Relevance', hint: 'Off-topic attack unrelated to case facts' },
  { id: 'Speculation', hint: 'Witness guessing without direct knowledge' },
  { id: 'No Objection', hint: 'Valid testimony or lie to let stand & impeach' },
];

export const CourtroomTrialModal: React.FC<Props> = ({ session, onAction, onClose }) => {
  const [selectedClueId, setSelectedClueId] = useState<string>('');
  const currentBeat = session.rounds[session.roundIndex];
  const isFinished = Boolean(session.verdict);

  const handleObject = (obj: CourtroomObjectionType) => {
    onAction(obj, selectedClueId || undefined);
    setSelectedClueId('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl">
        {/* Courtroom Bench Header */}
        <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
              <Gavel className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono-num text-amber-300 font-semibold">
                {session.docketNo} · {session.mode === 'lawyer' ? 'Trial Counsel Mode' : 'Defense Appeal Trial'}
              </div>
              <h2 className="text-sm sm:text-base font-bold truncate">{session.title}</h2>
            </div>
          </div>
          <div className="text-right shrink-0 font-mono-num">
            <div className="text-[10px] text-slate-400">
              Round {Math.min(session.roundIndex + 1, session.rounds.length)}/{session.rounds.length}
            </div>
            <div className="text-sm font-bold text-emerald-400">{session.juryFavor}% Jury</div>
          </div>
        </div>

        {/* Jury Favor Meter */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 space-y-1 shrink-0">
          <div className="flex items-center justify-between text-[11px] font-mono-num">
            <span className="font-semibold text-slate-600">
              Client: <strong className="text-slate-900">{session.clientOrPlayerName}</strong> · vs {session.opposingCounsel}
            </span>
            <span className="font-bold text-slate-900">Win Threshold: 60%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden relative">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                session.juryFavor >= 60 ? 'bg-emerald-600' : session.juryFavor >= 45 ? 'bg-amber-500' : 'bg-rose-600'
              }`}
              style={{ width: `${session.juryFavor}%` }}
            />
          </div>
        </div>

        {/* Scrollable Courtroom Floor */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-3.5">
          {!isFinished && currentBeat ? (
            <>
              {/* Witness Stand Statement */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-indigo-600" />
                    <span>{currentBeat.speaker}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{currentBeat.role}</span>
                </div>
                <blockquote className="text-sm font-medium text-slate-900 leading-relaxed bg-white rounded-xl border border-slate-200/80 p-3">
                  “{currentBeat.statement}”
                </blockquote>
              </div>

              {/* Optional Evidence Drawer (Lawyer Mode) */}
              {session.availableClues.length > 0 && (
                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-sky-950 flex items-center gap-1.5">
                      <FileSearch className="w-4 h-4 text-sky-700" />
                      <span>Exhibit Briefcase (Optional Evidence to Present)</span>
                    </span>
                    {selectedClueId && (
                      <button
                        type="button"
                        onClick={() => setSelectedClueId('')}
                        className="text-[11px] font-semibold text-sky-700 underline cursor-pointer"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {session.availableClues.map((clue) => {
                      const active = selectedClueId === clue.id;
                      return (
                        <button
                          key={clue.id}
                          type="button"
                          onClick={() => setSelectedClueId(active ? '' : clue.id)}
                          className={`min-h-[44px] p-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-700 bg-sky-600 text-white'
                              : 'border-sky-200 bg-white hover:bg-sky-100/60 text-slate-800'
                          }`}
                        >
                          <div className="font-bold truncate">{clue.title}</div>
                          <div className={`text-[10px] truncate ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                            {clue.method}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Counsel Objections */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-700">
                  Raise Objection or Hold {selectedClueId ? '(+ Present Selected Exhibit)' : ''}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OBJECTIONS.map((obj) => (
                    <button
                      key={obj.id}
                      type="button"
                      onClick={() => handleObject(obj.id)}
                      className="min-h-[48px] px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 text-left flex flex-col justify-center cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-900">{obj.id}</div>
                      <div className="text-[11px] text-slate-500">{obj.hint}</div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div
              className={`rounded-2xl border p-4 text-center space-y-2 ${
                session.verdict === 'won'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              {session.verdict === 'won' ? (
                <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
              ) : (
                <XCircle className="w-9 h-9 text-rose-600 mx-auto" />
              )}
              <h3 className="text-lg font-extrabold">
                {session.verdict === 'won' ? 'VERDICT: CASE WON!' : 'VERDICT: ADVERSE RULING'}
              </h3>
              <p className="text-xs">
                Final Jury Favor: <strong className="font-mono-num">{session.juryFavor}%</strong>
                {session.mode === 'lawyer' && session.verdict === 'won'
                  ? ` · Legal Fee Earned: ${formatMoney(
                      session.trialReward + (session.theorySolved ? Math.round(session.trialReward * 0.25) : 0)
                    )}`
                  : ''}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 h-11 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Leave Courtroom
              </button>
            </div>
          )}

          {/* Courtroom Transcript Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
              <span>Court Stenographer Transcript</span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto custom-scroll text-xs text-slate-700">
              {session.log.map((line, i) => (
                <div key={i} className="py-1 border-b border-slate-100 last:border-b-0 leading-snug">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
