import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  ArrowLeft,
  Clock,
  Code2,
  FileQuestion,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Send,
  ArrowRight,
  Trophy,
  RefreshCw,
  Info,
  Sparkles,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import {
  generateTechnicalRound,
  submitTechnicalSubmission,
} from '../api/technicalRoundApi';
import { startTechnicalRound } from '../api/placementApi';
import { getCompanyProfile } from '../../../shared/companyProfiles';
import { PLACEMENT_COPY } from '../content/placementCopy';
import { notifyAnalyticsUpdated } from '../utils/analyticsEvents';

const copy = PLACEMENT_COPY.technicalRound;

const LANGUAGE_LABELS = {
  javascript: 'JavaScript',
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
};

function getStarterTemplate(language, problemTitle = 'Solution') {
  const safeTitle = problemTitle.replace(/[^\w\s-]/g, '');
  switch (language) {
    case 'python':
      return `# ${safeTitle}\ndef solve(data):\n    # Write your solution here\n    pass\n`;
    case 'java':
      return `// ${safeTitle}\npublic class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n`;
    case 'cpp':
      return `// ${safeTitle}\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`;
    case 'javascript':
    default:
      return `// ${safeTitle}\nfunction solve(input) {\n  // Write your solution here\n}\n`;
  }
}

function getLanguageExtension(language) {
  switch (language) {
    case 'python':
      return python();
    case 'java':
      return java();
    case 'cpp':
      return cpp();
    case 'javascript':
    default:
      return javascript();
  }
}

