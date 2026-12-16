import React from 'react';
import { CheckCircle2, TrendingUp, RotateCcw, AlertCircle, Sparkles, BookOpen, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toHundredScale } from '../utils/score';
import EmptyState from './common/EmptyState';

export default function SessionSummary({ session, overallScore, categoryBreakdown, onStartNew, onPracticeAgain }) {
  const isPractice = session?.mode === 'practice';
  const rawScore = overallScore ?? session?.overallScore;
  const isAllUnanswered = Boolean(session?.allUnanswered);
  const hasScore = !isAllUnanswered && rawScore !== undefined && rawScore !== null && Number(rawScore) > 0;
  const displayScore = hasScore ? toHundredScale(rawScore) : null;
  const breakdown = categoryBreakdown || session?.categoryBreakdown || [];

  const cameraOffRatio =
    session?.cameraOffSeconds > 0 && session?.totalDurationSeconds > 0
      ? session.cameraOffSeconds / session.totalDurationSeconds
      : 0;
  const cameraOffWarning = cameraOffRatio > 0.2;

  if (!session && !hasScore) {
    return (
      <EmptyState
        title="Session summary unavailable"
        description="No performance summary data is available for this practice session."
        icon={AlertCircle}
        actionText="Start new interview"
        onAction={onStartNew}
      />
    );
  }

  return (
    <div className="bg-white text-[#0B2E22] p-6 sm:p-10 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_14px_38px_rgba(11,46,34,0.06)] space-y-7 animate-fadeIn w-full">
      {/* Title */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#C6F432] text-[#0B2E22] text-xs font-semibold mb-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#0B2E22]" />
          <span>{isPractice ? 'Practice session completed' : 'Interview completed'}</span>
        </div>
        <h2 className="font-serif-headline text-3xl sm:text-5xl font-normal text-[#0B2E22] leading-tight">
          {isPractice ? 'Practice performance summary' : 'Interview performance report'}
        </h2>
        <p className="text-xs sm:text-sm text-[#0B2E22]/70">
          Target role: <strong className="text-[#0B2E22]">{session?.targetRole || 'Unspecified'}</strong> · Type: <strong className="text-[#0B2E22] capitalize">{session?.interviewType || 'Unspecified'}</strong>
        </p>
      </div>

      {/* Overall Score Banner */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-8 bg-[#0B2E22] text-white rounded-[20px] relative overflow-hidden">
        <span className="text-xs font-medium text-[#C6F432] mb-1.5 text-center">
          {isPractice ? 'Practice score' : 'Overall readiness score'}
        </span>
        <div className="flex items-baseline space-x-2">
          <span className="font-serif-headline text-5xl sm:text-6xl font-normal text-white">
            {isAllUnanswered ? '—' : hasScore ? displayScore : 'N/A'}
          </span>
          {!isAllUnanswered && <span className="text-xl sm:text-2xl text-white/55">/ 100</span>}
        </div>
        <p className="text-xs font-semibold text-[#0B2E22] mt-3 bg-[#C6F432] px-4 py-1 rounded-full text-center">
          {isAllUnanswered
            ? 'No answers were recorded, so no score was given.'
            : !hasScore
            ? 'Score pending / data unavailable'
            : displayScore >= 80
            ? 'Strong performance — offer ready'
            : 'Solid foundation — keep refining details'}
        </p>
      </div>

      {cameraOffWarning && (
        <div
          role="alert"
          className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-900 text-xs sm:text-sm font-medium"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>
            Warning: Your camera was off for more than 20% of the interview ({Math.round(cameraOffRatio * 100)}%).
          </span>
        </div>
      )}

      {/* Focused Topic Delta OR Category Breakdown Grid */}
      {session?.focusTopic ? (
        <div className="bg-[#F7E45A]/30 p-5 sm:p-6 rounded-[20px] border border-[#0B2E22]/12 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2 text-xs font-semibold text-[#0B2E22]">
              <Sparkles className="w-4 h-4 text-[#0B2E22]" />
              <span>Focused topic retry</span>
            </div>
            <span className="px-3 py-0.5 bg-[#0B2E22] text-white text-xs font-medium rounded-full">
              Skill drill
            </span>
          </div>

          <h3 className="font-serif-headline text-2xl font-normal text-[#0B2E22] leading-snug">
            “{session.focusTopic}”
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-4 bg-white rounded-2xl border border-[#0B2E22]/10 text-center">
              <span className="text-xs text-[#0B2E22]/60 block mb-1">Before</span>
              <span className="font-serif-headline text-2xl text-[#0B2E22]">
                {session.previousScore != null ? `${toHundredScale(session.previousScore)} / 100` : 'N/A'}
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#0B2E22]/10 text-center">
              <span className="text-xs text-[#0B2E22]/60 block mb-1">After</span>
              <span className="font-serif-headline text-2xl text-[#0B2E22]">
                {displayScore != null ? `${displayScore} / 100` : 'N/A'}
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#0B2E22]/10 text-center">
              <span className="text-xs text-[#0B2E22]/60 block mb-1">Change</span>
              {session.previousScore != null && displayScore != null ? (
                <span
                  className={`font-serif-headline text-2xl ${
                    displayScore - toHundredScale(session.previousScore) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {displayScore - toHundredScale(session.previousScore) >= 0
                    ? `+${displayScore - toHundredScale(session.previousScore)} pts`
                    : `${displayScore - toHundredScale(session.previousScore)} pts`}
                </span>
              ) : (
                <span className="font-serif-headline text-2xl text-[#0B2E22]">N/A</span>
              )}
            </div>
          </div>
        </div>
      ) : breakdown.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-[#0B2E22]/70">Category breakdown</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {breakdown.map((cat, idx) => (
              <div key={idx} className="p-4 bg-[#FAFAF7] rounded-2xl border border-[#0B2E22]/12 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0B2E22]">{cat.category}</span>
                <span className="font-serif-headline text-xl text-[#0B2E22]">{toHundredScale(cat.score)} / 100</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Next Action Buttons */}
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 pt-4 border-t border-[#0B2E22]/10">
        <a
          href="#recommended-learning"
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Practice weak areas</span>
        </a>
        <Link
          to="/analytics"
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full font-medium text-white bg-black hover:bg-[#0B2E22] transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm"
        >
          <TrendingUp className="w-4 h-4 text-[#C6F432] shrink-0" />
          <span>View progress</span>
        </Link>
        <Link
          to="/placement-drive"
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full font-medium text-[#0B2E22] bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/15 transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm"
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span>Placement drive</span>
        </Link>
        {isPractice ? (
          <>
            {typeof onPracticeAgain === 'function' && (
              <button
                onClick={onPracticeAgain}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Practice again</span>
              </button>
            )}
            <Link
              to="/placement-drive"
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full font-semibold text-white bg-[#0B2E22] hover:bg-black transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm"
            >
              <Trophy className="w-4 h-4 text-[#C6F432] shrink-0" />
              <span>Back to rounds</span>
            </Link>
          </>
        ) : (
          <button
            onClick={onStartNew}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full font-medium text-[#0B2E22] bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/15 transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Start another session</span>
          </button>
        )}
      </div>
    </div>
  );
}
