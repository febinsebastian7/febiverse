"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Monochrome TrueFocus word-highlighting component adapted without motion/react.
 * Uses CSS transitions + ResizeObserver, respects prefers-reduced-motion.
 */
export default function TrueFocus({
  sentence = "We build digital experiences",
  focusWords = null,
  pauseMs = 1900,
  className = "",
}) {
  const words = sentence.split(" ").filter((w) => w.trim() !== "");
  const selectableIndices = focusWords?.length
    ? words
        .map((w, i) => ({ w: w.toLowerCase().replace(/[^a-z0-9]/g, ""), i }))
        .filter(({ w }) =>
          focusWords.some((fw) => fw.toLowerCase().replace(/[^a-z0-9]/g, "") === w)
        )
        .map(({ i }) => i)
    : words.map((_, i) => i);

  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  const containerRef = useRef(null);
  const wordRefs = useRef([]);

  const activeIndex =
    selectableIndices.length > 0
      ? selectableIndices[step % selectableIndices.length]
      : 0;

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || selectableIndices.length < 2) return undefined;

    const timer = window.setInterval(() => {
      setStep((prev) => (prev + 1) % selectableIndices.length);
    }, pauseMs);

    return () => window.clearInterval(timer);
  }, [pauseMs, selectableIndices.length]);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    const activeEl = wordRefs.current[activeIndex];
    if (!container || !activeEl) return undefined;

    const measure = () => {
      setRect({
        x: activeEl.offsetLeft,
        y: activeEl.offsetTop,
        w: activeEl.offsetWidth,
        h: activeEl.offsetHeight,
      });
    };

    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    wordRefs.current.forEach((n) => n && ro.observe(n));
    return () => ro.disconnect();
  }, [activeIndex, sentence]);

  return (
    <span ref={containerRef} className={`true-focus ${className}`.trim()}>
      {words.map((word, index) => {
        const isActive = index === activeIndex;
        return (
          <span
            key={`${word}-${index}`}
            ref={(el) => {
              wordRefs.current[index] = el;
            }}
            className={`true-focus__word ${isActive ? "is-active" : ""}`}
            onMouseEnter={() => {
              const found = selectableIndices.indexOf(index);
              if (found !== -1) setStep(found);
            }}
          >
            {word}
          </span>
        );
      })}
      {rect && (
        <span
          className="true-focus__frame"
          aria-hidden="true"
          style={{
            transform: `translate3d(${rect.x - 6}px, ${rect.y - 3}px, 0)`,
            width: `${rect.w + 12}px`,
            height: `${rect.h + 6}px`,
          }}
        >
          <i className="tf-corner tf-tl" />
          <i className="tf-corner tf-tr" />
          <i className="tf-corner tf-bl" />
          <i className="tf-corner tf-br" />
        </span>
      )}
    </span>
  );
}
