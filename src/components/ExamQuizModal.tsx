import React, { useState } from 'react';
import { ActiveQuizExam } from '../types/game';
import { Award, CheckCircle2, GraduationCap, Lightbulb, ShieldAlert, XCircle } from 'lucide-react';

interface Props {
  exam: ActiveQuizExam;
  grades?: number;
  smarts?: number;
  onComplete: (correctCount: number) => void;
}

export const ExamQuizModal: React.FC<Props> = ({ exam, grades = 70, smarts = 60, onComplete }) => {
  const initialHints = grades >= 85 || smarts >= 82 ? 2 : grades >= 72 || smarts >= 70 ? 1 : 0;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [hintsLeft, setHintsLeft] = useState(initialHints);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);

  const questions = exam.questions;
  const currentQ = questions[currentIdx];
  const hasAnswered = selectedIdx !== null;
  const isCorrectChoice = hasAnswered && selectedIdx === currentQ?.correctIndex;

  const handleUseHint = () => {
    if (hasAnswered || hintsLeft <= 0 || eliminatedIndices.length > 0 || !currentQ) return;
    const wrongIndices = currentQ.options
      .map((_, i) => i)
      .filter((i) => i !== currentQ.correctIndex);
    const shuffledWrong = [...wrongIndices].sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminatedIndices(shuffledWrong);
    setHintsLeft((h) => Math.max(0, h - 1));
  };

  const handleChoose = (optionIdx: number) => {
    if (hasAnswered || eliminatedIndices.includes(optionIdx)) return;
    setSelectedIdx(optionIdx);
    if (optionIdx === currentQ.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedIdx(null);
      setEliminatedIndices([]);
    }
  };

  const passed = correctCount >= exam.passRequired;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-modal-title"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Top Banner */}
        <div className="bg-slate-900 text-white px-5 py-4 shrink-0">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 font-mono-num">
            <span className="font-semibold text-emerald-400">{exam.difficultyLabel}</span>
            <span>
              Pass: {exam.passRequired}/{exam.totalQuestions}
            </span>
          </div>
          <h2 id="exam-modal-title" className="text-base sm:text-lg font-extrabold mt-1">
            {exam.title}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 leading-snug">{exam.subtitle}</p>

          {!finished && (
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-[11px] font-mono-num text-slate-300">
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span>Score so far: {correctCount}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-200"
                  style={{ width: `${((currentIdx + (hasAnswered ? 1 : 0)) / questions.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-4">
          {!finished && currentQ ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-sky-700 font-mono-num">
                  {currentQ.subject} · Level {currentQ.difficulty}/7
                </div>
                {initialHints > 0 && (
                  <button
                    type="button"
                    disabled={hasAnswered || hintsLeft <= 0 || eliminatedIndices.length > 0}
                    onClick={handleUseHint}
                    className="h-7 px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-45 text-[11px] font-bold text-amber-900 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>50/50 Hint ({hintsLeft})</span>
                  </button>
                )}
              </div>

              <div className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                {currentQ.prompt}
              </div>

              <div className="space-y-2">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = selectedIdx === idx;
                  const isAnswer = idx === currentQ.correctIndex;
                  const isEliminated = eliminatedIndices.includes(idx);

                  let styleClass =
                    'bg-slate-50 border-slate-200 hover:border-slate-900 hover:bg-white text-slate-800';
                  if (isEliminated && !hasAnswered) {
                    styleClass = 'bg-slate-100 border-slate-200 text-slate-400 line-through opacity-45';
                  } else if (hasAnswered) {
                    if (isAnswer) {
                      styleClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                    } else if (isSelected) {
                      styleClass = 'bg-rose-50 border-rose-500 text-rose-900';
                    } else {
                      styleClass = 'bg-slate-50 border-slate-200 text-slate-400 opacity-70';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={hasAnswered || isEliminated}
                      onClick={() => handleChoose(idx)}
                      className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl border text-left text-xs sm:text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                    >
                      <span className="leading-snug">{opt}</span>
                      {hasAnswered && isAnswer && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {hasAnswered && isSelected && !isAnswer && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasAnswered && (
                <div
                  className={`rounded-2xl border p-3 text-xs flex items-center justify-between gap-2 ${
                    isCorrectChoice
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <span className="font-semibold">
                    {isCorrectChoice
                      ? 'Correct! Point awarded.'
                      : `Incorrect — correct answer: "${currentQ.options[currentQ.correctIndex]}"`}
                  </span>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="min-h-[38px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {currentIdx + 1 >= questions.length ? 'View Results' : 'Next Question'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-4 text-center space-y-4">
              <div
                className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
                  passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                {passed ? (
                  exam.kind === 'license' ? (
                    <Award className="w-8 h-8" />
                  ) : (
                    <GraduationCap className="w-8 h-8" />
                  )
                ) : (
                  <ShieldAlert className="w-8 h-8" />
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 font-mono-num">
                  Final Exam Score: {correctCount} / {exam.totalQuestions} (Pass {exam.passRequired})
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                  {passed ? 'Examination Passed!' : 'Did Not Pass'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
                  {passed
                    ? exam.kind === 'license'
                      ? 'Congratulations — your new official license has been issued and added to your profile.'
                      : exam.kind === 'major_milestone'
                      ? 'Outstanding performance! You have cleared this major academic milestone.'
                      : 'Great job! Your annual grades and intelligence improved.'
                    : exam.kind === 'license'
                    ? `You needed at least ${exam.passRequired} correct answers. You can review the material and re-apply anytime.`
                    : exam.kind === 'major_milestone'
                    ? `You needed ${exam.passRequired} correct answers. You can resit this milestone exam from the Schooling screen.`
                    : `You scored below ${exam.passRequired}/${exam.totalQuestions}, which impacted your grades this year.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onComplete(correctCount)}
                className="min-h-[46px] px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
