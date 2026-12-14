import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import PreCallPermissionsModal from '../components/PreCallPermissionsModal';
import LiveTranscriptDrawer from '../components/LiveTranscriptDrawer';
import { useLiveAudioVisualizer } from '../hooks/useLiveAudioVisualizer';
import { useLiveKitRoom } from '../hooks/useLiveKitRoom';
import { useInterviewAudio } from '../hooks/useInterviewAudio';
import { isRealAnswer } from '../../../shared/answerValidation';
import { STATES } from '../constants/liveInterviewStates';
import LiveHeader from '../components/live/LiveHeader';
import AIAvatarPanel from '../components/live/AIAvatarPanel';
import CandidatePreview from '../components/live/CandidatePreview';
import LiveControlBar from '../components/live/LiveControlBar';
import {
  Loader2, Volume2, CheckCircle2, Type,
  AlertCircle, RefreshCw
} from 'lucide-react';

export default function LiveInterviewSession() {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();

  // Master guard: when true, all background speech, TTS in-flight responses, and question generation are immediately aborted
  const isCallEndedRef = useRef(false);
  const isFinishingRef = useRef(false);

  // Audio Playback & TTS Engine
  const {
    speakLine,
    stopAudio,
    prewarmAudio,
    lastSpokenLineRef,
  } = useInterviewAudio({
    sessionId,
    isCallEndedRef,
    onSpeechStart: (text) => {
      setLiveCaption(text);
      setInterviewState(STATES.SPEAKING);
      setThinkingStage('');
    },
  });

  // Audio Visualizer & VAD Speech Detection
  const {
    micLevel,
    startMonitoring,
    stopMonitoring,
    cleanupMonitoring,
    getSpeechSeconds,
    isSpeechActiveRef,
  } = useLiveAudioVisualizer();

  // LiveKit WebRTC Room
  const {
    connectRoom,
    disconnectRoom,
    setMicrophoneEnabled: setLiveKitMicEnabled,
    setCameraEnabled: setLiveKitCameraEnabled,
  } = useLiveKitRoom();

  // Permissions & Setup state
  const [showPermissionsModal, setShowPermissionsModal] = useState(true);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]); // pre-generated list; only [0] is used as opener
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [voiceUnsupported, setVoiceUnsupported] = useState(false);

  // Interview state machine
  const [interviewState, setInterviewState] = useState(STATES.IDLE);
  const [errorDetail, setErrorDetail] = useState('');
  const [retryAction, setRetryAction] = useState(null); // fn to call on retry

  // Current question / progress
  const [currentQuestionText, setCurrentQuestionText] = useState('');
  const [currentQuestionCategory, setCurrentQuestionCategory] = useState('General');
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(5);

  // Call & Media states
  const [isMicMuted, setIsMicMuted] = useState(false);
  const isMicMutedRef = useRef(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isCameraPaused, setIsCameraPaused] = useState(false);
  const isCameraPausedRef = useRef(false);
  const [cameraOffSeconds, setCameraOffSeconds] = useState(0);
  const cameraOffSecondsRef = useRef(0);
  const [noFaceWarning, setNoFaceWarning] = useState(false);
  const [noSpeechHint, setNoSpeechHint] = useState(false);
  const [noAnswerNotice, setNoAnswerNotice] = useState('');
  const [typedFallbackText, setTypedFallbackText] = useState('');
  const [showInlineTextFallback, setShowInlineTextFallback] = useState(false);
  const [isEndingCall, setIsEndingCall] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const callDurationRef = useRef(0);
  const [liveCaption, setLiveCaption] = useState('Initializing interview session...');
  const [liveTranscriptPreview, setLiveTranscriptPreview] = useState('');
  const [thinkingStage, setThinkingStage] = useState('');
  const preRollChunksRef = useRef([]);
  const lastTurnMetaRef = useRef({ speechSeconds: 0, noSpeechProb: null, avgLogprob: null, answerType: 'audio' });

  // Transcript & Drawer states
  const [liveTurns, setLiveTurns] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // References
  const localVideoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const joinStartTimeRef = useRef(0);
  const ttsPrefetchStartTimeRef = useRef(0);
  const activeQuestionLineRef = useRef('');

  // Recording refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const isStoppingRef = useRef(false);
  const recognitionRef = useRef(null);
  const isSubmittingTurnRef = useRef(false);

  // When true, the next recorder.onstop should discard audio instead of processing it
  // (used when we cancel a recording ourselves — repeat question, teardown, etc.)
  const suppressProcessingRef = useRef(false);

  const isInterviewActive = !showPermissionsModal && interviewState !== STATES.COMPLETED;

  // --------------------------------------------------------------------------
  // Browser capability checks
  // --------------------------------------------------------------------------
  const checkVoiceSupport = () => {
    const hasMediaRecorder = typeof window !== 'undefined' && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;
    const hasWebmSupport = hasMediaRecorder && typeof MediaRecorder.isTypeSupported === 'function'
      ? MediaRecorder.isTypeSupported('audio/webm')
      : hasMediaRecorder;
    const hasTTS = 'speechSynthesis' in window;
    return hasMediaRecorder && hasWebmSupport && hasTTS;
  };

  useEffect(() => {
    if (!checkVoiceSupport()) {
      setVoiceUnsupported(true);
    }
  }, []);

  // --------------------------------------------------------------------------
  // 1. Fetch Session Data
  // --------------------------------------------------------------------------
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await axiosClient.get(`/sessions/${sessionId}`);
        const { session: sessDoc, questions: qList } = res.data;

        setSession(sessDoc);
        setQuestions(qList || []);
        setTotalQuestions(Number(sessDoc?.totalQuestions) || (qList?.length || 5));

        if (sessDoc?.status === 'completed') {
          navigate(`/interview/${sessionId}`);
          return;
        }
      } catch (err) {
        console.error('[LiveInterview] Session load error:', err);
        setError('Failed to load session details.');
      } finally {
        setLoading(false);
      }
    };
    fetchSession();
  }, [sessionId, navigate]);

  // --------------------------------------------------------------------------
  // 2. Call Timer & Camera-Off Duration Tracking
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (isInterviewActive) {
      timerIntervalRef.current = setInterval(() => {
        setCallDuration((prev) => {
          const next = prev + 1;
          callDurationRef.current = next;
          return next;
        });
        if (isCameraPausedRef.current || isCameraOff) {
          setCameraOffSeconds((prev) => {
            const next = prev + 1;
            cameraOffSecondsRef.current = next;
            return next;
          });
        }
      }, 1000);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isInterviewActive, isCameraOff]);

  // --------------------------------------------------------------------------
  // Cleanup all audio pipeline resources (recorder, speech recognition, analyser, timers)
  // --------------------------------------------------------------------------
  const cleanupRecordingPipeline = useCallback(() => {
    cleanupMonitoring();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onspeechend = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
  }, [cleanupMonitoring]);

  // --------------------------------------------------------------------------
  // 2b. Camera-Off Warning & Recovery Helpers
  // --------------------------------------------------------------------------
  const CAMERA_OFF_WARNING =
    'Notice: Your camera is turned off. Please turn your camera back on to continue the interview.';

  const pauseForCameraOff = useCallback(() => {
    if (isCallEndedRef.current || isCameraPausedRef.current) return;
    console.warn('[Camera Monitor] Camera turned off — pausing interview and issuing AI warning.');
    isCameraPausedRef.current = true;
    setIsCameraPaused(true);
    setIsCameraOff(true);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      suppressProcessingRef.current = true;
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    cleanupRecordingPipeline();

    setLiveCaption(CAMERA_OFF_WARNING);
    speakLine(CAMERA_OFF_WARNING, () => {
      if (!isCallEndedRef.current && isCameraPausedRef.current) {
        setInterviewState(STATES.IDLE);
        setLiveCaption(CAMERA_OFF_WARNING);
      }
    });
  }, [cleanupRecordingPipeline, speakLine]);

  // Ref for resume callback so effects/controls defined earlier can safely trigger listening
  const resumeFromCameraOffRef = useRef(null);

  const evaluateCameraHealth = useCallback(() => {
    if (!isInterviewActive || isCallEndedRef.current) return;
    const stream = mediaStreamRef.current;
    const videoTrack = stream ? stream.getVideoTracks()[0] : null;
    const liveAndActive = Boolean(
      videoTrack && videoTrack.readyState === 'live' && !videoTrack.muted && videoTrack.enabled
    );

    if (!liveAndActive) {
      pauseForCameraOff();
    } else if (isCameraPausedRef.current) {
      resumeFromCameraOffRef.current?.();
    }
  }, [isInterviewActive, pauseForCameraOff]);

  useEffect(() => {
    if (!isInterviewActive) return;

    const stream = mediaStreamRef.current;
    const videoTrack = stream ? stream.getVideoTracks()[0] : null;
    const handleTrackChange = () => evaluateCameraHealth();

    if (videoTrack) {
      videoTrack.onended = handleTrackChange;
      videoTrack.onmute = handleTrackChange;
      videoTrack.onunmute = handleTrackChange;
    }

    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', handleTrackChange);
    }

    // Periodic health check catches hardware/OS privacy shutters or silent track stops
    const healthPoll = setInterval(handleTrackChange, 1500);

    return () => {
      clearInterval(healthPoll);
      if (videoTrack) {
        videoTrack.onended = null;
        videoTrack.onmute = null;
        videoTrack.onunmute = null;
      }
      if (navigator.mediaDevices?.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', handleTrackChange);
      }
    };
  }, [isInterviewActive, evaluateCameraHealth]);

  // Optional browser-local face presence detection (FaceDetector API when supported; never sends video to OpenAI)
  useEffect(() => {
    if (!isInterviewActive || isCameraPaused || isCameraOff) {
      setNoFaceWarning(false);
      return;
    }
    if (typeof window === 'undefined' || !('FaceDetector' in window)) return;

    let detector;
    try {
      detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
    } catch {
      return;
    }

    let missingSince = null;
    const interval = setInterval(async () => {
      const videoEl = localVideoRef.current;
      if (!videoEl || videoEl.readyState < 2) return;
      try {
        const faces = await detector.detect(videoEl);
        if (faces && faces.length > 0) {
          missingSince = null;
          setNoFaceWarning(false);
        } else {
          if (!missingSince) missingSince = Date.now();
          if (Date.now() - missingSince >= 5000) {
            setNoFaceWarning(true);
          }
        }
      } catch {
        // Ignore transient frame decode issues
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isInterviewActive, isCameraPaused, isCameraOff]);

  const handleReconnectCamera = async () => {
    try {
      const newVideoStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
      });
      const newVideoTrack = newVideoStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getVideoTracks().forEach((oldTrack) => {
          oldTrack.stop();
          mediaStreamRef.current.removeTrack(oldTrack);
        });
        mediaStreamRef.current.addTrack(newVideoTrack);
      } else {
        mediaStreamRef.current = newVideoStream;
      }

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = mediaStreamRef.current;
        localVideoRef.current.play().catch(() => {});
      }

      newVideoTrack.onended = () => evaluateCameraHealth();
      newVideoTrack.onmute = () => evaluateCameraHealth();
      newVideoTrack.onunmute = () => evaluateCameraHealth();

      isCameraPausedRef.current = false;
      setIsCameraPaused(false);
      setIsCameraOff(false);
      setLiveKitCameraEnabled(true);
      stopAudio();
      if (activeQuestionLineRef.current) {
        lastSpokenLineRef.current = activeQuestionLineRef.current;
      }
      setLiveCaption(currentQuestionText || 'Camera restored. You may continue answering.');

      if (!isMicMutedRef.current) {
        startListening();
      } else {
        setInterviewState(STATES.LISTENING);
        setLiveCaption('Microphone is muted. Unmute to continue answering.');
      }
    } catch {
      pauseForCameraOff();
    }
  };

  // --------------------------------------------------------------------------
  // 3. Warn before accidental page refresh / close mid-interview
  // --------------------------------------------------------------------------
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isInterviewActive) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isInterviewActive]);

  // --------------------------------------------------------------------------
  // Enter an error state with an optional retry callback — never leaves the UI
  // permanently stuck on a loading state.
  // --------------------------------------------------------------------------
  const enterErrorState = useCallback((message, onRetry = null) => {
    console.error('[LiveInterview Error]', message);
    cleanupRecordingPipeline();
    setErrorDetail(message);
    setRetryAction(() => onRetry);
    setInterviewState(STATES.ERROR);
  }, [cleanupRecordingPipeline]);

  // ============================================================================
  // STT pipeline: start listening with live silence detection via Web Audio API
  // ============================================================================
  const startListening = useCallback(({ preserveNotice = false } = {}) => {
    if (isCallEndedRef.current || isCameraPausedRef.current) return;
    console.log('[DIAGNOSTIC-STEP 14] onComplete -> startListening() invoked!');
    console.log('[VOICE DEBUG] Listening started');
    console.log('[VOICE DEBUG] Microphone enabled:', !isMicMutedRef.current);
    const stream = mediaStreamRef.current;
    if (!stream) {
      enterErrorState('Microphone stream is unavailable. Please check your microphone and retry.', () => startListening());
      return;
    }
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      enterErrorState('Microphone audio track is unavailable. Please check your microphone and retry.', () => startListening());
      return;
    }
    if (isMicMutedRef.current) {
      console.log('[VOICE DEBUG] startListening skipped because microphone is muted.');
      setInterviewState(STATES.LISTENING);
      setLiveCaption('Microphone is muted. Unmute to continue answering.');
      return;
    }

    try {
      audioChunksRef.current = [];
      preRollChunksRef.current = [];
      isStoppingRef.current = false;
      isSubmittingTurnRef.current = false;
      setNoSpeechHint(false);
      if (!preserveNotice) {
        setNoAnswerNotice('');
      }

      const audioOnlyStream = new MediaStream(audioTracks);

      let recorder = null;
      try {
        recorder = new MediaRecorder(audioOnlyStream, { mimeType: 'audio/webm' });
      } catch (e1) {
        try {
          recorder = new MediaRecorder(audioOnlyStream);
        } catch (e2) {
          console.error('[MediaRecorder Init Error]', e2);
        }
      }
      mediaRecorderRef.current = recorder;

      if (recorder) {
        recorder.ondataavailable = (e) => {
          if (!e.data || e.data.size === 0) return;
          // Capture pre-roll + VAD-confirmed speech segments only (ignore steady background fan/noise)
          if (isSpeechActiveRef.current) {
            if (preRollChunksRef.current.length > 0) {
              audioChunksRef.current.push(...preRollChunksRef.current);
              preRollChunksRef.current = [];
            }
            audioChunksRef.current.push(e.data);
          } else {
            preRollChunksRef.current.push(e.data);
            if (preRollChunksRef.current.length > 2) {
              preRollChunksRef.current.shift();
            }
          }
        };

        recorder.onstop = () => {
          const speechSecs = getSpeechSeconds();
          lastTurnMetaRef.current = { ...lastTurnMetaRef.current, speechSeconds: speechSecs, answerType: 'audio' };
          cleanupRecordingPipeline();
          if (suppressProcessingRef.current) {
            suppressProcessingRef.current = false;
            return;
          }
          processCurrentAnswer(speechSecs);
        };

        try {
          recorder.start(250);
        } catch (startErr) {
          console.error('[Recorder Start Error]', startErr);
        }
      }

      // Initialize browser SpeechRecognition if supported (Chrome, Edge) for live interim feedback
      if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        try {
          const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
          const recognition = new SpeechRecognitionClass();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-US';

          recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
              if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
              } else {
                interimTranscript += event.results[i][0].transcript;
              }
            }
            const currentTranscript = (finalTranscript || interimTranscript).trim();
            if (currentTranscript) {
              setLiveTranscriptPreview(currentTranscript);
            }
          };

          recognition.onerror = (e) => {
            console.warn('[SpeechRecognition Notice]', e.error);
          };

          recognition.start();
          recognitionRef.current = recognition;
        } catch (srErr) {
          console.warn('[SpeechRecognition Init Notice]', srErr.message);
        }
      }

      console.log('[DIAGNOSTIC-STEP 15] Transitioning state: SPEAKING -> LISTENING');
      setInterviewState(STATES.LISTENING);
      setLiveCaption('Listening for your answer... Click "Done" when finished.');
      setLiveTranscriptPreview('');

      // VAD monitoring: NO auto-advance on silence; show hint after 10s of no speech
      startMonitoring(audioOnlyStream, {
        onSpeechStarted: () => {
          setNoSpeechHint(false);
          console.log('[VOICE DEBUG] Speech started');
        },
        onNoSpeechHint: () => {
          setNoSpeechHint(true);
        },
      });
    } catch (err) {
      console.error('[Listening Start Error]', err);
      suppressProcessingRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch (e) { }
      }
      enterErrorState('Could not start the microphone recorder. Please retry or switch to text mode.', () => startListening());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enterErrorState, cleanupRecordingPipeline, startMonitoring, getSpeechSeconds]);

  const processCurrentAnswer = (speechSecsOverride = null) => {
    if (isCallEndedRef.current || suppressProcessingRef.current) {
      console.log('[SUBMIT DEBUG] Call ended or processing suppressed — discarding answer.');
      return;
    }
    if (isSubmittingTurnRef.current) {
      console.log('[SUBMIT DEBUG] Turn submission already in flight — suppressing duplicate process.');
      return;
    }
    const measuredSpeechSeconds =
      speechSecsOverride !== null ? speechSecsOverride : getSpeechSeconds();
    console.log('[SUBMIT DEBUG] Answer processing started');
    if (audioChunksRef.current && audioChunksRef.current.length > 0) {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      console.log('[SUBMIT DEBUG] Answer available: audio blob size', blob.size, 'speechSeconds:', measuredSpeechSeconds);
      handleRecordedAnswer(blob, measuredSpeechSeconds);
    } else if (liveTranscriptPreview && liveTranscriptPreview.trim()) {
      handleRecordedAnswer(null, measuredSpeechSeconds);
    } else {
      handleRecordedAnswer(null, measuredSpeechSeconds);
    }
  };

  const stopListening = () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;
    const measuredSpeechSeconds = getSpeechSeconds();
    stopMonitoring();

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        cleanupRecordingPipeline();
        processCurrentAnswer(measuredSpeechSeconds);
      }
    } else {
      cleanupRecordingPipeline();
      processCurrentAnswer(measuredSpeechSeconds);
    }
  };

  const handleRecordedAnswer = async (blob, speechSeconds = 0) => {
    if (isCallEndedRef.current || isSubmittingTurnRef.current) return;
    isSubmittingTurnRef.current = true;

    setInterviewState(STATES.TRANSCRIBING);
    setThinkingStage('Transcribing your voice with OpenAI...');
    setLiveCaption('Transcribing your answer...');

    let transcript = (liveTranscriptPreview || '').trim();
    let noSpeechProb = null;
    let avgLogprob = null;
    let discarded = false;

    if (blob && blob.size >= 150) {
      const formData = new FormData();
      formData.append('audio', blob, 'answer.webm');

      try {
        const res = await axiosClient.post('/answers/transcribe', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 30000,
        });
        if (isCallEndedRef.current) {
          isSubmittingTurnRef.current = false;
          return;
        }
        noSpeechProb = res.data?.noSpeechProb ?? null;
        avgLogprob = res.data?.avgLogprob ?? null;
        discarded = Boolean(res.data?.discarded);
        if (res.data?.transcript && res.data.transcript.trim()) {
          transcript = res.data.transcript.trim();
        } else if (discarded) {
          transcript = '';
        }
      } catch (err) {
        if (isCallEndedRef.current) {
          isSubmittingTurnRef.current = false;
          return;
        }
        console.error('[Transcription Error]', err);
      }
    }

    lastTurnMetaRef.current = {
      speechSeconds,
      noSpeechProb,
      avgLogprob,
      answerType: 'audio',
    };
    setLiveTranscriptPreview(transcript);

    // Client-side gate before calling evaluation model
    if (discarded || (typeof noSpeechProb === 'number' && noSpeechProb > 0.6) || !isRealAnswer(transcript, speechSeconds)) {
      isSubmittingTurnRef.current = false;
      setNoAnswerNotice('We did not catch a full answer. Try again or type your answer.');
      setLiveCaption('We did not catch a full answer. Try again or type your answer.');
      setInterviewState(STATES.LISTENING);
      if (!isMicMutedRef.current && !isCameraPausedRef.current) {
        startListening({ preserveNotice: true });
      }
      return;
    }

    setInterviewState(STATES.SUBMITTING_ANSWER);
    await submitTurn(transcript, lastTurnMetaRef.current);
  };

  const submitTurn = async (transcriptText, turnMeta = {}) => {
    if (isCallEndedRef.current) {
      isSubmittingTurnRef.current = false;
      return;
    }
    setInterviewState(STATES.EVALUATING);
    setThinkingStage('Alex is evaluating your answer & formulating the next question...');
    setLiveCaption('Alex is evaluating your answer...');

    try {
      const res = await axiosClient.post(`/sessions/${sessionId}/live/turn`, {
        userTranscript: transcriptText,
        currentQuestionIndex: currentQuestionNumber - 1,
        currentQuestionText,
        conversationHistory: liveTurns.slice(-6),
        speechSeconds: turnMeta.speechSeconds ?? null,
        noSpeechProb: turnMeta.noSpeechProb ?? null,
        avgLogprob: turnMeta.avgLogprob ?? null,
        inputMode: turnMeta.answerType === 'text' ? 'text' : 'audio',
      }, { timeout: 30000 });

      if (isCallEndedRef.current) {
        isSubmittingTurnRef.current = false;
        return;
      }

      if (res.data?.status === 'no_answer' || res.data?.answered === false) {
        isSubmittingTurnRef.current = false;
        setNoAnswerNotice('We did not catch a full answer. Try again or type your answer.');
        setLiveCaption('We did not catch a full answer. Try again or type your answer.');
        setInterviewState(STATES.LISTENING);
        if (!isMicMutedRef.current && !isCameraPausedRef.current) {
          startListening({ preserveNotice: true });
        }
        return;
      }

      const {
        interviewerLine, questionText, nextQuestionText, decision, turnScore,
        keyPointsCovered, category, totalQuestions: serverTotal,
      } = res.data;

      if (serverTotal) setTotalQuestions(serverTotal);

      const newTurn = {
        questionIndex: currentQuestionNumber - 1,
        questionText: questionText || currentQuestionText,
        userTranscript: transcriptText,
        interviewerLine,
        keyPointsCovered: keyPointsCovered || [],
        turnScore: turnScore || 6,
        status: 'answered',
        answered: true,
        speechSeconds: turnMeta.speechSeconds ?? null,
        noSpeechProb: turnMeta.noSpeechProb ?? null,
        avgLogprob: turnMeta.avgLogprob ?? null,
        answerType: turnMeta.answerType || 'audio',
        category: category || currentQuestionCategory,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setLiveTurns((prev) => [...prev, newTurn]);
      setNoAnswerNotice('');
      setShowInlineTextFallback(false);
      setTypedFallbackText('');

      if (decision === 'complete') {
        isSubmittingTurnRef.current = false;
        setInterviewState(STATES.GENERATING_NEXT_QUESTION);
        speakLine(interviewerLine, () => {
          if (!isCallEndedRef.current) finishInterview([...liveTurns, newTurn]);
        });
        return;
      }

      if (decision === 'next_question') {
        setCurrentQuestionNumber((prev) => Math.min(prev + 1, totalQuestions));
      }
      if (nextQuestionText) {
        setCurrentQuestionText(nextQuestionText);
        setCurrentQuestionCategory(category || currentQuestionCategory);
      }

      if (isCallEndedRef.current) {
        isSubmittingTurnRef.current = false;
        return;
      }
      setInterviewState(STATES.GENERATING_NEXT_QUESTION);
      isSubmittingTurnRef.current = false;
      activeQuestionLineRef.current = interviewerLine;

      speakLine(interviewerLine, () => {
        if (isCallEndedRef.current || isCameraPausedRef.current) return;
        if (!isMicMutedRef.current) {
          startListening();
        } else {
          setInterviewState(STATES.LISTENING);
          setLiveCaption('Microphone is muted. Unmute to continue answering.');
        }
      });
    } catch (err) {
      isSubmittingTurnRef.current = false;
      if (isCallEndedRef.current) return;
      console.error('[Submit Turn Error]', err);
      const fallbackLine = "Thank you for that answer. Let's move on to the next question.";
      speakLine(fallbackLine, () => {
        if (!isCallEndedRef.current && !isMicMutedRef.current && !isCameraPausedRef.current) startListening();
      });
    }
  };


  const handleManualStopRecording = () => {
    console.log('[SUBMIT DEBUG] Button clicked');
    console.log('[SUBMIT DEBUG] isListening:', interviewState === STATES.LISTENING);
    console.log('[SUBMIT DEBUG] isProcessing:', interviewState === STATES.PROCESSING || interviewState === STATES.EVALUATING);
    console.log('[SUBMIT DEBUG] isMicMuted:', isMicMutedRef.current);

    if (isCameraPausedRef.current) {
      setLiveCaption(CAMERA_OFF_WARNING);
      speakLine(CAMERA_OFF_WARNING, () => {
        if (!isCallEndedRef.current && isCameraPausedRef.current) {
          setInterviewState(STATES.IDLE);
          setLiveCaption(CAMERA_OFF_WARNING);
        }
      });
      return;
    }

    if (interviewState === STATES.PROCESSING || interviewState === STATES.EVALUATING) {
      console.log('[SUBMIT DEBUG] Already processing/evaluating turn');
      return;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      console.log('[SUBMIT DEBUG] Stopping active MediaRecorder to finalize audio turn');
      stopListening();
    } else {
      console.log('[SUBMIT DEBUG] MediaRecorder not actively recording, processing current answer directly');
      processCurrentAnswer();
    }
  };

  // --------------------------------------------------------------------------
  // 4. Handle Permissions Granted & kick off the interview loop
  // --------------------------------------------------------------------------
  const handlePermissionsGranted = async ({ stream, hasCamera, hasMic }) => {
    isCallEndedRef.current = false;
    isFinishingRef.current = false;
    setShowPermissionsModal(false);
    mediaStreamRef.current = stream;

    if (!hasCamera || !stream || stream.getVideoTracks().length === 0) {
      setIsCameraOff(true);
    }

    if (voiceUnsupported) {
      enterErrorState('Voice recording or speech synthesis is not supported in this browser (e.g. Safari). Please switch to text mode.', null);
      return;
    }

    const hasWorkingAudioTrack = !!stream && stream.getAudioTracks().length > 0;
    if (!hasWorkingAudioTrack) {
      enterErrorState(
        'Microphone access is required for the voice interview. Please allow microphone permissions and retry, or switch to text mode.',
        () => setShowPermissionsModal(true)
      );
      return;
    }

    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = true;
      console.log('[Mic Diagnostic] Microphone permission granted. Audio track active:', audioTrack.enabled);
    }
    setIsMicMuted(false);
    isMicMutedRef.current = false;

    // Prime browser SpeechSynthesis and HTMLAudioElement on user click gesture so autoplay policy is unlocked
    prewarmAudio();

    if (localVideoRef.current && stream) {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.play().catch((e) => console.warn('[Video Play Notice]', e.message));
    }

    // 1. Determine opening question: prefer pre-generated personalized Q1, fallback gracefully.
    const firstQ = questions[0];
    const openingQuestionText = firstQ?.questionText || `Tell me a bit about your background and experience relevant to the ${session?.targetRole || 'role'}.`;
    const openingCategory = firstQ?.category || 'General';

    setCurrentQuestionText(openingQuestionText);
    setCurrentQuestionCategory(openingCategory);
    setCurrentQuestionNumber(1);

    const greeting = `Hello! I'm Alex, your AI interviewer today. Let's begin: ${openingQuestionText}`;
    activeQuestionLineRef.current = greeting;

    if (!hasCamera || !stream || stream.getVideoTracks().length === 0) {
      pauseForCameraOff();
      return;
    }

    // Milestone 0: Record join start
    joinStartTimeRef.current = performance.now();
    console.log('[LiveTiming] Join call initiated at 0ms');

    // Milestone 1 (PARALLEL PRE-FETCH): Synthesize opening speech concurrently with LiveKit room connect!
    ttsPrefetchStartTimeRef.current = performance.now();
    console.log(`[LiveTiming] Pre-fetching opening OpenAI TTS concurrently with LiveKit setup at +${(performance.now() - joinStartTimeRef.current).toFixed(0)}ms`);
    const prefetchTtsPromise = axiosClient.post(`/sessions/${sessionId}/live/tts`, { text: greeting, voice: 'alloy' }, { timeout: 35000 })
      .then((res) => {
        const elapsed = (performance.now() - ttsPrefetchStartTimeRef.current).toFixed(0);
        console.log(`[LiveTiming] Opening OpenAI TTS pre-fetch completed in ${elapsed}ms (server duration: ${res.data?.serverDurationMs || 'n/a'}ms)`);
        return res;
      })
      .catch((err) => {
        console.warn('[LiveTiming] Opening OpenAI TTS pre-fetch warning:', err.message);
        return null;
      });

    // Milestone 2: LiveKit room token & media server connection
    await connectRoom(sessionId, stream, (status) => setLiveCaption(status));

    setLiveCaption('Waking up Alex & initializing voice...');
    console.log(`[DIAGNOSTIC-STEP 1] [LiveTiming] LiveKit setup complete. Handing over to Alex at +${(performance.now() - joinStartTimeRef.current).toFixed(0)}ms total`);

    setInterviewState(STATES.ASKING);
    console.log('[DIAGNOSTIC-STEP 2] Immediately after handover: calling speakLine(greeting)...');
    speakLine(greeting, () => {
      console.log('[DIAGNOSTIC-STEP 13] speakLine onComplete callback fired!');
      if (isCallEndedRef.current || isCameraPausedRef.current) return;
      if (!isMicMutedRef.current) {
        console.log('[DIAGNOSTIC-STEP 13b] Calling startListening() now...');
        startListening();
      } else {
        console.log('[DIAGNOSTIC-STEP 13b] Mic muted, transitioning to LISTENING directly');
        setInterviewState(STATES.LISTENING);
      }
    }, prefetchTtsPromise);
  };

  // Video self-view attachment (stable, non-flickering)
  useEffect(() => {
    if (!showPermissionsModal && !isCameraOff && localVideoRef.current && mediaStreamRef.current) {
      if (localVideoRef.current.srcObject !== mediaStreamRef.current) {
        localVideoRef.current.srcObject = mediaStreamRef.current;
        localVideoRef.current.play().catch((err) => console.warn('[Video Play Notice]', err.message));
      }
    }
  }, [showPermissionsModal, isCameraOff]);

  // Full teardown on unmount
  useEffect(() => {
    isCallEndedRef.current = false;
    isFinishingRef.current = false;
    return () => {
      isCallEndedRef.current = true;
      teardownMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // --------------------------------------------------------------------------
  // Controls
  // --------------------------------------------------------------------------
  const toggleMic = () => {
    const nextMuted = !isMicMuted;
    console.log(`[Mic Diagnostic] Mute button clicked. Changing isMicMuted to: ${nextMuted}`);
    setIsMicMuted(nextMuted);
    isMicMutedRef.current = nextMuted;

    if (mediaStreamRef.current) {
      const audioTrack = mediaStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !nextMuted;
        console.log(`[Mic Diagnostic] MediaStream audioTrack.enabled: ${audioTrack.enabled}`);
      }
    }

    setLiveKitMicEnabled(!nextMuted);

    if (nextMuted) {
      if (interviewState === STATES.LISTENING) {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          suppressProcessingRef.current = true;
          try { mediaRecorderRef.current.stop(); } catch (e) {}
        }
        cleanupRecordingPipeline();
        setLiveCaption('Microphone is muted. Unmute to continue answering.');
      }
    } else {
      if (interviewState === STATES.LISTENING) {
        setLiveCaption('Listening for your answer...');
        startListening();
      }
    }
  };

  const resumeFromCameraOff = useCallback(() => {
    if (isCallEndedRef.current || !isCameraPausedRef.current) return;
    console.log('[Camera Monitor] Camera restored — resuming interview.');
    isCameraPausedRef.current = false;
    setIsCameraPaused(false);
    setIsCameraOff(false);
    stopAudio();

    if (activeQuestionLineRef.current) {
      lastSpokenLineRef.current = activeQuestionLineRef.current;
    }
    setLiveCaption(currentQuestionText || 'Camera restored. You may continue answering.');

    if (!isMicMutedRef.current) {
      startListening();
    } else {
      setInterviewState(STATES.LISTENING);
      setLiveCaption('Microphone is muted. Unmute to continue answering.');
    }
  }, [stopAudio, lastSpokenLineRef, currentQuestionText, startListening]);

  resumeFromCameraOffRef.current = resumeFromCameraOff;

  const toggleCamera = () => {
    const stream = mediaStreamRef.current;
    const videoTrack = stream ? stream.getVideoTracks()[0] : null;
    const currentlyOn = Boolean(
      videoTrack && videoTrack.readyState === 'live' && videoTrack.enabled && !videoTrack.muted
    );

    if (currentlyOn) {
      videoTrack.enabled = false;
      setLiveKitCameraEnabled(false);
      pauseForCameraOff();
    } else if (videoTrack && videoTrack.readyState === 'live' && !videoTrack.muted) {
      videoTrack.enabled = true;
      setLiveKitCameraEnabled(true);
      resumeFromCameraOff();
    } else {
      handleReconnectCamera();
    }
  };

  const handleRepeatQuestion = () => {
    if (isCameraPausedRef.current) {
      speakLine(CAMERA_OFF_WARNING, () => {
        if (!isCallEndedRef.current && isCameraPausedRef.current) {
          setInterviewState(STATES.IDLE);
          setLiveCaption(CAMERA_OFF_WARNING);
        }
      });
      return;
    }
    stopAudio();
    if (interviewState === STATES.LISTENING && mediaRecorderRef.current?.state === 'recording') {
      suppressProcessingRef.current = true;
      stopListening();
    }
    speakLine(activeQuestionLineRef.current || lastSpokenLineRef.current || currentQuestionText, () => {
      if (!isMicMutedRef.current && !isCameraPausedRef.current) startListening();
    });
  };

  const handleSwitchToTextMode = () => {
    isCallEndedRef.current = true;
    teardownMedia();
    navigate(`/interview/${sessionId}`);
  };

  const teardownMedia = () => {
    isCallEndedRef.current = true;
    suppressProcessingRef.current = true;
    console.log('[DIAGNOSTIC-END][teardownMedia] Halting audio, media streams, and LiveKit...');

    // 1 & 2: Pause and destroy audio element and cancel browser speech synthesis
    stopAudio();
    console.log('[DIAGNOSTIC-END][teardownMedia] Active audio and speech synthesis cancelled');

    // 3. Stop MediaRecorder and discard
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.stop();
        console.log('[DIAGNOSTIC-END][teardownMedia] MediaRecorder stopped');
      } catch (e) { }
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];

    // 4. Cleanup audio context, analyser, animation frames, timeouts
    cleanupRecordingPipeline();
    console.log('[DIAGNOSTIC-END][teardownMedia] Recording pipeline & AudioContext cleaned up');

    // 5. Disconnect LiveKit room
    disconnectRoom();
    console.log('[DIAGNOSTIC-END][teardownMedia] LiveKit room disconnected');

    // 6. Stop all hardware tracks (camera and mic)
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        console.log('[DIAGNOSTIC-END][teardownMedia] Hardware camera/mic tracks stopped');
      } catch (e) {}
      mediaStreamRef.current = null;
    }
  };

  const finishInterview = async (turnsOverride = null) => {
    console.log(`[DIAGNOSTIC-END][finishInterview] Handler entered. isFinishingRef: ${isFinishingRef.current}, isEndingCall: ${isEndingCall}, state: "${interviewState}"`);
    if (isFinishingRef.current) {
      console.log('[DIAGNOSTIC-END][finishInterview] Already finishing call, skipping redundant invocation.');
      return;
    }
    isFinishingRef.current = true;
    isCallEndedRef.current = true;
    setIsEndingCall(true);

    const startTime = Date.now();
    teardownMedia();

    const turnsToSave = Array.isArray(turnsOverride) ? turnsOverride : liveTurns;
    try {
      await axiosClient.post(
        `/sessions/${sessionId}/live/complete`,
        {
          liveTurns: turnsToSave,
          cameraOffSeconds: cameraOffSecondsRef.current,
          totalDurationSeconds: callDurationRef.current,
        },
        { timeout: 15000 }
      );
    } catch (err) {
      console.error('[DIAGNOSTIC-END][finishInterview] /live/complete notice/error:', err.message);
    } finally {
      teardownMedia();
      setInterviewState(STATES.COMPLETED);
      navigate(`/interview/${sessionId}`);
    }
  };

  const handleEndInterview = () => {
    console.log(`[DIAGNOSTIC-END][handleEndInterview] End button clicked! Current state: "${interviewState}", isCallEndedRef: ${isCallEndedRef.current}, isEndingCall: ${isEndingCall}`);
    finishInterview();
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-[#0B2E22] font-medium">
        <Loader2 className="w-10 h-10 animate-spin text-[#0B2E22] mb-3" />
        <p className="text-sm font-bold">Initializing Live Voice Interview Environment...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
        <AlertCircle className="w-10 h-10 text-rose-600 mb-3" />
        <p className="text-sm font-semibold text-[#0B2E22]">{error}</p>
        <button
          onClick={() => navigate(`/interview/${sessionId}`)}
          className="mt-4 min-h-[44px] px-5 py-2.5 bg-[#0B2E22] text-white rounded-full text-xs font-semibold cursor-pointer"
        >
          Back to text interview
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#0B2E22] p-4 sm:p-6 lg:p-8 flex flex-col justify-between font-sans relative">

      {/* Pre-Call Permissions Screen */}
      {showPermissionsModal && (
        <PreCallPermissionsModal
          targetRole={session?.targetRole}
          onPermissionsGranted={handlePermissionsGranted}
          onCancel={() => navigate(`/interview/${sessionId}`)}
        />
      )}

      {/* Voice unsupported notice, shown after permissions if this browser can't do voice */}
      {!showPermissionsModal && voiceUnsupported && interviewState !== STATES.ERROR && (
        <div className="max-w-xl mx-auto w-full p-6 bg-rose-50 border border-rose-200 rounded-[24px] text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-sm font-medium text-rose-800">
            Voice recording or speech synthesis isn't supported in this browser.
          </p>
          <button
            onClick={handleSwitchToTextMode}
            className="min-h-[44px] px-5 py-2.5 bg-[#0B2E22] text-white rounded-full text-xs font-semibold inline-flex items-center space-x-2 cursor-pointer"
          >
            <Type className="w-4 h-4" />
            <span>Switch to text mode</span>
          </button>
        </div>
      )}

      {/* Main Call Container */}
      {!showPermissionsModal && !voiceUnsupported && (
        <div className="max-w-7xl mx-auto w-full space-y-5 flex-1 flex flex-col justify-between">

          {/* 1. TOP HEADER */}
          <LiveHeader
            targetRole={session?.targetRole}
            currentQuestionNumber={currentQuestionNumber}
            totalQuestions={totalQuestions}
            callDuration={callDuration}
          />

          {/* Error banner with retry */}
          {interviewState === STATES.ERROR && (
            <div className="p-5 bg-rose-50 border border-rose-200 rounded-[20px] space-y-3 text-rose-800">
              <div className="flex items-center space-x-2 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorDetail}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {retryAction && (
                  <button
                    onClick={() => { setInterviewState(STATES.ASKING); retryAction(); }}
                    className="min-h-[40px] px-4 py-2 bg-[#C6F432] text-[#0B2E22] rounded-full text-xs font-semibold flex items-center space-x-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  onClick={handleSwitchToTextMode}
                  className="min-h-[40px] px-4 py-2 bg-white text-[#0B2E22] rounded-full text-xs font-medium flex items-center space-x-2 border border-[#0B2E22]/15 cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Switch to text mode</span>
                </button>
              </div>
            </div>
          )}

          {/* Camera Paused Warning Banner */}
          {isCameraPaused && (
            <div
              role="alert"
              className="p-4 bg-rose-50 border border-rose-300 rounded-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900 animate-fadeIn"
            >
              <div className="flex items-center space-x-2.5 text-xs sm:text-sm font-medium">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>
                  <strong className="font-semibold">Camera warning:</strong> Your camera is off. Turn your camera back on to continue the interview.
                </span>
              </div>
              <button
                type="button"
                onClick={toggleCamera}
                className="min-h-[42px] px-5 py-2 bg-[#0B2E22] hover:bg-black text-white rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors"
              >
                Turn camera on
              </button>
            </div>
          )}

          {/* Optional Gentle Face Presence Warning (5s missing) */}
          {noFaceWarning && !isCameraPaused && (
            <div className="p-3.5 bg-[#F7E45A]/35 border border-[#0B2E22]/15 rounded-2xl flex items-center space-x-2 text-xs font-medium text-[#0B2E22]">
              <AlertCircle className="w-4 h-4 text-[#0B2E22] shrink-0" />
              <span>We cannot see your face in frame. Please stay centered on camera.</span>
            </div>
          )}

          {/* 10-second No-Speech Hint or Rejection Notice */}
          {(noSpeechHint || noAnswerNotice) && !isCameraPaused && (
            <div className="p-4 bg-[#F7E45A]/35 border border-[#0B2E22]/15 rounded-[20px] space-y-2.5 text-xs font-medium text-[#0B2E22]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-[#0B2E22] shrink-0" />
                  <span>
                    {noAnswerNotice || 'We cannot hear you. Check your mic or type your answer.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInlineTextFallback((v) => !v)}
                  className="px-3.5 py-1.5 bg-white border border-[#0B2E22]/15 rounded-full text-xs font-semibold cursor-pointer"
                >
                  {showInlineTextFallback ? 'Hide text box' : 'Type answer'}
                </button>
              </div>
              {showInlineTextFallback && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={typedFallbackText}
                    onChange={(e) => setTypedFallbackText(e.target.value)}
                    placeholder="Type at least 8 words explaining your answer..."
                    className="flex-1 min-h-[42px] px-3.5 py-2 bg-white border border-[#0B2E22]/15 rounded-xl text-xs font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = typedFallbackText.trim();
                      if (!isRealAnswer(clean, 5)) {
                        setNoAnswerNotice('We did not catch a full answer. Try again or type your answer.');
                        return;
                      }
                      suppressProcessingRef.current = true;
                      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
                        try { mediaRecorderRef.current.stop(); } catch {}
                      }
                      cleanupRecordingPipeline();
                      submitTurn(clean, { speechSeconds: 5, noSpeechProb: 0, answerType: 'text' });
                    }}
                    className="min-h-[42px] px-5 py-2 bg-[#0B2E22] text-white rounded-full text-xs font-semibold cursor-pointer"
                  >
                    Save answer
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. MAIN LAYOUT (TWO COLUMNS) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-stretch">
            <AIAvatarPanel
              interviewState={interviewState}
              liveCaption={liveCaption}
              isMicMuted={isMicMuted}
            />

            <CandidatePreview
              localVideoRef={localVideoRef}
              isCameraOff={isCameraOff}
              isMicMuted={isMicMuted}
              interviewState={interviewState}
              micLevel={micLevel}
              currentQuestionNumber={currentQuestionNumber}
              totalQuestions={totalQuestions}
              currentQuestionCategory={currentQuestionCategory}
              currentQuestionText={currentQuestionText}
            />
          </div>

          {/* Live Transcript Preview Bar */}
          {liveTranscriptPreview && (interviewState === STATES.PROCESSING || interviewState === STATES.EVALUATING) && (
            <div className="p-3.5 bg-white border border-[#0B2E22]/12 rounded-2xl flex items-center space-x-2 text-xs font-medium text-[#0B2E22] animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>You said: <strong className="font-normal italic">“{liveTranscriptPreview}”</strong></span>
            </div>
          )}

          {/* 7. SINGLE CLEAR STATUS BAR */}
          <div className="bg-[#0B2E22] text-white px-5 py-3.5 rounded-full flex items-center justify-center text-center shadow-sm">
            {(interviewState === STATES.SPEAKING || interviewState === STATES.ASKING || interviewState === STATES.NEXT_QUESTION) && (
              <span className="text-xs sm:text-sm font-medium text-[#C6F432] flex items-center space-x-2">
                <Volume2 className="w-4 h-4 text-[#C6F432] animate-pulse shrink-0" />
                <span>Interviewer is speaking...</span>
              </span>
            )}
            {interviewState === STATES.LISTENING && (
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-medium">
                {isMicMuted ? (
                  <span className="text-rose-300">Microphone is muted — unmute below to speak</span>
                ) : (
                  <>
                    <div className="flex items-center space-x-2 text-[#C6F432]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C6F432] animate-ping shrink-0"></span>
                      <span>Your turn — speak clearly</span>
                    </div>
                    <div className="flex items-center space-x-1 h-3.5 px-2.5 py-0.5 bg-white/10 rounded-full">
                      {[0.3, 0.7, 1.0, 0.6, 0.4].map((mult, i) => (
                        <div
                          key={i}
                          className="w-1 bg-[#C6F432] rounded-full transition-all duration-75"
                          style={{ height: `${Math.max(3, Math.round((micLevel / 100) * 14 * mult))}px` }}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-white/70 hidden sm:inline">
                      Click <strong className="text-white">Save & finish answer</strong> when done
                    </span>
                  </>
                )}
              </div>
            )}
            {(interviewState === STATES.PROCESSING || interviewState === STATES.EVALUATING) && (
              <div className="flex items-center space-x-2.5 text-xs sm:text-sm font-medium text-[#C6F432]">
                <Loader2 className="w-4 h-4 animate-spin text-[#C6F432] shrink-0" />
                <span>{thinkingStage || 'Reviewing your answer and preparing next question...'}</span>
              </div>
            )}
            {interviewState === STATES.IDLE && (
              <span className={`text-xs font-medium ${isCameraPaused ? 'text-rose-300' : 'text-white/85'}`}>
                {isCameraPaused ? 'Interview paused — turn your camera back on to continue' : 'Interview room ready'}
              </span>
            )}
          </div>

          {/* 5. FLOATING CONTROLS BAR */}
          <LiveControlBar
            isMicMuted={isMicMuted}
            toggleMic={toggleMic}
            isCameraOff={isCameraOff}
            toggleCamera={toggleCamera}
            handleRepeatQuestion={handleRepeatQuestion}
            handleManualStopRecording={handleManualStopRecording}
            handleSwitchToTextMode={handleSwitchToTextMode}
            setIsDrawerOpen={setIsDrawerOpen}
            liveTurnsCount={liveTurns.length}
            handleEndInterview={handleEndInterview}
            isEndingCall={isEndingCall}
            interviewState={interviewState}
          />
        </div>
      )}

      <LiveTranscriptDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        liveTurns={liveTurns}
      />
    </div>
  );
}