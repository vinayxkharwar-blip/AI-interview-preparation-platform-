import React, { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import { Loader2, BarChart3 } from 'lucide-react';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await axiosClient.get('/analytics/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Failed to load analytics dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fadeIn">
      <div className="bg-[#0B2E22] text-white p-6 sm:p-8 rounded-[24px]">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 bg-[#C6F432] rounded-full text-[#0B2E22] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h1 className="font-serif-headline text-2xl sm:text-4xl font-normal text-white leading-tight">
            Progress & analytics
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-white/75 max-w-2xl">
          Score progression over time, skill area breakdown, and recurring topics to strengthen across your mock interviews.
        </p>
      </div>

      {loading ? (
        <div className="min-h-[50vh] flex flex-col items-center justify-center text-[#0B2E22] font-medium">
          <Loader2 className="w-8 h-8 animate-spin text-[#0B2E22] mb-2" />
          <span className="text-sm font-medium">Loading analytics...</span>
        </div>
      ) : (
        <AnalyticsDashboard analyticsData={data} />
      )}
    </div>
  );
}
