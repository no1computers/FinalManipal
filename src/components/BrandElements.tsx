import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';

export function ManipalLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 select-none ${
        compact ? 'gap-1.5' : 'gap-2'
      }`}
    >
      <span
        className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${
          compact ? 'w-[28px] h-[23px]' : 'w-[44px] h-[36px] sm:w-[48px] sm:h-[40px]'
        }`}
      >
        <img
          src="/assets/aistudio/image_b7777927.png"
          alt="Manipal University Emblem"
          width={48}
          height={40}
          referrerPolicy="no-referrer"
          decoding="async"
          className="w-full h-full object-cover object-[50%_72%] scale-[1.08] mix-blend-multiply"
        />
      </span>

      <span
        className={`inline-flex items-baseline leading-none ${
          compact ? 'gap-1' : 'gap-2'
        }`}
      >
        <span
          className={`font-sans font-semibold text-[#F15A22] tracking-[-0.02em] ${
            compact ? 'text-[17px]' : 'text-[24px] sm:text-[26px]'
          }`}
        >
          Online
        </span>
        <span
          className={`font-serif font-normal text-[#1E1E1E] ${
            compact ? 'text-[17px] tracking-[0.015em]' : 'text-[24px] sm:text-[26px] tracking-[0.03em]'
          }`}
        >
          MANIPAL
        </span>
      </span>
    </span>
  );
}

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  decoding = 'async',
  ...props
}: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (errored || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-neutral-100 to-orange-50 text-neutral-500 p-4 text-center ${className}`}
      >
        <GraduationCap className="w-8 h-8 text-[#F26522] mb-2 opacity-80" aria-hidden="true" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-neutral-600 line-clamp-2">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={loading}
      decoding={decoding}
      onError={() => setErrored(true)}
      className={className}
      {...props}
    />
  );
}

export function HandDrawnOval({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block px-2">
      <span className="relative z-10">{children}</span>
      <svg
        viewBox="0 0 220 82"
        fill="none"
        aria-hidden="true"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 w-[calc(100%+16px)] h-[calc(100%+12px)] z-0"
      >
        <path
          d="M18 44C14 21 58 8 116 9C174 10 211 24 208 45C205 66 159 75 104 74C49 73 10 59 14 38C17 22 52 14 96 13"
          stroke="#F26522"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
