import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { validateEmail } from '../utils/validation';
import { isTokenExpired, clearAuthSession } from '../utils/token';
import { Sparkles, Mail, Lock, LogIn, AlertCircle, Loader2, ArrowRight, Check, Clock } from 'lucide-react';
import PrepPilotIcon from '../components/brand/PrepPilotIcon';
import PrepPilotLogo from '../components/brand/PrepPilotLogo';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Proactively clear any expired session tokens when arriving on login page
    const rawToken = localStorage.getItem('token');
    if (rawToken && isTokenExpired(rawToken)) {
      clearAuthSession();
    }

    // Check if user was gracefully redirected due to session expiration
    const reason = sessionStorage.getItem('preppilot_auth_redirect_reason');
    if (reason) {
      setInfoMessage(reason);
      sessionStorage.removeItem('preppilot_auth_redirect_reason');
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    const emailCheck = validateEmail(trimmedEmail);
    if (!emailCheck.isValid) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await login(emailCheck.normalizedEmail, password);
      setLoading(false);
      const searchParams = new URLSearchParams(location.search);
      const redirectTo = searchParams.get('redirect') || '/dashboard';
      navigate(redirectTo);
    } catch (err) {
      console.error('Login error:', err);
      const serverMessage = typeof err.response?.data === 'string'
        ? err.response.data
        : err.response?.data?.message;
      let displayError = serverMessage;
      if (!displayError) {
        if (err.message === 'Network Error' || !err.response) {
          displayError = 'Server unreachable. Please verify the backend server is running on port 5000.';
        } else {
          displayError = err.message || 'Invalid credentials or server unavailable.';
        }
      }
      setError(displayError);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#FAFAF7] sm:bg-[#E3E6F5]/40 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white text-[#0B2E22] p-6 sm:p-10 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_20px_50px_rgba(11,46,34,0.08)] space-y-6 sm:space-y-7 animate-fadeIn relative">

        {/* Title & Logo */}
        <div className="text-center space-y-2">
          <div className="inline-flex justify-center mb-1">
            <PrepPilotIcon size={48} variant="badge" starPulse={false} />
          </div>
          <h2 className="font-serif-headline text-3xl sm:text-4xl font-normal text-[#0B2E22]">Welcome back</h2>
          <p className="text-xs sm:text-sm text-[#0B2E22]/70">
            Sign in to access your AI mock sessions, feedback & progress analytics.
          </p>
        </div>

        {infoMessage && (
          <div data-testid="info-message" role="status" className="p-3.5 bg-[#F7E45A]/30 border border-[#0B2E22]/15 rounded-2xl flex items-center space-x-3 text-[#0B2E22] text-xs font-medium">
            <Clock className="w-4 h-4 shrink-0 text-[#0B2E22]" />
            <span>{infoMessage}</span>
          </div>
        )}

        {error && (
          <div data-testid="error-message" role="alert" className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#0B2E22]/80 mb-1.5">Email address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#0B2E22]/45">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="email"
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

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#0B2E22]/80 mb-1.5">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#0B2E22]/45">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white focus:border-[#0B2E22] text-sm"
              />
            </div>
            <div className="mt-2 flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#0B2E22]/80 hover:text-[#0B2E22] underline decoration-[#C6F432] decoration-2 underline-offset-4 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <button
            id="login-submit"
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] py-3 px-5 rounded-full text-sm font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 disabled:opacity-50 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#0B2E22]" />
            ) : (
              <>
                <span>Sign in to PrepPilot</span>
                <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-4 border-t border-[#0B2E22]/10">
          <p className="text-xs text-[#0B2E22]/70">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 underline-offset-4 hover:text-black">
              Create an account
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
