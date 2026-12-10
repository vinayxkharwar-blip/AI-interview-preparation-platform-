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
import { getCompanyProfile } from '../../../shared/companyProfiles';
import { PLACEMENT_COPY } from '../content/placementCopy';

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

  // Compute summary metrics across submitted problems
  const hasAnyEstimatePending = useMemo(() => {
    if (sessionProgress?.hasPendingEstimate) return true;
    return Object.values(resultsByProblem).some((r) => r?.isEstimate === true);
  }, [resultsByProblem, sessionProgress]);

  const roundPassed = useMemo(() => {
    if (hasAnyEstimatePending) return false;
    if (typeof sessionProgress?.technicalPassed === 'boolean') {
      return sessionProgress.technicalPassed;
    }
    return false;
  }, [hasAnyEstimatePending, sessionProgress]);

  const accentColor = companyProfile?.accent || '#C1440E';
  const showGenericNote = companyId === 'generic' || companyProfile?.id === 'generic';
  const remainingSeconds = currentProblemId ? timersByProblem[currentProblemId] ?? 900 : 0;

  // =======================================================================
  // 1. LOADING SKELETON STATE
  // =======================================================================
  if (loading) {
    return (
      <div
        data-testid="technical-loading-skeleton"
        className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5 animate-fadeIn"
      >
        <div className="bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-5 w-48 bg-[#10221D]/10 rounded animate-pulse" />
            <div className="h-3 w-64 bg-[#10221D]/10 rounded animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-20 bg-[#10221D]/10 rounded-xl animate-pulse" />
            <div className="h-8 w-24 bg-[#10221D]/10 rounded-xl animate-pulse" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] p-5 space-y-4">
            <div className="h-6 w-2/3 bg-[#10221D]/10 rounded animate-pulse" />
            <div className="h-4 w-1/3 bg-[#10221D]/10 rounded animate-pulse" />
            <div className="space-y-2 pt-2">
              <div className="h-3.5 w-full bg-[#10221D]/10 rounded animate-pulse" />
              <div className="h-3.5 w-5/6 bg-[#10221D]/10 rounded animate-pulse" />
              <div className="h-3.5 w-4/6 bg-[#10221D]/10 rounded animate-pulse" />
            </div>
            <div className="h-28 w-full bg-[#F5F2E6] rounded-xl animate-pulse" />
          </div>

          <div className="lg:col-span-7 bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] p-5 space-y-4">
            <div className="flex justify-between">
              <div className="h-9 w-36 bg-[#10221D]/10 rounded-xl animate-pulse" />
              <div className="h-9 w-28 bg-[#10221D]/10 rounded-xl animate-pulse" />
            </div>
            <div className="min-h-[300px] w-full bg-[#10221D]/10 rounded-xl animate-pulse" />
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
          className="bg-[#FDFBF3] rounded-3xl border-2 border-[#10221D] editorial-shadow p-6 sm:p-8 text-center space-y-5"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-400 text-amber-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-serif-headline text-2xl font-black text-[#10221D]">
              {copy.helper.emptyTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#10221D]/70">
              {error && error !== copy.helper.emptyTitle
                ? error
                : copy.emptyFallbackMessage}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadTechnicalRound}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#10221D] hover:bg-[#1A332E] text-[#FAF8F0] rounded-xl text-sm font-bold border border-[#10221D] flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-[#F5D90A]" />
              <span>{copy.retryButton}</span>
            </button>

            <button
              type="button"
              onClick={handleBackToDrive}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-white hover:bg-[#F5F2E6] text-[#10221D] rounded-xl text-sm font-bold border border-[#10221D]/30 flex items-center justify-center gap-2 transition-colors"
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
          className="bg-[#FDFBF3] rounded-3xl border-2 border-[#10221D] editorial-shadow p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#10221D]/15 pb-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-[#F47721]">
                {copy.summary.eyebrow}
              </span>
              <h1 className="font-serif-headline text-2xl sm:text-3xl font-black text-[#10221D]">
                {companyProfile.name} {copy.summary.headingSuffix}
              </h1>
              <p className="text-xs text-[#10221D]/70 mt-0.5">
                {copy.summary.targetRoleLabel} <strong>{session?.targetRole || 'Full Stack Engineer'}</strong>
              </p>
            </div>

            {hasAnyEstimatePending ? (
              <div
                data-testid="ai-unavailable-pending"
                className="bg-amber-50 border border-amber-400 text-amber-900 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{copy.resultCard.aiUnavailablePending}</span>
              </div>
            ) : (
              <span
                data-testid="round-pass-fail-badge"
                className={`px-4 py-1.5 rounded-full text-xs font-black uppercase border ${
                  roundPassed
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-800'
                    : 'bg-rose-100 border-rose-500 text-rose-800'
                }`}
              >
                {roundPassed ? copy.summary.passedBadge : copy.summary.notClearedBadge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#F5F2E6] rounded-2xl p-4 border border-[#10221D]/15">
              <span className="text-[11px] font-bold uppercase text-[#10221D]/60">
                {copy.summary.averageScoreLabel}
              </span>
              <p className="text-2xl font-black text-[#10221D] mt-1">
                {sessionProgress?.averageScore ?? 0} / 10
              </p>
            </div>
            <div className="bg-[#F5F2E6] rounded-2xl p-4 border border-[#10221D]/15">
              <span className="text-[11px] font-bold uppercase text-[#10221D]/60">
                {copy.summary.codingSubmittedLabel}
              </span>
              <p className="text-2xl font-black text-[#10221D] mt-1">
                {sessionProgress?.codingSubmittedCount ?? 0} / {sessionProgress?.requiredCodingCount ?? companyProfile.codingCount}
              </p>
            </div>
            <div className="bg-[#F5F2E6] rounded-2xl p-4 border border-[#10221D]/15">
              <span className="text-[11px] font-bold uppercase text-[#10221D]/60">
                {copy.summary.totalCompletedLabel}
              </span>
              <p className="text-2xl font-black text-[#10221D] mt-1">
                {Object.keys(resultsByProblem).length} / {problems.length}
              </p>
            </div>
          </div>

          {!hasAnyEstimatePending && roundPassed && (
            <div className="bg-emerald-50 border-2 border-emerald-600 rounded-2xl p-4 flex items-center gap-3 text-emerald-900">
              <Trophy className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <p className="text-sm font-black">{copy.summary.gdUnlockedTitle}</p>
                <p className="text-xs text-emerald-800">
                  {copy.summary.gdUnlockedDescription}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRoundFinished(false)}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-white hover:bg-[#F5F2E6] text-[#10221D] rounded-xl text-sm font-bold border border-[#10221D]/30 transition-colors"
            >
              {copy.summary.reviewProblemsButton}
            </button>

            <button
              type="button"
              onClick={handleBackToDrive}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#10221D] hover:bg-[#1A332E] text-[#FAF8F0] rounded-xl text-sm font-bold border border-[#10221D] flex items-center justify-center gap-2 transition-colors"
            >
              <span>{copy.summary.returnToDriveButton}</span>
              <ArrowRight className="w-4 h-4 text-[#FFC400]" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =======================================================================
  // 4. ACTIVE SPLIT-PANEL TECHNICAL ROUND WORKSPACE
  // =======================================================================
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 animate-fadeIn">
      {/* TOP BAR */}
      <header className="bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] editorial-shadow-sm p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackToDrive}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-[#F5F2E6] border border-[#10221D]/30 text-xs font-bold text-[#10221D] flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.topBar.backButton}</span>
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif-headline text-lg sm:text-xl font-black text-[#10221D]">
                  {copy.topBar.title}
                </h1>
                <span
                  className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {companyProfile.name}
                </span>
              </div>
              <p className="text-xs text-[#10221D]/70 font-medium">
                {copy.topBar.targetRoleLabel} <strong>{session?.targetRole || 'Full Stack Engineer'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <div
              data-testid="problem-counter"
              className="bg-[#F5F2E6] border border-[#10221D]/20 px-3 py-2 rounded-xl text-xs font-black text-[#10221D]"
            >
              {currentIndex + 1} / {problems.length}
            </div>

            <div
              data-testid="problem-timer"
              className={`px-3 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 ${
                remainingSeconds <= 120
                  ? 'bg-rose-50 border-rose-400 text-rose-800'
                  : 'bg-[#F5F2E6] border-[#10221D]/20 text-[#10221D]'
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
            className="bg-amber-50 border border-amber-300 text-amber-900 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
          >
            <Info className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              {copy.helper.genericCompanyNote}
            </span>
          </div>
        ) : (
          <div className="text-[11px] text-[#10221D]/65 flex flex-wrap items-center gap-2 pt-0.5">
            <span
              className="w-2 h-2 rounded-full inline-block shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            <span>{companyProfile.roundStyle}</span>
            <span className="text-[#10221D]/45">({companyProfile.patternNote})</span>
          </div>
        )}
      </header>

      {/* MAIN SPLIT PANELS (Stacked vertically on mobile, 5/7 split on desktop) */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4">
        {/* LEFT PANEL: PROBLEM STATEMENT (Collapsible on mobile) */}
        <section className="lg:col-span-5 bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] editorial-shadow-sm overflow-hidden flex flex-col">
          {/* Mobile Collapse Toggle Button */}
          <button
            type="button"
            onClick={() => setIsProblemCollapsed((prev) => !prev)}
            className="lg:hidden w-full min-h-[44px] px-4 py-3 bg-[#F5F2E6] border-b border-[#10221D]/15 flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#10221D]"
          >
            <span>{copy.problemPanel.mobileTogglePrefix} {currentProblem?.title}</span>
            {isProblemCollapsed ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>

          <div
            className={`p-4 sm:p-5 space-y-4 overflow-y-auto ${
              isProblemCollapsed ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                    currentProblem.difficulty === 'easy'
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                      : currentProblem.difficulty === 'hard'
                      ? 'bg-rose-50 border-rose-400 text-rose-800'
                      : 'bg-amber-50 border-amber-400 text-amber-900'
                  }`}
                >
                  {currentProblem.difficulty}
                </span>

                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#F5F2E6] border border-[#10221D]/20 text-[#10221D]">
                  {currentProblem.topic}
                </span>

                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-[#10221D]/15 text-[#10221D]/70 flex items-center gap-1">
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

              <h2 className="font-serif-headline text-xl sm:text-2xl font-black text-[#10221D]">
                {currentProblem.title}
              </h2>
            </div>

            <div className="text-sm text-[#10221D]/90 leading-relaxed whitespace-pre-wrap">
              {currentProblem.statement}
            </div>

            {Array.isArray(currentProblem.constraints) && currentProblem.constraints.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#10221D]/70">
                  {copy.problemPanel.constraintsHeading}
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-[#10221D]/80 font-medium">
                  {currentProblem.constraints.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(currentProblem.examples) && currentProblem.examples.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#10221D]/70">
                  {copy.problemPanel.examplesHeading}
                </h3>
                {currentProblem.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="bg-[#F5F2E6] rounded-xl border border-[#10221D]/15 p-3 space-y-1.5"
                  >
                    <div className="text-[10px] font-black uppercase text-[#10221D]/60">
                      {copy.problemPanel.exampleLabel} {idx + 1}
                    </div>
                    <pre className="text-xs font-mono text-[#10221D] bg-white/80 p-2 rounded-lg border border-[#10221D]/10 overflow-x-auto">
                      <code>{`Input: ${ex.input}\nOutput: ${ex.output}`}</code>
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: CODEMIRROR EDITOR OR CONCEPT TEXTAREA + RESULT CARD */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] editorial-shadow-sm p-4 space-y-3">
            {/* Toolbar: Language Selector (coding) or Concept Prompt Label + Submit Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {currentProblem.type === 'coding' ? (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="technical-language-select"
                    className="text-xs font-bold text-[#10221D]/75"
                  >
                    {copy.editorPanel.languageLabel}
                  </label>
                  <select
                    id="technical-language-select"
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    disabled={submitting}
                    className="min-h-[44px] px-3 py-2 bg-white border border-[#10221D] rounded-xl text-xs font-bold text-[#10221D] focus:outline-hidden cursor-pointer"
                  >
                    {availableLanguages.map((lang) => (
                      <option key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang] || lang}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="text-xs font-black uppercase tracking-wider text-[#10221D]/75">
                  {copy.editorPanel.conceptHeader}
                </span>
              )}

              <button
                type="button"
                onClick={handleSubmitCurrent}
                disabled={submitting}
                className="min-h-[44px] px-5 py-2.5 bg-[#10221D] hover:bg-[#1A332E] disabled:opacity-50 text-[#FAF8F0] rounded-xl text-xs sm:text-sm font-bold border border-[#10221D] flex items-center gap-2 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#FFC400]" />
                    <span>{copy.editorPanel.evaluatingButton}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#FFC400]" />
                    <span>{currentResult ? copy.editorPanel.resubmitButton : copy.editorPanel.submitButton}</span>
                  </>
                )}
              </button>
            </div>

            {/* Editor or Concept Textarea */}
            {currentProblem.type === 'coding' ? (
              <div
                data-testid="codemirror-wrapper"
                className="min-h-[300px] rounded-xl overflow-hidden border-2 border-[#10221D]"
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
                className="w-full min-h-[300px] p-4 bg-white border-2 border-[#10221D] rounded-xl text-sm text-[#10221D] placeholder-[#10221D]/40 focus:outline-hidden resize-y leading-relaxed"
              />
            )}

            {submitError && (
              <div className="bg-rose-50 border border-rose-400 text-rose-800 px-3 py-2 rounded-xl text-xs font-bold">
                {submitError}
              </div>
            )}
          </div>

          {/* RESULT CARD AFTER SUBMIT */}
          {currentResult && (
            <div
              data-testid="technical-result-card"
              className="bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] editorial-shadow-sm p-4 sm:p-5 space-y-4 animate-fadeIn"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#10221D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-[#F47721]" />
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#10221D]/60 block">
                      {copy.resultCard.aiEstimateLabel}
                    </span>
                    <span className="text-xl font-black text-[#10221D]">
                      {currentResult.score} / 10
                    </span>
                  </div>
                </div>

                {currentResult.isEstimate === true ? (
                  <div
                    data-testid="ai-unavailable-pending"
                    className="bg-amber-50 border border-amber-400 text-amber-900 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{copy.resultCard.aiUnavailablePending}</span>
                  </div>
                ) : (
                  <span
                    data-testid="submission-pass-fail-badge"
                    className={`px-3 py-1 rounded-full text-[11px] font-black uppercase border ${
                      currentResult.score >= 6
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-800'
                        : 'bg-rose-100 border-rose-400 text-rose-800'
                    }`}
                  >
                    {currentResult.score >= 6 ? copy.resultCard.strongPassBadge : copy.resultCard.needsImprovementBadge}
                  </span>
                )}
              </div>

              {/* Four Sub-scores as small bars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: copy.resultCard.subscores.correctness, value: currentResult.correctness },
                  { label: copy.resultCard.subscores.complexity, value: currentResult.complexity },
                  { label: copy.resultCard.subscores.clarity, value: currentResult.clarity },
                  { label: copy.resultCard.subscores.communication, value: currentResult.communication },
                ].map((metric) => {
                  const val = Math.min(10, Math.max(1, Number(metric.value) || 0));
                  return (
                    <div key={metric.label} className="bg-[#F5F2E6] p-2.5 rounded-xl border border-[#10221D]/10 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#10221D]">
                        <span>{metric.label}</span>
                        <span>{val}/10</span>
                      </div>
                      <div className="w-full h-2 bg-[#10221D]/10 rounded-full overflow-hidden">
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

              {/* Strengths & Weaknesses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {Array.isArray(currentResult.strengths) && currentResult.strengths.length > 0 && (
                  <div className="bg-emerald-50/70 border border-emerald-300 rounded-xl p-3 space-y-1">
                    <span className="font-black uppercase text-[10px] text-emerald-800">
                      {copy.resultCard.strengthsHeading}
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-emerald-950">
                      {currentResult.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(currentResult.weaknesses) && currentResult.weaknesses.length > 0 && (
                  <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-3 space-y-1">
                    <span className="font-black uppercase text-[10px] text-amber-900">
                      {copy.resultCard.weaknessesHeading}
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-amber-950">
                      {currentResult.weaknesses.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {currentResult.tip && (
                <div className="bg-[#F5F2E6] border border-[#10221D]/15 rounded-xl p-3 text-xs text-[#10221D]">
                  <strong>{copy.resultCard.tipLabel}</strong> {currentResult.tip}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="min-h-[44px] px-5 py-2.5 bg-[#10221D] hover:bg-[#1A332E] text-[#FAF8F0] rounded-xl text-xs sm:text-sm font-bold border border-[#10221D] flex items-center gap-2 transition-colors"
                >
                  <span>
                    {currentIndex < problems.length - 1 ? copy.resultCard.nextProblemButton : copy.resultCard.finishRoundButton}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#FFC400]" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM PROGRESS STRIP */}
      <footer
        data-testid="technical-progress-strip"
        className="bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] editorial-shadow-sm p-3 flex flex-wrap items-center justify-between gap-3"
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
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                  isCurrent
                    ? 'bg-[#10221D] text-[#FAF8F0] border-[#10221D]'
                    : isDone
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                    : 'bg-[#F5F2E6] text-[#10221D]/75 border-[#10221D]/20 hover:bg-white'
                }`}
              >
                {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                <span>Q{idx + 1}</span>
                <span className="text-[10px] uppercase opacity-75">({statusLabel})</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setRoundFinished(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#F5F2E6] border border-[#10221D] text-xs font-black text-[#10221D] transition-colors"
        >
          {copy.progressStrip.finishRoundButton}
        </button>
      </footer>
    </div>
  );
}

