import React from 'react';

/**
 * Official PocketNook Layered Pocket Card + Geometric Rupee Mark.
 */
export default function PocketNookLogo({ className = 'w-5 h-5', size }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      fill="none"
      className={className}
      role="img"
      aria-label="PocketNook Icon"
    >
      <defs>
        <linearGradient id="pnPocketGrad" x1="34" y1="34" x2="152" y2="152" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#1D72B8" />
        </linearGradient>
      </defs>
      {/* Back pocket card */}
      <rect x="30" y="30" width="122" height="122" rx="30" fill="url(#pnPocketGrad)" />
      {/* Front wallet card */}
      <rect x="48" y="48" width="122" height="122" rx="30" fill="#0F172A" stroke="#38BDF8" strokeWidth="6" />
      {/* Geometric Rupee symbol */}
      <path
        d="M84 82 H132 M84 100 H128 M106 82 C119 82 125 89 125 98 C125 108 117 115 103 115 H86 L122 144"
        stroke="#FFFFFF"
        strokeWidth="10.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
