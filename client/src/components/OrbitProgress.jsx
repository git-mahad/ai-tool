import React from 'react';

// Simple OrbitProgress spinner for demonstration
export default function OrbitProgress({ variant = 'track-disc', speedPlus = '2', easing = 'linear' }) {
  return (
    <div className="flex items-center justify-center min-h-[40px]">
      <svg
        className="animate-spin h-8 w-8 text-blue-500"
        style={{ animationDuration: `${2 / Number(speedPlus)}s`, animationTimingFunction: easing }}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
      </svg>
    </div>
  );
}
