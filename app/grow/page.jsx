import GrowApplicationForm from "../components/GrowApplicationForm";
import ScrollReveal from "../components/effects/ScrollReveal";
import SplitFlapText from "../components/effects/SplitFlapText";
import { getPublishedOpportunities, getSiteSettings } from "../../lib/store";
import { logoUrl, siteName } from "../site";

export const dynamic = "force-dynamic";

const growTitle = "Grow with FEBIVERSE — Careers & Opportunities";
const growDescription =
  "Apply to grow with FEBIVERSE. Gain practical experience working on real-world projects in social media, UI/UX design, and backend development.";

export const metadata = {
  title: growTitle,
  description: growDescription,
  alternates: { canonical: "/grow" },
  openGraph: {
    type: "website",
    siteName,
    title: growTitle,
    description: growDescription,
    url: "/grow",
    images: [{ url: logoUrl, width: 512, height: 512, alt: "FEBIVERSE logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: growTitle,
    description: growDescription,
    images: [logoUrl],
  },
};

export default async function GrowPage({ searchParams }) {
  const [params, settings, opportunities] = await Promise.all([
    searchParams,
    getSiteSettings(),
    getPublishedOpportunities(),
  ]);

  const initialRole = typeof params?.role === "string" ? params.role : "";
  const socialLinks = settings.general?.socialLinks || {};
  const contactEmail = settings.general?.contactEmail || "febiverse@gmail.com";

  return (
    <main className="grow-page">
      <header className="grow-page__header">
        <a className="brand brand--metallic" href="/">
          {settings.general?.websiteName || "FEBIVERSE"}
          <span>.</span>
        </a>
        <div className="grow-page__header-actions">
          <a className="about-page__back" href="/">
            BACK TO HOME
          </a>
        </div>
      </header>

      <section className="grow-page__container">
        <div className="grow-page__intro hero-enter hero-enter--1">
          <SplitFlapText
            words={["CAREERS & TALENT", "REAL PROJECTS", "EMERGING TALENT"]}
            cycleDelay={3400}
          />
          <ScrollReveal as="h1" className="hero-enter hero-enter--2">
            Grow with <em>Febiverse.</em>
          </ScrollReveal>
          <p className="grow-page__subheading">
            Tell us a little about yourself.
          </p>
          <p className="grow-page__note">
            {settings.grow?.description}
          </p>
        </div>

        <GrowApplicationForm
          initialRole={initialRole}
          opportunities={opportunities}
        />
      </section>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <a className="brand brand--metallic" href="/">
              {settings.general?.websiteName || "FEBIVERSE"}
              <span>.</span>
            </a>
            <p className="footer-pillars">
              {(settings.footer?.pillars || [
                "Digital Solutions",
                "Creative Technology",
                "Emerging Talent",
              ]).join(" · ")}
            </p>
          </div>
          <div className="footer-links">
            {socialLinks.linkedin && (
              <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
            )}
            {socialLinks.instagram && (
              <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            )}
            {socialLinks.github && (
              <a href={socialLinks.github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            )}
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
