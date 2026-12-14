import React from 'react';
import { Compass, BookOpen } from 'lucide-react';

export default function ImprovementPlanCard({ plan }) {
  if (!plan) return null;

  return (
    <div className="bg-white text-[#0B2E22] p-6 sm:p-8 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center space-x-3.5 pb-4 border-b border-[#0B2E22]/10">
        <div className="w-11 h-11 bg-[#0B2E22] text-[#C6F432] rounded-full flex items-center justify-center shrink-0">
          <Compass className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-serif-headline text-2xl sm:text-3xl font-normal text-[#0B2E22]">
            Personalized growth plan
          </h3>
          <p className="text-xs text-[#0B2E22]/65">
            Targeted improvements based on your interview answers.
          </p>
        </div>
      </div>

      {/* Overall Summary */}
      {plan.overallSummary && (
        <div className="p-4 bg-[#FAFAF7] rounded-2xl border border-[#0B2E22]/10 text-xs sm:text-sm text-[#0B2E22] leading-relaxed">
          <span className="font-semibold text-[#0B2E22] block mb-1 text-xs">
            Overall assessment
          </span>
          {plan.overallSummary}
        </div>
      )}

      {/* Focus Areas List */}
      {plan.focusAreas && plan.focusAreas.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-xs font-semibold text-[#0B2E22]/70">
            Skills to work on ({plan.focusAreas.length})
          </h4>

          <div className="space-y-3.5">
            {plan.focusAreas.map((item, idx) => (
              <div
                key={idx}
                className="p-5 bg-[#FAFAF7] rounded-[20px] border border-[#0B2E22]/12 space-y-3"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B2E22] text-[#C6F432] text-xs font-semibold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <h5 className="font-serif-headline text-xl font-normal text-[#0B2E22]">{item.topic}</h5>
                </div>

                <div className="space-y-2.5 pl-8">
                  <div>
                    <span className="text-xs font-semibold text-[#0B2E22]/60 block">
                      Observation
                    </span>
                    <p className="text-xs sm:text-sm text-[#0B2E22]/85 leading-relaxed">{item.observation}</p>
                  </div>

                  <div className="pt-1">
                    <span className="text-xs font-semibold text-[#0B2E22] flex items-center space-x-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>What to do next</span>
                    </span>
                    <p className="text-xs sm:text-sm text-[#0B2E22] leading-relaxed bg-white p-3.5 rounded-xl border border-[#0B2E22]/10 mt-1.5">
                      {item.recommendation}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
