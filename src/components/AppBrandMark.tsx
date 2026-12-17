import React from 'react';

interface AppBrandMarkProps {
  className?: string;
}

export const AppBrandMark: React.FC<AppBrandMarkProps> = ({className = 'w-8 h-8'}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="oaMarkBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#oaMarkBg)" />
      <path d="M32 14L12 23L32 32L52 23L32 14Z" fill="#FFFFFF" />
      <path
        d="M19.5 28.25V36.5C19.5 40.5 25 43.75 32 43.75C39 43.75 44.5 40.5 44.5 36.5V28.25L32 33.875L19.5 28.25Z"
        fill="#C7D2FE"
        fillOpacity="0.92"
      />
      <path d="M48.5 24.6V35.8" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="48.5" cy="37" r="2.2" fill="#FBBF24" />
      <circle cx="43.5" cy="43.5" r="9.5" fill="#059669" stroke="#FFFFFF" strokeWidth="2.4" />
      <path
        d="M39.2 43.5L42.2 46.5L48.2 40.2"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
