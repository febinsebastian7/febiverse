"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Lightweight, responsive architectural dashed-stroke typographic centerpiece.
 * Renders crisp SVG text with subtle interactive hover highlight on desktop and
 * clean solid/outlined fallback on mobile and reduced-motion setups.
 */
export default function TechText({
  text = "FEBIVERSE",
  className = "",
}) {
  const ref = useRef(null);
  const [pointer, setPointer] = useState({ x: 50, y: 50, active: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const isFine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    const isReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!isFine || isReduced) return undefined;

    const handleMove = (e) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setPointer({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
        active: true,
      });
    };

    const handleLeave = () => {
      setPointer((prev) => ({ ...prev, active: false }));
    };

    el.addEventListener("pointermove", handleMove, { passive: true });
    el.addEventListener("pointerleave", handleLeave);
    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  const gradId = "fbv-tech-reveal";
  const maskId = "fbv-tech-mask";

  return (
    <div ref={ref} className={`tech-text ${className}`.trim()} aria-hidden="true">
      <svg
        className="tech-text__svg"
        viewBox="0 0 1120 180"
        preserveAspectRatio="xMinYMid meet"
        role="presentation"
      >
        <defs>
          <radialGradient
            id={gradId}
            cx={`${pointer.x}%`}
            cy={`${pointer.y}%`}
            r={pointer.active ? "28%" : "0%"}
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill={`url(#${gradId})`} />
          </mask>
        </defs>

        {/* Subtle technical baseline guides */}
        <line x1="0" y1="22" x2="1120" y2="22" className="tech-text__guide" />
        <line x1="0" y1="158" x2="1120" y2="158" className="tech-text__guide" />

        {/* Dashed wireframe blueprint stroke */}
        <text
          x="0"
          y="142"
          className="tech-text__stroke"
        >
          {text}
        </text>

        {/* Cursor-illuminated crisp white fill (desktop pointer only) */}
        <text
          x="0"
          y="142"
          className="tech-text__fill"
          mask={`url(#${maskId})`}
        >
          {text}
        </text>
      </svg>
    </div>
  );
}
