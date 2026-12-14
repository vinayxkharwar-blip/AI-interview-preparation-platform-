import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Sparkles,
  Check,
  RotateCcw,
  AlertCircle,
  Plus,
  ArrowRight,
  SlidersHorizontal,
  X
} from 'lucide-react';

export const PREDEFINED_ROLES = [
  'Full Stack Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'DevOps & Cloud Engineer',
  'AI / Machine Learning Engineer',
];

export const POPULAR_CUSTOM_ROLES = [
  'QA Engineer',
  'Cybersecurity Analyst',
  'Data Analyst',
  'SOC Analyst',
  'SAP Consultant',
  'Software Tester',
  'Technical Support Engineer',
];

const CUSTOM_OPTION_VALUE = '__ENTER_CUSTOM_ROLE__';

/**
 * TargetRoleSelector Component
 * Supports both predefined engineering roles and safe, validated custom roles.
 */
export default function TargetRoleSelector({
  value,
  onChange,
  onApply,
  disabled = false,
  label = 'Target Engineering Role',
  helperText,
  className = '',
}) {
  const isPredefined = PREDEFINED_ROLES.includes(value);

  const [isCustomMode, setIsCustomMode] = useState(!isPredefined && Boolean(value));
  const [customInput, setCustomInput] = useState(!isPredefined ? (value || '') : '');
  const [error, setError] = useState('');
  const [isSuccessToast, setIsSuccessToast] = useState(false);

  // Sync with incoming value if it changes externally
  useEffect(() => {
    if (PREDEFINED_ROLES.includes(value)) {
      setIsCustomMode(false);
      setCustomInput('');
    } else if (value) {
      setCustomInput(value);
    }
  }, [value]);

  const handleDropdownChange = (e) => {
    const selectedVal = e.target.value;
    setError('');

    if (selectedVal === CUSTOM_OPTION_VALUE) {
      setIsCustomMode(true);
      setCustomInput(isPredefined ? '' : value);
    } else {
      setIsCustomMode(false);
      setCustomInput('');
      persistAndPropagate(selectedVal);
    }
  };

  const persistAndPropagate = (roleToApply) => {
    const cleanRole = roleToApply.trim().substring(0, 100);

    // Save to localStorage for instant refresh persistence
    try {
      localStorage.setItem('preppilot_target_role', cleanRole);
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        parsed.targetRole = cleanRole;
        localStorage.setItem('user', JSON.stringify(parsed));
      }
    } catch (e) {
      console.warn('[TargetRoleSelector] localStorage error:', e);
    }

    if (onChange) {
      onChange(cleanRole);
    }
    if (onApply) {
      onApply(cleanRole);
    }

    setIsSuccessToast(true);
    setTimeout(() => setIsSuccessToast(false), 2500);
  };

  const handleApplyCustom = (overrideRole) => {
    const roleText = typeof overrideRole === 'string' ? overrideRole : customInput;
    const trimmed = roleText ? roleText.trim() : '';

    if (!trimmed) {
      setError('Role title cannot be empty. Please enter your target job role.');
      return;
    }

    if (trimmed.length > 100) {
      setError('Role title is too long (maximum 100 characters allowed).');
      return;
    }

    setError('');
    persistAndPropagate(trimmed);
  };

  const handleCancelCustom = () => {
    setError('');
    setIsCustomMode(false);
    // If the current value was a custom role, revert to the first predefined role or preserve
    if (!PREDEFINED_ROLES.includes(value)) {
      persistAndPropagate(PREDEFINED_ROLES[0]);
    }
  };

  const handleQuickSelect = (roleName) => {
    setCustomInput(roleName);
    setError('');
    handleApplyCustom(roleName);
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Header & Label */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-[#0B2E22]/80 flex items-center space-x-1.5">
          <Briefcase className="w-3.5 h-3.5 text-[#0B2E22]" />
          <span>{label}</span>
        </label>
        {isSuccessToast && (
          <span className="text-[11px] font-semibold text-[#0B2E22] bg-[#C6F432] px-2.5 py-0.5 rounded-full flex items-center space-x-1 animate-fadeIn">
            <Check className="w-3 h-3 text-[#0B2E22]" />
            <span>Role saved</span>
          </span>
        )}
      </div>

      {!isCustomMode ? (
        <div className="space-y-1.5">
          <div className="relative">
            <select
              value={isPredefined ? value : CUSTOM_OPTION_VALUE}
              onChange={handleDropdownChange}
              disabled={disabled}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#0B2E22]/15 bg-[#FAFAF7] focus:bg-white font-medium text-xs sm:text-sm text-[#0B2E22] focus:outline-none focus:border-[#0B2E22] transition-all disabled:opacity-50 cursor-pointer"
            >
              {PREDEFINED_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
              <option disabled className="text-neutral-400">
                ──────────
              </option>
              <option value={CUSTOM_OPTION_VALUE} className="text-[#0B2E22] font-semibold">
                Enter Custom Role
              </option>
              {!isPredefined && value && (
                <option value={value}>
                  Custom: {value}
                </option>
              )}
            </select>
          </div>

          {!isPredefined && value && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-medium text-[#0B2E22]/70 truncate max-w-[190px]">
                Active: <span className="text-[#0B2E22] underline">{value}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsCustomMode(true);
                  setCustomInput(value);
                }}
                className="text-[11px] font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 cursor-pointer"
              >
                Edit custom role
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-[#FAFAF7] border border-[#0B2E22]/15 space-y-3 animate-fadeIn">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#0B2E22]/70">
              <span>Type your custom role title:</span>
              <span className={customInput.length > 90 ? 'text-amber-700 font-semibold' : 'text-[#0B2E22]/50'}>
                {customInput.length}/100
              </span>
            </div>

            <div className="relative">
              <input
                type="text"
                value={customInput}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  if (error) setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyCustom();
                  } else if (e.key === 'Escape') {
                    handleCancelCustom();
                  }
                }}
                maxLength={100}
                placeholder="Enter your target job role"
                autoFocus
                disabled={disabled}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#0B2E22]/15 bg-white font-medium text-xs sm:text-sm text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none focus:border-[#0B2E22] transition-all"
              />
            </div>

            {error && (
              <p className="text-[11px] font-medium text-rose-700 flex items-center space-x-1 animate-fadeIn">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[#0B2E22]/60">
              Popular roles:
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {POPULAR_CUSTOM_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleQuickSelect(role)}
                  className="px-2.5 py-1 rounded-full border border-[#0B2E22]/15 bg-white hover:bg-[#C6F432] text-[#0B2E22] text-[11px] font-medium transition-colors cursor-pointer"
                >
                  + {role}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#0B2E22]/10">
            <button
              type="button"
              onClick={() => handleApplyCustom()}
              disabled={disabled || !customInput.trim()}
              className="flex-1 min-h-[40px] bg-[#0B2E22] hover:bg-black text-white py-2 px-3 rounded-full text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all disabled:opacity-40 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[#C6F432]" />
              <span>Use custom role</span>
            </button>
            <button
              type="button"
              onClick={handleCancelCustom}
              disabled={disabled}
              className="min-h-[40px] bg-white hover:bg-[#FAFAF7] text-[#0B2E22] py-2 px-3.5 rounded-full text-xs font-medium border border-[#0B2E22]/15 transition-all flex items-center space-x-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-[#0B2E22]/60" />
              <span>Predefined roles</span>
            </button>
          </div>
        </div>
      )}

      {helperText && (
        <p className="text-xs text-[#0B2E22]/60">
          {helperText}
        </p>
      )}
    </div>
  );
}
