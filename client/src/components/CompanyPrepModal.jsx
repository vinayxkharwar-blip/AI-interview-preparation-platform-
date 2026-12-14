import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  MapPin, 
  DollarSign, 
  Briefcase, 
  Sparkles, 
  PlayCircle, 
  X, 
  CheckCircle2, 
  HelpCircle, 
  TrendingUp,
  Award
} from 'lucide-react';

export default function CompanyPrepModal({ job, onClose }) {
  const navigate = useNavigate();

  if (!job) return null;

  const handleStartInterview = () => {
    onClose();
    navigate('/new-session', {
      state: {
        targetRole: job.title,
        focusTopic: `${job.company} - ${job.title}`,
      },
    });
  };

  const sampleQuestions = [
    `How would you design a scalable microservice architecture for ${job.company}'s core business?`,
    `Walk us through a technical challenge you solved using ${job.skills?.[0] || 'React'} or ${job.skills?.[1] || 'Node.js'}.`,
    `Explain how you ensure low latency, high availability, and database transaction integrity under load.`,
    `Why do you want to join ${job.company} as a ${job.title}?`,
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#0B2E22]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn font-sans-body">
      <div className="bg-white text-[#0B2E22] border border-[#0B2E22]/12 rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-8 space-y-4 sm:space-y-6 relative editorial-shadow-lg">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-[#FAFAF7] border border-[#0B2E22]/20 text-[#0B2E22] hover:bg-[#FAFAF7] transition-all cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Company Header */}
        <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 pr-8">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0B2E22]/5 border border-[#0B2E22]/15 overflow-hidden flex items-center justify-center shrink-0">
            {job.logo ? (
              <img src={job.logo} alt={job.company} className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-6 h-6 sm:w-7 sm:h-7 text-[#0B2E22]/70" />
            )}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-black uppercase text-[#0B2E22] tracking-wider block">
              Company Interview Preparation Studio
            </span>
            <h2 className="text-lg sm:text-2xl font-black font-serif-headline text-[#0B2E22] leading-tight truncate">
              {job.company} • {job.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0B2E22]/70 mt-1">
              <span>📍 {job.location || 'Remote'}</span>
              <span>💵 {job.salary || '$120k - $160k'}</span>
              <span className="text-emerald-800 font-extrabold">⚡ {job.matchPercentage || 92}% Match</span>
            </div>
          </div>
        </div>

        {/* Interview Loop Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-xs">
          <div className="p-3 sm:p-3.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-2xl space-y-1">
            <span className="text-[10px] font-black uppercase text-[#0B2E22]">Interview Process</span>
            <p className="font-bold text-[#0B2E22]">4 Rounds (Recruiter, Tech Screening, System Design, Culture)</p>
          </div>
          <div className="p-3 sm:p-3.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-2xl space-y-1">
            <span className="text-[10px] font-black uppercase text-[#0B2E22]">Hiring Velocity</span>
            <p className="font-bold text-emerald-800">Fast Track (10-14 Days)</p>
          </div>
          <div className="p-3 sm:p-3.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-2xl space-y-1">
            <span className="text-[10px] font-black uppercase text-[#0B2E22]">Target Skills</span>
            <p className="font-bold text-[#0B2E22]">{(job.skills || ['React', 'Node']).slice(0, 3).join(', ')}</p>
          </div>
        </div>

        {/* Expected Interview Questions */}
        <div className="space-y-2.5 sm:space-y-3">
          <h3 className="text-sm font-bold font-serif-headline text-[#0B2E22] flex items-center space-x-2">
            <HelpCircle className="w-4 h-4 text-[#0B2E22] shrink-0" />
            <span>Top Predicted Interview Questions for {job.company}</span>
          </h3>
          <div className="space-y-2">
            {sampleQuestions.map((q, idx) => (
              <div key={idx} className="p-2.5 sm:p-3 rounded-xl bg-[#FAFAF7] border border-[#0B2E22]/20 text-xs font-bold text-[#0B2E22] flex items-start space-x-2">
                <span className="text-[#0B2E22] font-black shrink-0">{idx + 1}.</span>
                <span className="leading-snug">{q}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 sm:pt-4 border-t border-[#0B2E22]/15 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-[#0B2E22]/70 font-semibold text-center sm:text-left">
            💡 AI will automatically load {job.company}'s tech stack for your mock session.
          </div>

          <button
            onClick={handleStartInterview}
            className="w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-3 rounded-2xl bg-[#0B2E22] text-white font-bold text-xs hover:bg-[#0B2E22] transition-all flex items-center justify-center space-x-2 editorial-shadow min-h-[44px] cursor-pointer"
          >
            <PlayCircle className="w-4 h-4 text-[#C6F432] shrink-0" />
            <span>Start Practice Interview Loop</span>
          </button>
        </div>

      </div>
    </div>
  );
}
