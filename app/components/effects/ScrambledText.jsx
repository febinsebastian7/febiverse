"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SCRAMBLE_CHARS = ".:/|-_+*";

/**
 * Lightweight ScrambledText component (zero GSAP dependency).
 * Triggers subtly on hover (desktop) or once when entering viewport.
 */
export default function ScrambledText({
  text = "",
  className = "",
  as: Tag = "p",
}) {
  const [rendered, setRendered] = useState(text);
  const timerRef = useRef(0);
  const runningRef = useRef(false);

  const runScramble = useCallback(() => {
    if (runningRef.current) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setRendered(text);
      return;
    }

    runningRef.current = true;
    const length = text.length;
    let step = 0;
    const maxSteps = 12;

    window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      step += 1;
      const revealCount = Math.floor((step / maxSteps) * length);
      let out = "";
      for (let i = 0; i < length; i += 1) {
        const ch = text[i];
        if (i < revealCount || ch === " " || ch === "\n") {
          out += ch;
        } else {
          out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      setRendered(out);
      if (step >= maxSteps) {
        window.clearInterval(timerRef.current);
        setRendered(text);
        runningRef.current = false;
      }
    }, 32);
  }, [text]);

  useEffect(() => {
    setRendered(text);
    return () => window.clearInterval(timerRef.current);
  }, [text]);

  return (
    <Tag
      className={`scrambled-text ${className}`.trim()}
      onMouseEnter={runScramble}
      aria-label={text}
    >
      <span aria-hidden="true">{rendered}</span>
    </Tag>
  );
}
