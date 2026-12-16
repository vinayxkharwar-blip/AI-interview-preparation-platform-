import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { validateEmail } from '../utils/validation';
import { Mail, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import PrepPilotIcon from '../components/brand/PrepPilotIcon';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { requestPasswordReset } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      setSuccessMessage('');
      return;
    }

    const emailCheck = validateEmail(trimmedEmail);
    if (!emailCheck.isValid) {
      setError('Please enter a valid email address.');
      setSuccessMessage('');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const result = await requestPasswordReset(emailCheck.normalizedEmail);
      setSuccessMessage(
        result?.message ||
          'If an account exists for that email, a password reset link has been sent.'
      );
    } catch (err) {
      const serverMessage =
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message;
      setError(serverMessage || err.message || 'Could not process password reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#FAFAF7] sm:bg-[#E3E6F5]/40 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white text-[#0B2E22] p-6 sm:p-10 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_20px_50px_rgba(11,46,34,0.08)] space-y-6 sm:space-y-7 animate-fadeIn relative">
        <div className="text-center space-y-2">
          <div className="inline-flex justify-center mb-1">
            <PrepPilotIcon size={48} variant="badge" starPulse={false} />
          </div>
          <h2 className="font-serif-headline text-3xl sm:text-4xl font-normal text-[#0B2E22]">
            Reset your password
          </h2>
          <p className="text-xs sm:text-sm text-[#0B2E22]/70">
            Enter your account email and we will prepare a password reset link for you.
          </p>
        </div>

        {successMessage && (
          <div
            data-testid="reset-success-message"
            role="status"
            className="p-3.5 bg-[#e8f5e9] border border-[#0B2E22]/20 rounded-2xl flex items-start space-x-3 text-[#0B2E22] text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0B2E22]" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div
            data-testid="reset-error-message"
            role="alert"
            className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-[#0B2E22]/80 mb-1.5">
              Email address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#0B2E22]/45">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="reset-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@example.com"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white focus:border-[#0B2E22] text-sm"
              />
            </div>
          </div>

          <button
            id="forgot-password-submit"
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] py-3 px-5 rounded-full text-sm font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 disabled:opacity-50 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#0B2E22]" />
            ) : (
              <>
                <span>Send Reset Link</span>
                <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-4 border-t border-[#0B2E22]/10">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 underline-offset-4 hover:text-black"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to sign in</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

