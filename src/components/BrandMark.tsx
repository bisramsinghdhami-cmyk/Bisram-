import React from 'react';

interface BrandMarkProps {
  onClick?: () => void;
}

/**
 * Clean typographic brand placeholder until the owner uploads the exact original MedDoseOfficial logo.
 * Intentionally avoids generic medical icons so nothing pretends to be the original logo.
 */
export function BrandMark({ onClick }: BrandMarkProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3A] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md px-1 py-0.5 text-left"
      aria-label="MedDoseOfficial Home"
    >
      Med<span className="text-[#1D4ED8] dark:text-blue-400">Dose</span>
      <span className="text-[#DC2626] dark:text-red-400">Official</span>
    </button>
  );
}
