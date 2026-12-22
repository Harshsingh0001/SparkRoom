import React from 'react';

export default function PulseLogo({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="4" y="4" width="56" height="56" rx="14" fill="#1F281A" />
      <path
        d="M22 14L44 23L26 32L44 41L22 50V38L33 32L22 26V14Z"
        fill="#F25C3B"
      />
    </svg>
  );
}