function formatTimer(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TechnicalRound() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const explicitCompanyFromState = location.state?.companyId || null;
  const driveIdFromState = location.state?.driveId || null;
  const isPracticeFromState = location.state?.mode === 'practice';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);
  const [companyId, setCompanyId] = useState('generic');
  const [companyProfile, setCompanyProfile] = useState(() => getCompanyProfile('generic'));
  const [problems, setProblems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Per-problem state
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [codeDrafts, setCodeDrafts] = useState({}); // key: `${problemId}:${lang}` -> string
  const [textDrafts, setTextDrafts] = useState({}); // key: `${problemId}` -> string
  const [dirtyMap, setDirtyMap] = useState({}); // key: `${problemId}` -> boolean
  const [resultsByProblem, setResultsByProblem] = useState({}); // key: `${problemId}` -> result object
  const [timersByProblem, setTimersByProblem] = useState({}); // key: `${problemId}` -> remaining seconds
  const [sessionProgress, setSessionProgress] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [practiceRestarting, setPracticeRestarting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isProblemCollapsed, setIsProblemCollapsed] = useState(false);
  const [roundFinished, setRoundFinished] = useState(false);

  const currentProblem = problems[currentIndex] || null;
  const currentProblemId = currentProblem ? String(currentProblem._id || currentProblem.id) : null;
  const currentResult = currentProblemId ? resultsByProblem[currentProblemId] || null : null;

  const availableLanguages = useMemo(() => {
    const langs = companyProfile?.languages;
    if (Array.isArray(langs) && langs.length > 0) return langs;
    return ['javascript', 'python', 'java', 'cpp'];
  }, [companyProfile]);

  const loadTechnicalRound = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const payload = explicitCompanyFromState ? { companyId: explicitCompanyFromState } : {};
      const data = await generateTechnicalRound(sessionId, payload);

      const list = Array.isArray(data?.problems) ? data.problems : [];
      const resolvedCompanyId = data?.companyId || data?.session?.companyId || 'generic';
      const profile = data?.companyProfile || getCompanyProfile(resolvedCompanyId);

      setSession(data?.session || null);
      setCompanyId(resolvedCompanyId);
      setCompanyProfile(profile);
      setProblems(list);

      const defaultLang =
        Array.isArray(profile?.languages) && profile.languages.length > 0
          ? profile.languages[0]
          : 'javascript';
      setSelectedLanguage(defaultLang);

      // Initialize per-problem timers
      const initialTimers = {};
      list.forEach((prob) => {
        const pid = String(prob._id || prob.id);
        initialTimers[pid] = (Number(prob.timeLimitMin) || 15) * 60;
      });
      setTimersByProblem((prev) => ({ ...initialTimers, ...prev }));

      // Restore existing submissions if page reloaded
      if (data?.submissionsByProblem && typeof data.submissionsByProblem === 'object') {
        const restoredResults = {};
        const restoredCode = {};
        const restoredText = {};
        for (const [pid, entry] of Object.entries(data.submissionsByProblem)) {
          if (entry?.result) restoredResults[pid] = entry.result;
          if (entry?.answer?.code) {
            const lang = entry.answer.language || defaultLang;
            restoredCode[`${pid}:${lang}`] = entry.answer.code;
          } else if (entry?.answer?.transcript) {
            restoredText[pid] = entry.answer.transcript;
          }
        }
        setResultsByProblem(restoredResults);
        setCodeDrafts((prev) => ({ ...restoredCode, ...prev }));
        setTextDrafts((prev) => ({ ...restoredText, ...prev }));
      }

      if (data?.sessionProgress) {
        setSessionProgress(data.sessionProgress);
      }

      if (list.length === 0) {
        setError(copy.helper.emptyTitle);
      }
    } catch (err) {
      console.error('[TechnicalRound load error]', err);
      setError(err?.response?.data?.message || copy.helper.emptyTitle);
      setProblems([]);
    } finally {
      setLoading(false);
    }
  }, [sessionId, explicitCompanyFromState]);

  useEffect(() => {
    loadTechnicalRound();
  }, [loadTechnicalRound]);

  // Active per-problem countdown timer
  useEffect(() => {
    if (loading || roundFinished || !currentProblemId || currentResult) return;

    const interval = setInterval(() => {
      setTimersByProblem((prev) => {
        const currentSecs = prev[currentProblemId];
        if (typeof currentSecs !== 'number' || currentSecs <= 0) return prev;
        return { ...prev, [currentProblemId]: currentSecs - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, roundFinished, currentProblemId, currentResult]);

  // Warn before leaving page with unsaved code
  const hasUnsavedChanges = useMemo(
    () => Object.values(dirtyMap).some(Boolean),
    [dirtyMap]
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const currentCodeValue = useMemo(() => {
    if (!currentProblem || currentProblem.type !== 'coding') return '';
    const draftKey = `${currentProblemId}:${selectedLanguage}`;
    if (Object.prototype.hasOwnProperty.call(codeDrafts, draftKey)) {
      return codeDrafts[draftKey];
    }
    return getStarterTemplate(selectedLanguage, currentProblem.title);
  }, [currentProblem, currentProblemId, selectedLanguage, codeDrafts]);

  const currentAnswerText = useMemo(() => {
    if (!currentProblem || currentProblem.type !== 'concept') return '';
    return textDrafts[currentProblemId] || '';
  }, [currentProblem, currentProblemId, textDrafts]);

  const handleCodeChange = (val) => {
    if (!currentProblemId) return;
    const draftKey = `${currentProblemId}:${selectedLanguage}`;
    setCodeDrafts((prev) => ({ ...prev, [draftKey]: val }));
    setDirtyMap((prev) => ({ ...prev, [currentProblemId]: true }));
    if (submitError) setSubmitError('');
  };

  const handleTextChange = (e) => {
    if (!currentProblemId) return;
    const val = e.target.value;
    setTextDrafts((prev) => ({ ...prev, [currentProblemId]: val }));
    setDirtyMap((prev) => ({ ...prev, [currentProblemId]: Boolean(val.trim()) }));
    if (submitError) setSubmitError('');
  };

  const handleSubmitCurrent = async () => {
    if (!currentProblem || !currentProblemId || submitting) return;

    const isCoding = currentProblem.type === 'coding';
    if (isCoding && !currentCodeValue.trim()) {
      setSubmitError(copy.validation.emptyCode);
      return;
    }
    if (!isCoding && !currentAnswerText.trim()) {
      setSubmitError(copy.validation.emptyAnswer);
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError('');

      const payload = isCoding
        ? { problemId: currentProblemId, language: selectedLanguage, code: currentCodeValue }
        : { problemId: currentProblemId, answerText: currentAnswerText };

      const res = await submitTechnicalSubmission(sessionId, payload);
      if (res?.result) {
        setResultsByProblem((prev) => ({ ...prev, [currentProblemId]: res.result }));
      }
      if (res?.sessionProgress) {
        setSessionProgress(res.sessionProgress);
      }
      notifyAnalyticsUpdated({ source: 'placement_technical', sessionId, result: res?.result });
      setDirtyMap((prev) => ({ ...prev, [currentProblemId]: false }));
    } catch (err) {
      console.error('[TechnicalRound submit error]', err);
      setSubmitError(
        err?.response?.data?.message || copy.validation.submitFailed
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToDrive = () => {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm(
        copy.dialogs.unsavedChangesConfirm
      );
      if (!confirmed) return;
    }
    navigate('/placement-drive');
  };

  const handleNextOrFinish = () => {
    if (currentIndex < problems.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSubmitError('');
    } else {
      setRoundFinished(true);
    }
  };

  const isPracticeMode = session?.mode === 'practice' || isPracticeFromState;

  const handlePracticeAgain = async () => {
    if (practiceRestarting) return;
    if (driveIdFromState) {
      try {
        setPracticeRestarting(true);
        const res = await startTechnicalRound(
          driveIdFromState,
          'mid',
          companyId || 'generic',
          'practice'
        );
        if (res?.sessionId) {
          setRoundFinished(false);
          setResultsByProblem({});
          setCodeDrafts({});
          setTextDrafts({});
          setDirtyMap({});
          setCurrentIndex(0);
          navigate(`/placement/technical/${res.sessionId}`, {
            state: {
              companyId: companyId || 'generic',
              mode: 'practice',
              driveId: driveIdFromState,
            },
          });
          return;
        }
      } catch (err) {
        console.error('[TechnicalRound practice again error]', err);
      } finally {
        setPracticeRestarting(false);
      }
    }
    setRoundFinished(false);
    setResultsByProblem({});
    setCurrentIndex(0);
  };

  // Compute summary metrics across submitted problems
  const hasAnyEstimatePending = useMemo(() => {
    if (sessionProgress?.hasPendingEstimate) return true;
    return Object.values(resultsByProblem).some((r) => r?.isEstimate === true);
  }, [resultsByProblem, sessionProgress]);

  const roundPassed = useMemo(() => {
    if (isPracticeMode) return false;
    if (hasAnyEstimatePending) return false;
    if (typeof sessionProgress?.technicalPassed === 'boolean') {
      return sessionProgress.technicalPassed;
    }
    return false;
  }, [isPracticeMode, hasAnyEstimatePending, sessionProgress]);

  const accentColor = companyProfile?.accent || '#0B2E22';
  const showGenericNote = companyId === 'generic' || companyProfile?.id === 'generic';
  const remainingSeconds = currentProblemId ? timersByProblem[currentProblemId] ?? 900 : 0;

  // =======================================================================
  // 1. LOADING SKELETON STATE
  // =======================================================================
  if (loading) {
    return (
      <div
        data-testid="technical-loading-skeleton"
        className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5 animate-fadeIn"
      >
        <div className="bg-white rounded-[20px] border border-[#0B2E22]/12 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-5 w-48 bg-[#0B2E22]/10 rounded-full animate-pulse" />
            <div className="h-3 w-64 bg-[#0B2E22]/10 rounded-full animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-20 bg-[#0B2E22]/10 rounded-full animate-pulse" />
            <div className="h-8 w-24 bg-[#0B2E22]/10 rounded-full animate-pulse" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white rounded-[20px] border border-[#0B2E22]/12 p-5 space-y-4">
            <div className="h-6 w-2/3 bg-[#0B2E22]/10 rounded-full animate-pulse" />
            <div className="h-4 w-1/3 bg-[#0B2E22]/10 rounded-full animate-pulse" />
            <div className="space-y-2 pt-2">
              <div className="h-3.5 w-full bg-[#0B2E22]/10 rounded-full animate-pulse" />
              <div className="h-3.5 w-5/6 bg-[#0B2E22]/10 rounded-full animate-pulse" />
              <div className="h-3.5 w-4/6 bg-[#0B2E22]/10 rounded-full animate-pulse" />
            </div>
            <div className="h-28 w-full bg-[#FAFAF7] rounded-2xl animate-pulse" />
          </div>

          <div className="lg:col-span-7 bg-white rounded-[20px] border border-[#0B2E22]/12 p-5 space-y-4">
            <div className="flex justify-between">
              <div className="h-9 w-36 bg-[#0B2E22]/10 rounded-full animate-pulse" />
              <div className="h-9 w-28 bg-[#0B2E22]/10 rounded-full animate-pulse" />
            </div>
            <div className="min-h-[300px] w-full bg-[#0B2E22]/10 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // =======================================================================
  // 2. EMPTY / ERROR STATE (Retry)
  // =======================================================================
  if (error || problems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 animate-fadeIn">
        <div
          data-testid="technical-empty-state"
          className="bg-white rounded-[24px] border border-[#0B2E22]/12 shadow-[0_12px_32px_rgba(11,46,34,0.06)] p-6 sm:p-8 text-center space-y-5"
        >
          <div className="w-12 h-12 rounded-full bg-[#F7E45A]/45 text-[#0B2E22] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-serif-headline text-2xl sm:text-3xl font-normal text-[#0B2E22]">
              {copy.helper.emptyTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#0B2E22]/70">
              {error && error !== copy.helper.emptyTitle
                ? error
                : copy.emptyFallbackMessage}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadTechnicalRound}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#C6F432] hover:brightness-95 text-[#0B2E22] rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#0B2E22]" />
              <span>{copy.retryButton}</span>
            </button>

            <button
              type="button"
              onClick={handleBackToDrive}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#FAFAF7] hover:bg-[#F1F4EF] text-[#0B2E22] rounded-full text-sm font-medium border border-[#0B2E22]/15 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{copy.backToDriveButton}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =======================================================================
  // 3. FINISH SUMMARY VIEW
  // =======================================================================
  if (roundFinished) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
        <div
          data-testid="technical-finish-summary"
          className="bg-white rounded-[24px] border border-[#0B2E22]/12 shadow-[0_12px_32px_rgba(11,46,34,0.06)] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B2E22]/10 pb-4">
            <div>
              <span className="text-xs font-semibold text-[#0B2E22]/60">
                {copy.summary.eyebrow}
              </span>
              <h1 className="font-serif-headline text-3xl font-normal text-[#0B2E22]">
                {companyProfile.name} {copy.summary.headingSuffix}
              </h1>
              <p className="text-xs text-[#0B2E22]/65 mt-0.5">
                {copy.summary.targetRoleLabel} <strong>{session?.targetRole || 'Full Stack Engineer'}</strong>
              </p>
            </div>

            {isPracticeMode ? (
              <span
                data-testid="technical-practice-badge"
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#C6F432] text-[#0B2E22]"
              >
                {copy.summary.practiceModeBadge}
              </span>
            ) : hasAnyEstimatePending ? (
              <div
                data-testid="ai-unavailable-pending"
                className="bg-[#F7E45A]/35 border border-[#0B2E22]/15 text-[#0B2E22] px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{copy.resultCard.aiUnavailablePending}</span>
              </div>
            ) : (
              <span
                data-testid="round-pass-fail-badge"
                className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                  roundPassed
                    ? 'bg-[#C6F432] text-[#0B2E22]'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {roundPassed ? copy.summary.passedBadge : copy.summary.notClearedBadge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#FAFAF7] rounded-2xl p-4 border border-[#0B2E22]/10">
              <span className="text-xs font-medium text-[#0B2E22]/60">
                {isPracticeMode ? copy.summary.practiceScoreLabel : copy.summary.averageScoreLabel}
              </span>
              <p className="text-3xl font-serif-headline text-[#0B2E22] mt-1">
                {sessionProgress?.averageScore ?? 0} / 10
              </p>
            </div>
            <div className="bg-[#FAFAF7] rounded-2xl p-4 border border-[#0B2E22]/10">
              <span className="text-xs font-medium text-[#0B2E22]/60">
                {copy.summary.codingSubmittedLabel}
              </span>
              <p className="text-3xl font-serif-headline text-[#0B2E22] mt-1">
                {sessionProgress?.codingSubmittedCount ?? 0} / {sessionProgress?.requiredCodingCount ?? companyProfile.codingCount}
              </p>
            </div>
            <div className="bg-[#FAFAF7] rounded-2xl p-4 border border-[#0B2E22]/10">
              <span className="text-xs font-medium text-[#0B2E22]/60">
                {copy.summary.totalCompletedLabel}
              </span>
              <p className="text-3xl font-serif-headline text-[#0B2E22] mt-1">
                {Object.keys(resultsByProblem).length} / {problems.length}
              </p>
            </div>
          </div>

          {!isPracticeMode && !hasAnyEstimatePending && roundPassed && (
            <div className="bg-[#C6F432]/25 border border-[#0B2E22]/15 rounded-2xl p-4 flex items-center gap-3 text-[#0B2E22]">
              <Trophy className="w-5 h-5 text-[#0B2E22] shrink-0" />
              <div>
                <p className="text-sm font-semibold">{copy.summary.gdUnlockedTitle}</p>
                <p className="text-xs text-[#0B2E22]/75">
                  {copy.summary.gdUnlockedDescription}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            {isPracticeMode ? (
              <>
                <button
                  type="button"
                  onClick={handlePracticeAgain}
                  disabled={practiceRestarting}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#C6F432] hover:brightness-95 text-[#0B2E22] rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${practiceRestarting ? 'animate-spin' : ''}`} />
                  <span>{copy.summary.practiceAgainButton}</span>
                </button>

                <button
                  type="button"
                  onClick={handleBackToDrive}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#0B2E22] hover:bg-black text-white rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{copy.summary.backToRoundsButton}</span>
                  <ArrowRight className="w-4 h-4 text-[#C6F432]" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setRoundFinished(false)}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#FAFAF7] hover:bg-[#F1F4EF] text-[#0B2E22] rounded-full text-xs sm:text-sm font-medium border border-[#0B2E22]/15 transition-colors cursor-pointer"
                >
                  {copy.summary.reviewProblemsButton}
                </button>

                <button
                  type="button"
                  onClick={handleBackToDrive}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#0B2E22] hover:bg-black text-white rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{copy.summary.returnToDriveButton}</span>
                  <ArrowRight className="w-4 h-4 text-[#C6F432]" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =======================================================================
  // 4. ACTIVE SPLIT-PANEL TECHNICAL ROUND WORKSPACE
  // =======================================================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-4 animate-fadeIn">
      {/* TOP BAR */}
      <header className="bg-white rounded-[20px] border border-[#0B2E22]/12 shadow-[0_6px_18px_rgba(11,46,34,0.04)] p-4 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBackToDrive}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/15 text-xs font-medium text-[#0B2E22] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.topBar.backButton}</span>
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22]">
                  {copy.topBar.title}
                </h1>
                  <span
                    className="text-[11px] font-semibold px-3 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    {companyProfile.name}
                  </span>
                  {isPracticeMode && (
                    <span className="text-[11px] font-semibold px-3 py-0.5 rounded-full bg-[#C6F432] text-[#0B2E22]">
                      {copy.summary.practiceModeBadge}
                    </span>
                  )}
              </div>
              <p className="text-xs text-[#0B2E22]/65">
                {copy.topBar.targetRoleLabel} <strong className="text-[#0B2E22]">{session?.targetRole || 'Full Stack Engineer'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <div
              data-testid="problem-counter"
              className="bg-[#FAFAF7] border border-[#0B2E22]/12 px-3.5 py-2 rounded-full text-xs font-semibold text-[#0B2E22]"
            >
              {currentIndex + 1} / {problems.length}
            </div>

            <div
              data-testid="problem-timer"
              className={`px-3.5 py-2 rounded-full border text-xs font-semibold flex items-center gap-1.5 ${
                remainingSeconds <= 120
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-[#FAFAF7] border-[#0B2E22]/12 text-[#0B2E22]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
          </div>
        </div>

        {/* Generic Pattern Note & Verification Disclaimer */}
        {showGenericNote ? (
          <div
            data-testid="generic-company-note"
            className="bg-[#F7E45A]/30 border border-[#0B2E22]/12 text-[#0B2E22] px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2"
          >
            <Info className="w-4 h-4 shrink-0 text-[#0B2E22]" />
            <span>
              {copy.helper.genericCompanyNote}
            </span>
          </div>
        ) : (
          <div className="text-xs text-[#0B2E22]/65 flex flex-wrap items-center gap-2 pt-0.5">
            <span
              className="w-2 h-2 rounded-full inline-block shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            <span>{companyProfile.roundStyle}</span>
            <span className="text-[#0B2E22]/45">({companyProfile.patternNote})</span>
          </div>
        )}
      </header>

      {/* MAIN SPLIT PANELS */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4">
        {/* LEFT PANEL */}
        <section className="lg:col-span-5 bg-white rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] overflow-hidden flex flex-col">
          <button
            type="button"
            onClick={() => setIsProblemCollapsed((prev) => !prev)}
            className="lg:hidden w-full min-h-[44px] px-4 py-3 bg-[#FAFAF7] border-b border-[#0B2E22]/10 flex items-center justify-between text-xs font-semibold text-[#0B2E22]"
          >
            <span>{copy.problemPanel.mobileTogglePrefix} {currentProblem?.title}</span>
            {isProblemCollapsed ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>

          <div
            className={`p-5 space-y-4 overflow-y-auto ${
              isProblemCollapsed ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[11px] font-semibold px-3 py-0.5 rounded-full ${
                    currentProblem.difficulty === 'easy'
                      ? 'bg-[#C6F432]/40 text-[#0B2E22]'
                      : currentProblem.difficulty === 'hard'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-[#F7E45A]/50 text-[#0B2E22]'
                  }`}
                >
                  {currentProblem.difficulty}
                </span>

                <span className="text-[11px] font-medium px-3 py-0.5 rounded-full bg-[#FAFAF7] border border-[#0B2E22]/12 text-[#0B2E22]">
                  {currentProblem.topic}
                </span>

                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#0B2E22]/12 text-[#0B2E22]/70 flex items-center gap-1">
                  {currentProblem.type === 'coding' ? (
                    <>
                      <Code2 className="w-3 h-3" />
                      <span>{copy.problemPanel.codingBadge}</span>
                    </>
                  ) : (
                    <>
                      <FileQuestion className="w-3 h-3" />
                      <span>{copy.problemPanel.conceptBadge}</span>
                    </>
                  )}
                </span>
              </div>

              <h2 className="font-serif-headline text-2xl font-normal text-[#0B2E22]">
                {currentProblem.title}
              </h2>
            </div>

            <div className="text-sm text-[#0B2E22]/85 leading-relaxed whitespace-pre-wrap">
              {currentProblem.statement}
            </div>

            {Array.isArray(currentProblem.constraints) && currentProblem.constraints.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[#0B2E22]/65">
                  {copy.problemPanel.constraintsHeading}
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-[#0B2E22]/80">
                  {currentProblem.constraints.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(currentProblem.examples) && currentProblem.examples.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#0B2E22]/65">
                  {copy.problemPanel.examplesHeading}
                </h3>
                {currentProblem.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="bg-[#FAFAF7] rounded-2xl border border-[#0B2E22]/10 p-3.5 space-y-1.5"
                  >
                    <div className="text-[11px] font-semibold text-[#0B2E22]/60">
                      {copy.problemPanel.exampleLabel} {idx + 1}
                    </div>
                    <pre className="text-xs font-mono text-[#0B2E22] bg-white p-2.5 rounded-xl border border-[#0B2E22]/10 overflow-x-auto">
                      <code>{`Input: ${ex.input}\nOutput: ${ex.output}`}</code>
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {currentProblem.type === 'coding' ? (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="technical-language-select"
                    className="text-xs font-medium text-[#0B2E22]/70"
                  >
                    {copy.editorPanel.languageLabel}
                  </label>
                  <select
                    id="technical-language-select"
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    disabled={submitting}
                    className="min-h-[44px] px-3.5 py-2 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-full text-xs font-semibold text-[#0B2E22] focus:outline-none cursor-pointer"
                  >
                    {availableLanguages.map((lang) => (
                      <option key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang] || lang}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="text-xs font-semibold text-[#0B2E22]/75">
                  {copy.editorPanel.conceptHeader}
                </span>
              )}

              <button
                type="button"
                onClick={handleSubmitCurrent}
                disabled={submitting}
                className="min-h-[44px] px-6 py-2.5 bg-[#C6F432] hover:brightness-95 disabled:opacity-50 text-[#0B2E22] rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#0B2E22]" />
                    <span>{copy.editorPanel.evaluatingButton}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#0B2E22]" />
                    <span>{currentResult ? copy.editorPanel.resubmitButton : copy.editorPanel.submitButton}</span>
                  </>
                )}
              </button>
            </div>

            {currentProblem.type === 'coding' ? (
              <div
                data-testid="codemirror-wrapper"
                className="min-h-[300px] rounded-2xl overflow-hidden border border-[#0B2E22]/15"
              >
                <CodeMirror
                  value={currentCodeValue}
                  minHeight="300px"
                  theme={oneDark}
                  extensions={[getLanguageExtension(selectedLanguage)]}
                  onChange={handleCodeChange}
                />
              </div>
            ) : (
              <textarea
                data-testid="concept-answer-textarea"
                value={currentAnswerText}
                onChange={handleTextChange}
                placeholder={copy.editorPanel.conceptPlaceholder}
                className="w-full min-h-[300px] p-4 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-2xl text-sm text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white resize-y leading-relaxed"
              />
            )}

            {submitError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 rounded-xl text-xs font-medium">
                {submitError}
              </div>
            )}
          </div>

          {/* RESULT CARD AFTER SUBMIT */}
          {currentResult && (
            <div
              data-testid="technical-result-card"
              className="bg-white rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] p-5 space-y-4 animate-fadeIn"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B2E22]/10 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#0B2E22] text-[#C6F432] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-[#0B2E22]/60 block">
                      {copy.resultCard.aiEstimateLabel}
                    </span>
                    <span className="text-2xl font-serif-headline text-[#0B2E22]">
                      {currentResult.score} / 10
                    </span>
                  </div>
                </div>

                {currentResult.isEstimate === true ? (
                  <div
                    data-testid="ai-unavailable-pending"
                    className="bg-[#F7E45A]/35 border border-[#0B2E22]/15 text-[#0B2E22] px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{copy.resultCard.aiUnavailablePending}</span>
                  </div>
                ) : (
                  <span
                    data-testid="submission-pass-fail-badge"
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold ${
                      currentResult.score >= 6
                        ? 'bg-[#C6F432] text-[#0B2E22]'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {currentResult.score >= 6 ? copy.resultCard.strongPassBadge : copy.resultCard.needsImprovementBadge}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: copy.resultCard.subscores.correctness, value: currentResult.correctness },
                  { label: copy.resultCard.subscores.complexity, value: currentResult.complexity },
                  { label: copy.resultCard.subscores.clarity, value: currentResult.clarity },
                  { label: copy.resultCard.subscores.communication, value: currentResult.communication },
                ].map((metric) => {
                  const val = Math.min(10, Math.max(1, Number(metric.value) || 0));
                  return (
                    <div key={metric.label} className="bg-[#FAFAF7] p-3 rounded-2xl border border-[#0B2E22]/10 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium text-[#0B2E22]">
                        <span>{metric.label}</span>
                        <span className="font-semibold">{val}/10</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#E8EDE9] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${(val / 10) * 100}%`,
                            backgroundColor: accentColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {Array.isArray(currentResult.strengths) && currentResult.strengths.length > 0 && (
                  <div className="bg-[#C6F432]/20 border border-[#0B2E22]/12 rounded-2xl p-3.5 space-y-1">
                    <span className="font-semibold text-xs text-[#0B2E22]">
                      {copy.resultCard.strengthsHeading}
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#0B2E22]/85">
                      {currentResult.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(currentResult.weaknesses) && currentResult.weaknesses.length > 0 && (
                  <div className="bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-2xl p-3.5 space-y-1">
                    <span className="font-semibold text-xs text-[#0B2E22]">
                      {copy.resultCard.weaknessesHeading}
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#0B2E22]/85">
                      {currentResult.weaknesses.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {currentResult.tip && (
                <div className="bg-[#A9B8FF]/25 border border-[#0B2E22]/12 rounded-2xl p-3.5 text-xs text-[#0B2E22]">
                  <strong>{copy.resultCard.tipLabel}</strong> {currentResult.tip}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="min-h-[44px] px-6 py-2.5 bg-[#0B2E22] hover:bg-black text-white rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>
                    {currentIndex < problems.length - 1 ? copy.resultCard.nextProblemButton : copy.resultCard.finishRoundButton}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#C6F432]" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM PROGRESS STRIP */}
      <footer
        data-testid="technical-progress-strip"
        className="bg-white rounded-[20px] border border-[#0B2E22]/12 p-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          {problems.map((prob, idx) => {
            const pid = String(prob._id || prob.id);
            const isCurrent = idx === currentIndex;
            const isDone = Boolean(resultsByProblem[pid]);
            const statusLabel = isDone
              ? copy.progressStrip.done
              : isCurrent
              ? copy.progressStrip.current
              : copy.progressStrip.pending;

            return (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  setSubmitError('');
                }}
                aria-label={`Problem ${idx + 1} (${statusLabel})`}
                className={`min-h-[44px] px-4 py-2 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-[#0B2E22] text-white border-[#0B2E22]'
                    : isDone
                    ? 'bg-[#C6F432]/35 text-[#0B2E22] border-[#0B2E22]/20'
                    : 'bg-[#FAFAF7] text-[#0B2E22]/70 border-[#0B2E22]/12 hover:bg-white'
                }`}
              >
                {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-[#0B2E22]" />}
                <span>Q{idx + 1}</span>
                <span className="text-[10px] opacity-75">({statusLabel})</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setRoundFinished(true)}
          className="min-h-[44px] px-5 py-2 rounded-full bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/15 text-xs font-semibold text-[#0B2E22] transition-colors cursor-pointer"
        >
          {copy.progressStrip.finishRoundButton}
        </button>
      </footer>
    </div>
  );
}

