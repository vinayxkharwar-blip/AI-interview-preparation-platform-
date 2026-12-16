import React from 'react';

function getInitials(name = 'User') {
  const clean = String(name || 'User').trim();
  if (!clean) return 'U';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return words[0].slice(0, 2).toUpperCase();
}

export default function InitialsAvatar({ name = 'User', className = '' }) {
  const resolvedName = name || 'User';
  const initials = getInitials(resolvedName);

  return (
    <div
      role="img"
      aria-label={`${resolvedName} avatar`}
      className={`flex items-center justify-center rounded-[20px] bg-[#e8f5e9] text-[#0b2e22] font-semibold tracking-tight select-none ${className}`}
    >
      {initials}
    </div>
  );
}

