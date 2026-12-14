import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { validateEmail } from '../utils/validation';
import { Sparkles, User, Mail, Lock, Briefcase, UserPlus, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import PrepPilotIcon from '../components/brand/PrepPilotIcon';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetRole, setTargetRole] = useState('Full Stack Engineer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedRole = targetRole.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    const emailCheck = validateEmail(trimmedEmail);
    if (!emailCheck.isValid) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await register(trimmedName, emailCheck.normalizedEmail, password, trimmedRole || 'Full Stack Engineer');
      setLoading(false);
      navigate('/dashboard');
    } catch (err) {
      console.error('Registration error:', err);
      const serverMessage = typeof err.response?.data === 'string' 
        ? err.response.data 
        : err.response?.data?.message;
      let displayError = serverMessage;
      if (!displayError) {
        if (err.message === 'Network Error' || !err.response) {
          displayError = 'Server unreachable. Please verify the backend server is running on port 5000.';
        } else {
          displayError = err.message || 'Registration failed. Please try again.';
        }
      }
      setError(displayError);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#FAFAF7] sm:bg-[#E3E6F5]/40 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white text-[#0B2E22] p-6 sm:p-10 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_20px_50px_rgba(11,46,34,0.08)] space-y-6 animate-fadeIn relative">

        {/* Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex justify-center mb-1">
            <PrepPilotIcon size={48} variant="badge" starPulse={false} />
          </div>
          <h2 className="font-serif-headline text-3xl sm:text-4xl font-normal text-[#0B2E22]">Create your account</h2>
          <p className="text-xs sm:text-sm text-[#0B2E22]/70">
            Start personalized AI mock interviews tailored to your target job role.
          </p>
        </div>

        {error && (
          <div data-testid="error-message" role="alert" className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-[#0B2E22]/80 mb-1.5">Full name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#0B2E22]/45">
                <User className="w-4 h-4" />
              </div>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vinay Kharwar"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white focus:border-[#0B2E22] text-sm"
              />
            </div>
          </div>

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
                placeholder="vinay@example.com"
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
                placeholder="Minimum 6 characters"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white focus:border-[#0B2E22] text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="targetRole" className="block text-xs font-medium text-[#0B2E22]/80 mb-1.5">Target job role</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#0B2E22]/45">
                <Briefcase className="w-4 h-4" />
              </div>
              <input
                id="targetRole"
                name="targetRole"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full Stack Engineer, DevOps"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:bg-white focus:border-[#0B2E22] text-sm"
              />
            </div>
          </div>

          <button
            id="register-submit"
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] py-3 px-5 rounded-full text-sm font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 disabled:opacity-50 transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#0B2E22]" />
            ) : (
              <>
                <span>Create free account</span>
                <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-4 border-t border-[#0B2E22]/10">
          <p className="text-xs text-[#0B2E22]/70">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 underline-offset-4 hover:text-black">
              Log in
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
