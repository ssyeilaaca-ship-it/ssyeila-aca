import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-3 shrink-0 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-[#1C1C24] border border-white/10 shrink-0">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 6.5C4 5.67157 4.67157 5 5.5 5H13.5C14.3284 5 15 5.67157 15 6.5V17.5C15 18.3284 14.3284 19 13.5 19H5.5C4.67157 19 4 18.3284 4 17.5V6.5Z"
            stroke="#3B82F6"
            strokeWidth="2"
          />
          <path
            d="M15 8H18.5C19.3284 8 20 8.67157 20 9.5V17.5C20 18.3284 19.3284 19 18.5 19H14"
            stroke="#EC4899"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M7.5 9.5H11.5" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M7.5 13H11.5" stroke="#A1A1AA" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight whitespace-nowrap">
          <span className="font-display text-base font-bold tracking-tight text-white">
            EduPlan <span className="text-[#3B82F6]">MPI</span>
          </span>
        </div>
      )}
    </div>
  );
};
