"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const AUTOPLAY_INTERVAL_MS = 10_000;

function StarDisplay({ rating }) {
  const safe = Math.min(5, Math.max(1, Math.round(Number(rating || 5))));
  return (
    <span className="review-stars" aria-label={`${safe} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, idx) => (
        <span key={idx} className={idx < safe ? "is-filled" : ""} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

export default function ClientReviewsSection({ reviews = [] }) {
  const list = Array.isArray(reviews) ? reviews : [];
  const total = list.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (activeIndex >= total && total > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused || reducedMotion) return undefined;
    const timer = window.setInterval(goNext, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [total, isPaused, reducedMotion, goNext]);

  // Do not invent or display placeholder testimonials when none are approved
  if (total === 0) {
    return null;
  }

  const current = list[activeIndex] || list[0];

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || total <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (endX === null) return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  return (
    <section
      className="section reviews-section"
      id="reviews"
      aria-labelledby="reviews-heading"
    >
      <div className="container">
        <div className="section-head reviews-head">
          <div>
            <p className="section-label">
              <span className="section-label__dot" aria-hidden="true" />
              WHAT CLIENTS SAY
            </p>
            <h2 id="reviews-heading">
              Trusted by <em>clients.</em>
            </h2>
          </div>
          <p className="section-head__note">
            Words from founders and business owners who launched with FEBIVERSE.
          </p>
        </div>

        <div
          className="reviews-carousel"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <article
            key={current.id || activeIndex}
            className="review-card glass-panel"
            aria-live="polite"
          >
            <div className="review-card__top">
              <div className="review-card__identity">
                <strong>{current.clientName}</strong>
                {current.businessName && <span>{current.businessName}</span>}
              </div>
              <StarDisplay rating={current.rating} />
            </div>

            <blockquote className="review-card__quote">
              &ldquo;{current.reviewText}&rdquo;
            </blockquote>

            {current.websiteUrl && current.websiteDomain && (
              <a
                className="review-card__domain"
                href={current.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {current.websiteDomain} <span aria-hidden="true">↗</span>
              </a>
            )}
          </article>

          {total > 1 && (
            <div className="reviews-controls">
              <div className="reviews-dots" role="tablist" aria-label="Select testimonial">
                {list.map((item, idx) => (
                  <button
                    key={item.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    aria-label={`Show review ${idx + 1} of ${total}`}
                    className={`reviews-dot ${idx === activeIndex ? "is-active" : ""}`}
                    onClick={() => setActiveIndex(idx)}
                  />
                ))}
              </div>
              <div className="reviews-arrows">
                <button
                  type="button"
                  className="reviews-arrow"
                  aria-label="Previous review"
                  onClick={goPrev}
                >
                  ←
                </button>
                <button
                  type="button"
                  className="reviews-arrow"
                  aria-label="Next review"
                  onClick={goNext}
                >
                  →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
