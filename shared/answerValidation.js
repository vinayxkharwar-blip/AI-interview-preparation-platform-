/**
 * Shared answer validation utility used by both frontend and backend.
 * Backend remains the source of truth for answer acceptance.
 */

const FILLER_WORDS = new Set([
  'thank',
  'thanks',
  'you',
  'okay',
  'ok',
  'hmm',
  'hm',
  'hmmm',
  'um',
  'umm',
  'uh',
  'uhh',
  'ah',
  'ahh',
  'er',
  'erm',
  'bye',
  'goodbye',
  'hello',
  'hi',
  'hey',
  'yeah',
  'yes',
  'yep',
  'no',
  'nope',
  'alright',
  'right',
  'so',
  'well',
  'please',
  'sorry',
  'nothing',
  'none',
  'very',
  'much',
  'for',
  'watching',
  'listening',
  'subscribe',
  'subtitles',
  'amara',
  'org',
  'test',
  'testing',
  'mute',
  'unmute',
]);

const KNOWN_NOISE_PHRASES = [
  'thank you for watching',
  'thanks for watching',
  'thank you very much',
  'please subscribe',
  'subtitles by the amara',
  "sorry, i couldn't transcribe that answer clearly",
  'no audio detected',
];

/**
 * Strips stage/sound markers like [Music], (cough), *noise* and returns clean text.
 */
function stripSoundMarkers(raw = '') {
  return String(raw || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\*[^*]*\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Detects repeated phrases (e.g., "hello hello hello..." or repeating 2-3 word loops).
 */
function isRepeatedPhrase(words) {
  if (!Array.isArray(words) || words.length < 4) return false;
  const unique = new Set(words);
  if (words.length >= 8 && unique.size <= 2) {
    return true;
  }

  for (let n = 1; n <= 3; n++) {
    if (words.length < n * 3) continue;
    const counts = new Map();
    for (let i = 0; i <= words.length - n; i += n) {
      const gram = words.slice(i, i + n).join(' ');
      counts.set(gram, (counts.get(gram) || 0) + 1);
    }
    const maxCount = Math.max(0, ...counts.values());
    const coveredWords = maxCount * n;
    if (maxCount >= 3 && coveredWords / words.length >= 0.65) {
      return true;
    }
  }

  return false;
}

/**
 * Detailed classification for server logging & UI handling.
 * Returns { valid: boolean, reason: 'no_speech' | 'too_short' | 'filler_only' | 'low_speech_prob' | null }
 */
export function classifyAnswerRejection(transcript, speechSeconds = 0, noSpeechProb = null) {
  if (typeof noSpeechProb === 'number' && Number.isFinite(noSpeechProb) && noSpeechProb > 0.6) {
    return { valid: false, reason: 'low_speech_prob' };
  }

  if (typeof transcript !== 'string') {
    return { valid: false, reason: 'no_speech' };
  }

  const stripped = stripSoundMarkers(transcript);
  if (!stripped) {
    return { valid: false, reason: 'no_speech' };
  }

  const nonSpaceChars = stripped.replace(/\s+/g, '');
  const alphaChars = (nonSpaceChars.match(/[a-zA-Z]/g) || []).length;
  if (nonSpaceChars.length === 0 || alphaChars / nonSpaceChars.length < 0.5) {
    return { valid: false, reason: 'no_speech' };
  }

  const lowerClean = stripped
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const phrase of KNOWN_NOISE_PHRASES) {
    if (lowerClean === phrase || lowerClean.startsWith(phrase)) {
      return { valid: false, reason: 'filler_only' };
    }
  }

  const secs = Number(speechSeconds);
  if (!Number.isFinite(secs) || secs < 5) {
    return { valid: false, reason: 'too_short' };
  }

  const rawTokens = lowerClean.split(/\s+/).filter(Boolean);
  const words = rawTokens.filter((token) => {
    const bare = token.replace(/'/g, '');
    return bare.length >= 2 && /[a-zA-Z]/.test(bare);
  });

  if (words.length < 8) {
    return { valid: false, reason: 'too_short' };
  }

  const nonFillerWords = words.filter((w) => !FILLER_WORDS.has(w));
  if (nonFillerWords.length === 0 || nonFillerWords.length < 3) {
    return { valid: false, reason: 'filler_only' };
  }

  if (isRepeatedPhrase(words)) {
    return { valid: false, reason: 'filler_only' };
  }

  return { valid: true, reason: null };
}

/**
 * Shared validator: returns true only when transcript is a real candidate answer
 * with >= 5 speechSeconds, >= 8 words of length >= 2, and non-filler/non-noise speech.
 */
export function isRealAnswer(transcript, speechSeconds) {
  return classifyAnswerRejection(transcript, speechSeconds).valid;
}

export default isRealAnswer;

