import { useState, useRef, useCallback, useEffect } from 'react';

const NO_SPEECH_HINT_MS = 10000; // 10 seconds of no detected human speech -> show hint (never auto-advance)
const SPEECH_HANGOVER_FRAMES = 6; // smooth brief pauses inside natural speech

/**
 * Multi-feature Voice Activity Detection (VAD) + audio level monitor.
 * Uses human vocal band energy (300Hz-3400Hz vs out-of-band energy),
 * Zero-Crossing Rate (ZCR), and adaptive noise-floor SNR instead of raw volume alone.
 * Does NOT auto-advance on silence.
 */
export function useLiveAudioVisualizer() {
  const [micLevel, setMicLevel] = useState(0);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const startTimeRef = useRef(0);
  const hasSpokenRef = useRef(false);
  const noSpeechHintTimeoutRef = useRef(null);
  const isStoppingRef = useRef(false);
  const speechSecondsRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const isSpeechActiveRef = useRef(false);

  const getSpeechSeconds = useCallback(() => {
    return Number(speechSecondsRef.current.toFixed(2));
  }, []);

  const cleanupMonitoring = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (noSpeechHintTimeoutRef.current) {
      clearTimeout(noSpeechHintTimeoutRef.current);
      noSpeechHintTimeoutRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore already closed
      }
    }
    audioContextRef.current = null;
    analyserRef.current = null;
    isSpeechActiveRef.current = false;
    setMicLevel(0);
  }, []);

  const stopMonitoring = useCallback(() => {
    isStoppingRef.current = true;
    cleanupMonitoring();
  }, [cleanupMonitoring]);

  const startMonitoring = useCallback(
    (audioStream, { onSpeechStarted, onNoSpeechHint, onSpeechStateChange } = {}) => {
      cleanupMonitoring();
      if (!audioStream) return;

      try {
        isStoppingRef.current = false;
        hasSpokenRef.current = false;
        speechSecondsRef.current = 0;
        isSpeechActiveRef.current = false;

        const now = Date.now();
        startTimeRef.current = now;
        lastFrameTimeRef.current = now;

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(audioStream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        analyserRef.current = analyser;

        const sampleRate = audioCtx.sampleRate || 48000;
        const binHz = sampleRate / analyser.fftSize;
        const minSpeechBin = Math.max(1, Math.floor(300 / binHz));
        const maxSpeechBin = Math.min(analyser.frequencyBinCount - 1, Math.ceil(3400 / binHz));

        const freqArray = new Uint8Array(analyser.frequencyBinCount);
        const timeArray = new Uint8Array(analyser.fftSize);

        let lastUiUpdate = 0;
        let noiseFloor = 0.012;
        let hangoverCount = 0;

        const monitor = () => {
          if (!analyserRef.current || isStoppingRef.current) return;

          analyser.getByteFrequencyData(freqArray);
          analyser.getByteTimeDomainData(timeArray);

          const currentTime = Date.now();
          const dtSec = Math.min(0.25, Math.max(0, (currentTime - lastFrameTimeRef.current) / 1000));
          lastFrameTimeRef.current = currentTime;

          // 1. Time-domain RMS & Zero-Crossing Rate (ZCR)
          let sumSquares = 0;
          let zeroCrossings = 0;
          let prevSign = timeArray[0] - 128 >= 0;

          for (let i = 0; i < timeArray.length; i++) {
            const centered = (timeArray[i] - 128) / 128;
            sumSquares += centered * centered;
            const sign = timeArray[i] - 128 >= 0;
            if (i > 0 && sign !== prevSign) {
              zeroCrossings++;
            }
            prevSign = sign;
          }

          const rms = Math.sqrt(sumSquares / timeArray.length);
          const zcr = zeroCrossings / timeArray.length;

          // 2. Vocal-band (300Hz-3400Hz) energy ratio vs full spectrum
          let speechBandEnergy = 0;
          let totalEnergy = 0;
          for (let b = 0; b < freqArray.length; b++) {
            const val = freqArray[b];
            totalEnergy += val;
            if (b >= minSpeechBin && b <= maxSpeechBin) {
              speechBandEnergy += val;
            }
          }
          const speechBandRatio = totalEnergy > 0 ? speechBandEnergy / totalEnergy : 0;

          // Adaptive background noise floor estimation when below speech criteria
          if (rms < noiseFloor * 1.6) {
            noiseFloor = noiseFloor * 0.96 + rms * 0.04;
          }

          // Speech classification requires SNR above noise floor + vocal band energy + voiced/fricative ZCR
          const snrPass = rms > Math.max(0.018, noiseFloor * 2.2);
          const bandPass = speechBandRatio >= 0.42;
          const zcrPass = zcr >= 0.015 && zcr <= 0.35;
          const frameIsSpeech = snrPass && bandPass && zcrPass;

          if (frameIsSpeech) {
            hangoverCount = SPEECH_HANGOVER_FRAMES;
          } else if (hangoverCount > 0) {
            hangoverCount--;
          }

          const activeNow = frameIsSpeech || hangoverCount > 0;
          if (activeNow) {
            speechSecondsRef.current += dtSec;
            if (!hasSpokenRef.current && speechSecondsRef.current >= 0.25) {
              hasSpokenRef.current = true;
              if (noSpeechHintTimeoutRef.current) {
                clearTimeout(noSpeechHintTimeoutRef.current);
                noSpeechHintTimeoutRef.current = null;
              }
              if (onSpeechStarted) onSpeechStarted();
            }
          }

          if (activeNow !== isSpeechActiveRef.current) {
            isSpeechActiveRef.current = activeNow;
            if (onSpeechStateChange) onSpeechStateChange(activeNow);
          }

          const displayLevel = Math.min(100, Math.round(rms * 320));
          if (currentTime - lastUiUpdate > 66) {
            setMicLevel(displayLevel);
            lastUiUpdate = currentTime;
          }

          animFrameRef.current = requestAnimationFrame(monitor);
        };

        animFrameRef.current = requestAnimationFrame(monitor);

        // 10-second no-speech hint ONLY (never stops recording or auto-advances)
        noSpeechHintTimeoutRef.current = setTimeout(() => {
          if (!hasSpokenRef.current && !isStoppingRef.current) {
            if (onNoSpeechHint) onNoSpeechHint();
          }
        }, NO_SPEECH_HINT_MS);
      } catch (err) {
        console.error('[Audio Visualizer Error]', err);
        cleanupMonitoring();
      }
    },
    [cleanupMonitoring]
  );

  useEffect(() => {
    return () => {
      cleanupMonitoring();
    };
  }, [cleanupMonitoring]);

  return {
    micLevel,
    startMonitoring,
    stopMonitoring,
    cleanupMonitoring,
    getSpeechSeconds,
    isSpeechActiveRef,
  };
}
