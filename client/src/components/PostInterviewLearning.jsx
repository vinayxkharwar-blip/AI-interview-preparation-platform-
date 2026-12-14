import React from 'react';
import { BookOpen, ExternalLink, GraduationCap, Sparkles, Target, ArrowUpRight } from 'lucide-react';
import { extractPostInterviewLearningResources } from '../utils/gfgMapper';

export default function PostInterviewLearning({ session, improvementPlan, feedbackList = [] }) {
  const { roleResource, weakTopicResources } = extractPostInterviewLearningResources({
    session,
    improvementPlan,
    feedbackList,
  });

  const hasOddDrillCount =
    Array.isArray(weakTopicResources) &&
    weakTopicResources.length > 1 &&
    weakTopicResources.length % 2 === 1;

  return (
    <div
      id="recommended-learning"
      className="bg-white text-[#0B2E22] p-6 sm:p-8 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-7 animate-fadeIn w-full"
    >
      {/* Section Header */}
      <div className="space-y-1.5 border-b border-[#0B2E22]/10 pb-5">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#C6F432] text-[#0B2E22] text-xs font-semibold mb-1">
          <Sparkles className="w-3.5 h-3.5 text-[#0B2E22]" />
          <span>Next steps</span>
        </div>
        <h2 className="font-serif-headline text-3xl sm:text-4xl font-normal text-[#0B2E22]">
          Continue your preparation
        </h2>
        <p className="text-xs sm:text-sm text-[#0B2E22]/70">
          Curated study guides based on your target role and areas to strengthen.
        </p>
      </div>

      {/* Main Role-Based Learning Card */}
      {roleResource && (
        <div className="bg-[#0B2E22] text-white p-6 sm:p-8 rounded-[20px] space-y-5 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="px-3 py-1 rounded-full bg-[#C6F432] text-[#0B2E22] text-xs font-semibold">
              Target role guide
            </span>
            <span className="text-xs font-medium text-white/75 flex items-center space-x-1.5">
              <GraduationCap className="w-4 h-4 text-[#C6F432]" />
              <span>GeeksforGeeks Resource</span>
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="font-serif-headline text-2xl sm:text-3xl font-normal text-white">
              {roleResource.roleName} preparation hub
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Strengthen core technical knowledge and practice questions for{' '}
              <strong className="text-white">{roleResource.roleName}</strong> via{' '}
              <span className="underline decoration-[#C6F432]">{roleResource.title}</span>.
            </p>
          </div>

          <div className="pt-1">
            <a
              href={roleResource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center space-x-2.5 px-6 py-3 rounded-full font-semibold text-xs sm:text-sm text-[#0B2E22] bg-[#C6F432] hover:brightness-95 transition-all group cursor-pointer w-full sm:w-auto"
            >
              <BookOpen className="w-4 h-4 text-[#0B2E22]" />
              <span>Practice {roleResource.roleName}</span>
              <ArrowUpRight className="w-4 h-4 text-[#0B2E22] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          </div>
        </div>
      )}

      {/* Weak Topics Recommendation Grid */}
      {weakTopicResources && weakTopicResources.length > 0 && (
        <div className="space-y-4 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <div>
              <h3 className="text-sm font-semibold text-[#0B2E22] flex items-center space-x-2">
                <Target className="w-4 h-4 text-[#0B2E22]" />
                <span>Recommended topic drills ({weakTopicResources.length})</span>
              </h3>
              <p className="text-xs text-[#0B2E22]/65 mt-0.5">
                Focused practice links for topics that need more depth.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {weakTopicResources.map((item, idx) => {
              const isFeaturedFullRow = hasOddDrillCount && idx === 0;
              return (
                <div
                  key={idx}
                  className={`p-5 rounded-[20px] border transition-colors flex flex-col justify-between gap-4 ${
                    isFeaturedFullRow
                      ? 'md:col-span-2 bg-[#F7E45A]/20 border-[#0B2E22]/15'
                      : 'bg-[#FAFAF7] border-[#0B2E22]/12 hover:border-[#0B2E22]/25'
                  }`}
                >
                  <div className={`space-y-2.5 ${isFeaturedFullRow ? 'md:flex md:items-center md:justify-between md:space-y-0 md:gap-6' : ''}`}>
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center justify-between md:justify-start gap-2.5">
                        <span
                          className={`px-3 py-0.5 text-xs font-semibold rounded-full ${
                            isFeaturedFullRow
                              ? 'bg-[#0B2E22] text-[#C6F432]'
                              : 'bg-[#F7E45A] text-[#0B2E22]'
                          }`}
                        >
                          Focus area {idx + 1}
                        </span>
                        <span className="text-[11px] font-medium text-[#0B2E22]/60 bg-white px-2.5 py-0.5 rounded-full border border-[#0B2E22]/10">
                          GeeksforGeeks
                        </span>
                      </div>

                      <h4 className="text-lg sm:text-xl font-semibold text-[#0B2E22] tracking-tight">
                        {item.topicName}
                      </h4>

                      {item.reasonSnippet && (
                        <p className="text-xs sm:text-sm text-[#0B2E22]/75 leading-relaxed">
                          <span className="font-semibold text-[#0B2E22]">Observation: </span>
                          {item.reasonSnippet}
                        </p>
                      )}

                      <div className="text-xs text-[#0B2E22]/60">
                        Guide: <span className="text-[#0B2E22] font-medium">{item.title}</span>
                      </div>
                    </div>

                    {isFeaturedFullRow && (
                      <div className="pt-2 md:pt-0 shrink-0">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] py-2.5 px-6 rounded-full font-semibold text-xs sm:text-sm text-white bg-[#0B2E22] hover:bg-black transition-colors inline-flex items-center justify-center space-x-2 group cursor-pointer w-full md:w-auto"
                        >
                          <BookOpen className="w-4 h-4 text-[#C6F432]" />
                          <span>Open drill</span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#C6F432] group-hover:translate-x-0.5 transition-transform" />
                        </a>
                      </div>
                    )}
                  </div>

                  {!isFeaturedFullRow && (
                    <div className="pt-1">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] py-2.5 px-5 rounded-full font-semibold text-xs text-[#0B2E22] bg-white hover:bg-[#0B2E22] hover:text-white border border-[#0B2E22]/15 transition-colors flex items-center justify-center space-x-2 text-center group cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>Open {item.topicName} guide</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
