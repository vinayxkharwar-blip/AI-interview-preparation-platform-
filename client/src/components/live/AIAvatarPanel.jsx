import React from 'react';
import { Loader2, Volume2 } from 'lucide-react';
import { STATES } from '../../constants/liveInterviewStates';

export default function AIAvatarPanel({
  interviewState,
  liveCaption,
  isMicMuted,
}) {
  const isSpeaking = interviewState === STATES.SPEAKING || interviewState === STATES.ASKING || interviewState === STATES.NEXT_QUESTION;
  const isEvaluating = interviewState === STATES.PROCESSING || interviewState === STATES.EVALUATING;
  const isConnecting = interviewState === STATES.IDLE && liveCaption.includes('...');

  return (
    <div className="lg:col-span-7 bg-[#0B2E22] text-white rounded-[24px] border border-white/10 p-5 sm:p-7 flex flex-col justify-between relative overflow-hidden shadow-[0_18px_45px_rgba(11,46,34,0.12)] min-h-[260px] sm:min-h-[360px] lg:min-h-[460px]">

      {/* Header inside AI Panel */}
      <div className="flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="flex items-center space-x-2 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/15 text-xs text-white">
          <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-[#C6F432] animate-ping' : 'bg-[#C6F432]'}`}></span>
          <span className="font-medium text-xs">Alex · AI Interviewer</span>
        </div>

        {/* Dynamic Status Pill */}
        <div className="px-3 py-1 rounded-full text-xs font-semibold flex items-center space-x-1.5 bg-[#C6F432] text-[#0B2E22]">
          {isSpeaking && (
            <>
              <span className="w-2 h-2 rounded-full bg-[#0B2E22] animate-ping"></span>
              <span>Interviewer is speaking</span>
            </>
          )}
          {interviewState === STATES.LISTENING && (
            <>
              <span className="w-2 h-2 rounded-full bg-[#0B2E22] animate-pulse"></span>
              <span>{isMicMuted ? 'Mic muted' : 'Your turn'}</span>
            </>
          )}
          {isEvaluating && (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B2E22]" />
              <span>Evaluating answer</span>
            </>
          )}
          {interviewState === STATES.IDLE && (
            isConnecting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B2E22]" />
                <span>Connecting</span>
              </>
            ) : (
              <span>Ready</span>
            )
          )}
        </div>
      </div>

      {/* AI AVATAR ORB VISUALIZER */}
      <div className="my-auto text-center space-y-4 sm:space-y-5 z-10 py-4 sm:py-6 flex flex-col items-center justify-center">
        <div className="relative inline-block">
          <div className={`w-24 h-24 sm:w-36 sm:h-36 lg:w-44 lg:h-44 rounded-full bg-[#124B38] border-4 ${
            isSpeaking
              ? 'border-[#C6F432] shadow-[0_0_40px_rgba(198,244,50,0.45)] scale-105'
              : (isEvaluating || isConnecting)
              ? 'border-[#C6F432]/80 shadow-[0_0_28px_rgba(198,244,50,0.3)] animate-pulse'
              : 'border-white/25'
          } flex items-center justify-center mx-auto transition-all duration-300`}>
            {isEvaluating || isConnecting ? (
              <Loader2 className="w-10 h-10 sm:w-14 sm:h-14 text-[#C6F432] animate-spin" />
            ) : (
              <Volume2 className={`w-14 h-14 ${isSpeaking ? 'text-[#C6F432] scale-110' : 'text-white/60'} transition-transform duration-300`} />
            )}
          </div>

          {/* Equalizer Bar Mouth */}
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 flex items-center space-x-1.5 bg-[#0B2E22] px-5 py-1.5 rounded-full border border-[#C6F432]/70 shadow-md">
            {[0.4, 0.9, 0.6, 1.0, 0.7, 0.4].map((scale, i) => (
              <div
                key={i}
                className={`w-1.5 bg-[#C6F432] rounded-full transition-all duration-150 ${
                  isSpeaking
                    ? 'motion-safe:animate-bounce'
                    : (isEvaluating || isConnecting)
                    ? 'animate-pulse'
                    : 'h-2'
                }`}
                style={{
                  height: isSpeaking ? `${scale * 22}px` : (isEvaluating || isConnecting) ? `${scale * 12}px` : '6px',
                  animationDelay: `${i * 100}ms`,
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-2xl font-normal font-serif-headline text-white">Alex</h3>
          <p className="text-xs text-white/65 mt-0.5">AI Interviewer</p>
        </div>
      </div>

      {/* Live AI Caption Strip */}
      <div className="z-10 bg-white/[0.06] backdrop-blur-md p-4 rounded-2xl border border-white/12 text-center">
        <div className="flex items-center justify-center space-x-1.5 mb-1">
          {liveCaption.includes('...') && <Loader2 className="w-3 h-3 text-[#C6F432] animate-spin" />}
          <p className="text-[11px] font-semibold text-[#C6F432]">Live transcript</p>
        </div>
        <p className="text-xs sm:text-sm text-white/95 leading-relaxed">“{liveCaption}”</p>
      </div>

    </div>
  );
}
