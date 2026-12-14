import React from 'react';

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function LiveHeader({
  targetRole = 'Full Stack & AI Engineer',
  currentQuestionNumber = 1,
  totalQuestions = 5,
  callDuration = 0,
}) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between bg-white px-5 py-3.5 rounded-[20px] border border-[#0B2E22]/12 shadow-[0_6px_18px_rgba(11,46,34,0.04)] gap-3">
      <div className="flex items-center space-x-2.5">
        <span className="font-serif-headline text-xl font-normal text-[#0B2E22]">
          Live interview
        </span>
        <span className="text-[#0B2E22]/25">·</span>
        <span className="text-xs font-medium text-[#0B2E22]/70">
          {targetRole}
        </span>
      </div>

      <div className="flex items-center space-x-2 px-4 py-1 bg-[#0B2E22] text-white rounded-full text-xs font-medium">
        Question {currentQuestionNumber} of {totalQuestions}
      </div>

      <div className="flex items-center space-x-2.5 text-xs font-medium">
        <span className="flex items-center space-x-1.5 px-3 py-1 bg-[#C6F432]/35 text-[#0B2E22] rounded-full font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#0B2E22] animate-pulse"></span>
          <span>Live</span>
        </span>
        <span className="px-3 py-1 bg-[#FAFAF7] text-[#0B2E22] rounded-full border border-[#0B2E22]/12 font-mono">
          {formatTime(callDuration)}
        </span>
      </div>
    </div>
  );
}
