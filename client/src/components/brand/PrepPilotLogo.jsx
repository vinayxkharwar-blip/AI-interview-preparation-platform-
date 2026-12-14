import React from 'react';
import PrepPilotIcon from './PrepPilotIcon';

/**
 * PrepPilotLogo Component
 * Editorial PrepPilot wordmark + lime/forest icon mark.
 */
export default function PrepPilotLogo({
  variant = 'light', // 'light' (on light bg), 'dark' (on forest-green bg), 'icon-only'
  size = 'sm', // 'sm' | 'md' | 'lg' | 'xl'
  showTagline = false,
  iconVariant,
  className = '',
  starPulse = false,
}) {
  const iconSizeMap = {
    sm: 34,
    md: 42,
    lg: 52,
    xl: 64,
  };

  const textClassMap = {
    sm: 'text-[22px] sm:text-[26px]',
    md: 'text-2xl sm:text-3xl',
    lg: 'text-3xl sm:text-4xl',
    xl: 'text-4xl sm:text-5xl',
  };

  const taglineClassMap = {
    sm: 'text-[10px]',
    md: 'text-[11px]',
    lg: 'text-xs',
    xl: 'text-sm',
  };

  const iconPx = iconSizeMap[size] || 34;
  const isDarkBg = variant === 'dark';
  const resolvedIconVariant = iconVariant || (isDarkBg ? 'badge-cream' : 'badge');

  if (variant === 'icon-only') {
    return (
      <PrepPilotIcon
        size={iconPx}
        variant={resolvedIconVariant}
        starPulse={starPulse}
        className={className}
      />
    );
  }

  const prepPilotTextColor = isDarkBg ? 'text-white' : 'text-[#0B2E22]';
  const accentTextColor = isDarkBg ? 'text-[#C6F432]' : 'text-[#0B2E22]/55';

  return (
    <div className={`inline-flex items-center space-x-2.5 select-none ${className}`}>
      <PrepPilotIcon
        size={iconPx}
        variant={resolvedIconVariant}
        starPulse={starPulse}
        className="group-hover:scale-105 transition-transform shrink-0"
      />

      <div className="flex flex-col leading-none">
        <div
          className={`font-serif-headline font-normal tracking-tight ${textClassMap[size] || 'text-2xl'} flex items-baseline`}
        >
          <span className={prepPilotTextColor}>PrepPilot</span>
          <span className={`${accentTextColor} text-[0.65em] font-sans font-semibold ml-1`}>AI</span>
        </div>

        {showTagline && (
          <span
            className={`font-sans font-medium ${taglineClassMap[size]} ${
              isDarkBg ? 'text-[#C6F432]' : 'text-[#0B2E22]/65'
            } mt-1`}
          >
            Practice. Get feedback. Get hired.
          </span>
        )}
      </div>
    </div>
  );
}
