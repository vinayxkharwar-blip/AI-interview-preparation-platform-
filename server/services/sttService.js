import fs from 'fs';
import path from 'path';
import { openaiClient, isOpenAIConfigured } from '../config/openai.js';

const NO_SPEECH_PROB_THRESHOLD = 0.6;

/**
 * Detailed Whisper transcription with segment-level no_speech_prob filtering.
 * Discards segments with no_speech_prob > 0.6 and logs rejection reason without PII.
 */
export const transcribeAudioDetailed = async (filePath) => {
  let tempFilePath = null;
  const startedAt = Date.now();
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Audio file not found at path: ${filePath}`);
    }

    if (!isOpenAIConfigured || !openaiClient) {
      throw new Error('OpenAI STT is not configured (OPENAI_API_KEY missing).');
    }

    const ext = path.extname(filePath).toLowerCase();
    const validAudioExts = ['.webm', '.wav', '.mp3', '.m4a', '.ogg', '.flac', '.mp4'];
    let targetPath = filePath;

    if (!ext || !validAudioExts.includes(ext)) {
      tempFilePath = `${filePath}.webm`;
      fs.copyFileSync(filePath, tempFilePath);
      targetPath = tempFilePath;
    }

    const sttModel = process.env.OPENAI_STT_MODEL || 'whisper-1';
    const transcription = await openaiClient.audio.transcriptions.create({
      file: fs.createReadStream(targetPath),
      model: sttModel,
      response_format: 'verbose_json',
      language: 'en',
    });

    const latencyMs = Date.now() - startedAt;
    const rawSegments = Array.isArray(transcription?.segments) ? transcription.segments : [];

    if (rawSegments.length > 0) {
      const keptSegments = [];
      let discardedCount = 0;
      let totalNoSpeechProb = 0;
      let totalLogprob = 0;
      let logprobCount = 0;

      for (const seg of rawSegments) {
        const nsp = typeof seg?.no_speech_prob === 'number' ? seg.no_speech_prob : 0;
        totalNoSpeechProb += nsp;
        if (typeof seg?.avg_logprob === 'number') {
          totalLogprob += seg.avg_logprob;
          logprobCount++;
        }

        if (nsp > NO_SPEECH_PROB_THRESHOLD) {
          discardedCount++;
        } else if (seg?.text) {
          keptSegments.push(seg.text.trim());
        }
      }

      const avgNoSpeechProb = Number((totalNoSpeechProb / rawSegments.length).toFixed(3));
      const avgLogprob = logprobCount > 0 ? Number((totalLogprob / logprobCount).toFixed(3)) : null;

      if (keptSegments.length === 0) {
        console.warn('[Answer Rejection]', {
          reason: 'low_speech_prob',
          discardedSegments: discardedCount,
          avgNoSpeechProb,
          latencyMs,
        });
        return {
          transcript: '',
          noSpeechProb: avgNoSpeechProb,
          avgLogprob,
          discarded: true,
          rejectionReason: 'low_speech_prob',
        };
      }

      const keptNoSpeechSum = rawSegments
        .filter((s) => (typeof s?.no_speech_prob === 'number' ? s.no_speech_prob : 0) <= NO_SPEECH_PROB_THRESHOLD)
        .reduce((acc, s) => acc + (typeof s?.no_speech_prob === 'number' ? s.no_speech_prob : 0), 0);

      const finalNoSpeechProb = Number((keptNoSpeechSum / keptSegments.length).toFixed(3));
      const cleanTranscript = keptSegments.join(' ').replace(/\s+/g, ' ').trim();

      console.log('[OpenAI STT Success]', {
        latencyMs,
        keptSegments: keptSegments.length,
        discardedSegments: discardedCount,
        noSpeechProb: finalNoSpeechProb,
      });

      return {
        transcript: cleanTranscript,
        noSpeechProb: finalNoSpeechProb,
        avgLogprob,
        discarded: false,
        rejectionReason: null,
      };
    }

    const fallbackText = (transcription?.text || '').trim();
    console.log('[OpenAI STT Success]', { latencyMs, chars: fallbackText.length });
    return {
      transcript: fallbackText,
      noSpeechProb: null,
      avgLogprob: null,
      discarded: !fallbackText,
      rejectionReason: fallbackText ? null : 'no_speech',
    };
  } catch (error) {
    console.error('[OpenAI STT Service Error]', {
      latencyMs: Date.now() - startedAt,
      message: error.message,
    });
    return {
      transcript: '',
      noSpeechProb: 1,
      avgLogprob: null,
      discarded: true,
      rejectionReason: 'no_speech',
      error: error.message,
    };
  } finally {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch {
        // silent cleanup
      }
    }
  }
};

export const transcribeAudio = async (filePath) => {
  const result = await transcribeAudioDetailed(filePath);
  return result.transcript || '';
};
