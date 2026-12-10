import React, { useState, useEffect } from 'react';

export default function CompanyLogo({ company, size = 44 }) {
  const [failed, setFailed] = useState(false);

  const safeCompany = company || {};
  const name = String(safeCompany.name || '');
  const bg = safeCompany.accent || '#1f2937';
  const initials = safeCompany.initials || name.slice(0, 2).toUpperCase();

  useEffect(() => {
    setFailed(false);
  }, [safeCompany.logo]);

  const tileStyle = {
    width: size,
    height: size,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: bg,
    color: '#ffffff',
    fontWeight: 700,
    fontSize: size * 0.36,
    flexShrink: 0,
    boxSizing: 'border-box',
  };

  if (!safeCompany.logo || failed) {
    return (
      <div aria-label={name} style={tileStyle}>
        {initials}
      </div>
    );
  }

  return (
    <img
      src={safeCompany.logo}
      alt={`${name} logo`}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{
        ...tileStyle,
        background: '#fff',
        objectFit: 'contain',
        padding: 6,
      }}
    />
  );
}

