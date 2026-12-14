import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { getCurrentPlacementDrive } from '../api/placementApi';
import NextBestAction from '../components/NextBestAction';
import CompanyPrepModal from '../components/CompanyPrepModal';
import { 
  FileText, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  ChevronRight, 
  Award,
  Loader2,
  Plus,
  ArrowRight,
  TrendingUp,
  Briefcase,
  Building2,
  Check,
  Target,
  ExternalLink,
  Trophy,
  PlayCircle,
  ShieldCheck,
  BarChart3,
  Calendar,
  Send,
  Zap
} from 'lucide-react';
import PrepPilotIcon from '../components/brand/PrepPilotIcon';

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [placementDrive, setPlacementDrive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedJobForPrep, setSelectedJobForPrep] = useState(null);

  const initialGoals = [
    { id: 1, text: 'Upload or optimize your ATS resume', completed: false },
    { id: 2, text: 'Explore recommended jobs & match scores', completed: false },
    { id: 3, text: 'Complete a structured AI mock interview loop', completed: false },
    { id: 4, text: 'Advance your 4-round AI Placement Drive', completed: false },
  ];

  const [goals, setGoals] = useState(initialGoals);

  const currentUserId = user?.id || user?._id;
  const currentTargetRole =
    (typeof window !== 'undefined' && localStorage.getItem('preppilot_target_role')) ||
    user?.targetRole ||
    'Full Stack Engineer';

  useEffect(() => {
    // Reset state on user switch or mount
    setSessions([]);
    setResumes([]);
    setJobs([]);
    setApplications([]);
    setPlacementDrive(null);
    setGoals(initialGoals);

    if (!currentUserId) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const [sessRes, resRes, jobsRes, appsRes, driveRes] = await Promise.allSettled([
          axiosClient.get('/sessions'),
          axiosClient.get('/resumes'),
          axiosClient.get('/jobs/recommendations', {
            params: { targetRole: currentTargetRole }
          }),
          axiosClient.get('/applications'),
          getCurrentPlacementDrive(),
        ]);

        let hasResume = false;
        let completedInterviewCount = 0;

        if (sessRes.status === 'fulfilled') {
          const sessList = Array.isArray(sessRes.value.data) ? sessRes.value.data : [];
          setSessions(sessList);
          completedInterviewCount = sessList.filter((s) => s.status === 'completed').length;
          if (completedInterviewCount > 0) {
            setGoals((prev) => prev.map((g) => (g.id === 3 ? { ...g, completed: true } : g)));
          }
        }

        if (resRes.status === 'fulfilled') {
          const resData = Array.isArray(resRes.value.data) ? resRes.value.data : [];
          setResumes(resData);
          if (resData.length > 0) {
            hasResume = true;
            setGoals((prev) => prev.map((g) => (g.id === 1 ? { ...g, completed: true } : g)));
          }
        }

        if (jobsRes.status === 'fulfilled') {
          const jobsData = Array.isArray(jobsRes.value.data) ? jobsRes.value.data : [];
          setJobs(jobsData);
          if (hasResume && jobsData.some((j) => (j.matchPercentage || 0) > 0)) {
            setGoals((prev) => prev.map((g) => (g.id === 2 ? { ...g, completed: true } : g)));
          }
        }

        if (appsRes.status === 'fulfilled') {
          setApplications(Array.isArray(appsRes.value.data) ? appsRes.value.data : []);
        }

        if (driveRes.status === 'fulfilled') {
          const driveData = driveRes.value?.drive || driveRes.value?.data || driveRes.value;
          if (driveData && typeof driveData === 'object' && driveData.rounds) {
            setPlacementDrive(driveData);
            if (driveData.currentRound > 1 || driveData.status === 'completed') {
              setGoals((prev) => prev.map((g) => (g.id === 4 ? { ...g, completed: true } : g)));
            }
          }
        }
      } catch (err) {
        console.error('[Dashboard Metrics Load Error]:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUserId, currentTargetRole]);

  const toggleGoal = (id) => {
    setGoals(goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g)));
  };

  const latestResume = resumes.length > 0 ? resumes[0] : null;
  const effectiveTargetRole =
    (typeof window !== 'undefined' && localStorage.getItem('preppilot_target_role')) ||
    user?.targetRole ||
    latestResume?.parsedData?.targetRole ||
    'Full Stack Engineer';
  const atsScore = typeof latestResume?.parsedData?.atsScore === 'number' ? latestResume.parsedData.atsScore : null;
  const featuredJob = jobs.length > 0 ? jobs[0] : null;
  const matchedJobs = latestResume ? jobs.filter((j) => (j.matchPercentage || 0) > 0) : jobs;

  // Completed mock interview sessions (do NOT count incomplete/abandoned sessions)
  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const scheduledInterviews = applications.filter((a) => a.status === 'interview');
  const offersReceived = applications.filter((a) => a.status === 'offer');

  // Placement Arena rounds calculation
  const completedRoundsCount = placementDrive
    ? placementDrive.status === 'completed'
      ? 4
      : Math.max(0, (placementDrive.currentRound || 1) - 1)
    : 0;

  // Composite Career Health Score (0-100) strictly computed from persisted evidence
  const resumePart = atsScore !== null ? Math.round(atsScore * 0.3) : 0; // max 30
  const interviewPart = Math.min(25, completedSessions.length * 8); // max 25
  const applicationPart = Math.min(20, applications.length * 5); // max 20
  const placementPart = Math.round((completedRoundsCount / 4) * 25); // max 25
  const careerHealthScore = Math.min(100, resumePart + interviewPart + applicationPart + placementPart);

  // Verifiable Career Timeline Progress
  const timelineSteps = [
    { label: 'Resume Uploaded', completed: Boolean(latestResume) },
    { label: 'Skills Analyzed', completed: Boolean(latestResume && atsScore !== null) },
    { label: 'Jobs Matched', completed: matchedJobs.length > 0 },
    { label: 'Application Pipeline', completed: applications.length > 0 },
    { label: 'Mock Loop Completed', completed: completedSessions.length > 0 },
    { label: 'Job Offer Received', completed: offersReceived.length > 0 },
  ];

  const roundTitles = {
    1: 'Round 1: Aptitude Test',
    2: 'Round 2: Technical Interview',
    3: 'Round 3: Group Discussion',
    4: 'Round 4: Resume Deep-Dive',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fadeIn">

      {/* ================= 1. PERSONALIZED WELCOME HEADER ================= */}
      <div className="bg-[#0B2E22] text-white p-6 sm:p-8 rounded-[24px] relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#C6F432] text-[#0B2E22] text-xs font-semibold">
              <PrepPilotIcon size={15} variant="bare" />
              <span>PrepPilot Dashboard</span>
            </div>

            <h1 className="font-serif-headline text-3xl sm:text-4xl font-normal text-white tracking-tight leading-tight">
              Welcome back, <span className="text-[#C6F432]">{user?.name || 'Candidate'}</span>
            </h1>

            <p className="text-xs sm:text-sm text-white/75 font-sans-body max-w-2xl leading-relaxed">
              Target role: <strong className="text-white font-semibold">{effectiveTargetRole}</strong> · Readiness score based on your completed mock interviews, resumes, and applications.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-white/90 font-medium">
              <span className="bg-white/10 border border-white/15 px-3 py-1 rounded-full">{resumes.length} {resumes.length === 1 ? 'Resume' : 'Resumes'}</span>
              <span className="bg-white/10 border border-white/15 px-3 py-1 rounded-full">{completedSessions.length} Completed {completedSessions.length === 1 ? 'Interview' : 'Interviews'}</span>
              <span className="bg-white/10 border border-white/15 px-3 py-1 rounded-full">{applications.length} Active {applications.length === 1 ? 'Application' : 'Applications'}</span>
            </div>
          </div>

          {/* Genuine Readiness Score Card */}
          <div className="bg-white text-[#0B2E22] rounded-[20px] p-5 border border-white/15 text-center w-full md:w-auto md:min-w-[190px] shrink-0 shadow-sm">
            <span className="text-xs font-medium text-[#0B2E22]/65">
              Readiness Score
            </span>
            <div className="text-4xl sm:text-5xl font-normal font-serif-headline text-[#0B2E22] my-1">
              {careerHealthScore}<span className="text-base font-sans text-[#0B2E22]/45">/100</span>
            </div>
            <span className="text-xs font-semibold px-3 py-0.5 rounded-full bg-[#C6F432] text-[#0B2E22] inline-block mb-1.5">
              {careerHealthScore >= 80 ? 'Offer ready' : careerHealthScore >= 50 ? 'Steady progress' : 'Getting started'}
            </span>
            <p className="text-[11px] text-[#0B2E22]/60 leading-snug max-w-[200px] mx-auto">
              Resume (30%), interviews (25%), applications (20%) & placement drive (25%).
            </p>
          </div>
        </div>
      </div>

      {/* ================= 2. DYNAMIC NEXT BEST ACTION ENGINE ================= */}
      <NextBestAction
        hasResume={Boolean(latestResume)}
        hasJobs={matchedJobs.length > 0}
        placementDrive={placementDrive}
        hasApplications={applications.length > 0}
        completedInterviewsCount={completedSessions.length}
        targetRole={effectiveTargetRole}
      />

      {/* ================= 3. AI PLACEMENT ARENA STATUS CARD ================= */}
      <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-full bg-[#0B2E22] text-[#C6F432] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#A9B8FF] text-[#0B2E22] px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                Campus Drive
              </span>
              <span className="text-xs font-medium text-[#0B2E22]/60">
                {placementDrive ? `${completedRoundsCount} of 4 rounds completed` : '0 of 4 rounds completed'}
              </span>
            </div>
            <h3 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22]">
              {placementDrive && placementDrive.status === 'completed'
                ? 'Placement drive completed'
                : placementDrive
                ? `Current: ${roundTitles[placementDrive.currentRound] || 'Round 1: Aptitude Test'}`
                : 'AI Placement Drive'}
            </h3>
            <p className="text-xs text-[#0B2E22]/70 max-w-xl">
              Complete the 4-round hiring simulation: Aptitude test, Technical coding round, Group discussion, and Resume interview.
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate('/placement-drive')}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-full bg-black text-white hover:bg-[#0B2E22] font-medium text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
        >
          <span>
            {placementDrive && placementDrive.status === 'completed'
              ? 'View final report'
              : placementDrive
              ? `Continue round ${placementDrive.currentRound || 1}`
              : 'Start placement drive'}
          </span>
          <ArrowRight className="w-4 h-4 text-[#C6F432]" />
        </button>
      </div>

      {/* ================= 4. OVERVIEW KPI METRIC CARDS ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">

        {/* ATS Score */}
        <button
          type="button"
          onClick={() => navigate('/resumes')}
          className="bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-[18px] p-4 space-y-1.5 flex flex-col justify-between text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#0B2E22]/70 w-full">
            <span className="text-xs font-medium">ATS score</span>
            <FileText className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-normal font-serif-headline text-[#0B2E22]">
            {atsScore !== null ? atsScore : '—'}
            {atsScore !== null && <span className="text-xs font-sans text-[#0B2E22]/45">/100</span>}
          </div>
          <span className="text-[11px] font-medium text-[#0B2E22]/70 truncate">
            {latestResume ? 'Resume quality' : 'Upload resume →'}
          </span>
        </button>

        {/* Matched Jobs */}
        <button
          type="button"
          onClick={() => navigate('/career-hub?tab=jobs')}
          className="bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-[18px] p-4 space-y-1.5 flex flex-col justify-between text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#0B2E22]/70 w-full">
            <span className="text-xs font-medium">Matched jobs</span>
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-normal font-serif-headline text-[#0B2E22]">
            {matchedJobs.length}
          </div>
          <span className="text-[11px] font-medium text-[#0B2E22]/65 truncate">Explore roles →</span>
        </button>

        {/* Applications Submitted */}
        <button
          type="button"
          onClick={() => navigate('/career-hub?tab=applications')}
          className="bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-[18px] p-4 space-y-1.5 flex flex-col justify-between text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#0B2E22]/70 w-full">
            <span className="text-xs font-medium">Applications</span>
            <Send className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-normal font-serif-headline text-[#0B2E22]">
            {applications.length}
          </div>
          <span className="text-[11px] font-medium text-[#0B2E22]/65 truncate">Track pipeline →</span>
        </button>

        {/* Mock Interview Loops */}
        <button
          type="button"
          onClick={() => navigate('/new-session', { state: { targetRole: effectiveTargetRole } })}
          className="bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-[18px] p-4 space-y-1.5 flex flex-col justify-between text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#0B2E22]/70 w-full">
            <span className="text-xs font-medium">Completed interviews</span>
            <PlayCircle className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-normal font-serif-headline text-[#0B2E22]">
            {completedSessions.length}
          </div>
          <span className="text-[11px] font-medium text-[#0B2E22]/65 truncate">Start mock interview →</span>
        </button>

        {/* Scheduled Interviews */}
        <button
          type="button"
          onClick={() => navigate('/career-hub?tab=applications')}
          className="bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-[18px] p-4 space-y-1.5 flex flex-col justify-between text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#0B2E22]/70 w-full">
            <span className="text-xs font-medium">Interviews</span>
            <Calendar className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-normal font-serif-headline text-[#0B2E22]">
            {scheduledInterviews.length}
          </div>
          <span className="text-[11px] font-medium text-[#0B2E22]/65 truncate">Scheduled calls</span>
        </button>

        {/* Offers Received */}
        <button
          type="button"
          onClick={() => navigate('/career-hub?tab=applications')}
          className="bg-white hover:bg-[#FAFAF7] border border-[#0B2E22]/12 rounded-[18px] p-4 space-y-1.5 flex flex-col justify-between text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#0B2E22]/70 w-full">
            <span className="text-xs font-medium">Job offers</span>
            <Award className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-normal font-serif-headline text-[#0B2E22]">
            {offersReceived.length}
          </div>
          <span className="text-[11px] font-medium text-[#0B2E22]/65 truncate">Confirmed offers</span>
        </button>

      </div>

      {/* ================= 5. FEATURED JOB MATCH CARD ================= */}
      {featuredJob ? (
        <div className="bg-white text-[#0B2E22] border border-[#0B2E22]/12 rounded-[20px] p-5 sm:p-6 shadow-[0_8px_24px_rgba(11,46,34,0.04)] space-y-4">
          <div className="flex items-center justify-between border-b border-[#0B2E22]/10 pb-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-[#0B2E22]" />
              <span className="text-xs font-semibold text-[#0B2E22]">
                Top matched role
              </span>
            </div>
            <span className="px-3 py-0.5 rounded-full bg-[#C6F432] text-[#0B2E22] text-xs font-semibold">
              {featuredJob.matchPercentage || 85}% skill match
            </span>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FAFAF7] border border-[#0B2E22]/12 overflow-hidden flex items-center justify-center shrink-0">
                {featuredJob.logo ? (
                  <img src={featuredJob.logo} alt={featuredJob.company} className="w-full h-full object-cover" />
                ) : (
                  <Building2 className="w-6 h-6 text-[#0B2E22]/55" />
                )}
              </div>
              <div>
                <span className="text-xs font-semibold text-[#0B2E22]/65">{featuredJob.company}</span>
                <h3 className="text-xl sm:text-2xl font-normal font-serif-headline text-[#0B2E22]">{featuredJob.title}</h3>
                <div className="flex flex-wrap gap-2 text-xs text-[#0B2E22]/65 mt-0.5">
                  <span>{featuredJob.location}</span>
                  {featuredJob.salary && <span>· {featuredJob.salary}</span>}
                  {featuredJob.jobType && <span>· {featuredJob.jobType}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto">
              <button
                onClick={() =>
                  navigate('/new-session', {
                    state: {
                      targetRole: featuredJob.title,
                      resumeId: latestResume?._id,
                    },
                  })
                }
                className="w-full sm:w-auto min-h-[44px] justify-center px-4 py-2 rounded-full bg-[#C6F432] text-[#0B2E22] font-semibold text-xs hover:brightness-95 transition-all flex items-center space-x-1.5 cursor-pointer"
                title="Configure an AI mock interview tailored to this specific job"
              >
                <PlayCircle className="w-4 h-4 text-[#0B2E22]" />
                <span>Practice interview</span>
              </button>

              <button
                onClick={() =>
                  navigate('/cover-letter', {
                    state: {
                      company: featuredJob.company,
                      role: featuredJob.title,
                      resumeId: latestResume?._id,
                    },
                  })
                }
                className="w-full sm:w-auto min-h-[44px] justify-center px-4 py-2 rounded-full bg-[#FAFAF7] text-[#0B2E22] font-medium text-xs border border-[#0B2E22]/15 hover:bg-[#F1F4EF] transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#0B2E22]" />
                <span>Cover letter</span>
              </button>

              {featuredJob.applyUrl && (
                <button
                  onClick={() => window.open(featuredJob.applyUrl, '_blank')}
                  className="w-full sm:w-auto min-h-[44px] justify-center px-4 py-2 rounded-full bg-black text-white font-medium text-xs hover:bg-[#0B2E22] transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <span>Apply</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#C6F432]" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white text-[#0B2E22] border border-[#0B2E22]/12 rounded-[20px] p-6 text-center space-y-2.5">
          <Briefcase className="w-8 h-8 text-[#0B2E22]/35 mx-auto" />
          <h3 className="font-serif-headline text-xl font-normal text-[#0B2E22]">No live job matches indexed yet</h3>
          <p className="text-xs text-[#0B2E22]/65 max-w-md mx-auto">
            Upload your resume or set your target role to trigger our AI job recommendation pipeline.
          </p>
          <button
            onClick={() => navigate('/career-hub?tab=jobs')}
            className="min-h-[44px] px-5 py-2 bg-[#C6F432] text-[#0B2E22] rounded-full text-xs font-semibold inline-flex items-center space-x-1.5 mt-2 cursor-pointer"
          >
            <span>Explore Career Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ================= 6. CAREER PROGRESS ROADMAP & TODAY'S GOALS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Real Career Timeline Widget */}
        <div className="lg:col-span-7 bg-white text-[#0B2E22] border border-[#0B2E22]/12 rounded-[20px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#0B2E22]/10">
            <h3 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22] flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-[#0B2E22]" />
              <span>Career progress roadmap</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#A9B8FF]/50 text-[#0B2E22] text-xs font-semibold">
              {timelineSteps.filter((s) => s.completed).length} / {timelineSteps.length} confirmed
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            {timelineSteps.map((step, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl border text-center space-y-1.5 flex flex-col justify-between ${
                  step.completed
                    ? 'bg-[#0B2E22] border-[#0B2E22] text-white font-medium'
                    : 'bg-[#FAFAF7] border-[#0B2E22]/12 text-[#0B2E22]/65 font-medium'
                }`}
              >
                <div className={`w-6 h-6 rounded-full mx-auto flex items-center justify-center text-xs ${step.completed ? 'bg-[#C6F432] text-[#0B2E22]' : 'bg-[#0B2E22]/10 text-[#0B2E22]/50'}`}>
                  {step.completed ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                </div>
                <span className="text-xs leading-tight block">{step.label}</span>
                <span className={`text-[10px] font-semibold ${step.completed ? 'text-[#C6F432]' : 'text-[#0B2E22]/45'}`}>
                  {step.completed ? 'Achieved' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Goals Checklist */}
        <div className="lg:col-span-5 bg-white text-[#0B2E22] border border-[#0B2E22]/12 rounded-[20px] p-5 sm:p-6 space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#0B2E22]/60 flex items-center space-x-1">
              <Target className="w-3.5 h-3.5" />
              <span>Recommended daily goals</span>
            </span>
            <h3 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22]">
              Prep targets
            </h3>
          </div>

          <div className="space-y-2">
            {goals.map((g) => (
              <div
                key={g.id}
                onClick={() => toggleGoal(g.id)}
                className={`p-3 rounded-xl border text-xs font-medium flex items-center space-x-2.5 cursor-pointer transition-colors ${
                  g.completed
                    ? 'bg-[#C6F432]/25 border-[#0B2E22]/25 text-[#0B2E22] line-through'
                    : 'bg-[#FAFAF7] border-[#0B2E22]/12 text-[#0B2E22] hover:border-[#0B2E22]/40'
                }`}
              >
                <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${g.completed ? 'bg-[#0B2E22] border-[#0B2E22] text-[#C6F432]' : 'border-[#0B2E22]/30 bg-white'}`}>
                  {g.completed && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <span>{g.text}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#0B2E22]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-[#0B2E22]/65">
            <span>Click targets to mark complete</span>
            <button
              onClick={() => navigate('/new-session', { state: { targetRole: effectiveTargetRole } })}
              className="text-[#0B2E22] font-semibold underline decoration-[#C6F432] decoration-2 underline-offset-4 text-left sm:text-right cursor-pointer"
            >
              Start mock interview →
            </button>
          </div>
        </div>

      </div>

      {/* ================= 7. COMPANY PREP MODAL TRIGGER ================= */}
      {selectedJobForPrep && (
        <CompanyPrepModal
          job={selectedJobForPrep}
          onClose={() => setSelectedJobForPrep(null)}
        />
      )}

    </div>
  );
}
