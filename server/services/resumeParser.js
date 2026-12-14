import fs from 'fs';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export const SCANNED_PDF_ERROR =
  'This PDF has no readable text. Upload a DOCX or a text-based PDF.';

/**
 * Validates extracted resume text length and alphabetic token ratio.
 * Throws a 400-tagged Error if text is empty, < 200 chars, or > 40% non-alphabetic tokens.
 */
export const validateExtractedResumeText = (rawText, fileType = 'pdf') => {
  const text = typeof rawText === 'string' ? rawText.replace(/\0/g, '').trim() : '';

  if (!text || (fileType === 'pdf' && text.length < 50)) {
    const err = new Error(SCANNED_PDF_ERROR);
    err.statusCode = 400;
    err.code = 'SCANNED_OR_EMPTY_PDF';
    throw err;
  }

  if (text.length < 200) {
    const err = new Error(
      fileType === 'pdf'
        ? SCANNED_PDF_ERROR
        : 'Resume has too little readable text (minimum 200 characters). Upload a DOCX or a text-based PDF.'
    );
    err.statusCode = 400;
    err.code = 'RESUME_TEXT_TOO_SHORT';
    throw err;
  }

  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    const err = new Error(SCANNED_PDF_ERROR);
    err.statusCode = 400;
    err.code = 'RESUME_EMPTY_TOKENS';
    throw err;
  }

  const nonAlphabeticCount = tokens.filter((token) => !/[a-zA-Z]{2,}|^[a-zA-Z]$/.test(token.replace(/[^a-zA-Z0-9]/g, '')) && !/[a-zA-Z]/.test(token)).length;
  const nonAlphabeticRatio = nonAlphabeticCount / tokens.length;

  if (nonAlphabeticRatio > 0.4) {
    const err = new Error(SCANNED_PDF_ERROR);
    err.statusCode = 400;
    err.code = 'RESUME_NON_ALPHABETIC';
    throw err;
  }

  return text;
};

export const parseResumeFile = async (filePath, fileType) => {
  const dataBuffer = fs.readFileSync(filePath);
  let extractedText = '';

  if (fileType === 'pdf') {
    let parser = pdfParse;
    if (typeof parser !== 'function' && parser && typeof parser.default === 'function') {
      parser = parser.default;
    }

    if (typeof parser !== 'function') {
      throw new Error('PDF parser is unavailable.');
    }

    try {
      const pdfData = await parser(dataBuffer);
      extractedText = (pdfData?.text || '').trim();
    } catch (pdfErr) {
      const err = new Error(SCANNED_PDF_ERROR);
      err.statusCode = 400;
      err.code = 'PDF_PARSE_FAILED';
      throw err;
    }

    return validateExtractedResumeText(extractedText, 'pdf');
  }

  if (fileType === 'docx' || fileType === 'doc') {
    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    extractedText = (result?.value || '').trim();
    return validateExtractedResumeText(extractedText, 'docx');
  }

  extractedText = dataBuffer.toString('utf-8').trim();
  return validateExtractedResumeText(extractedText, fileType);
};
