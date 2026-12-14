import React, { useState } from 'react';
import { Lightbulb, CheckSquare, Target, ChevronDown, ChevronUp } from 'lucide-react';

export default function QuestionCard({ question, currentNumber, totalQuestions }) {
  const [showHints, setShowHints] = useState(false);
  const [showExpectedPoints, setShowExpectedPoints] = useState(false);

  if (!question) return null;

  return (
    <div className="bg-white text-[#0B2E22] p-5 sm:p-8 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-5">
      {/* Header Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 bg-[#C6F432] text-[#0B2E22] rounded-full text-xs font-semibold">
            Question {currentNumber} of {totalQuestions}
          </span>
          <span className="px-3 py-1 bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/12 rounded-full text-xs font-medium flex items-center space-x-1.5">
            <Target className="w-3.5 h-3.5 text-[#0B2E22]" />
            <span>{question.category || 'General'}</span>
          </span>
        </div>
      </div>

      {/* Main Question Text */}
      <div>
        <h3 className="font-serif-headline text-2xl sm:text-3xl font-normal text-[#0B2E22] leading-snug">
          “{question.questionText}”
        </h3>
      </div>

      {/* Expected Key Points Accordion */}
      {question.expectedKeyPoints && question.expectedKeyPoints.length > 0 && (
        <div className="border-t border-[#0B2E22]/10 pt-3.5">
          <button
            type="button"
            onClick={() => setShowExpectedPoints(!showExpectedPoints)}
            aria-label={showExpectedPoints ? 'Hide expected key concepts' : 'View expected key concepts'}
            className="flex items-center justify-between w-full min-h-[40px] text-xs font-semibold text-[#0B2E22] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <CheckSquare className="w-4 h-4 text-[#0B2E22]" />
              <span>Key concepts to cover ({question.expectedKeyPoints.length})</span>
            </div>
            {showExpectedPoints ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showExpectedPoints && (
            <div className="mt-2.5 bg-[#FAFAF7] p-4 rounded-2xl border border-[#0B2E22]/12 animate-fadeIn">
              <div className="flex flex-wrap gap-2">
                {question.expectedKeyPoints.map((point, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-white border border-[#0B2E22]/12 text-[#0B2E22] text-xs font-medium rounded-full"
                  >
                    {point}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hints Accordion */}
      {question.hints && question.hints.length > 0 && (
        <div className="border-t border-[#0B2E22]/10 pt-3.5">
          <button
            type="button"
            onClick={() => setShowHints(!showHints)}
            aria-label={showHints ? 'Hide hints and guidance' : 'Show hints and guidance'}
            className="flex items-center justify-between w-full min-h-[40px] text-xs font-semibold text-[#0B2E22] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <Lightbulb className="w-4 h-4 text-[#0B2E22]" />
              <span>Need a hint or structure tip?</span>
            </div>
            {showHints ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showHints && (
            <div className="mt-2.5 p-4 bg-[#F7E45A]/30 border border-[#0B2E22]/12 rounded-2xl text-[#0B2E22] text-xs font-medium space-y-2 animate-fadeIn">
              {question.hints.map((hint, idx) => (
                <p key={idx}>{hint}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
