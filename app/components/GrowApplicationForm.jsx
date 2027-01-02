"use client";

import { useEffect, useRef, useState } from "react";
import {
  INAPPROPRIATE_LANGUAGE_MESSAGE,
  findInappropriateFields,
} from "../../lib/contentFilter";
import { applicantStatuses } from "../site";
import { ArrowIcon, CheckCircleIcon, UploadIcon } from "./Icons";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function formatFileSize(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function GrowApplicationForm({
  initialRole = "",
  opportunities = [],
}) {
  const openRoles = opportunities.filter(
    (item) => item.acceptingApplications !== false && !item.filled
  );
  const initialSelected =
    openRoles.find((item) => item.id === initialRole)?.id || "";

  const INITIAL_FORM = {
    position: initialSelected,
    fullName: "",
    email: "",
    phone: "",
    location: "",
    currentStatus: "Student",
    institution: "",
    areaOfInterest: "",
    skills: "",
    portfolioUrl: "",
    linkedinUrl: "",
    githubUrl: "",
    motivation: "",
  };

  const fileInputRef = useRef(null);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [resumeFile, setResumeFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    if (
      initialRole &&
      openRoles.some((item) => item.id === initialRole)
    ) {
      setForm((prev) => ({ ...prev, position: initialRole }));
    }
  }, [initialRole]);

  const selectedOpportunity =
    openRoles.find((item) => item.id === form.position) || null;

  const handleContinue = () => {
    if (!selectedOpportunity) {
      setFieldErrors((prev) => ({
        ...prev,
        position: "Please select a position to continue.",
      }));
      return;
    }
    setFieldErrors((prev) => {
      if (!prev.position) return prev;
      const next = { ...prev };
      delete next.position;
      return next;
    });
    setSubmitError("");
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setSubmitError("");
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (submitError) setSubmitError("");
  };

  const handleResumeSelect = (file) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setFieldErrors((prev) => ({
        ...prev,
        resume: "Only PDF files (.pdf) are supported.",
      }));
      return;
    }

    if (file.size === 0) {
      setFieldErrors((prev) => ({
        ...prev,
        resume: "The selected file is empty.",
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFieldErrors((prev) => ({
        ...prev,
        resume: "Resume must be 5 MB or smaller.",
      }));
      return;
    }

    setResumeFile(file);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.resume;
      return next;
    });
    if (submitError) setSubmitError("");
  };

  const validateClient = () => {
    const errors = {};
    if (!form.position) errors.position = "Select an open opportunity.";
    if (form.fullName.trim().length < 2) {
      errors.fullName = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    const phoneDigits = form.phone.replace(/\D/g, "");
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      errors.phone = "Please enter a valid phone number.";
    }
    if (form.location.trim().length < 2) {
      errors.location = "Please enter your current location.";
    }
    if (!applicantStatuses.includes(form.currentStatus)) {
      errors.currentStatus = "Please choose your current status.";
    }
    if (form.areaOfInterest.trim().length < 2) {
      errors.areaOfInterest = "Please enter your area of interest.";
    }
    if (form.skills.trim().length < 2) {
      errors.skills = "Please list your key skills.";
    }
    if (form.motivation.trim().length < 20) {
      errors.motivation =
        "Please write at least 20 characters about why you want to join.";
    }
    if (!resumeFile) {
      errors.resume = "Please upload your resume in PDF format.";
    }
    const flaggedFields = findInappropriateFields({
      fullName: form.fullName,
      location: form.location,
      institution: form.institution,
      areaOfInterest: form.areaOfInterest,
      skills: form.skills,
      motivation: form.motivation,
    });
    Object.assign(errors, flaggedFields);
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step === 1) {
      handleContinue();
      return;
    }
    setSubmitError("");

    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError("Please complete the highlighted fields before submitting.");
      return;
    }

    setIsSubmitting(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        body.append(key, value);
      });
      body.append("resume", resumeFile);

      const response = await fetch("/api/applications", {
        method: "POST",
        body,
      });
      const data = await response.json();

      if (!response.ok) {
        if (data.fields) setFieldErrors(data.fields);
        setSubmitError(
          data.error || "Something went wrong while submitting your application."
        );
        return;
      }

      setConfirmation(data.application);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError(
        "Network error while submitting your application. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm({ ...INITIAL_FORM, position: "" });
    setResumeFile(null);
    setFieldErrors({});
    setSubmitError("");
    setConfirmation(null);
    setStep(1);
  };

  if (openRoles.length === 0 && !confirmation) {
    return (
      <section className="grow-confirmation glass-panel">
        <p className="section-label">
          <span>[ STATUS ]</span>APPLICATIONS PAUSED
        </p>
        <h2>All roles are currently <em>filled.</em></h2>
        <p className="grow-confirmation__lead">
          Thank you for your interest in growing with FEBIVERSE. There are no
          open positions accepting applications right now—check back soon or
          follow our socials for new openings.
        </p>
        <div className="grow-confirmation__actions">
          <a className="button-fill" href="/">
            BACK TO FEBIVERSE <ArrowIcon />
          </a>
        </div>
      </section>
    );
  }

  if (confirmation) {
    return (
      <section className="grow-confirmation glass-panel" aria-live="polite">
        <span className="grow-confirmation__icon">
          <CheckCircleIcon />
        </span>
        <p className="section-label">
          <span>[ RECEIVED ]</span>APPLICATION SUBMITTED
        </p>
        <h2>Thank you for applying to <em>Febiverse.</em></h2>
        <p className="grow-confirmation__lead">
          We&apos;ve securely received your application for{" "}
          <strong>{confirmation.positionTitle}</strong>. If your profile aligns
          with what we&apos;re building, we&apos;ll reach out to you by email.
        </p>
        <div className="grow-confirmation__meta">
          <div>
            <span>REFERENCE ID</span>
            <strong>{confirmation.id}</strong>
          </div>
          <div>
            <span>POSITION</span>
            <strong>{confirmation.positionTitle}</strong>
          </div>
          <div>
            <span>STATUS</span>
            <strong>SUBMITTED</strong>
          </div>
        </div>
        {confirmation.trackingUrl && (
          <div className="grow-confirmation__tracking">
            <p>Your application has been received successfully.</p>
            <p>
              You can always check the status of your application{" "}
              <a href={confirmation.trackingUrl}>here</a>.
            </p>
          </div>
        )}
        <div className="grow-confirmation__actions">
          <a className="button-fill" href="/">
            BACK TO FEBIVERSE <ArrowIcon />
          </a>
          <button
            type="button"
            className="button-outline"
            onClick={handleReset}
          >
            SUBMIT ANOTHER APPLICATION
          </button>
        </div>
      </section>
    );
  }

  return (
    <form className="grow-form" onSubmit={handleSubmit} noValidate>
      <nav className="grow-steps" aria-label="Application progress">
        <span className={`grow-steps__item ${step === 1 ? "is-active" : "is-complete"}`}>
          <span className="grow-steps__index">01</span>
          <span>Select Position</span>
        </span>
        <span className="grow-steps__divider" aria-hidden="true" />
        <span className={`grow-steps__item ${step === 2 ? "is-active" : ""}`}>
          <span className="grow-steps__index">02</span>
          <span>Application Form</span>
        </span>
      </nav>

      {step === 1 ? (
        <div key="step-1" className="grow-step grow-form__block">
          <div className="grow-form__block-head">
            <p className="section-label">
              <span>[ 01 ]</span>PREFERRED OPPORTUNITY
            </p>
            <p className="grow-form__hint">
              Select the track you would like to grow with.
            </p>
          </div>
          <div
            className="role-selector"
            role="radiogroup"
            aria-label="Preferred opportunity"
          >
            {opportunities.map((role) => {
              const isClosed = role.filled || role.acceptingApplications === false;
              const isSelected = !isClosed && form.position === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  role="radio"
                  disabled={isClosed}
                  aria-checked={isSelected}
                  className={`role-option ${isSelected ? "is-selected" : ""} ${isClosed ? "is-closed" : ""}`}
                  onClick={() => !isClosed && updateField("position", role.id)}
                >
                  <div className="role-option__top">
                    <span className="role-option__number">{role.number}</span>
                    {isClosed ? (
                      <span className="status-pill-inline">
                        {role.filled ? "FILLED" : "CLOSED"}
                      </span>
                    ) : (
                      <span className="role-option__indicator" aria-hidden="true" />
                    )}
                  </div>
                  <h3>{role.title}</h3>
                  <p>{role.description}</p>
                  <span className="role-option__focus">{role.focus}</span>
                  {role.openings > 0 && !isClosed && (
                    <span className="role-option__meta">
                      {role.openings} opening{role.openings > 1 ? "s" : ""}
                      {role.deadline ? ` · Closes ${role.deadline}` : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {fieldErrors.position && (
            <p className="field-error" role="alert">{fieldErrors.position}</p>
          )}
          <div className="grow-step__actions">
            <p className="grow-step__selection">
              {selectedOpportunity ? (
                <>Selected: <strong>{selectedOpportunity.title}</strong></>
              ) : (
                "Choose one opportunity to continue."
              )}
            </p>
            <button
              type="button"
              className="button-fill"
              disabled={!selectedOpportunity}
              onClick={handleContinue}
            >
              CONTINUE
              <ArrowIcon />
            </button>
          </div>
        </div>
      ) : (
        <div key="step-2" className="grow-step grow-step--form">
          <input type="hidden" name="position" value={form.position} />
          <div className="grow-step__topbar glass-panel">
            <button
              type="button"
              className="grow-step__back"
              onClick={handleBack}
            >
              ← BACK TO POSITIONS
            </button>
            <div className="grow-step__role">
              <span>APPLYING FOR</span>
              <strong>{selectedOpportunity?.title || form.position}</strong>
            </div>
          </div>

          <div className="grow-form__block glass-panel">
        <div className="grow-form__block-head">
          <p className="section-label">
            <span>[ 02 ]</span>PERSONAL DETAILS
          </p>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="fullName">Full Name <em>*</em></label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              aria-invalid={Boolean(fieldErrors.fullName)}
              required
            />
            {fieldErrors.fullName && <p className="field-error">{fieldErrors.fullName}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="email">Email Address <em>*</em></label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              required
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="phone">Phone Number <em>*</em></label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              aria-invalid={Boolean(fieldErrors.phone)}
              required
            />
            {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="location">Current Location <em>*</em></label>
            <input
              id="location"
              name="location"
              type="text"
              autoComplete="address-level2"
              placeholder="City, State / Country"
              value={form.location}
              onChange={(e) => updateField("location", e.target.value)}
              aria-invalid={Boolean(fieldErrors.location)}
              required
            />
            {fieldErrors.location && <p className="field-error">{fieldErrors.location}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="currentStatus">Current Status <em>*</em></label>
            <select
              id="currentStatus"
              name="currentStatus"
              value={form.currentStatus}
              onChange={(e) => updateField("currentStatus", e.target.value)}
              aria-invalid={Boolean(fieldErrors.currentStatus)}
              required
            >
              {applicantStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            {fieldErrors.currentStatus && (
              <p className="field-error">{fieldErrors.currentStatus}</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="institution">College or Institution</label>
            <input
              id="institution"
              name="institution"
              type="text"
              placeholder="Where applicable"
              value={form.institution}
              onChange={(e) => updateField("institution", e.target.value)}
            />
            {fieldErrors.institution && (
              <p className="field-error">{fieldErrors.institution}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grow-form__block glass-panel">
        <div className="grow-form__block-head">
          <p className="section-label">
            <span>[ 03 ]</span>SKILLS &amp; PROFILES
          </p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field--full">
            <label htmlFor="areaOfInterest">Area of Interest <em>*</em></label>
            <input
              id="areaOfInterest"
              name="areaOfInterest"
              type="text"
              placeholder="e.g. Short-form brand storytelling, Product UI design, REST APIs & databases"
              value={form.areaOfInterest}
              onChange={(e) => updateField("areaOfInterest", e.target.value)}
              aria-invalid={Boolean(fieldErrors.areaOfInterest)}
              required
            />
            {fieldErrors.areaOfInterest && (
              <p className="field-error">{fieldErrors.areaOfInterest}</p>
            )}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="skills">Technical Skills <em>*</em></label>
            <textarea
              id="skills"
              name="skills"
              rows={3}
              placeholder="List tools, languages, frameworks, or creative software you work with..."
              value={form.skills}
              onChange={(e) => updateField("skills", e.target.value)}
              aria-invalid={Boolean(fieldErrors.skills)}
              required
            />
            {fieldErrors.skills && <p className="field-error">{fieldErrors.skills}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="portfolioUrl">Portfolio / Personal Website <small>(Optional)</small></label>
            <input
              id="portfolioUrl"
              name="portfolioUrl"
              type="url"
              placeholder="https://yourportfolio.com"
              value={form.portfolioUrl}
              onChange={(e) => updateField("portfolioUrl", e.target.value)}
              aria-invalid={Boolean(fieldErrors.portfolioUrl)}
            />
            {fieldErrors.portfolioUrl && (
              <p className="field-error">{fieldErrors.portfolioUrl}</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="linkedinUrl">LinkedIn Profile <small>(Optional)</small></label>
            <input
              id="linkedinUrl"
              name="linkedinUrl"
              type="url"
              placeholder="https://linkedin.com/in/..."
              value={form.linkedinUrl}
              onChange={(e) => updateField("linkedinUrl", e.target.value)}
              aria-invalid={Boolean(fieldErrors.linkedinUrl)}
            />
            {fieldErrors.linkedinUrl && (
              <p className="field-error">{fieldErrors.linkedinUrl}</p>
            )}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="githubUrl">GitHub Profile <small>(Optional)</small></label>
            <input
              id="githubUrl"
              name="githubUrl"
              type="url"
              placeholder="https://github.com/..."
              value={form.githubUrl}
              onChange={(e) => updateField("githubUrl", e.target.value)}
              aria-invalid={Boolean(fieldErrors.githubUrl)}
            />
            {fieldErrors.githubUrl && (
              <p className="field-error">{fieldErrors.githubUrl}</p>
            )}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="motivation">
              Why would you like to join Febiverse? <em>*</em>
            </label>
            <textarea
              id="motivation"
              name="motivation"
              rows={5}
              placeholder="Tell us what excites you about building, creating, and growing with Febiverse..."
              value={form.motivation}
              onChange={(e) => updateField("motivation", e.target.value)}
              aria-invalid={Boolean(fieldErrors.motivation)}
              required
            />
            {fieldErrors.motivation && (
              <p className="field-error">{fieldErrors.motivation}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grow-form__block glass-panel">
        <div className="grow-form__block-head">
          <p className="section-label">
            <span>[ 04 ]</span>RESUME UPLOAD (PDF)
          </p>
        </div>

        <div
          className={`resume-dropzone ${isDragging ? "is-dragging" : ""} ${
            fieldErrors.resume ? "has-error" : ""
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            handleResumeSelect(dropped);
          }}
        >
          <input
            ref={fileInputRef}
            id="resume"
            name="resume"
            type="file"
            accept=".pdf,application/pdf"
            className="resume-dropzone__input"
            onChange={(e) => handleResumeSelect(e.target.files?.[0])}
          />
          <span className="resume-dropzone__icon">
            <UploadIcon />
          </span>
          {resumeFile ? (
            <div className="resume-dropzone__selected">
              <strong>{resumeFile.name}</strong>
              <span>{formatFileSize(resumeFile.size)} · PDF ready to submit</span>
              <button
                type="button"
                className="resume-dropzone__replace"
                onClick={() => fileInputRef.current?.click()}
              >
                REPLACE FILE
              </button>
            </div>
          ) : (
            <div className="resume-dropzone__prompt">
              <p>
                Drag and drop your PDF resume here, or{" "}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  browse files
                </button>
              </p>
              <span>PDF format only · Maximum size 5 MB</span>
            </div>
          )}
        </div>
        {fieldErrors.resume && (
          <p className="field-error" role="alert">{fieldErrors.resume}</p>
        )}
      </div>

      {submitError && (
        <div className="form-alert" role="alert">
          {submitError}
        </div>
      )}

      <div className="grow-form__submit">
        <p>
          Your information and resume are stored privately for review only and
          are never exposed publicly.
        </p>
        <div className="grow-form__submit-actions">
          <button
            type="button"
            className="button-outline"
            onClick={handleBack}
            disabled={isSubmitting}
          >
            ← BACK
          </button>
          <button
            type="submit"
            className="button-fill"
            disabled={isSubmitting}
          >
            {isSubmitting ? "SUBMITTING APPLICATION..." : "SUBMIT APPLICATION"}
            {!isSubmitting && <ArrowIcon />}
          </button>
        </div>
      </div>
        </div>
      )}
    </form>
  );
}
