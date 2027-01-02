"use client";

import { useState } from "react";
import {
  INAPPROPRIATE_LANGUAGE_MESSAGE,
  findInappropriateFields,
} from "../../lib/contentFilter";
import { ArrowIcon, CheckCircleIcon } from "./Icons";

const INITIAL = {
  name: "",
  email: "",
  phone: "",
  company: "",
  service: "",
  budget: "",
  message: "",
};

export default function ProjectEnquiryForm({ services = [] }) {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(null);

  const update = (key, value) => {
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

    const flagged = findInappropriateFields({
      name: form.name,
      company: form.company,
      service: form.service,
      budget: form.budget,
      message: form.message,
    });
    if (Object.keys(flagged).length > 0) {
      setErrors((prev) => ({ ...prev, ...flagged }));
      setSubmitError(INAPPROPRIATE_LANGUAGE_MESSAGE);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fields) setErrors(data.fields);
        setSubmitError(data.error || "Could not send enquiry. Please try again.");
        return;
      }
      setSent(data.enquiry);
      setForm(INITIAL);
    } catch {
      setSubmitError("Network error while sending your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="enquiry-confirmation glass-panel">
        <span className="enquiry-confirmation__icon">
          <CheckCircleIcon />
        </span>
        <h3>Enquiry received.</h3>
        <p>
          Thank you for reaching out. Reference ID: <strong>{sent.id}</strong>.
          We&apos;ll get back to you shortly.
        </p>
        <button
          type="button"
          className="button-outline"
          onClick={() => setSent(null)}
        >
          SEND ANOTHER MESSAGE
        </button>
      </div>
    );
  }

  return (
    <form className="enquiry-form glass-panel" onSubmit={handleSubmit} noValidate>
      <div className="enquiry-form__grid">
        <div className="form-field">
          <label htmlFor="enq-name">Name <em>*</em></label>
          <input
            id="enq-name"
            type="text"
            placeholder="Your name"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            required
          />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="enq-email">Email <em>*</em></label>
          <input
            id="enq-email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            required
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="enq-service">Service</label>
          <select
            id="enq-service"
            value={form.service}
            onChange={(e) => update("service", e.target.value)}
          >
            <option value="">Select a service (optional)</option>
            {services.map((svc) => (
              <option key={svc.id || svc.title} value={svc.title}>
                {svc.title}
              </option>
            ))}
            <option value="Collaboration / Partnership">Collaboration / Partnership</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="enq-company">Company / Brand</label>
          <input
            id="enq-company"
            type="text"
            placeholder="Optional"
            value={form.company}
            onChange={(e) => update("company", e.target.value)}
          />
        </div>

        <div className="form-field form-field--full">
          <label htmlFor="enq-message">Project Details <em>*</em></label>
          <textarea
            id="enq-message"
            rows={4}
            placeholder="Tell us about your idea, timeline, or collaboration goals..."
            value={form.message}
            onChange={(e) => update("message", e.target.value)}
            required
          />
          {errors.message && <p className="field-error">{errors.message}</p>}
        </div>
      </div>

      {submitError && <p className="form-alert" role="alert">{submitError}</p>}

      <button type="submit" className="button-fill" disabled={submitting}>
        {submitting ? "SENDING..." : "SEND ENQUIRY"}
        {!submitting && <ArrowIcon />}
      </button>
    </form>
  );
}
