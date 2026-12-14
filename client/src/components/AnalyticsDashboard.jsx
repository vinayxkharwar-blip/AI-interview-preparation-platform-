import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { TrendingUp, Target, AlertTriangle, Award, CheckCircle2, Activity, Zap, PlayCircle, BarChart3 } from 'lucide-react';
import { toHundredScale } from '../utils/score';
import EmptyState from './common/EmptyState';

export default function AnalyticsDashboard({ analyticsData }) {
  if (!analyticsData || !analyticsData.summary) {
    return (
      <EmptyState
        title="No analytics data yet"
        description="Complete a mock interview session to unlock score trends, skill radar charts, and topic focus recommendations."
        icon={BarChart3}
        actionText="Start mock interview"
        actionLink="/new-session"
      />
    );
  }

  const { summary, scoreTrend = [], skillScores = [], weakTopics = [] } = analyticsData;
  const hasAvgScore = summary?.avgScore !== undefined && summary?.avgScore !== null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">

      {/* Metric Cards Top Row */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">

        <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#A9B8FF] rounded-full text-[#0B2E22] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[#0B2E22]/65 font-medium block truncate">Average score</span>
            <h3 className="font-serif-headline text-3xl font-normal text-[#0B2E22] truncate">
              {hasAvgScore ? `${toHundredScale(summary.avgScore)} / 100` : 'N/A'}
            </h3>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#C9A7F5] rounded-full text-[#0B2E22] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[#0B2E22]/65 font-medium block truncate">Sessions completed</span>
            <h3 className="font-serif-headline text-3xl font-normal text-[#0B2E22]">{summary?.totalSessions || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#C6F432] rounded-full text-[#0B2E22] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[#0B2E22]/65 font-medium block truncate">Questions answered</span>
            <h3 className="font-serif-headline text-3xl font-normal text-[#0B2E22]">{summary?.totalAnswers || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)] flex items-center space-x-4">
          <div className="w-12 h-12 bg-[#F7E45A] rounded-full text-[#0B2E22] flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[#0B2E22]/65 font-medium block truncate">Readiness</span>
            <h3 className="font-serif-headline text-2xl font-normal text-[#0B2E22] truncate">{summary?.readinessLevel || 'Not evaluated'}</h3>
          </div>
        </div>

      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Score Progression Trend Line */}
        <div className="bg-white text-[#0B2E22] p-5 sm:p-7 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-[#0B2E22] text-[#C6F432] rounded-full flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-headline text-2xl font-normal text-[#0B2E22] truncate">Score trend over time</h3>
              <p className="text-xs text-[#0B2E22]/65 truncate">Performance across recent mock interviews</p>
            </div>
          </div>

          <div className="h-60 sm:h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#0B2E22" opacity={0.12} />
                <XAxis dataKey="date" stroke="#0B2E22" fontSize={11} />
                <YAxis domain={[0, 10]} stroke="#0B2E22" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(11,46,34,0.15)',
                    borderWidth: '1px',
                    borderRadius: '14px',
                    color: '#0B2E22',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#0B2E22"
                  strokeWidth={2.5}
                  dot={{ r: 5, fill: '#C6F432', strokeWidth: 2, stroke: '#0B2E22' }}
                  activeDot={{ r: 7, fill: '#0B2E22' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Skill Category Radar Chart */}
        <div className="bg-white text-[#0B2E22] p-5 sm:p-7 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-[#0B2E22] text-[#C6F432] rounded-full flex items-center justify-center shrink-0">
              <Target className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-headline text-2xl font-normal text-[#0B2E22] truncate">Skill area breakdown</h3>
              <p className="text-xs text-[#0B2E22]/65 truncate">Proficiency across evaluated interview categories</p>
            </div>
          </div>

          <div className="h-60 sm:h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={skillScores}>
                <PolarGrid stroke="#0B2E22" opacity={0.18} />
                <PolarAngleAxis dataKey="skill" stroke="#0B2E22" fontSize={10} />
                <PolarRadiusAxis angle={30} domain={[0, 10]} stroke="#0B2E22" fontSize={9} />
                <Radar
                  name="Proficiency"
                  dataKey="score"
                  stroke="#0B2E22"
                  fill="#C6F432"
                  fillOpacity={0.55}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(11,46,34,0.15)',
                    borderWidth: '1px',
                    borderRadius: '14px',
                    color: '#0B2E22',
                    fontWeight: '600',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Row 2: Weakest Topic Breakdown */}
      <div className="bg-white text-[#0B2E22] p-5 sm:p-7 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_10px_30px_rgba(11,46,34,0.05)] space-y-5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-[#F7E45A] text-[#0B2E22] rounded-full flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-headline text-2xl font-normal text-[#0B2E22] truncate">Skills to work on</h3>
            <p className="text-xs text-[#0B2E22]/65 truncate">Topics flagged most often in AI answer evaluations</p>
          </div>
        </div>

        {weakTopics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {weakTopics.map((item, idx) => (
              <div
                key={idx}
                className="p-5 bg-[#FAFAF7] rounded-[20px] border border-[#0B2E22]/12 space-y-3 hover:border-[#0B2E22]/30 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#0B2E22] px-2.5 py-0.5 rounded-full bg-[#F7E45A]">
                    Flagged {item.frequency}x
                  </span>
                  <span className="text-xs font-semibold text-[#0B2E22]">Avg: {item.avgScore}/10</span>
                </div>
                <h4 className="font-serif-headline text-xl font-normal text-[#0B2E22] leading-snug">{item.topic}</h4>
                <div className="pt-1">
                  <Link
                    to={`/new-session?focus=${encodeURIComponent(item.topic)}&prevScore=${item.avgScore}`}
                    className="inline-flex min-h-[42px] items-center justify-center space-x-2 w-full py-2 px-4 bg-[#0B2E22] text-white hover:bg-black rounded-full text-xs font-semibold transition-colors"
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-[#C6F432]" />
                    <span>Practice topic drill</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#0B2E22]/60 italic">No recurring weak topics logged yet.</p>
        )}
      </div>

    </div>
  );
}
