import "./globals.css";
import "./brand-polish.css";
import {
  contactEmail,
  founderImageUrl,
  logoUrl,
  organizationId,
  personId,
  personName,
  siteDescription,
  siteName,
  siteUrl,
  socialProfiles,
  websiteId,
} from "./site";

const homeTitle = "FEBIVERSE | Creative Technology, Web Development & Digital Solutions";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: homeTitle,
    template: "%s | " + siteName,
  },
  description: siteDescription,
  applicationName: siteName,
  keywords: [
    "FEBIVERSE",
    "Febin Sebastian",
    "creative technology studio",
    "web development",
    "digital solutions",
    "UI/UX design",
    "Next.js development",
    "independent digital venture",
  ],
  alternates: { canonical: "/" },
  authors: [{ name: personName, url: siteUrl + "/about" }],
  creator: personName,
  publisher: siteName,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName,
    title: homeTitle,
    description: siteDescription,
    url: "/",
    images: [
      {
        url: logoUrl,
        width: 512,
        height: 512,
        alt: "FEBIVERSE logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: homeTitle,
    description: siteDescription,
    images: [logoUrl],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

export const viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: siteName,
        legalName: siteName,
        url: siteUrl,
        email: contactEmail,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 512,
          height: 512,
        },
        description: siteDescription,
        disambiguatingDescription:
          "FEBIVERSE is an independent creative technology venture founded by Febin Sebastian in India, building modern websites, software, and digital experiences. It is unrelated to the decentralized social networking concept known as the Fediverse.",
        founder: { "@id": personId },
        sameAs: socialProfiles,
        knowsAbout: [
          "Web development",
          "Software development",
          "UI/UX design",
          "Video editing",
          "Creative technology",
          "Digital media",
        ],
      },
      {
        "@type": "Person",
        "@id": personId,
        name: personName,
        url: siteUrl + "/about",
        image: founderImageUrl,
        description:
          "Founder of FEBIVERSE. Student, developer, and creative technologist building modern web and digital experiences.",
        jobTitle: "Founder & Creative Technologist",
        worksFor: { "@id": organizationId },
        knowsAbout: [
          "Web development",
          "Software development",
          "UI/UX design",
          "Video editing",
          "Digital content creation",
          "Creative technology",
        ],
        sameAs: socialProfiles,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: siteName,
        description: siteDescription,
        inLanguage: "en",
        publisher: { "@id": organizationId },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
