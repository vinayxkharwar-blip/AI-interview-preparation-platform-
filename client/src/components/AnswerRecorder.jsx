import React, { useState, useRef, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { useLiveAudioVisualizer } from '../hooks/useLiveAudioVisualizer';
import { isRealAnswer } from '../../../shared/answerValidation';
import { Mic, Square, RefreshCw, Type, Loader2, Sparkles, AlertCircle, CheckCircle2, ArrowRight, AlertTriangle } from 'lucide-react';

const MAX_RECORDING_DURATION = 300; // 5 minutes in seconds
const WARNING_THRESHOLD = 270; // 30 seconds remaining (4:30)

export default function AnswerRecorder({ onAnswerSubmitted, isSubmitting }) {
  const [mode, setMode] = useState('voice'); // 'voice' or 'text'
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [transcribeLoading, setTranscribeLoading] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechSeconds, setSpeechSeconds] = useState(0);
  const [noSpeechProb, setNoSpeechProb] = useState(null);
  const [avgLogprob, setAvgLogprob] = useState(null);
  const [noSpeechHint, setNoSpeechHint] = useState(false);
  const [error, setError] = useState('');
  const [isSupported, setIsSupported] = useState(true);

  const { startMonitoring, stopMonitoring, getSpeechSeconds } = useLiveAudioVisualizer();

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioUrlRef = useRef('');

  // Check MediaRecorder & audio/webm support
  const checkAudioWebmSupport = () => {
    if (typeof window === 'undefined' || !window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    if (typeof MediaRecorder.isTypeSupported === 'function') {
      return MediaRecorder.isTypeSupported('audio/webm');
    }
    return true;
  };

  useEffect(() => {
    const supported = checkAudioWebmSupport();
    setIsSupported(supported);
    if (!supported) {
      setError('Voice recording (audio/webm) is not supported on this browser (e.g. Safari). Switched to text mode.');
      setMode('text');
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = '';
      }
    };
  }, []);

  const handleModeChange = (newMode) => {
    if (newMode === 'voice' && !isSupported) {
      setError('Voice recording (audio/webm) is not supported on this browser (e.g. Safari). Please use text mode.');
      return;
    }
    setMode(newMode);
  };

  const startRecording = async () => {
    if (!isSupported) {
      setError('Audio/webm recording is not supported in this browser. Switched to text input mode.');
      setMode('text');
      return;
    }

    try {
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = '';
      }
      setError('');
      setAudioBlob(null);
      setAudioUrl('');
      setTranscript('');
      setSpeechSeconds(0);
      setNoSpeechProb(null);
      setAvgLogprob(null);
      setNoSpeechHint(false);
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      });
      mediaRecorderRef.current = new MediaRecorder(stream);

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const measuredSpeechSeconds = getSpeechSeconds();
        setSpeechSeconds(measuredSpeechSeconds);
        stopMonitoring();

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        const url = URL.createObjectURL(audioBlob);
        audioUrlRef.current = url;
        setAudioBlob(audioBlob);
        setAudioUrl(url);

        stream.getTracks().forEach((track) => track.stop());
        handleTranscribeAudio(audioBlob, measuredSpeechSeconds);
      };

      startMonitoring(stream, {
        onSpeechStarted: () => setNoSpeechHint(false),
        onNoSpeechHint: () => setNoSpeechHint(true),
      });

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORDING_DURATION) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
            setIsRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return MAX_RECORDING_DURATION;
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      console.error('Microphone access error:', err);
      setError('Microphone permission denied or unsupported browser. Switched to text input mode.');
      setMode('text');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleTranscribeAudio = async (blob, measuredSpeechSeconds = 0) => {
    setTranscribeLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('audio', blob, 'user_answer.webm');

    try {
      const res = await axiosClient.post('/answers/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const text = (res.data.transcript || '').trim();
      const nsp = res.data.noSpeechProb ?? null;
      const logp = res.data.avgLogprob ?? null;
      setNoSpeechProb(nsp);
      setAvgLogprob(logp);
      setTranscript(text);
      setTranscribeLoading(false);

      if (res.data.discarded || (typeof nsp === 'number' && nsp > 0.6) || !isRealAnswer(text, measuredSpeechSeconds)) {
        setError('We did not catch a full answer. Try again or type your answer.');
      }
    } catch (err) {
      console.error('Transcription error:', err);
      setError(err.response?.data?.message || 'Speech-to-text transcription unavailable. You can type or edit your response manually.');
      setTranscribeLoading(false);
    }
  };

  const handleSubmit = (e) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    const answerText = transcript.trim();

    if (!answerText) {
      setError('We did not catch a full answer. Try again or type your answer.');
      return;
    }

    const effectiveSpeechSecs = mode === 'voice' ? speechSeconds : 5;
    if (!isRealAnswer(answerText, effectiveSpeechSecs)) {
      setError('We did not catch a full answer. Try again or type your answer.');
      return;
    }

    try {
      onAnswerSubmitted({
        transcript: answerText,
        answerType: mode,
        audioUrl: mode === 'voice' ? audioUrl : '',
        speechSeconds: mode === 'voice' ? speechSeconds : null,
        noSpeechProb: mode === 'voice' ? noSpeechProb : null,
        avgLogprob: mode === 'voice' ? avgLogprob : null,
      });
    } catch (err) {
      console.error('[AnswerRecorder] Error executing onAnswerSubmitted callback:', err);
      setError(err.message || 'Failed to submit answer.');
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (transcript.trim() && !isSubmitting) {
        handleSubmit(e);
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const remainingSeconds = MAX_RECORDING_DURATION - recordingTime;
  const isNearLimit = isRecording && recordingTime >= WARNING_THRESHOLD;

  return (
    <div className="bg-white text-[#0B2E22] p-6 sm:p-8 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_12px_32px_rgba(11,46,34,0.06)] space-y-6">
      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B2E22]/10 pb-4">
        <span className="font-serif-headline text-xl font-normal text-[#0B2E22]">Your answer</span>
        <div className="flex items-center bg-[#FAFAF7] p-1 rounded-full border border-[#0B2E22]/12">
          <button
            type="button"
            onClick={() => handleModeChange('voice')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer ${
              mode === 'voice' ? 'bg-[#0B2E22] text-white' : 'text-[#0B2E22]/70 hover:text-[#0B2E22]'
            }`}
          >
            <Mic className={`w-3.5 h-3.5 ${mode === 'voice' ? 'text-[#C6F432]' : ''}`} />
            <span>Voice record</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('text')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer ${
              mode === 'text' ? 'bg-[#0B2E22] text-white' : 'text-[#0B2E22]/70 hover:text-[#0B2E22]'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Type instead</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-xs font-medium animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Voice Mode Controls */}
      {mode === 'voice' && (
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center p-8 bg-[#FAFAF7] rounded-[20px] border border-[#0B2E22]/12">
            {isRecording ? (
              <div className="flex flex-col items-center space-y-4 w-full">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-[#C6F432]/30 border-2 border-[#0B2E22] flex items-center justify-center animate-ping absolute inset-0"></div>
                  <div className="w-20 h-20 rounded-full bg-[#0B2E22] flex items-center justify-center text-white relative z-10 shadow-md">
                    <Mic className="w-8 h-8 text-[#C6F432]" />
                  </div>
                </div>
                <div className="text-center">
                  <span className="font-mono text-3xl font-semibold text-[#0B2E22]">{formatTime(recordingTime)}</span>
                  <p className="text-xs text-[#0B2E22]/75 font-medium mt-1">Recording your answer... Speak clearly (max 5:00)</p>
                </div>

                {noSpeechHint && (
                  <div className="p-3 bg-[#F7E45A]/40 border border-[#0B2E22]/15 rounded-xl flex items-center space-x-2 text-xs font-medium text-[#0B2E22]">
                    <AlertTriangle className="w-4 h-4 text-[#0B2E22] shrink-0" />
                    <span>We cannot hear you. Check your mic or type your answer.</span>
                  </div>
                )}

                {isNearLimit && (
                  <div className="p-3 bg-[#F7E45A]/60 border border-[#0B2E22]/15 rounded-xl flex items-center space-x-2 text-xs font-medium text-[#0B2E22]">
                    <AlertTriangle className="w-4 h-4 text-[#0B2E22]" />
                    <span>30 seconds remaining ({remainingSeconds}s left).</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={stopRecording}
                  aria-label="Stop recording audio"
                  className="min-h-[44px] px-6 py-2.5 bg-[#0B2E22] text-white rounded-full font-semibold text-sm flex items-center space-x-2 hover:bg-black transition-colors cursor-pointer"
                >
                  <Square className="w-4 h-4 text-[#C6F432] fill-current" />
                  <span>Stop recording</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-4">
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={transcribeLoading || isSubmitting}
                  aria-label="Start recording audio"
                  className="w-20 h-20 rounded-full bg-[#C6F432] text-[#0B2E22] flex items-center justify-center shadow-sm transition-transform hover:scale-105 group disabled:opacity-50 cursor-pointer"
                >
                  <Mic className="w-8 h-8 text-[#0B2E22] transition-transform" />
                </button>
                <p className="text-xs text-[#0B2E22]/70 font-medium">Tap microphone to record your spoken answer (max 5 mins)</p>
              </div>
            )}

            {audioUrl && !isRecording && (
              <div className="mt-4 w-full max-w-md bg-white p-3 rounded-2xl border border-[#0B2E22]/12 flex items-center space-x-3">
                <audio src={audioUrl} controls className="w-full h-8" />
                <button
                  type="button"
                  onClick={startRecording}
                  className="p-2 text-[#0B2E22]/70 hover:text-[#0B2E22] transition-colors cursor-pointer"
                  title="Re-record"
                  aria-label="Re-record audio"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transcription Status or Text Input Confirmation */}
      {transcribeLoading ? (
        <div className="p-6 bg-[#FAFAF7] rounded-2xl border border-[#0B2E22]/12 flex flex-col items-center justify-center space-y-2 text-[#0B2E22]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B2E22]" />
          <span className="text-sm font-medium">Transcribing your spoken answer...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-[#0B2E22]/80">
              {mode === 'voice' ? 'Transcribed answer (edit if needed)' : 'Your typed response'}
            </label>
            {transcript.trim() && (
              <span className="text-xs text-emerald-700 font-medium flex items-center space-x-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Ready to save</span>
              </span>
            )}
          </div>

          <textarea
            rows={5}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'voice'
                ? 'Your live transcript will appear here...'
                : 'Type your answer here...'
            }
            className="w-full p-4 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-2xl text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white focus:border-[#0B2E22] text-sm leading-relaxed"
          />

          <button
            type="submit"
            disabled={!transcript.trim() || isSubmitting}
            className="w-full min-h-[48px] py-3.5 px-6 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2 cursor-pointer z-20 relative"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-[#0B2E22]" />
                <span>Evaluating your answer...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#0B2E22]" />
                <span>Save & evaluate answer</span>
                <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
