import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  ArrowRight, 
  UploadCloud, 
  Briefcase, 
  Send, 
  PlayCircle, 
  Trophy,
  Zap,
  Target
} from 'lucide-react';

export default function NextBestAction({ 
  hasResume = false, 
  hasJobs = false, 
  placementDrive = null,
  hasApplications = false, 
  completedInterviewsCount = 0,
  targetRole = 'Full Stack Engineer'
}) {
  const navigate = useNavigate();

  // Dynamic Next Best Action Logic based on actual persisted candidate state
  let action;

  if (!hasResume) {
    action = {
      step: 'Profile Foundation',
      title: 'Upload and analyze your resume',
      description: 'Upload your resume in PDF or DOCX format to calculate your ATS score and extract verified skills.',
      buttonText: 'Upload resume',
      icon: UploadCloud,
      path: '/resumes',
      bgBadge: 'bg-[#F7E45A] text-[#0B2E22]',
    };
  } else if (hasResume && !hasApplications) {
    action = {
      step: 'Opportunity Discovery',
      title: `Explore matched roles for ${targetRole}`,
      description: 'Your resume is analyzed! Discover curated job openings matched to your skills and track applications.',
      buttonText: 'Explore Career Hub',
      icon: Briefcase,
      path: '/career-hub?tab=jobs',
      bgBadge: 'bg-[#A9B8FF] text-[#0B2E22]',
    };
  } else if (!placementDrive || (placementDrive.status === 'in_progress' && (placementDrive.currentRound || 1) <= 4)) {
    const isStarted = placementDrive && placementDrive.status === 'in_progress';
    const roundNumber = placementDrive?.currentRound || 1;
    const roundNames = {
      1: 'Aptitude Test',
      2: 'Technical Interview',
      3: 'Group Discussion',
      4: 'Project & Resume Round',
    };
    const roundName = roundNames[roundNumber] || `Round ${roundNumber}`;
    action = {
      step: `Placement Drive · Round ${roundNumber} of 4`,
      title: isStarted ? `Continue round ${roundNumber}: ${roundName}` : 'Start your 4-round AI placement drive',
      description: isStarted
        ? `Advance through your campus hiring simulation. Complete ${roundName} to build your readiness report.`
        : 'Practice the 4-round simulation: Aptitude test, Technical coding round, Group discussion, and Resume interview.',
      buttonText: isStarted ? `Continue round ${roundNumber}` : 'Start placement drive',
      icon: Trophy,
      path: '/placement-drive',
      bgBadge: 'bg-[#C9A7F5] text-[#0B2E22]',
    };
  } else if (completedInterviewsCount === 0) {
    action = {
      step: 'Mock Practice',
      title: `Start your first AI mock interview for ${targetRole}`,
      description: 'Simulate a live interview with STAR framework evaluation and instant spoken feedback.',
      buttonText: 'Start mock interview',
      icon: PlayCircle,
      path: '/new-session',
      bgBadge: 'bg-[#C6F432] text-[#0B2E22]',
    };
  } else if (hasApplications) {
    action = {
      step: 'Application Pipeline',
      title: 'Review applications and track next steps',
      description: 'Monitor your active job applications, scheduled rounds, and offer updates in Career Hub.',
      buttonText: 'Review applications',
      icon: Send,
      path: '/career-hub?tab=applications',
      bgBadge: 'bg-[#A9B8FF] text-[#0B2E22]',
    };
  } else {
    action = {
      step: 'Next Step',
      title: 'Sharpen skills and interview readiness',
      description: 'Review ATS suggestions, explore matched roles, and run follow-up mock interview drills.',
      buttonText: 'Explore Career Hub',
      icon: Zap,
      path: '/career-hub',
      bgBadge: 'bg-[#C6F432] text-[#0B2E22]',
    };
  }

  const Icon = action.icon;

  return (
    <div className="bg-white text-[#0B2E22] border border-[#0B2E22]/12 rounded-[20px] p-5 sm:p-6 shadow-[0_8px_24px_rgba(11,46,34,0.05)] relative overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-3 py-0.5 rounded-full text-[11px] font-semibold ${action.bgBadge}`}>
              {action.step}
            </span>
            <span className="text-xs font-medium text-[#0B2E22]/65 flex items-center space-x-1">
              <Sparkles className="w-3.5 h-3.5 text-[#0B2E22]" />
              <span>Recommended next step</span>
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-normal font-serif-headline text-[#0B2E22]">
            {action.title}
          </h3>

          <p className="text-xs sm:text-sm text-[#0B2E22]/70 font-sans-body leading-relaxed">
            {action.description}
          </p>
        </div>

        <button
          onClick={() => navigate(action.path)}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-full bg-[#C6F432] text-[#0B2E22] hover:brightness-95 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
        >
          <Icon className="w-4 h-4 text-[#0B2E22]" />
          <span>{action.buttonText}</span>
          <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
        </button>
      </div>
    </div>
  );
}
