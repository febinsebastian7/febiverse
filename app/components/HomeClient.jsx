"use client";

import { useEffect, useState } from "react";
import Beams from "./effects/Beams";
import Plasma from "./effects/Plasma";
import SplitFlapText from "./effects/SplitFlapText";
import TrueFocus from "./effects/TrueFocus";
import ScrambledText from "./effects/ScrambledText";
import ScrollReveal from "./effects/ScrollReveal";
import ClientReviewsSection from "./ClientReviewsSection";
import ClientReviewModal from "./ClientReviewModal";
import {
  ArrowIcon,
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
  MailIcon,
  ServiceIcon,
} from "./Icons";
import { personId, siteDescription, siteUrl, websiteId } from "../site";

const SPLIT_FLAP_WORDS = [
  "DIGITAL EXPERIENCES",
  "CREATIVE DEVELOPMENT",
  "BUILT TO PERFORM",
];

const GROW_LABEL_WORDS = [
  "EMERGING TALENT",
  "REAL PROJECTS",
  "LEARN & BUILD",
];

function SectionLabel({ children, className = "" }) {
  return (
    <p className={`section-label ${className}`.trim()}>
      <span className="section-label__dot" aria-hidden="true" />
      {children}
    </p>
  );
}

function HomePageSchema({ description }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": siteUrl + "/#webpage",
    url: siteUrl,
    name: "FEBIVERSE. | Digital Solutions, Creative Technology & Emerging Talent",
    description: description || siteDescription,
    isPartOf: { "@id": websiteId },
    about: { "@id": siteUrl + "/#organization" },
    mainEntity: { "@id": personId },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default function HomeClient({ settings, reviews = [] }) {
  const [navScrolled, setNavScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const general = settings.general;
  const hero = settings.hero;
  const activeServices = (settings.services || []).filter((s) => s.enabled !== false);
  const founder = settings.founder;
  const grow = settings.grow;
  const support = settings.support;
  const collaborate = settings.collaborate;
  const footer = settings.footer;
  const appearance = settings.appearance || {};

  const socialLinks = general.socialLinks || {};
  const contactEmail = general.contactEmail || footer.email || "febiverse@gmail.com";
  const brandTitle = String(hero.heading || general.websiteName || "FEBIVERSE").replace(/\.$/, "");

  const heroHeadlineText =
    [hero.headline, hero.headlineHighlight].filter(Boolean).join(" ").trim() ||
    "We build digital experiences that perform.";

  const focusWords = hero.headlineHighlight
    ? hero.headlineHighlight.split(/\s+/).filter(Boolean)
    : ["digital", "experiences"];

  const contactHeadingText = [
    collaborate.heading || "LET'S CREATE",
    collaborate.headingHighlight || "TOGETHER.",
  ].join(" ");
  const contactFocusWords = (collaborate.headingHighlight || "TOGETHER.")
    .split(/\s+/)
    .filter(Boolean);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll & close mobile overlay on Escape
  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Progressive section reveal
  useEffect(() => {
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = document.querySelectorAll(".reveal");
    if (!elements.length || !("IntersectionObserver" in window)) {
      return undefined;
    }

    let observer;
    const disableMotion = () => {
      observer?.disconnect();
      observer = undefined;
      document.documentElement.classList.remove("motion-ready");
    };

    const enableMotion = () => {
      if (reducedMotionQuery.matches || appearance.animationIntensity === "reduced") {
        return;
      }
      document.documentElement.classList.add("motion-ready");
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
      elements.forEach((element) => {
        if (!element.classList.contains("is-revealed")) {
          observer.observe(element);
        }
      });
    };

    const handlePreference = () => {
      disableMotion();
      enableMotion();
    };

    enableMotion();
    reducedMotionQuery.addEventListener("change", handlePreference);
    return () => {
      disableMotion();
      reducedMotionQuery.removeEventListener("change", handlePreference);
    };
  }, [appearance.animationIntensity]);

  const closeMenu = () => setMenuOpen(false);

  const navItems = [
    { href: "#services", label: "Services" },
    { href: "#founder", label: "Founder" },
    ...(grow.visible !== false ? [{ href: "/grow", label: "Grow" }] : []),
    { href: "#contact", label: "Contact" },
  ];

  const customVars = {
    ...(appearance.accentColor ? { "--accent-custom": appearance.accentColor } : {}),
  };

  return (
    <main
      className={`studio-main ${appearance.themeMode === "light" ? "theme-light" : ""}`}
      style={customVars}
    >
      <HomePageSchema description={general.websiteDescription} />

      {/* Header */}
      <header
        className={`site-header ${navScrolled ? "is-scrolled" : ""} ${
          menuOpen ? "is-menu-open" : ""
        }`}
      >
        <nav className="nav container" aria-label="Main navigation">
          <a className="brand brand--metallic" href="#top" onClick={closeMenu}>
            {brandTitle}
            <span>.</span>
          </a>

          <div className="nav-links">
            {navItems.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label.toUpperCase()}
              </a>
            ))}
          </div>

          <div className="nav-actions">
            <a className="nav-contact" href="#contact">
              LET&apos;S TALK <ArrowIcon />
            </a>
            <button
              type="button"
              className={`nav-toggle ${menuOpen ? "is-open" : ""}`}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-overlay"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span />
              <span />
            </button>
          </div>
        </nav>
      </header>

      {/* Full-Screen Mobile Navigation Overlay */}
      <div
        id="mobile-nav-overlay"
        className={`mobile-nav-overlay ${menuOpen ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
      >
        <div className="mobile-nav-overlay__inner container">
          <nav className="mobile-nav-overlay__links" aria-label="Overlay navigation">
            {navItems.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                className="mobile-nav-link"
                style={{ "--item-index": idx }}
                tabIndex={menuOpen ? 0 : -1}
                onClick={closeMenu}
              >
                <span className="mobile-nav-link__text">{item.label}</span>
                <span className="mobile-nav-link__indicator" aria-hidden="true">
                  <ArrowIcon />
                </span>
              </a>
            ))}
          </nav>

          <div className="mobile-nav-overlay__footer">
            <a
              href="#contact"
              className="button-fill mobile-nav-overlay__cta"
              tabIndex={menuOpen ? 0 : -1}
              onClick={closeMenu}
            >
              LET&apos;S TALK <ArrowIcon />
            </a>

            <div className="mobile-nav-overlay__meta">
              <a href={`mailto:${contactEmail}`} tabIndex={menuOpen ? 0 : -1} onClick={closeMenu}>
                {contactEmail}
              </a>
              <div className="mobile-nav-overlay__socials">
                {socialLinks.linkedin && (
                  <a
                    href={socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={menuOpen ? 0 : -1}
                    aria-label="LinkedIn"
                  >
                    <LinkedInIcon />
                  </a>
                )}
                {socialLinks.instagram && (
                  <a
                    href={socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={menuOpen ? 0 : -1}
                    aria-label="Instagram"
                  >
                    <InstagramIcon />
                  </a>
                )}
                {socialLinks.github && (
                  <a
                    href={socialLinks.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={menuOpen ? 0 : -1}
                    aria-label="GitHub"
                  >
                    <GitHubIcon />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pure-Black Hero with WebGL2 Beams Background (Unchanged) */}
      <section className="hero" id="top">
        <div className="hero-beams-layer" aria-hidden="true">
          <Beams
            color="#ffffff"
            beamWidth={140}
            rotation={30}
            speed={1}
            glow={0.6}
            waveLength={233}
            depth={1}
            sharpness={0.6}
            twist={0}
            fillLight={0.3}
            brightness={1.6}
            grain={0.35}
            variation={0}
            quality={isMobile ? 0.5 : 0.75}
            dpr={isMobile ? 1.25 : undefined}
            mouseInteraction
            mouseStrength={1}
            fade={0}
            opacity={0.78}
            intro
            lightMode={false}
          />
        </div>
        <div className="hero-scrim" aria-hidden="true" />

        <div className="hero-inner container">
          <div className="hero-top-row hero-enter hero-enter--1">
            <SplitFlapText words={SPLIT_FLAP_WORDS} />
            <p className="hero-founder-tag">{hero.founderTag || founder.name}</p>
          </div>

          <div className="hero-center-stack">
            <p className="hero-wordmark hero-enter hero-enter--2" aria-label={brandTitle}>
              <span className="hero-wordmark__text">{brandTitle}</span>
              <span className="hero-wordmark__dot">.</span>
            </p>

            <h1 className="hero-headline hero-enter hero-enter--3">
              <TrueFocus sentence={heroHeadlineText} focusWords={focusWords} />
            </h1>

            {hero.description && (
              <ScrambledText
                text={hero.description}
                className="hero-description hero-enter hero-enter--4"
              />
            )}

            <div className="hero-actions hero-enter hero-enter--5">
              <a
                className="button-fill hero-cta"
                href={hero.primaryCtaHref || "#contact"}
              >
                {hero.primaryCtaText || "START A PROJECT"} <ArrowIcon />
              </a>
              <a
                className="button-outline hero-cta"
                href={hero.secondaryCtaHref || `mailto:${contactEmail}`}
              >
                {hero.secondaryCtaText || "GET IN TOUCH"}
              </a>
            </div>
          </div>

          <div className="hero-bottom-bar hero-enter hero-enter--5">
            <div className="hero-socials" aria-label="Find Febiverse online">
              {socialLinks.linkedin && (
                <a
                  className="hero-social-link"
                  href={socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Febiverse on LinkedIn"
                >
                  <LinkedInIcon />
                  <span>LinkedIn</span>
                </a>
              )}
              {socialLinks.instagram && (
                <a
                  className="hero-social-link"
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Febiverse on Instagram"
                >
                  <InstagramIcon />
                  <span>Instagram</span>
                </a>
              )}
              {socialLinks.github && (
                <a
                  className="hero-social-link"
                  href={socialLinks.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Febiverse on GitHub"
                >
                  <GitHubIcon />
                  <span>GitHub</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Shared Plasma Background Stage for All Below-the-Fold Sections */}
      <div className="below-fold-plasma-stage">
        <div className="plasma-sticky-layer" aria-hidden="true">
          <Plasma
            color="#a6a3b8"
            speed={1}
            direction="forward"
            scale={1}
            twist={1}
            softness={0.5}
            shine={1}
            mouseInteractive
            wave={1}
            brightness={1}
            grain={0.04}
            quality={isMobile ? 0.45 : 0.75}
            dpr={isMobile ? 1.25 : undefined}
            fade={0}
            opacity={1}
            intro
            lightMode={false}
          />
          <div className="plasma-scrim" />
        </div>

        <div className="plasma-content">
          {/* Seamless top blend from Beams into Plasma */}
          <div className="plasma-top-fade" aria-hidden="true" />

          {/* Client Reviews & Testimonials (Compact Horizontal Carousel) */}
          <ClientReviewsSection reviews={reviews} />

          {/* Services (Compact Cards) */}
          <section className="section services-section" id="services">
            <div className="container">
              <div className="section-head reveal">
                <div>
                  <SectionLabel>SERVICES</SectionLabel>
                  <ScrollReveal as="h2">
                    Built for clarity,
                    <br />
                    engineered for <em>impact.</em>
                  </ScrollReveal>
                </div>
                <ScrambledText
                  text="Partnering with founders and teams to ship sharp, reliable digital products."
                  className="section-head__note"
                />
              </div>

              <div className="services-grid">
                {activeServices.map((service, index) => (
                  <article
                    className="service-card reveal"
                    style={{ "--reveal-delay": `${index * 55}ms` }}
                    key={service.id || service.title}
                  >
                    <div className="service-card__top">
                      <span className="service-number">
                        {service.number || String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="service-icon" aria-hidden="true">
                        <ServiceIcon type={service.icon} />
                      </span>
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* Meet the Founder */}
          <section className="section founder-section" id="founder" aria-labelledby="founder-heading">
            <div className="container founder-grid">
              <div className="founder-left reveal">
                <SectionLabel>MEET THE FOUNDER</SectionLabel>
                <ScrollReveal as="h2" id="founder-heading">
                  {founder.name}
                  <span>.</span>
                </ScrollReveal>
                <p className="founder-role">{founder.role || "Founder · Creative Technologist"}</p>
              </div>

              <div className="founder-right reveal" style={{ "--reveal-delay": "90ms" }}>
                <blockquote className="founder-quote">
                  {founder.quote1 && <p>&ldquo;{founder.quote1}&rdquo;</p>}
                  {founder.quote2 && <p>&ldquo;{founder.quote2}&rdquo;</p>}
                </blockquote>
                <a className="button-outline" href={founder.readMoreHref || "/about"}>
                  READ MORE <ArrowIcon />
                </a>
              </div>
            </div>
          </section>

          {/* Minimal Careers Callout (Individual role listings removed from homepage; /grow retained) */}
          {grow.visible !== false && (
            <section className="section grow-section" id="grow" aria-labelledby="grow-heading">
              <div className="container grow-callout reveal">
                <div>
                  <SplitFlapText words={GROW_LABEL_WORDS} cycleDelay={3400} />
                  <ScrollReveal as="h2" id="grow-heading" className="grow-callout__heading">
                    {grow.heading || "Build real skills."}{" "}
                    <em>{grow.headingHighlight || "Ship real work."}</em>
                  </ScrollReveal>
                </div>
                <div className="grow-callout__copy">
                  <p>
                    {grow.description ||
                      "Interested in collaborating on real-world projects and creative technology? Explore opportunities on our careers page."}
                  </p>
                  <a className="button-outline" href="/grow">
                    EXPLORE CAREERS <ArrowIcon />
                  </a>
                </div>
              </div>
            </section>
          )}

          {/* Minimal Contact Section (No form) */}
          <section className="section contact-section" id="contact" aria-labelledby="contact-heading">
            <div className="container contact-minimal reveal">
              <SectionLabel>CONTACT</SectionLabel>
              <ScrollReveal as="h2" id="contact-heading" className="contact-minimal__heading">
                <TrueFocus sentence={contactHeadingText} focusWords={contactFocusWords} />
              </ScrollReveal>
              <p className="contact-minimal__lead">
                {collaborate.description ||
                  "Have an idea, product, or brand you want to bring to life? Reach out directly and let's talk about what we can build."}
              </p>

              <div className="contact-minimal__actions">
                <a className="email-link" href={`mailto:${contactEmail}`}>
                  <MailIcon />
                  <span>{contactEmail}</span>
                  <ArrowIcon />
                </a>
                <a
                  className="button-fill"
                  href={`mailto:${contactEmail}?subject=Project%20Enquiry%20—%20FEBIVERSE`}
                >
                  GET IN TOUCH <ArrowIcon />
                </a>
              </div>
            </div>
          </section>

          {/* Support */}
          <section className="section support-section" aria-labelledby="support-heading">
            <div className="container support-grid reveal">
              <div>
                <SectionLabel>SUPPORT</SectionLabel>
                <ScrollReveal as="h2" id="support-heading">
                  {support.heading || "ENJOYING WHAT"}{" "}
                  {support.headingSecondLinePrefix || "WE"}{" "}
                  <em>{support.headingHighlight || "CREATE?"}</em>
                </ScrollReveal>
              </div>
              <div className="support-copy">
                <p>{support.description}</p>
                {support.razorpayUrl ? (
                  <a
                    className="button-outline"
                    href={support.razorpayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Support FEBIVERSE via Razorpay in a new tab"
                  >
                    {support.ctaText || "SUPPORT FEBIVERSE"} <ArrowIcon />
                  </a>
                ) : (
                  <span className="button-outline is-disabled" aria-disabled="true">
                    SUPPORT LINK COMING SOON
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Minimal Footer */}
          <footer className="site-footer reveal">
            <div className="container">
              <div className="footer-top">
                <div>
                  <a className="brand footer-brand brand--metallic" href="#top">
                    {brandTitle}
                    <span>.</span>
                  </a>
                  <p className="footer-ethos">
                    {footer.brandDescription || general.footerText || "WE BUILD. WE CREATE. WE GROW."}
                  </p>
                </div>

                <div className="footer-pillars-list">
                  {(footer.pillars || [
                    "Digital Solutions",
                    "Creative Technology",
                    "Emerging Talent",
                  ]).map((pillar) => (
                    <span key={pillar}>{pillar}</span>
                  ))}
                </div>
              </div>

              <div className="footer-bottom">
                <div className="footer-links">
                  {socialLinks.linkedin && (
                    <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer">
                      LinkedIn <ArrowIcon />
                    </a>
                  )}
                  {socialLinks.instagram && (
                    <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer">
                      Instagram <ArrowIcon />
                    </a>
                  )}
                  {socialLinks.github && (
                    <a href={socialLinks.github} target="_blank" rel="noopener noreferrer">
                      GitHub <ArrowIcon />
                    </a>
                  )}
                  <a href={`mailto:${contactEmail}`}>
                    Email <ArrowIcon />
                  </a>
                </div>
                <p className="footer-copyright">
                  © {new Date().getFullYear()}{" "}
                  {footer.copyrightNote || `FEBIVERSE. Founded by ${founder.name}.`}
                </p>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Private-by-link submission modal (#client-review) — hidden during normal browsing */}
      <ClientReviewModal />
    </main>
  );
}
