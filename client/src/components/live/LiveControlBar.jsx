import React from 'react';
import {
  Mic, MicOff, Video, VideoOff, RotateCcw,
  CheckCircle2, Loader2, Square, Type, MessageSquare, PhoneOff
} from 'lucide-react';
import { STATES } from '../../constants/liveInterviewStates';

export default function LiveControlBar({
  isMicMuted,
  toggleMic,
  isCameraOff,
  toggleCamera,
  handleRepeatQuestion,
  handleManualStopRecording,
  handleSwitchToTextMode,
  setIsDrawerOpen,
  liveTurnsCount = 0,
  handleEndInterview,
  isEndingCall,
  interviewState,
}) {
  const isBusyProcessing = interviewState === STATES.PROCESSING || interviewState === STATES.EVALUATING;

  return (
    <div className="bg-white border border-[#0B2E22]/12 rounded-[20px] p-3.5 sm:p-4 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">

      {/* Primary Center Action */}
      <div className="order-1 lg:order-2 flex items-center justify-center w-full lg:w-auto">
        <button
          type="button"
          onClick={handleManualStopRecording}
          disabled={isBusyProcessing}
          className={`w-full sm:w-auto px-6 py-3 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-2 transition-all cursor-pointer min-h-[44px] ${
            interviewState === STATES.LISTENING
              ? 'bg-[#C6F432] hover:brightness-95 text-[#0B2E22] ring-4 ring-[#C6F432]/35'
              : isBusyProcessing
              ? 'bg-[#0B2E22] text-white opacity-85 cursor-wait'
              : 'bg-[#C6F432] hover:brightness-95 text-[#0B2E22]'
            } disabled:opacity-50`}
        >
          {interviewState === STATES.LISTENING ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#0B2E22] shrink-0" />
              <span>Save & finish answer</span>
            </>
          ) : isBusyProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#C6F432] shrink-0" />
              <span>Reviewing answer...</span>
            </>
          ) : (
            <>
              <Square className="w-3.5 h-3.5 fill-current text-[#0B2E22] shrink-0" />
              <span>Save answer</span>
            </>
          )}
        </button>
      </div>

      {/* Left Controls */}
      <div className="order-2 lg:order-1 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
        <button
          type="button"
          onClick={toggleMic}
          aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={`px-4 py-2 rounded-full border font-medium text-xs flex items-center space-x-1.5 transition-colors min-h-[44px] cursor-pointer ${
            isMicMuted ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-[#0B2E22] border-[#0B2E22] text-white'
          }`}
        >
          {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#C6F432]" />}
          <span>{isMicMuted ? 'Unmute' : 'Mic on'}</span>
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          aria-label={isCameraOff ? 'Turn camera on' : 'Turn camera off'}
          className={`px-4 py-2 rounded-full border font-medium text-xs flex items-center space-x-1.5 transition-colors min-h-[44px] cursor-pointer ${
            isCameraOff ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-[#FAFAF7] border-[#0B2E22]/15 text-[#0B2E22]'
          }`}
        >
          {isCameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
          <span>{isCameraOff ? 'Camera off' : 'Camera on'}</span>
        </button>

        <button
          type="button"
          onClick={handleRepeatQuestion}
          disabled={isBusyProcessing}
          aria-label="Repeat current question"
          className="px-4 py-2 bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/15 rounded-full text-xs font-medium hover:bg-[#F1F4EF] transition-colors flex items-center space-x-1.5 disabled:opacity-50 min-h-[44px] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Repeat</span>
        </button>
      </div>

      {/* Right Controls */}
      <div className="order-3 lg:order-3 flex items-center justify-center sm:justify-end gap-2 flex-wrap">
        <button
          type="button"
          onClick={handleSwitchToTextMode}
          aria-label="Switch to text mode interview"
          className="px-4 py-2 bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/15 rounded-full text-xs font-medium hover:bg-[#F1F4EF] transition-colors flex items-center space-x-1.5 min-h-[44px] cursor-pointer"
        >
          <Type className="w-3.5 h-3.5" />
          <span className="hidden xs:inline sm:hidden md:inline">Type instead</span>
        </button>

        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label={`Open transcript drawer, ${liveTurnsCount} turns recorded`}
          className="px-4 py-2 bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/15 rounded-full text-xs font-medium hover:bg-[#F1F4EF] transition-colors flex items-center space-x-1.5 min-h-[44px] cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5 text-[#0B2E22]" />
          <span>Transcript ({liveTurnsCount})</span>
        </button>

        <button
          type="button"
          onClick={handleEndInterview}
          disabled={isEndingCall}
          aria-label="End live interview session"
          className="px-5 py-2 bg-rose-600 text-white rounded-full text-xs font-semibold hover:bg-rose-700 transition-colors flex items-center space-x-1.5 min-h-[44px] cursor-pointer"
        >
          <PhoneOff className="w-3.5 h-3.5" />
          <span>{isEndingCall ? 'Ending...' : 'End session'}</span>
        </button>
      </div>

    </div>
  );
}
