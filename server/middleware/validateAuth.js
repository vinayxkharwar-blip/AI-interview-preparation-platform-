import validator from 'validator';
import { acceptsMail } from '../utils/mailDomain.js';

/**
 * Middleware to validate and sanitize login request input
 */
export const validateLoginInput = (req, res, next) => {
  try {
    req.body = req.body && typeof req.body === 'object' ? req.body : {};
    const { email, password } = req.body;

    if (!email || !password || (typeof email === 'string' && !email.trim()) || (typeof password === 'string' && !password.trim())) {
      return res.status(400).json({ message: 'Please provide email and password.' });
    }

    const trimmedEmail = typeof email === 'string' ? email.trim() : '';

    if (!validator.isEmail(trimmedEmail) || /@(gmali|yahho)\.com$/i.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    // Consistent normalization for authentication
    req.body.email = trimmedEmail.toLowerCase();
    next();
  } catch (err) {
    return res.status(400).json({ message: 'Invalid request data provided.' });
  }
};

/**
 * Middleware to validate and sanitize registration request input
 */
export const validateRegisterInput = async (req, res, next) => {
  try {
    req.body = req.body && typeof req.body === 'object' ? req.body : {};
    const { name, email, password, targetRole } = req.body;

    if (
      !name ||
      !email ||
      !password ||
      (typeof name === 'string' && !name.trim()) ||
      (typeof email === 'string' && !email.trim())
    ) {
      return res.status(400).json({ message: 'Please enter all required fields.' });
    }

    const trimmedEmail = typeof email === 'string' ? email.trim() : '';

    if (!validator.isEmail(trimmedEmail) || /@(gmali|yahho)\.com$/i.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (typeof password === 'string' && password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const domain = trimmedEmail.slice(trimmedEmail.lastIndexOf('@') + 1).toLowerCase();
    try {
      if (!(await acceptsMail(domain))) {
        return res.status(400).json({ message: 'This email domain does not accept mail. Check the address and try again.' });
      }
    } catch {
      return res.status(503).json({ message: 'We could not check the email domain right now. Please try again shortly.' });
    }

    // Consistent normalization and sanitization
    req.body.name = typeof name === 'string' ? name.trim() : name;
    req.body.email = trimmedEmail.toLowerCase();
    if (targetRole && typeof targetRole === 'string') {
      req.body.targetRole = targetRole.trim();
    }

    next();
  } catch (err) {
    return res.status(400).json({ message: 'Invalid request data provided.' });
  }
};
