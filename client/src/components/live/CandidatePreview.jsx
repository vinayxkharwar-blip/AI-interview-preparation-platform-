import React from 'react';
import { Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { STATES } from '../../constants/liveInterviewStates';

export default function CandidatePreview({
  localVideoRef,
  isCameraOff,
  isMicMuted,
  interviewState,
  micLevel,
  currentQuestionNumber,
  totalQuestions,
  currentQuestionCategory,
  currentQuestionText,
}) {
  return (
    <div className="lg:col-span-5 flex flex-col justify-between space-y-5">

      {/* Candidate Camera Window */}
      <div className="relative aspect-video bg-[#0B2E22] rounded-[20px] border border-[#0B2E22]/15 overflow-hidden shadow-[0_8px_24px_rgba(11,46,34,0.08)] flex items-center justify-center shrink-0">
        {!isCameraOff ? (
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100" />
        ) : (
          <div className="text-center text-white/75 space-y-1.5 p-4">
            <VideoOff className="w-8 h-8 mx-auto text-rose-400" />
            <p className="text-xs font-medium">Camera turned off</p>
          </div>
        )}

        {/* YOU Badge + Mic/Camera Badges */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
          <span className="bg-[#0B2E22]/85 backdrop-blur-xs px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#C6F432]">
            You
          </span>
          <div className="flex items-center space-x-1.5">
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center space-x-1 ${isMicMuted ? 'bg-rose-900/90 text-rose-100' : 'bg-[#0B2E22]/85 text-white'}`}>
              {isMicMuted ? <MicOff className="w-3 h-3 text-rose-300" /> : <Mic className="w-3 h-3 text-[#C6F432]" />}
              <span>{isMicMuted ? 'Muted' : 'Mic on'}</span>
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center space-x-1 ${isCameraOff ? 'bg-rose-900/90 text-rose-100' : 'bg-[#0B2E22]/85 text-white'}`}>
              {isCameraOff ? <VideoOff className="w-3 h-3 text-rose-300" /> : <Video className="w-3 h-3 text-[#C6F432]" />}
              <span>{isCameraOff ? 'Cam off' : 'Cam on'}</span>
            </span>
          </div>
        </div>

        {/* Mic level waveform while listening */}
        {interviewState === STATES.LISTENING && !isMicMuted && (
          <div className="absolute top-2.5 left-2.5 right-2.5 bg-[#0B2E22]/85 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center justify-between animate-fadeIn">
            <div className="flex items-center space-x-1.5 text-[11px] font-semibold text-[#C6F432]">
              <span className="w-2 h-2 rounded-full bg-[#C6F432] animate-ping"></span>
              <span>Listening...</span>
            </div>
            <div className="flex items-center space-x-1 h-4">
              {[0.3, 0.6, 0.9, 1.0, 0.7, 0.5, 0.8, 1.0, 0.6, 0.4].map((mult, idx) => (
                <div
                  key={idx}
                  className={`w-1 rounded-full transition-all duration-75 ${micLevel > 12 ? 'bg-[#C6F432]' : 'bg-white/40'}`}
                  style={{ height: `${Math.max(3, Math.round((micLevel / 100) * 16 * mult))}px` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CLEAN QUESTION CARD */}
      <div className="flex-1 bg-white border border-[#0B2E22]/12 rounded-[20px] p-5 sm:p-6 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0B2E22]/60">
              Question {currentQuestionNumber} of {totalQuestions}
            </span>
            <span className="px-3 py-0.5 rounded-full bg-[#A9B8FF]/40 text-xs font-semibold text-[#0B2E22]">
              {currentQuestionCategory || 'General'}
            </span>
          </div>

          <h4 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22] leading-snug">
            {currentQuestionText || 'Loading question...'}
          </h4>
        </div>

        <div className="pt-3 border-t border-[#0B2E22]/10 flex items-center justify-between text-xs text-[#0B2E22]/60">
          <span>Take your time and explain your reasoning clearly.</span>
        </div>
      </div>

    </div>
  );
}
