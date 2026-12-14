import React from 'react';
import { X, MessageSquare, Bot, User, CheckCircle2 } from 'lucide-react';

export default function LiveTranscriptDrawer({ isOpen, onClose, liveTurns = [] }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      <div
        className="absolute inset-0 bg-[#0B2E22]/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-[#0B2E22]/12 text-[#0B2E22] shadow-2xl flex flex-col">

          {/* Header */}
          <div className="p-5 border-b border-[#0B2E22]/10 flex items-center justify-between bg-[#FAFAF7]">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-[#0B2E22] text-[#C6F432] rounded-full flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif-headline font-normal text-xl text-[#0B2E22]">Live call transcript</h3>
                <p className="text-xs text-[#0B2E22]/60">{liveTurns.length} turns recorded</p>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close transcript drawer"
              className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#0B2E22] hover:bg-[#E8EDE9] transition-colors border border-[#0B2E22]/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Transcript List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-white">
            {liveTurns.length === 0 ? (
              <div className="text-center py-12 text-[#0B2E22]/60 space-y-2">
                <MessageSquare className="w-10 h-10 mx-auto text-[#0B2E22]/30" />
                <p className="text-xs font-semibold text-[#0B2E22]">No transcript turns yet</p>
                <p className="text-xs">Speak into your mic to begin your live interview with Alex.</p>
              </div>
            ) : (
              liveTurns.map((turn, idx) => (
                <div key={idx} className="space-y-3">

                  {turn.questionText && (
                    <div className="text-center my-2">
                      <span className="px-3 py-1 bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/12 text-xs font-medium rounded-full">
                        Question {turn.questionIndex + 1}
                      </span>
                    </div>
                  )}

                  {turn.userTranscript && (
                    <div className="flex items-start space-x-2.5 justify-end">
                      <div className="bg-[#0B2E22] text-white p-4 rounded-2xl rounded-tr-xs max-w-[85%] text-xs space-y-1">
                        <div className="flex items-center justify-between gap-4 text-[#C6F432] text-[11px] font-semibold mb-1">
                          <span>You</span>
                          <span>{turn.timestamp || 'Live'}</span>
                        </div>
                        <p className="leading-relaxed">“{turn.userTranscript}”</p>
                      </div>
                      <div className="w-8 h-8 bg-[#C6F432] text-[#0B2E22] rounded-full flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    </div>
                  )}

                  {turn.interviewerLine && (
                    <div className="flex items-start space-x-2.5">
                      <div className="w-8 h-8 bg-[#0B2E22] text-[#C6F432] rounded-full flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div className="bg-[#FAFAF7] text-[#0B2E22] p-4 rounded-2xl rounded-tl-xs border border-[#0B2E22]/12 max-w-[85%] text-xs space-y-2">
                        <div className="flex items-center justify-between gap-4 text-[#0B2E22]/60 text-[11px] font-semibold">
                          <span>Alex · AI Interviewer</span>
                          <span>{turn.timestamp || 'Live'}</span>
                        </div>
                        <p className="leading-relaxed">“{turn.interviewerLine}”</p>

                        {turn.keyPointsCovered && turn.keyPointsCovered.length > 0 && (
                          <div className="pt-2 border-t border-[#0B2E22]/10 flex flex-wrap gap-1">
                            {turn.keyPointsCovered.map((kp, kpIdx) => (
                              <span
                                key={kpIdx}
                                className="inline-flex items-center space-x-1 px-2.5 py-0.5 bg-[#C6F432]/30 text-[#0B2E22] text-[10px] font-semibold rounded-full"
                              >
                                <CheckCircle2 className="w-3 h-3 text-[#0B2E22]" />
                                <span>{kp}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[#0B2E22]/10 bg-[#FAFAF7] text-center text-xs text-[#0B2E22]/60">
            Transcript is automatically saved to your interview report.
          </div>

        </div>
      </div>
    </div>
  );
}
