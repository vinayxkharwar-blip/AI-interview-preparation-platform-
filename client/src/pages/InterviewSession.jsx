import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { startResumeRound } from '../api/placementApi';
import QuestionCard from '../components/QuestionCard';
import AnswerRecorder from '../components/AnswerRecorder';
import FeedbackCard from '../components/FeedbackCard';
import SessionSummary from '../components/SessionSummary';
import ImprovementPlanCard from '../components/ImprovementPlanCard';
import PostInterviewLearning from '../components/PostInterviewLearning';
import { 
  Loader2, 
  AlertCircle, 
  Sparkles, 
  Video, 
  Volume2, 
  Clock, 
  ShieldCheck, 
  Keyboard, 
  Type, 
  ChevronDown, 
  ChevronUp, 
  ArrowRight, 
  CheckCircle2 
} from 'lucide-react';

export default function InterviewSession() {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const driveIdFromState = location.state?.driveId || null;

  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [feedbackMap, setFeedbackMap] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [improvementPlan, setImprovementPlan] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showTextAnswer, setShowTextAnswer] = useState(false);

  useEffect(() => {
    const fetchSessionData = async () => {
      try {
        const res = await axiosClient.get(`/sessions/${sessionId}`);
        const { session: sessDoc, questions: qList, answers: aList, feedback: fList, improvementPlan: planDoc } = res.data;

        setSession(sessDoc);
        setQuestions(qList || []);

        if (!qList || qList.length === 0) {
          console.warn('[InterviewSession] âš ï¸ Session loaded but questions array is empty!');
          setError('No questions found for this session. Please start a new session.');
        }

        const aMap = {};
        const fMap = {};
        if (aList) {
          aList.forEach((a) => {
            aMap[a.question] = a;
          });
        }
        if (fList) {
          fList.forEach((f) => {
            if (f.answer) {
              const matchingAns = aList?.find((a) => String(a._id) === String(f.answer));
              if (matchingAns) {
                fMap[matchingAns.question] = f;
              }
            }
          });
        }

        setAnswersMap(aMap);
        setFeedbackMap(fMap);

        if (sessDoc?.status === 'completed') {
          setSessionCompleted(true);
          setImprovementPlan(planDoc);
          setSummaryData({
            overallScore: sessDoc.overallScore,
            categoryBreakdown: sessDoc.categoryBreakdown,
          });
        }
      } catch (err) {
        console.error('[InterviewSession] Failed to load session details:', err);
        setError('Failed to load interview session details: ' + (err.response?.data?.message || err.message));
      } finally {
        setLoading(false);
      }
    };

    fetchSessionData();
  }, [sessionId]);

  const currentQuestion = questions[currentIndex];
  const currentFeedback = currentQuestion ? feedbackMap[currentQuestion._id] : null;

  const handleAnswerSubmit = async ({
    transcript,
    answerType,
    audioUrl,
    speechSeconds = null,
    noSpeechProb = null,
    avgLogprob = null,
  }) => {
    if (!currentQuestion) {
      setError('Cannot submit answer: current question is invalid or missing.');
      return;
    }

    if (!transcript || !transcript.trim()) {
      setError('We did not catch a full answer. Try again or type your answer.');
      return;
    }

    const questionIdToSubmit = currentQuestion._id || currentQuestion.id;
    const requestPayload = {
      sessionId,
      questionId: questionIdToSubmit,
      transcript: transcript.trim(),
      answerType: answerType || 'text',
      audioUrl: audioUrl || '',
      speechSeconds,
      noSpeechProb,
      avgLogprob,
    };

    setIsSubmitting(true);
    setError('');

    try {
      const res = await axiosClient.post('/answers/submit', requestPayload);
      const { answer, feedback, status: answerStatus, message: rejectMessage } = res.data;

      setAnswersMap((prev) => ({ ...prev, [questionIdToSubmit]: answer }));
      setFeedbackMap((prev) => ({ ...prev, [questionIdToSubmit]: feedback }));

      if (answerStatus === 'no_answer' || answer?.status === 'no_answer') {
        setError(rejectMessage || 'We did not catch a full answer. Try again or type your answer.');
      }

      setIsSubmitting(false);
    } catch (err) {
      console.error('[InterviewSession] Submit answer failed:', err);
      setError(err.response?.data?.message || 'Failed to analyze candidate answer.');
      setIsSubmitting(false);
    }
  };

  const handleNextQuestion = async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowTextAnswer(false);
    } else {
      setIsCompleting(true);
      setError('');
      try {
        const res = await axiosClient.post(`/sessions/${sessionId}/complete`);
        const { overallScore, categoryBreakdown, improvementPlan: planDoc } = res.data;

        setSummaryData({ overallScore, categoryBreakdown });
        setImprovementPlan(planDoc);
        setSessionCompleted(true);
      } catch (err) {
        console.error('Complete session error:', err);
        setError('Error completing interview session.');
      } finally {
        setIsCompleting(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-[#0B2E22] font-medium">
        <Loader2 className="w-10 h-10 animate-spin text-[#0B2E22] mb-3" />
        <p className="text-sm font-bold">Preparing live interview environment...</p>
      </div>
    );
  }

  if (sessionCompleted) {
    const feedbackList = Object.values(feedbackMap);
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
        <SessionSummary
          session={session}
          overallScore={summaryData?.overallScore}
          categoryBreakdown={summaryData?.categoryBreakdown}
          onStartNew={() => navigate('/new-session')}
          onPracticeAgain={
            session?.mode === 'practice' && driveIdFromState
              ? async () => {
                  try {
                    const res = await startResumeRound(driveIdFromState, null, 'practice');
                    if (res?.sessionId) {
                      setSessionCompleted(false);
                      navigate(`/interview/${res.sessionId}`, {
                        state: { mode: 'practice', driveId: driveIdFromState },
                      });
                    }
                  } catch (err) {
                    console.error('[Resume Practice Again Error]', err);
                  }
                }
              : undefined
          }
        />
        {improvementPlan && <ImprovementPlanCard plan={improvementPlan} />}
        <PostInterviewLearning
          session={session}
          improvementPlan={improvementPlan}
          feedbackList={feedbackList}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-6 animate-fadeIn">
      
      {/* Progress Top Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-white text-[#0B2E22] p-4 sm:p-5 rounded-[20px] border border-[#0B2E22]/12 gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-xs font-medium text-[#0B2E22]/65">
            Target role: <strong className="text-[#0B2E22] font-semibold">{session?.targetRole}</strong>
          </span>
          <span className="text-[#0B2E22]/25 hidden xs:inline">Â·</span>
          {session?.focusTopic ? (
            <span className="px-3 py-0.5 bg-[#A9B8FF]/45 text-[#0B2E22] text-xs font-semibold rounded-full">
              Focused practice: {session.focusTopic}
            </span>
          ) : (
            <span className="text-xs font-medium text-[#0B2E22]/65 capitalize">
              Type: <strong className="text-[#0B2E22] font-semibold">{session?.interviewType}</strong>
            </span>
          )}
        </div>

        {/* Progress Bar */}
        <div className="flex items-center justify-between sm:justify-end space-x-3 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#0B2E22]/10">
          <div className="flex-1 sm:w-36 bg-[#E8EDE9] h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-[#0B2E22] h-full transition-all duration-300 rounded-full"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
          <span className="text-xs font-semibold text-[#0B2E22] shrink-0">
            {currentIndex + 1} / {questions.length}
          </span>
        </div>
      </div>

      {error && (
        <div className="p-3.5 sm:p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Focused Practice Badge */}
      {session?.focusTopic && (
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#C6F432] text-[#0B2E22] text-xs font-semibold mb-1">
          <Sparkles className="w-3.5 h-3.5 text-[#0B2E22]" />
          <span>Focused practice: {session.focusTopic}</span>
        </div>
      )}

      {/* PRIMARY ANSWER MODE: FULL-WIDTH HERO VIDEO CALL CARD */}
      {!currentFeedback && (
        <div className="bg-[#0B2E22] text-white rounded-[24px] border border-white/10 p-5 sm:p-8 space-y-5 shadow-[0_18px_45px_rgba(11,46,34,0.12)]">
          {/* Header Row */}
          <div className="flex items-center space-x-3.5">
            <div className="relative shrink-0">
              <div className="w-11 h-11 rounded-full bg-[#124B38] border border-white/15 flex items-center justify-center">
                <Volume2 className="w-5 h-5 text-[#C6F432]" />
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#C6F432] border-2 border-[#0B2E22]"></span>
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-white leading-tight">Alex Â· AI Interviewer</h3>
              <p className="text-xs text-white/65 mt-0.5">
                Voice session Â· live follow-ups & instant feedback
              </p>
            </div>
          </div>

          {/* Conversational Question Prompt */}
          <div className="bg-white/[0.05] border border-white/12 p-5 sm:p-7 rounded-[20px] space-y-3">
            <p className="text-xs text-[#C6F432] font-medium">
              Question {currentIndex + 1} of {questions.length}
            </p>
            <p className="font-serif-headline text-2xl sm:text-3xl font-normal text-white leading-snug">
              “{currentQuestion?.questionText}”
            </p>
            <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
              Speak naturally in real time. Alex listens, evaluates your structure and technical depth, and asks contextual follow-ups.
            </p>
          </div>

          {/* Primary CTA Button */}
          <div>
            <button
              type="button"
              onClick={() => navigate(`/interview/${sessionId}/live`)}
              className="w-full min-h-[48px] py-3.5 px-6 bg-[#C6F432] hover:brightness-95 text-[#0B2E22] font-semibold text-sm sm:text-base rounded-full transition-all flex items-center justify-center space-x-2 active:scale-[0.99] cursor-pointer"
            >
              <Video className="w-4 h-4 text-[#0B2E22]" />
              <span>Start live interview</span>
              <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
            </button>
          </div>
        </div>
      )}

      {/* SECONDARY MODE: COLLAPSED / EXPANDABLE TEXT & VOICE INPUT */}
      {!currentFeedback && (
        <div className="space-y-6">
          {!showTextAnswer ? (
            <div className="p-4 bg-white text-[#0B2E22] rounded-[20px] border border-[#0B2E22]/12 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-[#FAFAF7] text-[#0B2E22] rounded-full border border-[#0B2E22]/10">
                  <Keyboard className="w-4 h-4" />
                </div>
                <p className="text-xs sm:text-sm text-[#0B2E22]/75 font-medium">
                  Prefer to type instead? Answer with text or a voice recording below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTextAnswer(true)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#FAFAF7] hover:bg-[#F1F4EF] text-[#0B2E22] font-medium text-xs rounded-full border border-[#0B2E22]/15 transition-all flex items-center justify-center space-x-1.5 shrink-0 cursor-pointer"
              >
                <Type className="w-3.5 h-3.5 text-[#0B2E22]/70" />
                <span>Type instead</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#0B2E22]/50" />
              </button>
            </div>
          ) : (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-[#0B2E22]/75 flex items-center space-x-2">
                  <Type className="w-4 h-4 text-[#0B2E22]" />
                  <span>Text & voice workspace</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowTextAnswer(false)}
                  className="text-xs font-medium text-[#0B2E22]/65 hover:text-[#0B2E22] flex items-center space-x-1 cursor-pointer transition-colors"
                >
                  <span>Hide text input</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>

              {currentQuestion && (
                <QuestionCard
                  question={currentQuestion}
                  currentNumber={currentIndex + 1}
                  totalQuestions={questions.length}
                />
              )}

              <AnswerRecorder
                onAnswerSubmitted={handleAnswerSubmit}
                isSubmitting={isSubmitting}
              />
            </div>
          )}
        </div>
      )}

      {/* Step 3: Instant Feedback & Score Evaluation */}
      {currentFeedback && (
        <div className="space-y-6">
          <FeedbackCard feedback={currentFeedback} />

          <button
            onClick={handleNextQuestion}
            disabled={isCompleting}
            className="w-full min-h-[48px] py-3.5 px-6 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 transition-all flex items-center justify-center space-x-2 text-sm sm:text-base cursor-pointer"
          >
            {isCompleting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-[#0B2E22]" />
                <span>Generating your final report...</span>
              </>
            ) : currentIndex < questions.length - 1 ? (
              <>
                <span>Next question</span>
                <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-[#0B2E22]" />
                <span>Finish & view full report</span>
              </>
            )}
          </button>
        </div>
      )}

    </div>
  );
}
