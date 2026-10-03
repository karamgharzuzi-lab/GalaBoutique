"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image, { type ImageProps } from "next/image";

interface SafeImageProps extends Omit<ImageProps, "src" | "onError"> {
  src?: string | null;
  /** Rendered when src is empty or the image fails to load */
  fallback?: ReactNode;
}

/**
 * next/image wrapper that never shows a broken image:
 * empty/invalid URLs or failed loads render the fallback placeholder instead.
 */
export default function SafeImage({ src, fallback, alt, ...props }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  // Reset error state when the source changes (e.g. gallery navigation)
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return <>{fallback ?? <ImagePlaceholder />}</>;
  }

  return <Image src={src} alt={alt} onError={() => setFailed(true)} {...props} />;
}

export function ImagePlaceholder({ iconSize = 24, className = "" }: { iconSize?: number; className?: string }) {
  return (
    <div className={`w-full h-full bg-brand-cream-dark/60 flex items-center justify-center text-brand-brown/25 ${className}`}>
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    </div>
  );
}
