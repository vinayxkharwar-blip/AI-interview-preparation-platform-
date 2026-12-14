import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Mic,
  ShieldCheck,
  AlertCircle,
  VideoOff,
  MicOff,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

export default function PreCallPermissionsModal({
  onPermissionsGranted,
  onCancel,
  targetRole = 'Software Engineer',
}) {
  const [hasCamera, setHasCamera] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [permissionState, setPermissionState] = useState('idle'); // 'idle' | 'testing' | 'granted' | 'denied'
  const [errorMessage, setErrorMessage] = useState('');
  const [micLevel, setMicLevel] = useState(0);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const animFrameRef = useRef(null);

  const verifyTracksStatus = (stream) => {
    if (!stream) {
      setHasCamera(false);
      setHasMic(false);
      return false;
    }
    const videoTrack = stream.getVideoTracks()[0];
    const audioTrack = stream.getAudioTracks()[0];

    const cameraLive = Boolean(
      videoTrack && videoTrack.readyState === 'live' && !videoTrack.muted && videoTrack.enabled
    );
    const micLive = Boolean(audioTrack && audioTrack.readyState === 'live' && audioTrack.enabled);

    setHasCamera(cameraLive);
    setHasMic(micLive);

    if (!cameraLive) {
      setErrorMessage(
        'Camera is off or blocked. Allow camera access in your browser site settings and turn your camera on, then click Retry.'
      );
    } else if (!micLive) {
      setErrorMessage(
        'Microphone is unavailable. Allow microphone access in your browser site settings, then reload.'
      );
    } else {
      setErrorMessage('');
    }

    return cameraLive && micLive;
  };

  useEffect(() => {
    requestPermissions();

    const handleDeviceChange = () => {
      if (streamRef.current) {
        verifyTracksStatus(streamRef.current);
      }
    };
    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    }

    return () => {
      if (navigator.mediaDevices?.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
      }
      stopTracks();
    };
  }, []);

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.onmute = null;
        track.onunmute = null;
        track.stop();
      });
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  const requestPermissions = async () => {
    setPermissionState('testing');
    setErrorMessage('');
    stopTracks();

    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionState('denied');
      setHasCamera(false);
      setHasMic(false);
      setErrorMessage(
        'Camera and microphone APIs are unavailable in this browser. Open in Chrome/Edge over HTTPS or localhost.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => verifyTracksStatus(stream);
        videoTrack.onmute = () => verifyTracksStatus(stream);
        videoTrack.onunmute = () => verifyTracksStatus(stream);
      }

      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.onended = () => verifyTracksStatus(stream);
      }

      verifyTracksStatus(stream);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Live mic level meter
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let lastMicUpdate = 0;
        const updateMicLevel = () => {
          if (!analyser) return;
          const now = Date.now();
          if (now - lastMicUpdate > 66) {
            analyser.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((acc, val) => acc + val, 0) / dataArray.length;
            setMicLevel(Math.min(100, Math.round((average / 128) * 100)));
            lastMicUpdate = now;
          }
          animFrameRef.current = requestAnimationFrame(updateMicLevel);
        };
        updateMicLevel();
      } catch (e) {
        console.warn('[PreCall] Audio visualizer initialization notice:', e);
      }

      setPermissionState('granted');
    } catch (err) {
      setHasCamera(false);
      setHasMic(false);
      setPermissionState('denied');

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage(
          "Camera access is blocked. Allow it in your browser's site settings, then reload."
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setErrorMessage(
          'No camera or microphone was detected. Connect a working camera and mic, then click Retry.'
        );
      } else {
        setErrorMessage(
          err.message ||
            "Camera access is blocked. Allow it in your browser's site settings, then reload."
        );
      }
    }
  };

  const canStart = permissionState === 'granted' && hasCamera && hasMic;

  const handleProceed = () => {
    if (!canStart) return;
    const activeStream = streamRef.current;
    streamRef.current = null;

    if (onPermissionsGranted) {
      onPermissionsGranted({
        stream: activeStream,
        hasCamera,
        hasMic,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0B2E22]/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white border border-[#0B2E22]/15 text-[#0B2E22] w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-[24px] p-5 sm:p-8 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#0B2E22]/10 gap-2">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 bg-[#C6F432] text-[#0B2E22] rounded-full flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22] leading-tight truncate">
                Camera & mic check
              </h2>
              <p className="text-xs text-[#0B2E22]/65 truncate">
                Voice interview · {targetRole}
              </p>
            </div>
          </div>
          <span className="shrink-0 px-3 py-1 bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/12 text-xs font-medium rounded-full">
            Live check
          </span>
        </div>

        {/* Video Preview Box */}
        <div className="relative aspect-video bg-[#0B2E22] rounded-[20px] overflow-hidden flex items-center justify-center">
          {permissionState === 'granted' && hasCamera ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />
          ) : permissionState === 'testing' ? (
            <div className="text-center text-white space-y-2 p-4">
              <div className="inline-block w-8 h-8 border-4 border-[#C6F432] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium">Requesting camera & microphone access...</p>
            </div>
          ) : (
            <div className="text-center text-white/75 p-4 sm:p-6 space-y-2">
              <VideoOff className="w-10 h-10 mx-auto text-rose-400" />
              <p className="text-xs font-medium text-rose-200">Camera unavailable or blocked</p>
            </div>
          )}

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
            <div className="flex items-center space-x-1.5 bg-[#0B2E22]/85 backdrop-blur-md px-3 py-1 rounded-full text-white text-xs font-medium">
              {hasCamera ? (
                <Camera className="w-3.5 h-3.5 text-[#C6F432]" />
              ) : (
                <VideoOff className="w-3.5 h-3.5 text-rose-400" />
              )}
              <span>{hasCamera ? 'Camera live' : 'Camera off'}</span>
            </div>

            <div className="flex items-center space-x-1.5 bg-[#0B2E22]/85 backdrop-blur-md px-3 py-1 rounded-full text-white text-xs font-medium">
              {hasMic ? (
                <Mic className="w-3.5 h-3.5 text-[#C6F432]" />
              ) : (
                <MicOff className="w-3.5 h-3.5 text-rose-400" />
              )}
              <span>{hasMic ? 'Mic live' : 'Mic off'}</span>
            </div>
          </div>
        </div>

        {/* Live Mic Level Meter */}
        {permissionState === 'granted' && hasMic && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-[#0B2E22]">
              <span>Microphone level (speak to test)</span>
              <span>{micLevel}%</span>
            </div>
            <div className="w-full h-2.5 bg-[#E8EDE9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C6F432] transition-all duration-100"
                style={{ width: `${micLevel}%` }}
              />
            </div>
          </div>
        )}

        {/* Camera / Mic Denied or Missing Alert */}
        {(permissionState === 'denied' || (permissionState === 'granted' && !canStart)) && (
          <div
            role="alert"
            className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-1.5 text-[#0B2E22] text-xs"
          >
            <div className="flex items-center space-x-2 text-rose-700 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Camera & microphone required</span>
            </div>
            <p className="text-[#0B2E22]/80 leading-relaxed">
              {errorMessage ||
                "Camera access is blocked. Allow it in your browser's site settings, then reload."}
            </p>
          </div>
        )}

        {/* Privacy Copy Notice */}
        <div className="p-3.5 bg-[#FAFAF7] border border-[#0B2E22]/10 rounded-2xl flex items-start space-x-2.5 text-xs text-[#0B2E22]/75">
          <ShieldCheck className="w-4 h-4 text-[#0B2E22] shrink-0 mt-0.5" />
          <p className="leading-snug">
            <strong className="text-[#0B2E22]">Privacy note:</strong> Video stays local in your browser and is never sent to OpenAI or stored on any server.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 rounded-full font-medium text-[#0B2E22] bg-[#FAFAF7] hover:bg-[#F1F4EF] transition-colors border border-[#0B2E22]/15 flex items-center justify-center space-x-2 text-xs min-h-[44px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back</span>
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            {!canStart && (
              <button
                type="button"
                onClick={requestPermissions}
                className="px-4 py-2.5 rounded-full font-medium text-[#0B2E22] bg-[#FAFAF7] hover:bg-[#F1F4EF] transition-colors border border-[#0B2E22]/15 text-xs flex items-center justify-center space-x-1.5 min-h-[44px] cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 shrink-0" />
                <span>Retry</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleProceed}
              disabled={!canStart}
              className="w-full sm:w-auto px-6 py-2.5 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm min-h-[44px] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0B2E22] shrink-0" />
              <span>Start interview</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
