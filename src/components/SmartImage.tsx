import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel = 'Hygiene Photo',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-teal-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 text-[#0F766E] dark:text-[#14B8A6] border border-slate-200 dark:border-slate-700 ${className}`}
      >
        <ImageOff className="w-5 h-5 opacity-75" aria-hidden="true" />
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-2 text-center truncate max-w-full">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
