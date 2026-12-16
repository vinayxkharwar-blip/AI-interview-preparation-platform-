import React, { useEffect, useState, useCallback } from 'react';
import axiosClient from '../api/axiosClient';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import {
  ANALYTICS_UPDATED_EVENT,
  ANALYTICS_UPDATED_STORAGE_KEY,
} from '../utils/analyticsEvents';
import { Loader2, BarChart3, AlertCircle, RefreshCw } from 'lucide-react';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      const res = await axiosClient.get('/analytics/dashboard', {
        params: { _t: Date.now() },
      });
      setData(res.data);
    } catch (err) {
      console.error('Failed to load analytics dashboard:', err);
      const message =
        err?.response?.data?.message ||
        err?.userMessage ||
        'Failed to load analytics data. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    const handleAnalyticsUpdated = () => {
      fetchAnalytics({ silent: Boolean(data) });
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchAnalytics({ silent: true });
      }
    };

    const handleStorage = (e) => {
      if (e.key === ANALYTICS_UPDATED_STORAGE_KEY) {
        fetchAnalytics({ silent: Boolean(data) });
      }
    };

    window.addEventListener(ANALYTICS_UPDATED_EVENT, handleAnalyticsUpdated);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(ANALYTICS_UPDATED_EVENT, handleAnalyticsUpdated);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('storage', handleStorage);
    };
  }, [fetchAnalytics, data]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fadeIn">
      <div className="bg-[#0B2E22] text-white p-6 sm:p-8 rounded-[24px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-10 h-10 bg-[#C6F432] rounded-full text-[#0B2E22] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h1 className="font-serif-headline text-2xl sm:text-4xl font-normal text-white leading-tight">
              Progress & analytics
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-white/75 max-w-2xl">
            Score progression over time, skill area breakdown, and recurring topics to strengthen across your mock interviews and placement tests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchAnalytics({ silent: Boolean(data) })}
          disabled={loading || refreshing}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 self-start sm:self-auto rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#C6F432] ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Unable to load analytics</p>
              <p className="text-xs text-rose-800/85">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAnalytics()}
            disabled={loading || refreshing}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#0B2E22] hover:bg-black text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#C6F432]" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="min-h-[50vh] flex flex-col items-center justify-center text-[#0B2E22] font-medium">
          <Loader2 className="w-8 h-8 animate-spin text-[#0B2E22] mb-2" />
          <span className="text-sm font-medium">Loading analytics...</span>
        </div>
      ) : !error || data ? (
        <AnalyticsDashboard analyticsData={data} />
      ) : null}
    </div>
  );
}
