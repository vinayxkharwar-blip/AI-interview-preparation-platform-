import React from 'react';
import { Award, CheckCircle2, XCircle, Lightbulb, Star } from 'lucide-react';
import { toHundredScale } from '../utils/score';

export default function FeedbackCard({ feedback }) {
  if (!feedback) return null;

  const isNoAnswer = feedback.answered === false || feedback.score === 0;
  const normalizedScore = isNoAnswer ? 0 : toHundredScale(feedback.score);
  const subScores = feedback.subScores || null;

  return (
    <div className="bg-white text-[#0B2E22] p-6 sm:p-8 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_12px_32px_rgba(11,46,34,0.06)] space-y-6 animate-fadeIn">
      {/* Top Banner with Score */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-[#FAFAF7] rounded-[20px] border border-[#0B2E22]/10">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 bg-[#0B2E22] text-[#C6F432] rounded-full flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-serif-headline text-2xl font-normal text-[#0B2E22]">Answer feedback</h4>
            <p className="text-xs text-[#0B2E22]/65">Category: {feedback.category || 'General'}</p>
          </div>
        </div>

        {/* Dynamic Score Badge */}
        <div className="flex items-center space-x-3">
          <div className="text-right hidden sm:block">
            <span className="text-[11px] text-[#0B2E22]/60 font-medium">Readiness</span>
            <p className="text-xs font-semibold text-[#0B2E22]">
              {isNoAnswer
                ? 'Not answered'
                : normalizedScore >= 80
                ? 'Strong response'
                : normalizedScore >= 60
                ? 'Solid foundation'
                : 'Needs more detail'}
            </p>
          </div>
          <div className="px-4 py-2 rounded-full bg-[#C6F432] flex items-center space-x-2 text-[#0B2E22]">
            <Star className="w-4 h-4 fill-[#0B2E22]" />
            <span className="font-serif-headline text-2xl sm:text-3xl font-normal">
              {isNoAnswer ? 'Not answered' : normalizedScore}
            </span>
            {!isNoAnswer && <span className="text-xs font-semibold opacity-75">/ 100</span>}
          </div>
        </div>
      </div>

      {/* Sub-scores rubric bars when present */}
      {subScores && typeof subScores.clarity === 'number' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Clarity', subScores.clarity],
            ['Depth', subScores.depth],
            ['Examples (STAR)', subScores.star],
            ['Confidence', subScores.confidence],
          ].map(([label, val]) => {
            const pct = Math.max(0, Math.min(100, val ?? 0));
            return (
              <div key={label} className="p-3.5 bg-[#FAFAF7] rounded-2xl border border-[#0B2E22]/10 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-[#0B2E22]">
                  <span>{label}</span>
                  <span className="font-semibold">{pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E8EDE9] overflow-hidden">
                  <div className="h-full rounded-full bg-[#0B2E22]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Strengths & Improvements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#C6F432]/20 p-5 rounded-[20px] border border-[#0B2E22]/12 space-y-3">
          <div className="flex items-center space-x-2 text-[#0B2E22] text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#0B2E22]" />
            <span>What worked</span>
          </div>
          {feedback.strengths && feedback.strengths.length > 0 ? (
            <ul className="space-y-2">
              {feedback.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start space-x-2 text-xs sm:text-sm text-[#0B2E22] leading-relaxed">
                  <span className="font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#0B2E22]/60 italic">No specific strengths noted.</p>
          )}
        </div>

        <div className="bg-[#FAFAF7] p-5 rounded-[20px] border border-[#0B2E22]/12 space-y-3">
          <div className="flex items-center space-x-2 text-[#0B2E22] text-xs font-semibold">
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>Improve next</span>
          </div>
          {feedback.weaknesses && feedback.weaknesses.length > 0 ? (
            <ul className="space-y-2">
              {feedback.weaknesses.map((item, idx) => (
                <li key={idx} className="flex items-start space-x-2 text-xs sm:text-sm text-[#0B2E22] leading-relaxed">
                  <span className="text-rose-600 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#0B2E22]/60 italic">No major gaps detected.</p>
          )}
        </div>
      </div>

      {/* Actionable Suggestion */}
      {(feedback.suggestion || feedback.actionableFeedback) && (
        <div className="p-5 bg-[#A9B8FF]/25 border border-[#0B2E22]/12 rounded-[20px] flex items-start space-x-3">
          <Lightbulb className="w-5 h-5 text-[#0B2E22] shrink-0 mt-0.5" />
          <div>
            <h5 className="text-xs font-semibold text-[#0B2E22] mb-1">
              Recommended next step
            </h5>
            <p className="text-xs sm:text-sm text-[#0B2E22]/85 leading-relaxed">
              {feedback.suggestion || feedback.actionableFeedback}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
