import React, { useState } from 'react';

export function TikTokLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22Z" />
    </svg>
  );
}

export function FacebookLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10Z" />
    </svg>
  );
}

export function BkashBadge({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-[#E2136E] text-white font-extrabold text-[10px] tracking-tight flex items-center justify-center shadow-sm shrink-0`}
    >
      bKash
    </div>
  );
}

export function NagadBadge({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-gradient-to-br from-[#F7941D] to-[#ED1C24] text-white font-extrabold text-[10px] tracking-tight flex items-center justify-center shadow-sm shrink-0`}
    >
      নগদ
    </div>
  );
}

export function VisaDualBadge({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-gradient-to-br from-[#1A1F71] via-[#243B9A] to-[#0F172A] border border-amber-400/40 text-white font-black italic text-[10px] tracking-wider flex flex-col items-center justify-center shadow-sm shrink-0`}
    >
      <span className="leading-none">VISA</span>
      <span className="text-[6px] not-italic font-bold text-amber-300 tracking-widest mt-0.5">
        DUAL
      </span>
    </div>
  );
}

export function MastercardDualBadge({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-gradient-to-br from-[#111827] to-[#1F2937] border border-amber-400/40 flex flex-col items-center justify-center shadow-sm shrink-0`}
    >
      <div className="flex items-center -space-x-1.5">
        <span className="w-3.5 h-3.5 rounded-full bg-[#EB001B] inline-block" />
        <span className="w-3.5 h-3.5 rounded-full bg-[#F79E1B]/95 inline-block" />
      </div>
      <span className="text-[6px] font-bold text-amber-300 tracking-widest mt-0.5">DUAL</span>
    </div>
  );
}

export function AmexDualBadge({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-gradient-to-br from-[#016FD0] via-[#0053A0] to-[#0F172A] border border-amber-400/40 text-white font-extrabold text-[8px] tracking-wider flex flex-col items-center justify-center shadow-sm shrink-0`}
    >
      <span className="leading-none">AMEX</span>
      <span className="text-[6px] font-bold text-amber-300 tracking-widest mt-0.5">DUAL</span>
    </div>
  );
}

const LOGO_SOURCES = [
  './assets/aistudio/file_0000000059f8821196e54eb2e31e693f_7410c65d.png',
  '/assets/aistudio/file_0000000059f8821196e54eb2e31e693f_7410c65d.png',
  './src/assets/images/boost_pro_logo_1796032810949.jpg',
];

export function BoostProEmblem({
  sizeClass = 'w-9 h-9',
  onClick,
  title,
}: {
  sizeClass?: string;
  onClick?: () => void;
  title?: string;
}) {
  const [srcIdx, setSrcIdx] = useState(0);
  const failed = srcIdx >= LOGO_SOURCES.length;

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label="ViralBoost Pro App Logo"
      className={`${sizeClass} relative rounded-xl overflow-hidden bg-black border border-slate-200/80 shadow-xs shrink-0 select-none touch-manipulation active:scale-90 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
    >
      {!failed ? (
        <img
          src={LOGO_SOURCES[srcIdx]}
          alt="ViralBoost Pro Emblem"
          referrerPolicy="no-referrer"
          onError={() => setSrcIdx((prev) => prev + 1)}
          className="w-full h-full object-cover pointer-events-none"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-fuchsia-600 via-amber-400 to-cyan-500 text-black font-extrabold text-xs">
          BP
        </div>
      )}
    </button>
  );
}
