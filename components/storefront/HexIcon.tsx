"use client";

import type { ReactNode } from "react";
import type { CollectionFeature } from "@/lib/collection";

/** Hidden SVG defs declaring the shared #hexS hexagon path from Section 5 */
export function HexSymbolDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden="true">
      <defs>
        <path
          id="hexS"
          d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
          fill="#ffffff"
          stroke="var(--hexS)"
          strokeWidth="8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </defs>
    </svg>
  );
}

/** Standalone hexagon badge (uses #hexS when on stage, or inline path anywhere) */
export function HexBadge({
  className = "",
  inlinePath = false,
  children,
}: {
  className?: string;
  inlinePath?: boolean;
  children?: ReactNode;
}) {
  return (
    <span className={`gala-hex ${className}`}>
      <svg className="hx" viewBox="0 0 100 112" aria-hidden="true">
        {inlinePath ? (
          <path
            d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
            fill="#ffffff"
            stroke="var(--hexS)"
            strokeWidth="8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : (
          <use href="#hexS" />
        )}
      </svg>
      <span className="gala-hex-inner">{children}</span>
    </span>
  );
}

/** 3 exact Aero Drift feature icons (Cloud/Drape outline, 13-dot Knit/Weave grid, Leaf) */
export function FeatureIcon({ type, className = "feat-ic" }: { type: CollectionFeature["icon"]; className?: string }) {
  if (type === "drape") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.5 19H7a4.5 4.5 0 0 1-.4-8.98A5.5 5.5 0 0 1 17.3 8.4 4 4 0 0 1 17.5 19Z" />
      </svg>
    );
  }
  if (type === "weave") {
    // Exact 13-dot knit / atelier weave diamond grid (1-3-5-3-1)
    const dots: [number, number][] = [
      [12, 4],
      [8, 8], [12, 8], [16, 8],
      [4, 12], [8, 12], [12, 12], [16, 12], [20, 12],
      [8, 16], [12, 16], [16, 16],
      [12, 20],
    ];
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {dots.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="1.45" />
        ))}
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 5c-6.5 0-12 3.8-13 11 0 1.4.4 2.5 1.2 3 7.4-.5 11.8-6 11.8-14Z" />
      <path d="M5 19c2.5-3.5 5.5-6.5 10-9" />
    </svg>
  );
}

/** Isometric cube inside the white shipping hexagon (esp fill, gold edges) */
export function ShippingCubeIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 112" aria-hidden="true">
      <path
        d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
        fill="#ffffff"
        stroke="none"
      />
      <g transform="translate(50 56)">
        <polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="var(--esp)" />
        <polyline
          points="-21,-12 0,0 21,-12"
          fill="none"
          stroke="var(--gold)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="24"
          stroke="var(--gold)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function TruckIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 4h13v11H1z" />
      <path d="M14 8h4.5L22 12v3h-8V8z" />
      <circle cx="5.5" cy="17.5" r="2.2" />
      <circle cx="17.5" cy="17.5" r="2.2" />
    </svg>
  );
}
