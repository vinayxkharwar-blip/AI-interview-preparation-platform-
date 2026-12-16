export const ANALYTICS_UPDATED_EVENT = 'preppilot:analytics-updated';
export const ANALYTICS_UPDATED_STORAGE_KEY = 'preppilot_analytics_updated_at';

/**
 * Broadcasts that a placement test, round, or interview was completed
 * so mounted or cached Analytics views immediately refetch fresh metrics.
 */
export function notifyAnalyticsUpdated(detail = {}) {
  try {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(ANALYTICS_UPDATED_STORAGE_KEY, String(Date.now()));
      } catch {}
      window.dispatchEvent(
        new CustomEvent(ANALYTICS_UPDATED_EVENT, {
          detail: { ...detail, updatedAt: Date.now() },
        })
      );
    }
  } catch (err) {
    console.warn('[AnalyticsEvents] Failed to dispatch update event:', err);
  }
}

