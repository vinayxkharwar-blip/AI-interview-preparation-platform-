import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { 
  PlayCircle, 
  Briefcase, 
  FileText, 
  Settings2, 
  Sparkles, 
  Loader2, 
  AlertCircle, 
  Layers, 
  ArrowRight, 
  Target, 
  CheckCircle2,
  Info,
  Check,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import TargetRoleSelector from '../components/common/TargetRoleSelector';

export default function NewSession() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const focusTopicParam = searchParams.get('focus');
  const prevScoreParam = searchParams.get('prevScore');

  // 1. Target Role State: Prioritize routing state, then localStorage, then user profile
  const [targetRole, setTargetRole] = useState(() => {
    return (
      location.state?.targetRole ||
      localStorage.getItem('preppilot_target_role') ||
      user?.targetRole ||
      'Full Stack Engineer'
    );
  });

  // 2. Resume Selection State
  const [selectedResumeId, setSelectedResumeId] = useState(() => {
    return (
      location.state?.resumeId ||
      localStorage.getItem('preppilot_active_resume_id') ||
      ''
    );
  });
  const [resumes, setResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(true);

  // 3. Interview Configuration State
  const [interviewType, setInterviewType] = useState('technical');
  const [difficulty, setDifficulty] = useState('mid');
  const [count, setCount] = useState(5);

  // 4. UI States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch authenticated user's resumes
  useEffect(() => {
    let isMounted = true;
    const loadResumes = async () => {
      setResumesLoading(true);
      try {
        const res = await axiosClient.get('/resumes');
        if (!isMounted) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setResumes(list);

        // If no explicit resumeId in state/storage, select first if available
        if (!selectedResumeId && list.length > 0) {
          const defaultId = String(list[0]._id);
          setSelectedResumeId(defaultId);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to load resumes for session configuration:', err);
      } finally {
        if (isMounted) setResumesLoading(false);
      }
    };
    loadResumes();
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync incoming route state if navigating between pages
  useEffect(() => {
    if (location.state?.targetRole) {
      setTargetRole(location.state.targetRole);
    }
    if (location.state?.resumeId) {
      setSelectedResumeId(String(location.state.resumeId));
    }
  }, [location.state]);

  // Selected Resume Details
  const selectedResume = resumes.find((r) => String(r._id) === String(selectedResumeId)) || null;
  const resumeDetectedRole = selectedResume?.parsedData?.targetRole || null;
  const isRoleMismatched = Boolean(
    resumeDetectedRole &&
    targetRole &&
    resumeDetectedRole.trim().toLowerCase() !== targetRole.trim().toLowerCase()
  );

  const handleRoleChange = (newRole) => {
    const clean = (newRole || '').trim();
    setTargetRole(clean);
    try {
      localStorage.setItem('preppilot_target_role', clean);
    } catch (e) {}
  };

  const handleStartSession = async (e) => {
    e.preventDefault();

    if (!targetRole.trim()) {
      setError('Please select or enter your target engineering role.');
      return;
    }

    if (count < 1 || count > 10) {
      setError('Please select a valid question count between 1 and 10.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axiosClient.post('/sessions/start', {
        resumeId: selectedResumeId || null,
        targetRole: targetRole.trim(),
        interviewType,
        difficulty,
        count: Number(count),
        focusTopic: focusTopicParam || undefined,
        previousScore: prevScoreParam ? Number(prevScoreParam) : undefined,
      });

      const session = response.data?.session;
      if (!session || !session._id) {
        throw new Error('Server did not return a valid session ID. Please try again.');
      }

      // Persist active target role
      localStorage.setItem('preppilot_target_role', targetRole.trim());

      setLoading(false);
      navigate(`/interview/${session._id}`);
    } catch (err) {
      console.error('[Start Session Error]:', err);
      const serverMessage = err.response?.data?.message || err.message || 'Failed to start interview loop.';
      setError(serverMessage);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5 animate-fadeIn">
      {/* ================= 1. COMPACT HEADER ================= */}
      <div className="bg-[#0B2E22] text-white p-6 rounded-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-[#C6F432] text-[#0B2E22] flex items-center justify-center shrink-0">
              <PlayCircle className="w-4 h-4" />
            </div>
            <h1 className="font-serif-headline text-2xl sm:text-3xl font-normal text-white">
              Start a mock interview
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-white/75">
            Choose your target role, interview type, experience level, and resume context.
          </p>
        </div>

        <div className="flex items-center self-start sm:self-auto">
          <span className="px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white flex items-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C6F432]" />
            <span>Voice & text evaluation</span>
          </span>
        </div>
      </div>

      {focusTopicParam && (
        <div className="p-4 bg-[#F7E45A]/45 border border-[#0B2E22]/15 rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[#0B2E22] text-[#C6F432] rounded-full">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#0B2E22]/70">
                Targeted practice drill
              </span>
              <h4 className="font-serif-headline text-lg font-normal text-[#0B2E22]">
                Focusing on: {focusTopicParam}
              </h4>
            </div>
          </div>
          <span className="px-3 py-1 bg-[#0B2E22] text-white text-xs font-medium rounded-full">
            Active drill
          </span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between text-rose-900 text-xs font-medium space-x-2">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError('')}
            className="text-rose-700 hover:text-rose-900 underline text-xs shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ================= 2. CONFIGURATION FORM ================= */}
      <form onSubmit={handleStartSession} className="bg-white text-[#0B2E22] p-5 sm:p-7 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-6">

        {/* Section 1: Target Job Role */}
        <div className="space-y-2 pb-5 border-b border-[#0B2E22]/10">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-[#0B2E22]">
              1. Target interview role
            </label>
            <span className="text-xs text-[#0B2E22]/55">
              Predefined or custom
            </span>
          </div>

          <TargetRoleSelector
            value={targetRole}
            onChange={handleRoleChange}
            onApply={handleRoleChange}
            helperText="Questions and feedback criteria adapt directly to this role."
          />
        </div>

        {/* Section 2: Resume Context Selection */}
        <div className="space-y-3 pb-5 border-b border-[#0B2E22]/10">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#0B2E22] flex items-center space-x-1.5">
              <FileText className="w-3.5 h-3.5 text-[#0B2E22]" />
              <span>2. Resume context (optional)</span>
            </label>
            <span className="text-xs text-[#0B2E22]/55">
              {resumes.length} saved {resumes.length === 1 ? 'resume' : 'resumes'}
            </span>
          </div>

          <div className="space-y-2">
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              disabled={resumesLoading}
              className="w-full min-h-[44px] p-3 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] text-xs sm:text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0B2E22]"
            >
              <option value="">-- Proceed without resume (general role questions) --</option>
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.fileName} {r.parsedData?.targetRole ? `· ${r.parsedData.targetRole}` : ''} {typeof r.parsedData?.atsScore === 'number' ? `(${r.parsedData.atsScore} ATS)` : ''}
                </option>
              ))}
            </select>

            {selectedResume ? (
              <div className="p-3.5 bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-xl space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-medium text-[#0B2E22] flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Attached: <strong>{selectedResume.fileName}</strong></span>
                  </span>
                  {resumeDetectedRole && (
                    <span className="text-[#0B2E22]/70">
                      Detected role: <strong>{resumeDetectedRole}</strong>
                    </span>
                  )}
                </div>

                {isRoleMismatched && (
                  <div className="p-2.5 bg-[#F7E45A]/30 border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] text-xs flex items-start space-x-2">
                    <Info className="w-4 h-4 text-[#0B2E22] shrink-0 mt-0.5" />
                    <div>
                      <strong>Role alignment note:</strong> Your resume lists <em>"{resumeDetectedRole}"</em>, while this interview targets <strong>"{targetRole}"</strong>. Questions will focus on <strong>{targetRole}</strong> while referencing your relevant projects.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#0B2E22]/60">
                No resume selected. Questions will cover general industry standards for {targetRole}.
              </p>
            )}
          </div>
        </div>

        {/* Section 3: Interview Category / Loop Type */}
        <div className="space-y-3 pb-5 border-b border-[#0B2E22]/10">
          <label className="text-xs font-semibold text-[#0B2E22] flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-[#0B2E22]" />
            <span>3. Interview type</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'technical',
                title: 'Technical interview',
                badge: 'Coding & Architecture',
                desc: 'System design, algorithms, architecture trade-offs, and core technical depth.'
              },
              {
                id: 'behavioral',
                title: 'Behavioral & STAR',
                badge: 'Leadership & Impact',
                desc: 'Ownership, conflict resolution, project outcomes, and structured STAR stories.'
              },
              {
                id: 'hr',
                title: 'HR & culture screen',
                badge: 'Communication & Fit',
                desc: 'Background walkthrough, collaboration style, motivation, and role alignment.'
              },
            ].map((cat) => {
              const isSelected = interviewType === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setInterviewType(cat.id)}
                  className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between space-y-2 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B2E22] border-[#0B2E22] text-white'
                      : 'bg-[#FAFAF7] border-[#0B2E22]/12 text-[#0B2E22] hover:border-[#0B2E22]/35'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${isSelected ? 'bg-[#C6F432] text-[#0B2E22]' : 'bg-white border border-[#0B2E22]/12 text-[#0B2E22]/70'}`}>
                        {cat.badge}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#C6F432] text-[#0B2E22] flex items-center justify-center text-xs font-bold">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <h4 className={`font-serif-headline text-lg font-normal ${isSelected ? 'text-white' : 'text-[#0B2E22]'}`}>
                      {cat.title}
                    </h4>
                    <p className={`text-xs leading-relaxed ${isSelected ? 'text-white/75' : 'text-[#0B2E22]/70'}`}>
                      {cat.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 4: Seniority Level & Question Count */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0B2E22]">
              4. Experience level
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full min-h-[44px] p-3 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] font-medium text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-[#0B2E22]"
            >
              <option value="junior">Entry level (0–2 yrs)</option>
              <option value="mid">Mid level (3–5 yrs)</option>
              <option value="senior">Senior (5–8 yrs)</option>
              <option value="lead">Staff / Lead (8+ yrs)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0B2E22]">
              5. Number of questions
            </label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full min-h-[44px] p-3 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] font-medium text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-[#0B2E22]"
            >
              <option value={5}>5 questions (standard session)</option>
              <option value={6}>6 questions</option>
              <option value={7}>7 questions</option>
              <option value={8}>8 questions (extended session)</option>
            </select>
          </div>
        </div>

        {/* Submit Action CTA */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3.5 px-6 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 disabled:opacity-50 transition-all flex items-center justify-center space-x-2 text-sm sm:text-base cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2E22]" />
                <span>Preparing your interview questions...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#0B2E22]" />
                <span>Start mock interview</span>
                <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
