export const siteName = "FEBIVERSE";
export const personName = "Febin Sebastian";
export const contactEmail = "febiverse@gmail.com";
export const siteDescription =
  "FEBIVERSE is an independent creative technology venture founded by Febin Sebastian, building modern websites, digital experiences, and innovative solutions.";

export const siteUrl = "https://febiverse.com";
export const organizationId = siteUrl + "/#organization";
export const personId = siteUrl + "/#febin-sebastian";
export const websiteId = siteUrl + "/#website";
export const logoUrl = siteUrl + "/icon-512.png";
export const founderImageUrl = siteUrl + "/images/febin-hero.png";

export const socialProfiles = [
  "https://www.linkedin.com/in/febin-sebastian777/",
  "https://www.instagram.com/febiverse/",
  "https://github.com/febinsebastian7",
];

export const razorpayPaymentConfig = {
  liveUrl: "https://rzp.io/rzp/1G8MBLCt",
};

export const buyMeACoffeeUrl = razorpayPaymentConfig.liveUrl;

export const opportunities = [
  {
    id: "social-media-manager",
    number: "01",
    title: "Social Media Manager",
    description:
      "Someone who can manage FEBIVERSE's Instagram presence, plan content, create engaging posts and reels, and help grow the brand's online presence.",
    focus: "Instagram · Content · Reels · Growth",
  },
  {
    id: "ui-ux-designer",
    number: "02",
    title: "UI/UX Designer",
    description:
      "Someone interested in interface design, user experience, wireframing, prototyping and creating modern digital products.",
    focus: "Interfaces · Wireframes · Prototypes · Systems",
  },
  {
    id: "backend-developer",
    number: "03",
    title: "Backend Developer",
    description:
      "Someone interested in backend engineering, APIs, databases, server-side development and building scalable applications.",
    focus: "APIs · Databases · Server-Side · Architecture",
  },
];

export const applicantStatuses = [
  "Student",
  "Graduate",
  "Working Professional",
  "Other",
];

export const applicationWorkflowStatuses = [
  "new",
  "reviewing",
  "shortlisted",
  "interview",
  "accepted",
  "rejected",
];

export const applicationStatusMeta = {
  new: {
    label: "Submitted",
    description: "Application successfully received.",
    step: 0,
  },
  reviewing: {
    label: "Under Review",
    description: "Application is being reviewed.",
    step: 1,
  },
  shortlisted: {
    label: "Shortlisted",
    description: "Applicant has been shortlisted.",
    step: 2,
  },
  interview: {
    label: "Interview",
    description: "Applicant has progressed to the interview stage.",
    step: 3,
  },
  accepted: {
    label: "Selected",
    description: "Applicant has been selected.",
    step: 4,
  },
  rejected: {
    label: "Not Selected",
    description: "Application was not successful.",
    step: -1,
  },
};

export const applicationProgressStages = [
  "new",
  "reviewing",
  "shortlisted",
  "interview",
  "accepted",
];

export function getApplicationStatusMeta(status) {
  const key = String(status || "new").toLowerCase();
  return (
    applicationStatusMeta[key] || {
      label: "Submitted",
      description: "Application successfully received.",
      step: 0,
    }
  );
}
