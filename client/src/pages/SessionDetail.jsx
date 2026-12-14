import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import SessionSummary from '../components/SessionSummary';
import ImprovementPlanCard from '../components/ImprovementPlanCard';
import PostInterviewLearning from '../components/PostInterviewLearning';
import FeedbackCard from '../components/FeedbackCard';
import { Loader2, ArrowLeft } from 'lucide-react';
import { toHundredScale } from '../utils/score';

export default function SessionDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await axiosClient.get(`/sessions/${id}`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to load session details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-[#0B2E22]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2E22] mb-2" />
      </div>
    );
  }

  if (!data || !data.session) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 text-center space-y-4 font-sans-body">
        <h2 className="font-serif-headline text-3xl font-normal text-[#0B2E22]">Session not found</h2>
        <Link to="/dashboard" className="text-[#0B2E22] font-semibold text-sm underline decoration-[#C6F432] decoration-2 underline-offset-4">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const { session, questions = [], answers = [], feedback = [], improvementPlan } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-fadeIn">
      <Link
        to="/dashboard"
        className="inline-flex min-h-[40px] items-center space-x-2 text-xs font-semibold text-[#0B2E22]/75 hover:text-[#0B2E22] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to dashboard</span>
      </Link>

      <SessionSummary session={session} />

      {improvementPlan && <ImprovementPlanCard plan={improvementPlan} />}

      <PostInterviewLearning
        session={session}
        improvementPlan={improvementPlan}
        feedbackList={feedback}
      />

      {/* Detailed Q&A Breakdown */}
      <div className="bg-white text-[#0B2E22] p-5 sm:p-8 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-6">
        <h3 className="font-serif-headline text-2xl sm:text-3xl font-normal text-[#0B2E22]">
          Questions & answers ({questions.length})
        </h3>

        <div className="space-y-6">
          {questions.map((q, idx) => {
            const ans = answers.find((a) => String(a.question) === String(q._id));
            const fb = feedback.find((f) => String(f.answer) === String(ans?._id));

            return (
              <div key={q._id} className="p-5 sm:p-6 bg-[#FAFAF7] rounded-[20px] border border-[#0B2E22]/12 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#0B2E22]/60 block">
                      Question {idx + 1} · {q.category}
                    </span>
                    <h4 className="font-serif-headline text-xl font-normal text-[#0B2E22] mt-1">
                      “{q.questionText}”
                    </h4>
                  </div>
                  {(ans?.status === 'no_answer' || fb?.answered === false) ? (
                    <span className="px-3.5 py-1 bg-[#E8EDE9] text-[#0B2E22] font-semibold text-xs rounded-full shrink-0 self-start">
                      Not answered
                    </span>
                  ) : fb ? (
                    <span className="px-3.5 py-1 bg-[#C6F432] text-[#0B2E22] font-semibold text-xs sm:text-sm rounded-full shrink-0 self-start">
                      {toHundredScale(fb.score)} / 100
                    </span>
                  ) : null}
                </div>

                {ans && (
                  <div className="p-4 bg-white rounded-2xl border border-[#0B2E22]/10">
                    <span className="text-xs font-semibold text-[#0B2E22]/60 block mb-1">
                      Your response ({ans.answerType})
                    </span>
                    <p className="text-xs sm:text-sm text-[#0B2E22] leading-relaxed">{ans.transcript}</p>
                  </div>
                )}

                {fb && <FeedbackCard feedback={fb} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
