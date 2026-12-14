import React from 'react';

/**
 * PrepPilotIcon Component
 * Minimal geometric P-mark inside a deep forest / neon lime editorial badge.
 */
export default function PrepPilotIcon({
  size = 36,
  variant = 'badge', // 'badge' (forest squircle), 'badge-cream' (lime squircle), 'bare'
  className = '',
  starPulse = false,
  ...props
}) {
  const dimension = typeof size === 'number' ? `${size}px` : size;

  if (variant === 'bare') {
    return (
      <svg
        width={dimension}
        height={dimension}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
        {...props}
      >
        <path
          d="M8 38V12C8 9.79 9.79 8 12 8H25C32.18 8 38 13.82 38 21C38 27.6 33.1 33.06 26.75 33.86L26 27.75C29.36 27.05 32 24.15 32 21C32 17.13 28.87 14 25 14H14.5V38H8Z"
          fill="#0B2E22"
        />
        <path
          d="M14.5 19.5H24C25.66 19.5 27 20.84 27 22.5C27 24.16 25.66 25.5 24 25.5H14.5V19.5Z"
          fill="#C6F432"
        />
        <g className={starPulse ? 'animate-pulse' : ''}>
          <path
            d="M41 4C41 6.8 42.5 8.2 45 8.2C42.5 8.2 41 9.6 41 12.4C41 9.6 39.5 8.2 37 8.2C39.5 8.2 41 6.8 41 4Z"
            fill="#C6F432"
          />
        </g>
      </svg>
    );
  }

  const isLightBadge = variant === 'badge-cream';
  const bgColor = isLightBadge ? '#C6F432' : '#0B2E22';
  const pFill = isLightBadge ? '#0B2E22' : '#FFFFFF';
  const accentFill = isLightBadge ? '#0B2E22' : '#C6F432';

  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      {...props}
    >
      <rect width="64" height="64" rx="16" fill={bgColor} />
      <path
        d="M17 48V18C17 15.79 18.79 14 21 14H33C40.18 14 46 19.82 46 27C46 33.6 41.1 39.06 34.75 39.86L34 33.75C37.36 33.05 40 30.15 40 27C40 23.13 36.87 20 33 20H23.5V48H17Z"
        fill={pFill}
      />
      <path
        d="M23.5 24.5H32C33.66 24.5 35 25.84 35 27.5C35 29.16 33.66 30.5 32 30.5H23.5V24.5Z"
        fill={accentFill}
      />
      <g className={starPulse ? 'animate-pulse' : ''}>
        <path
          d="M50 10C50 13.5 51.7 15.2 54.5 15.2C51.7 15.2 50 16.9 50 20.4C50 16.9 48.3 15.2 45.5 15.2C48.3 15.2 50 13.5 50 10Z"
          fill={accentFill}
        />
      </g>
    </svg>
  );
}
