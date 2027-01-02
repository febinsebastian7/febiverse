"use client";

import { useEffect, useState } from "react";
import {
  INAPPROPRIATE_LANGUAGE_MESSAGE,
  findInappropriateFields,
} from "../../lib/contentFilter";
import { ArrowIcon, CheckCircleIcon } from "./Icons";

const INITIAL_REVIEW = {
  clientName: "",
  businessName: "",
  websiteUrl: "",
  rating: 0,
  reviewText: "",
  company_fax: "",
};

const REVIEW_HASH = "#client-review";

export default function ClientReviewModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_REVIEW);
  const [hoverRating, setHoverRating] = useState(0);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === REVIEW_HASH) {
        setIsOpen(true);
      } else {
        setIsOpen(false);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const closeModal = () => {
    setIsOpen(false);
    setSuccessMessage("");
    setSubmitError("");
    if (typeof window !== "undefined" && window.location.hash === REVIEW_HASH) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const nextErrors = {};
    if (form.clientName.trim().length < 2) {
      nextErrors.clientName = "Please enter your name.";
    }
    if (!form.websiteUrl.trim()) {
      nextErrors.websiteUrl = "Please enter your website domain or URL.";
    }
    if (!form.rating || form.rating < 1 || form.rating > 5) {
      nextErrors.rating = "Please select a star rating from 1 to 5.";
    }
    if (form.reviewText.trim().length < 15) {
      nextErrors.reviewText = "Please write at least 15 characters.";
    } else if (form.reviewText.trim().length > 800) {
      nextErrors.reviewText = "Please keep your review under 800 characters.";
    }

    const flagged = findInappropriateFields({
      clientName: form.clientName,
      businessName: form.businessName,
      reviewText: form.reviewText,
    });
    Object.assign(nextErrors, flagged);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError(
        Object.keys(flagged).length > 0
          ? INAPPROPRIATE_LANGUAGE_MESSAGE
          : "Please review the highlighted fields before submitting."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fields) setErrors(data.fields);
        setSubmitError(data.error || "Could not submit your review. Please try again.");
        return;
      }
      setSuccessMessage(
        data.message ||
          "Thank you for sharing your experience with FEBIVERSE. Your review has been submitted and is awaiting approval."
      );
      setForm(INITIAL_REVIEW);
      setErrors({});
    } catch {
      setSubmitError("Network error while submitting your review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const displayRating = hoverRating || form.rating;

  return (
    <div
      className="review-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-review-heading"
      onClick={(e) => e.target === e.currentTarget && closeModal()}
    >
      <div className="review-modal glass-panel">
        <div className="review-modal__head">
          <div>
            <p className="section-label">
              <span className="section-label__dot" aria-hidden="true" />
              CLIENT FEEDBACK
            </p>
            <h2 id="client-review-heading">
              Share your <em>experience.</em>
            </h2>
          </div>
          <button
            type="button"
            className="review-modal__close"
            aria-label="Close review form"
            onClick={closeModal}
          >
            ×
          </button>
        </div>

        {successMessage ? (
          <div className="review-modal__success" aria-live="polite">
            <span className="grow-confirmation__icon">
              <CheckCircleIcon />
            </span>
            <p>{successMessage}</p>
            <button type="button" className="button-fill" onClick={closeModal}>
              CLOSE
            </button>
          </div>
        ) : (
          <form className="review-form" onSubmit={handleSubmit} noValidate>
            {/* Hidden honeypot field */}
            <input
              type="text"
              name="company_fax"
              value={form.company_fax}
              onChange={(e) => updateField("company_fax", e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            />

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="review-client-name">Your Name <em>*</em></label>
                <input
                  id="review-client-name"
                  type="text"
                  maxLength={100}
                  placeholder="Website owner's name"
                  value={form.clientName}
                  onChange={(e) => updateField("clientName", e.target.value)}
                  aria-invalid={Boolean(errors.clientName)}
                  required
                />
                {errors.clientName && <p className="field-error">{errors.clientName}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="review-business-name">
                  Business Name <small>(Optional)</small>
                </label>
                <input
                  id="review-business-name"
                  type="text"
                  maxLength={120}
                  placeholder="Your company or brand"
                  value={form.businessName}
                  onChange={(e) => updateField("businessName", e.target.value)}
                  aria-invalid={Boolean(errors.businessName)}
                />
                {errors.businessName && <p className="field-error">{errors.businessName}</p>}
              </div>

              <div className="form-field form-field--full">
                <label htmlFor="review-website-url">Website Domain / URL <em>*</em></label>
                <input
                  id="review-website-url"
                  type="text"
                  maxLength={260}
                  placeholder="example.com"
                  value={form.websiteUrl}
                  onChange={(e) => updateField("websiteUrl", e.target.value)}
                  aria-invalid={Boolean(errors.websiteUrl)}
                  required
                />
                {errors.websiteUrl && <p className="field-error">{errors.websiteUrl}</p>}
              </div>

              <div className="form-field form-field--full">
                <label>Star Rating <em>*</em></label>
                <div className="rating-picker" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={form.rating === star}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      className={`rating-star ${star <= displayRating ? "is-active" : ""}`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => updateField("rating", star)}
                    >
                      ★
                    </button>
                  ))}
                  {form.rating > 0 && (
                    <span className="rating-picker__value">{form.rating} / 5</span>
                  )}
                </div>
                {errors.rating && <p className="field-error">{errors.rating}</p>}
              </div>

              <div className="form-field form-field--full">
                <label htmlFor="review-text">
                  Your Review <em>*</em>{" "}
                  <small>({form.reviewText.trim().length}/800)</small>
                </label>
                <textarea
                  id="review-text"
                  rows={4}
                  maxLength={800}
                  placeholder="How was your experience working with FEBIVERSE?"
                  value={form.reviewText}
                  onChange={(e) => updateField("reviewText", e.target.value)}
                  aria-invalid={Boolean(errors.reviewText)}
                  required
                />
                {errors.reviewText && <p className="field-error">{errors.reviewText}</p>}
              </div>
            </div>

            {submitError && (
              <p className="form-alert" role="alert">
                {submitError}
              </p>
            )}

            <div className="review-form__actions">
              <button type="button" className="button-outline" onClick={closeModal}>
                CANCEL
              </button>
              <button type="submit" className="button-fill" disabled={submitting}>
                {submitting ? "SUBMITTING..." : "SUBMIT REVIEW"}
                {!submitting && <ArrowIcon />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
