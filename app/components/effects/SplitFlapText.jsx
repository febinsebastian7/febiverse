"use client";

import { useEffect, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Compact split-flap rotating descriptor bar.
 * Pure React + CSS, honors prefers-reduced-motion, zero layout shift.
 */
export default function SplitFlapText({
  words = ["DIGITAL EXPERIENCES", "CREATIVE DEVELOPMENT", "BUILT TO PERFORM"],
  cycleDelay = 2800,
  className = "",
}) {
  const maxLen = Math.max(...words.map((w) => w.length), 1);
  const [wordIndex, setWordIndex] = useState(0);
  const [display, setDisplay] = useState(() => words[0].padEnd(maxLen, " "));

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || words.length < 2) {
      setDisplay(words[0].padEnd(maxLen, " "));
      return undefined;
    }

    let scrambleTimer = 0;
    const cycleTimer = window.setInterval(() => {
      setWordIndex((prev) => {
        const nextIndex = (prev + 1) % words.length;
        const target = words[nextIndex].padEnd(maxLen, " ");
        let frame = 0;
        const totalFrames = 10;

        window.clearInterval(scrambleTimer);
        scrambleTimer = window.setInterval(() => {
          frame += 1;
          const settledCount = Math.floor((frame / totalFrames) * maxLen);
          let nextText = "";
          for (let i = 0; i < maxLen; i += 1) {
            if (i < settledCount || target[i] === " ") {
              nextText += target[i];
            } else {
              nextText += CHARS[Math.floor(Math.random() * CHARS.length)];
            }
          }
          setDisplay(nextText);
          if (frame >= totalFrames) {
            window.clearInterval(scrambleTimer);
            setDisplay(target);
          }
        }, 42);

        return nextIndex;
      });
    }, cycleDelay);

    return () => {
      window.clearInterval(cycleTimer);
      window.clearInterval(scrambleTimer);
    };
  }, [words, cycleDelay, maxLen]);

  return (
    <div
      className={`split-flap ${className}`.trim()}
      aria-label={words[wordIndex]}
    >
      <span className="split-flap__dot" aria-hidden="true" />
      <span className="split-flap__text" aria-hidden="true">
        {display}
      </span>
    </div>
  );
}
