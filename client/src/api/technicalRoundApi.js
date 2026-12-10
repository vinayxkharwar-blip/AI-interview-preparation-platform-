import axiosClient from './axiosClient';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Retries transient HTTP 503 responses (e.g., backend cold-start or Vite proxy offline error)
 * up to maxRetries times before surfacing the error to the UI Retry state.
 */
async function with503Retry(requestFn, maxRetries = 2) {
  let attempt = 0;
  while (true) {
    try {
      return await requestFn();
    } catch (error) {
      const status = error?.response?.status;
      const code = error?.response?.data?.code;
      const is503 = status === 503 || code === 'BACKEND_OFFLINE';

      if (is503 && attempt < maxRetries) {
        attempt += 1;
        await sleep(600 * attempt);
        continue;
      }
      throw error;
    }
  }
}

export async function generateTechnicalRound(sessionId, payload = {}) {
  const response = await with503Retry(() =>
    axiosClient.post(`/sessions/${sessionId}/technical/generate`, payload)
  );
  return response.data;
}

export async function submitTechnicalSubmission(sessionId, payload) {
  const response = await with503Retry(() =>
    axiosClient.post(`/sessions/${sessionId}/technical/submit`, payload)
  );
  return response.data;
}

