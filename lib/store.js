import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  applicantStatuses,
  applicationWorkflowStatuses,
  buyMeACoffeeUrl,
  contactEmail,
  getApplicationStatusMeta,
  opportunities as defaultSeedOpportunities,
  personName,
  siteDescription,
  siteName,
  socialProfiles,
} from "../app/site";
import {
  assertSupabaseConfiguredForProduction,
  isSupabaseConfigured,
  sbDelete,
  sbDeleteResume,
  sbDownloadResume,
  sbInsert,
  sbSelect,
  sbUpdate,
  sbUploadResume,
  sbUpsert,
} from "./supabase";
import { getNotificationRecipient, isResendConfigured } from "./email";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

export function getStorageBackendInfo() {
  return {
    backend: isSupabaseConfigured() ? "supabase" : "local-json",
    emailConfigured: isResendConfigured(),
    notificationEmail: getNotificationRecipient(),
  };
}

function mapAppRowToRecord(row) {
  if (!row) return null;
  return normalizeApplicationRecord({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    currentStatus: row.current_status,
    institution: row.institution || "",
    position: row.position,
    positionTitle: row.position_title,
    areaOfInterest: row.area_of_interest,
    skills: row.skills,
    portfolioUrl: row.portfolio_url || "",
    linkedinUrl: row.linkedin_url || "",
    githubUrl: row.github_url || "",
    motivation: row.motivation,
    resume: row.resume_storage_path
      ? {
          storedName: row.resume_storage_path,
          originalName: row.resume_original_name || `${row.id}.pdf`,
          mimeType: row.resume_mime_type || "application/pdf",
          size: row.resume_size || 0,
        }
      : null,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
    lastReviewedAt: row.last_reviewed_at || null,
    archived: Boolean(row.archived),
    status: row.status || "new",
    notes: row.notes || "",
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    trackingTokenHash: row.tracking_token_hash || null,
  });
}

function mapOppRowToRecord(row) {
  if (!row) return null;
  return {
    id: row.id,
    number: row.number || "01",
    title: row.title,
    description: row.description || "",
    responsibilities: row.responsibilities || "",
    skills: row.skills || "",
    focus: row.focus || "",
    openings: Number.isFinite(row.openings) ? row.openings : 0,
    deadline: row.deadline || "",
    published: row.published !== false,
    acceptingApplications: row.accepting_applications !== false,
    filled: Boolean(row.filled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEnquiryRowToRecord(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    company: row.company || "",
    service: row.service || "",
    budget: row.budget || "",
    message: row.message,
    status: row.status || "new",
    notes: row.notes || "",
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
  };
}

function mapActivityRowToRecord(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    detail: row.detail || "",
    actor: row.actor || "Admin",
    entityId: row.entity_id || "",
    createdAt: row.created_at,
  };
}
export const ENQUIRY_STATUSES = ["new", "reviewing", "contacted", "completed"];

export const DEFAULT_SERVICES = [
  {
    id: "web-development",
    number: "01",
    icon: "code",
    title: "Web Development",
    text: "Fast, responsive websites and modern web applications engineered for clarity and scale.",
    enabled: true,
  },
  {
    id: "software-app-development",
    number: "02",
    icon: "app",
    title: "Software & App Development",
    text: "Custom digital products, internal tools, and applications built around real user workflows.",
    enabled: true,
  },
  {
    id: "ui-ux-design",
    number: "03",
    icon: "layout",
    title: "UI/UX Design",
    text: "Minimal interfaces, thoughtful wireframes, and cohesive design systems across every screen.",
    enabled: true,
  },
  {
    id: "video-editing-content",
    number: "04",
    icon: "play",
    title: "Video Editing & Digital Content",
    text: "Crisp editing, pacing, and motion storytelling crafted for modern digital platforms.",
    enabled: true,
  },
  {
    id: "branding-digital-media",
    number: "05",
    icon: "brand",
    title: "Branding & Digital Media",
    text: "Distinctive visual identities and digital assets that give brands a sharp, lasting presence.",
    enabled: true,
  },
];

export const DEFAULT_SITE_SETTINGS = {
  general: {
    websiteName: siteName,
    websiteDescription: siteDescription,
    websiteEmail: contactEmail,
    contactEmail: contactEmail,
    socialLinks: {
      linkedin: socialProfiles[0],
      instagram: socialProfiles[1],
      github: socialProfiles[2],
    },
    footerText: "WE BUILD. WE CREATE. WE GROW.",
  },
  hero: {
    heading: "FEBIVERSE.",
    founderTag: personName,
    headline: "We build digital experiences that work",
    headlineHighlight: "as good as they look.",
    description:
      "We design and build modern websites, software and apps that combine thoughtful visuals, useful functionality and clean development.",
    primaryCtaText: "START A PROJECT",
    primaryCtaHref: "#contact",
    secondaryCtaText: "GET IN TOUCH",
    secondaryCtaHref: `mailto:${contactEmail}`,
  },
  services: DEFAULT_SERVICES,
  founder: {
    name: personName,
    role: "Founder · Creative Technologist",
    quote1:
      "A student, creator and a curious mind who enjoys figuring out how things work.",
    quote2:
      "I explore technology, experiment with creative ideas, and turn things I imagine into something real.",
    aboutText:
      "Hey, I'm Febin Sebastian. I'm a student and a curious mind who enjoys figuring out how things work. I explore technology, experiment with creative ideas, and turn things I imagine into something real.",
    readMoreHref: "/about",
  },
  grow: {
    heading: "Build real skills.",
    headingHighlight: "real work.",
    headingSecondLinePrefix: "Ship",
    description:
      "Febiverse is a platform for students and individuals who wish to grow, develop their skills and gain practical experience by working on real-world projects.",
    prompt: "Interested? Apply to grow with Febiverse.",
    ctaText: "APPLY NOW",
    visible: true,
  },
  support: {
    heading: "ENJOYING WHAT",
    headingHighlight: "CREATE?",
    headingSecondLinePrefix: "WE",
    description:
      "If you find value in our work, consider supporting Febiverse. It helps us keep learning, experimenting and creating more.",
    ctaText: "SUPPORT FEBIVERSE",
    razorpayUrl: buyMeACoffeeUrl,
  },
  collaborate: {
    heading: "LET'S CREATE",
    headingHighlight: "TOGETHER.",
    description:
      "Have an idea, project or collaboration in mind? We're always open to meaningful partnerships, creative work and new opportunities.",
    ctaText: "START A COLLABORATION",
    ctaHref: "#contact",
  },
  footer: {
    pillars: ["Digital Solutions", "Creative Technology", "Emerging Talent"],
    brandDescription: "WE BUILD. WE CREATE. WE GROW.",
    email: contactEmail,
    copyrightNote: `FEBIVERSE. Founded by ${personName}.`,
  },
  appearance: {
    accentColor: "#f5f6f8",
    backgroundTone: "pure-black", // pure-black | deep-charcoal | obsidian
    animationIntensity: "full", // full | subtle | reduced
    themeMode: "dark", // dark | light
  },
};

function getInitialOpportunities() {
  const now = new Date().toISOString();
  const detailsById = {
    "social-media-manager": {
      responsibilities:
        "Plan and execute Instagram content calendars\nCreate engaging reels, carousels, and stories\nTrack audience growth and engagement metrics\nMaintain a cohesive monochromatic brand voice",
      skills: "Instagram Growth, Reels Editing, Copywriting, Content Strategy, Canva/Figma",
    },
    "ui-ux-designer": {
      responsibilities:
        "Create wireframes, user flows, and interactive prototypes\nDesign responsive interfaces for web and mobile products\nContribute to reusable design systems\nCollaborate with developers on implementation quality",
      skills: "Figma, Wireframing, Prototyping, Visual Design, Design Systems",
    },
    "backend-developer": {
      responsibilities:
        "Design and implement reliable REST APIs\nWork with relational and document databases\nBuild authentication, validation, and security layers\nOptimize performance and write maintainable server code",
      skills: "Node.js, REST APIs, Databases (SQL/NoSQL), Authentication, Git",
    },
  };

  return defaultSeedOpportunities.map((item) => ({
    ...item,
    responsibilities: detailsById[item.id]?.responsibilities || "",
    skills: detailsById[item.id]?.skills || "",
    openings: 1,
    deadline: "",
    published: true,
    acceptingApplications: true,
    filled: false,
    createdAt: now,
    updatedAt: now,
  }));
}

function getBaseDataDir() {
  return process.env.APPLICATIONS_DATA_DIR
    ? path.resolve(process.env.APPLICATIONS_DATA_DIR)
    : path.join(process.cwd(), "data");
}

function getDbDir() {
  return path.join(getBaseDataDir(), "db");
}

export function getResumesDir() {
  return process.env.APPLICATIONS_UPLOAD_DIR
    ? path.resolve(process.env.APPLICATIONS_UPLOAD_DIR)
    : path.join(getBaseDataDir(), "resumes");
}

function getCollectionPath(name) {
  return path.join(getDbDir(), `${name}.json`);
}

function getLegacyApplicationsPath() {
  return path.join(getBaseDataDir(), "applications.json");
}

// Simple in-process async mutex per collection to prevent concurrent write races
const writeQueues = new Map();

function withLock(key, fn) {
  const previous = writeQueues.get(key) || Promise.resolve();
  const next = previous.then(fn, fn);
  writeQueues.set(key, next.catch(() => {}));
  return next;
}

async function ensureDirs() {
  await fs.mkdir(getBaseDataDir(), { recursive: true });
  await fs.mkdir(getDbDir(), { recursive: true });
  await fs.mkdir(getResumesDir(), { recursive: true });
}

async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error && error.code === "ENOENT") return fallback;
    throw error;
  }
}

async function atomicWriteJson(filePath, data) {
  await ensureDirs();
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}

function deepMerge(target, source) {
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return target;
  }
  const output = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined) continue;
    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      target[key] &&
      typeof target[key] === "object" &&
      !Array.isArray(target[key])
    ) {
      output[key] = deepMerge(target[key], value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

function normalizeApplicationRecord(record) {
  const submittedAt = record.submittedAt || new Date().toISOString();
  return {
    ...record,
    archived: Boolean(record.archived),
    notes: typeof record.notes === "string" ? record.notes : "",
    lastReviewedAt: record.lastReviewedAt || null,
    updatedAt: record.updatedAt || submittedAt,
    statusHistory: Array.isArray(record.statusHistory) && record.statusHistory.length > 0
      ? record.statusHistory
      : [
          {
            status: record.status || "new",
            changedAt: submittedAt,
            changedBy: "System",
            note: "Application submitted",
          },
        ],
  };
}

export async function logActivity({ type, title, detail = "", actor = "Admin", entityId = "" }) {
  const entry = {
    id: "ACT-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    type,
    title,
    detail,
    actor,
    entityId,
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseConfigured()) {
    try {
      await sbInsert(
        "activity_log",
        {
          id: entry.id,
          type: entry.type,
          title: entry.title,
          detail: entry.detail,
          actor: entry.actor,
          entity_id: entry.entityId,
          created_at: entry.createdAt,
        },
        { returnRepresentation: false }
      );
    } catch (error) {
      console.error("[logActivity supabase]", error);
    }
    return entry;
  }
  return withLock("activity", async () => {
    const filePath = getCollectionPath("activity");
    const items = await readJsonFile(filePath, []);
    const next = [entry, ...(Array.isArray(items) ? items : [])].slice(0, 150);
    await atomicWriteJson(filePath, next);
    return entry;
  });
}

export async function getActivityLog(limit = 30) {
  if (isSupabaseConfigured()) {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 30));
    const rows = await sbSelect(
      "activity_log",
      `select=*&order=created_at.desc&limit=${safeLimit}`
    );
    return (Array.isArray(rows) ? rows : []).map(mapActivityRowToRecord);
  }
  const items = await readJsonFile(getCollectionPath("activity"), []);
  return (Array.isArray(items) ? items : []).slice(0, limit);
}

/* ==================== APPLICATIONS ==================== */

async function migrateLegacyApplicationsIfNeeded() {
  const newPath = getCollectionPath("applications");
  const legacyPath = getLegacyApplicationsPath();

  const existingNew = await readJsonFile(newPath, null);
  if (Array.isArray(existingNew)) return existingNew;

  const legacyRecords = await readJsonFile(legacyPath, null);
  if (Array.isArray(legacyRecords) && legacyRecords.length > 0) {
    const migrated = legacyRecords.map(normalizeApplicationRecord);
    await atomicWriteJson(newPath, migrated);
    return migrated;
  }

  return [];
}

export async function readAllApplications() {
  assertSupabaseConfiguredForProduction();
  if (isSupabaseConfigured()) {
    const rows = await sbSelect("applications", "select=*&order=submitted_at.desc");
    return (Array.isArray(rows) ? rows : []).map(mapAppRowToRecord);
  }
  await ensureDirs();
  const records = await migrateLegacyApplicationsIfNeeded();
  return (Array.isArray(records) ? records : []).map(normalizeApplicationRecord);
}

async function writeAllApplications(records) {
  await atomicWriteJson(getCollectionPath("applications"), records);
}

export function sanitizeOptionalUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : "https://" + trimmed;
    const url = new URL(normalized);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || "").trim());
}

export function isValidPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function isPdfBuffer(buffer) {
  return (
    buffer &&
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  );
}

export function sanitizeFilename(name) {
  const base = path.basename(String(name || "resume.pdf"));
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "resume.pdf";
}

export function isAllowedApplicantStatus(status) {
  return applicantStatuses.includes(String(status || "").trim());
}

export function isAllowedWorkflowStatus(status) {
  return applicationWorkflowStatuses.includes(String(status || "").trim().toLowerCase());
}

export function toPublicAdminRecord(record) {
  const normalized = normalizeApplicationRecord(record);
  return {
    id: normalized.id,
    fullName: normalized.fullName,
    email: normalized.email,
    phone: normalized.phone,
    location: normalized.location,
    currentStatus: normalized.currentStatus,
    institution: normalized.institution,
    position: normalized.position,
    positionTitle: normalized.positionTitle,
    areaOfInterest: normalized.areaOfInterest,
    skills: normalized.skills,
    portfolioUrl: normalized.portfolioUrl,
    linkedinUrl: normalized.linkedinUrl,
    githubUrl: normalized.githubUrl,
    motivation: normalized.motivation,
    resume: normalized.resume
      ? {
          originalName: normalized.resume.originalName,
          mimeType: normalized.resume.mimeType,
          size: normalized.resume.size,
          downloadUrl: `/api/applications/${normalized.id}/resume`,
        }
      : null,
    submittedAt: normalized.submittedAt,
    updatedAt: normalized.updatedAt,
    lastReviewedAt: normalized.lastReviewedAt,
    archived: normalized.archived,
    status: normalized.status,
    notes: normalized.notes,
    statusHistory: normalized.statusHistory,
  };
}

export function generateTrackingToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashTrackingToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

export function isValidTrackingTokenFormat(token) {
  if (typeof token !== "string") return false;
  return /^[A-Za-z0-9_-]{32,128}$/.test(token.trim());
}

/**
 * Strictly minimal applicant-facing DTO for the public /track/[token] page.
 * Never exposes internal DB IDs, emails, phones, resume paths, admin notes,
 * or admin actor identities.
 */
export function toPublicTrackingRecord(record) {
  const normalized = normalizeApplicationRecord(record);
  const meta = getApplicationStatusMeta(normalized.status);
  const rawHistory = Array.isArray(normalized.statusHistory)
    ? normalized.statusHistory
    : [];

  const timeline = rawHistory.map((entry) => {
    const entryMeta = getApplicationStatusMeta(entry.status);
    return {
      status: entry.status,
      label: entryMeta.label,
      description: entryMeta.description,
      changedAt: entry.changedAt || normalized.submittedAt,
    };
  });

  const lastUpdate =
    timeline.length > 0
      ? timeline[0].changedAt
      : normalized.updatedAt || normalized.submittedAt;

  return {
    applicantName: normalized.fullName,
    positionTitle: normalized.positionTitle || normalized.position,
    submittedAt: normalized.submittedAt,
    updatedAt: lastUpdate,
    status: normalized.status,
    statusLabel: meta.label,
    statusDescription: meta.description,
    step: meta.step,
    timeline,
  };
}

export async function createApplication(payload, resumeFile) {
  assertSupabaseConfiguredForProduction();
  const id = "FBV-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const storedName = `${id}-${Date.now()}.pdf`;
  const trackingToken = generateTrackingToken();
  const trackingTokenHash = hashTrackingToken(trackingToken);
  const opportunity = await findOpportunityById(payload.position);
  const positionTitle = opportunity ? opportunity.title : payload.position;
  const now = new Date().toISOString();
  const initialHistory = [
    {
      status: "new",
      changedAt: now,
      changedBy: "Applicant",
      note: `Applied for ${positionTitle}`,
    },
  ];

  if (isSupabaseConfigured()) {
    const storagePath = `applications/${storedName}`;
    await sbUploadResume(storagePath, resumeFile.buffer, "application/pdf");
    try {
      const [inserted] = await sbInsert("applications", {
        id,
        full_name: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        location: payload.location,
        current_status: payload.currentStatus,
        institution: payload.institution || "",
        position: payload.position,
        position_title: positionTitle,
        area_of_interest: payload.areaOfInterest,
        skills: payload.skills,
        portfolio_url: payload.portfolioUrl || "",
        linkedin_url: payload.linkedinUrl || "",
        github_url: payload.githubUrl || "",
        motivation: payload.motivation,
        resume_storage_path: storagePath,
        resume_original_name: resumeFile.originalName,
        resume_mime_type: "application/pdf",
        resume_size: resumeFile.size,
        submitted_at: now,
        updated_at: now,
        last_reviewed_at: null,
        archived: false,
        status: "new",
        notes: "",
        status_history: initialHistory,
        tracking_token_hash: trackingTokenHash,
      });
      const record = mapAppRowToRecord(inserted);
      await logActivity({
        type: "application_received",
        title: "New application submitted",
        detail: `${record.fullName} applied for ${record.positionTitle}`,
        actor: "Public Form",
        entityId: record.id,
      });
      return {
        ...toPublicAdminRecord(record),
        trackingToken,
        trackingUrl: `/track/${trackingToken}`,
      };
    } catch (error) {
      await sbDeleteResume(storagePath);
      throw error;
    }
  }

  return withLock("applications", async () => {
    await ensureDirs();
    const resumePath = path.join(getResumesDir(), storedName);
    await fs.writeFile(resumePath, resumeFile.buffer);

    const record = normalizeApplicationRecord({
      id,
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      location: payload.location,
      currentStatus: payload.currentStatus,
      institution: payload.institution,
      position: payload.position,
      positionTitle,
      areaOfInterest: payload.areaOfInterest,
      skills: payload.skills,
      portfolioUrl: payload.portfolioUrl,
      linkedinUrl: payload.linkedinUrl,
      githubUrl: payload.githubUrl,
      motivation: payload.motivation,
      resume: {
        storedName,
        originalName: resumeFile.originalName,
        mimeType: "application/pdf",
        size: resumeFile.size,
      },
      submittedAt: now,
      updatedAt: now,
      lastReviewedAt: null,
      archived: false,
      status: "new",
      notes: "",
      statusHistory: initialHistory,
      trackingTokenHash,
    });

    const records = await readAllApplications();
    records.unshift(record);
    await writeAllApplications(records);

    await logActivity({
      type: "application_received",
      title: "New application submitted",
      detail: `${record.fullName} applied for ${record.positionTitle}`,
      actor: "Public Form",
      entityId: record.id,
    });

    return {
      ...toPublicAdminRecord(record),
      trackingToken,
      trackingUrl: `/track/${trackingToken}`,
    };
  });
}

export async function findApplicationById(id) {
  if (isSupabaseConfigured()) {
    const rows = await sbSelect(
      "applications",
      `select=*&id=eq.${encodeURIComponent(id)}&limit=1`
    );
    return rows.length > 0 ? mapAppRowToRecord(rows[0]) : null;
  }
  const records = await readAllApplications();
  return records.find((item) => item.id === id) || null;
}

export async function findApplicationTrackingByToken(rawToken) {
  if (!isValidTrackingTokenFormat(rawToken)) {
    return null;
  }
  const tokenHash = hashTrackingToken(rawToken.trim());

  if (isSupabaseConfigured()) {
    const rows = await sbSelect(
      "applications",
      `select=full_name,position,position_title,status,status_history,submitted_at,updated_at,tracking_token_hash&tracking_token_hash=eq.${encodeURIComponent(tokenHash)}&limit=1`
    );
    if (!rows.length) return null;
    const record = mapAppRowToRecord(rows[0]);
    return toPublicTrackingRecord(record);
  }

  const records = await readAllApplications();
  const match = records.find(
    (item) => item.trackingTokenHash && item.trackingTokenHash === tokenHash
  );
  return match ? toPublicTrackingRecord(match) : null;
}

export async function updateApplicationById(id, updates, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const current = await findApplicationById(id);
    if (!current) return null;
    const now = new Date().toISOString();
    const statusHistory = [...current.statusHistory];
    let nextStatus = current.status;
    let statusChanged = false;
    if (updates.status && updates.status !== current.status) {
      nextStatus = updates.status;
      statusChanged = true;
      statusHistory.unshift({
        status: nextStatus,
        changedAt: now,
        changedBy: actor,
        note: updates.statusNote || `Status changed from ${current.status} to ${nextStatus}`,
      });
    }
    const patch = {
      status: nextStatus,
      updated_at: now,
      status_history: statusHistory,
      ...(typeof updates.notes === "string"
        ? { notes: updates.notes.trim().slice(0, 4000) }
        : {}),
      ...(typeof updates.archived === "boolean" ? { archived: updates.archived } : {}),
      ...(updates.markReviewed ? { last_reviewed_at: now } : {}),
    };
    const [row] = await sbUpdate("applications", `id=eq.${encodeURIComponent(id)}`, patch);
    const updated = mapAppRowToRecord(row);
    if (statusChanged) {
      await logActivity({
        type: "application_status",
        title: "Application status updated",
        detail: `${updated.fullName} moved to ${nextStatus.toUpperCase()}`,
        actor,
        entityId: updated.id,
      });
    }
    return toPublicAdminRecord(updated);
  }
  return withLock("applications", async () => {
    const records = await readAllApplications();
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = normalizeApplicationRecord(records[index]);
    const now = new Date().toISOString();
    const statusHistory = [...current.statusHistory];

    let nextStatus = current.status;
    let statusChanged = false;
    if (updates.status && updates.status !== current.status) {
      nextStatus = updates.status;
      statusChanged = true;
      statusHistory.unshift({
        status: nextStatus,
        changedAt: now,
        changedBy: actor,
        note: updates.statusNote || `Status changed from ${current.status} to ${nextStatus}`,
      });
    }

    const updated = {
      ...current,
      status: nextStatus,
      ...(typeof updates.notes === "string"
        ? { notes: updates.notes.trim().slice(0, 4000) }
        : {}),
      ...(typeof updates.archived === "boolean"
        ? { archived: updates.archived }
        : {}),
      lastReviewedAt: updates.markReviewed ? now : current.lastReviewedAt,
      updatedAt: now,
      statusHistory,
    };

    records[index] = updated;
    await writeAllApplications(records);

    if (statusChanged) {
      await logActivity({
        type: "application_status",
        title: "Application status updated",
        detail: `${updated.fullName} moved to ${nextStatus.toUpperCase()}`,
        actor,
        entityId: updated.id,
      });
    }

    return toPublicAdminRecord(updated);
  });
}

export async function bulkUpdateApplications(ids, updates, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
    if (list.length === 0) return [];
    const updatedItems = [];
    for (const id of list) {
      const updated = await updateApplicationById(
        id,
        {
          ...(updates.status
            ? { status: updates.status, statusNote: `Bulk status update to ${updates.status}` }
            : {}),
          ...(typeof updates.archived === "boolean" ? { archived: updates.archived } : {}),
          markReviewed: true,
        },
        actor
      );
      if (updated) updatedItems.push(updated);
    }
    return updatedItems;
  }
  return withLock("applications", async () => {
    const idSet = new Set(Array.isArray(ids) ? ids : []);
    if (idSet.size === 0) return [];

    const records = await readAllApplications();
    const now = new Date().toISOString();
    const updatedItems = [];

    for (let i = 0; i < records.length; i += 1) {
      const current = normalizeApplicationRecord(records[i]);
      if (!idSet.has(current.id)) continue;

      const statusHistory = [...current.statusHistory];
      let nextStatus = current.status;

      if (updates.status && updates.status !== current.status) {
        nextStatus = updates.status;
        statusHistory.unshift({
          status: nextStatus,
          changedAt: now,
          changedBy: actor,
          note: `Bulk status update to ${nextStatus}`,
        });
      }

      const updated = {
        ...current,
        status: nextStatus,
        ...(typeof updates.archived === "boolean"
          ? { archived: updates.archived }
          : {}),
        lastReviewedAt: now,
        updatedAt: now,
        statusHistory,
      };
      records[i] = updated;
      updatedItems.push(toPublicAdminRecord(updated));
    }

    await writeAllApplications(records);

    if (updatedItems.length > 0) {
      await logActivity({
        type: "application_bulk",
        title: "Bulk application update",
        detail: `Updated ${updatedItems.length} application(s)${
          updates.status ? ` to ${updates.status.toUpperCase()}` : ""
        }${typeof updates.archived === "boolean" ? (updates.archived ? " (archived)" : " (restored)") : ""}`,
        actor,
      });
    }

    return updatedItems;
  });
}

export async function deleteApplicationById(id, { deleteResume = true } = {}, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const rows = await sbDelete("applications", `id=eq.${encodeURIComponent(id)}`);
    if (!rows || rows.length === 0) return null;
    const removed = mapAppRowToRecord(rows[0]);
    if (deleteResume && removed?.resume?.storedName) {
      await sbDeleteResume(removed.resume.storedName);
    }
    await logActivity({
      type: "application_deleted",
      title: "Application deleted",
      detail: `Removed application from ${removed.fullName} (${removed.positionTitle})`,
      actor,
      entityId: removed.id,
    });
    return removed;
  }
  return withLock("applications", async () => {
    const records = await readAllApplications();
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const [removed] = records.splice(index, 1);
    await writeAllApplications(records);

    if (deleteResume && removed?.resume?.storedName) {
      const safeName = path.basename(removed.resume.storedName);
      const fullPath = path.join(getResumesDir(), safeName);
      try {
        await fs.unlink(fullPath);
      } catch (error) {
        if (!error || error.code !== "ENOENT") {
          console.error("[deleteApplicationById unlink]", error);
        }
      }
    }

    await logActivity({
      type: "application_deleted",
      title: "Application deleted",
      detail: `Removed application from ${removed.fullName} (${removed.positionTitle})`,
      actor,
      entityId: removed.id,
    });

    return removed;
  });
}

export async function readResumeBuffer(record) {
  if (!record?.resume?.storedName) return null;
  if (isSupabaseConfigured()) {
    return sbDownloadResume(record.resume.storedName);
  }
  const safeName = path.basename(record.resume.storedName);
  const fullPath = path.join(getResumesDir(), safeName);
  try {
    return await fs.readFile(fullPath);
  } catch (error) {
    if (error && error.code === "ENOENT") return null;
    throw error;
  }
}

/* ==================== OPPORTUNITIES ==================== */

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function getAllOpportunities() {
  assertSupabaseConfiguredForProduction();
  if (isSupabaseConfigured()) {
    const rows = await sbSelect("opportunities", "select=*&order=number.asc,created_at.asc");
    if (Array.isArray(rows) && rows.length > 0) {
      return rows.map(mapOppRowToRecord);
    }
    const seeded = getInitialOpportunities();
    await sbUpsert(
      "opportunities",
      seeded.map((item) => ({
        id: item.id,
        number: item.number,
        title: item.title,
        description: item.description,
        responsibilities: item.responsibilities,
        skills: item.skills,
        focus: item.focus,
        openings: item.openings,
        deadline: item.deadline,
        published: item.published,
        accepting_applications: item.acceptingApplications,
        filled: item.filled,
        created_at: item.createdAt,
        updated_at: item.updatedAt,
      })),
      "id"
    );
    return seeded;
  }
  await ensureDirs();
  const filePath = getCollectionPath("opportunities");
  const existing = await readJsonFile(filePath, null);
  if (Array.isArray(existing)) return existing;

  const seeded = getInitialOpportunities();
  await atomicWriteJson(filePath, seeded);
  return seeded;
}

export async function getPublishedOpportunities() {
  const all = await getAllOpportunities();
  return all.filter((item) => item.published);
}

export async function findOpportunityById(id) {
  const all = await getAllOpportunities();
  return all.find((item) => item.id === id) || null;
}

export async function createOpportunity(input, actor = "Admin") {
  const all = await getAllOpportunities();
  const baseId = slugify(input.id || input.title) || `role-${Date.now()}`;
  let id = baseId;
  let suffix = 2;
  while (all.some((item) => item.id === id)) {
    id = `${baseId}-${suffix}`;
    suffix += 1;
  }

  const nextNumber = String(all.length + 1).padStart(2, "0");
  const now = new Date().toISOString();

  const record = {
    id,
    number: input.number ? String(input.number).trim() : nextNumber,
    title: String(input.title || "").trim(),
    description: String(input.description || "").trim(),
    responsibilities: String(input.responsibilities || "").trim(),
    skills: String(input.skills || "").trim(),
    focus:
      String(input.focus || "").trim() ||
      String(input.skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4)
        .join(" · "),
    openings: Math.max(0, Number.parseInt(input.openings ?? 1, 10) || 0),
    deadline: String(input.deadline || "").trim(),
    published: input.published !== undefined ? Boolean(input.published) : true,
    acceptingApplications:
      input.acceptingApplications !== undefined
        ? Boolean(input.acceptingApplications)
        : true,
    filled: Boolean(input.filled),
    createdAt: now,
    updatedAt: now,
  };

  if (isSupabaseConfigured()) {
    const [row] = await sbInsert("opportunities", {
      id: record.id,
      number: record.number,
      title: record.title,
      description: record.description,
      responsibilities: record.responsibilities,
      skills: record.skills,
      focus: record.focus,
      openings: record.openings,
      deadline: record.deadline,
      published: record.published,
      accepting_applications: record.acceptingApplications,
      filled: record.filled,
      created_at: record.createdAt,
      updated_at: record.updatedAt,
    });
    const created = mapOppRowToRecord(row);
    await logActivity({
      type: "opportunity_created",
      title: "Opportunity created",
      detail: `Added ${created.title}`,
      actor,
      entityId: created.id,
    });
    return created;
  }

  return withLock("opportunities", async () => {
    const latest = await getAllOpportunities();
    const next = [...latest, record];
    await atomicWriteJson(getCollectionPath("opportunities"), next);

    await logActivity({
      type: "opportunity_created",
      title: "Opportunity created",
      detail: `Added ${record.title}`,
      actor,
      entityId: record.id,
    });

    return record;
  });
}

export async function updateOpportunityById(id, updates, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const current = await findOpportunityById(id);
    if (!current) return null;
    const patch = {
      ...(updates.number !== undefined ? { number: String(updates.number).trim() } : {}),
      ...(updates.title !== undefined ? { title: String(updates.title).trim() } : {}),
      ...(updates.description !== undefined
        ? { description: String(updates.description).trim() }
        : {}),
      ...(updates.responsibilities !== undefined
        ? { responsibilities: String(updates.responsibilities).trim() }
        : {}),
      ...(updates.skills !== undefined ? { skills: String(updates.skills).trim() } : {}),
      ...(updates.focus !== undefined ? { focus: String(updates.focus).trim() } : {}),
      ...(updates.openings !== undefined
        ? { openings: Math.max(0, Number.parseInt(updates.openings, 10) || 0) }
        : {}),
      ...(updates.deadline !== undefined ? { deadline: String(updates.deadline).trim() } : {}),
      ...(typeof updates.published === "boolean" ? { published: updates.published } : {}),
      ...(typeof updates.acceptingApplications === "boolean"
        ? { accepting_applications: updates.acceptingApplications }
        : {}),
      ...(typeof updates.filled === "boolean" ? { filled: updates.filled } : {}),
      updated_at: new Date().toISOString(),
    };
    const [row] = await sbUpdate("opportunities", `id=eq.${encodeURIComponent(id)}`, patch);
    const updated = mapOppRowToRecord(row);
    await logActivity({
      type: "opportunity_updated",
      title: "Opportunity updated",
      detail: `Updated ${updated.title}`,
      actor,
      entityId: updated.id,
    });
    return updated;
  }

  return withLock("opportunities", async () => {
    const all = await getAllOpportunities();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = all[index];
    const nextSkills =
      updates.skills !== undefined ? String(updates.skills).trim() : current.skills;

    const updated = {
      ...current,
      ...(updates.number !== undefined ? { number: String(updates.number).trim() } : {}),
      ...(updates.title !== undefined ? { title: String(updates.title).trim() } : {}),
      ...(updates.description !== undefined
        ? { description: String(updates.description).trim() }
        : {}),
      ...(updates.responsibilities !== undefined
        ? { responsibilities: String(updates.responsibilities).trim() }
        : {}),
      skills: nextSkills,
      ...(updates.focus !== undefined ? { focus: String(updates.focus).trim() } : {}),
      ...(updates.openings !== undefined
        ? { openings: Math.max(0, Number.parseInt(updates.openings, 10) || 0) }
        : {}),
      ...(updates.deadline !== undefined
        ? { deadline: String(updates.deadline).trim() }
        : {}),
      ...(typeof updates.published === "boolean"
        ? { published: updates.published }
        : {}),
      ...(typeof updates.acceptingApplications === "boolean"
        ? { acceptingApplications: updates.acceptingApplications }
        : {}),
      ...(typeof updates.filled === "boolean" ? { filled: updates.filled } : {}),
      updatedAt: new Date().toISOString(),
    };

    all[index] = updated;
    await atomicWriteJson(getCollectionPath("opportunities"), all);

    await logActivity({
      type: "opportunity_updated",
      title: "Opportunity updated",
      detail: `Updated ${updated.title}`,
      actor,
      entityId: updated.id,
    });

    return updated;
  });
}

export async function deleteOpportunityById(id, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const rows = await sbDelete("opportunities", `id=eq.${encodeURIComponent(id)}`);
    if (!rows || rows.length === 0) return null;
    const removed = mapOppRowToRecord(rows[0]);
    await logActivity({
      type: "opportunity_deleted",
      title: "Opportunity removed",
      detail: `Deleted ${removed.title}`,
      actor,
      entityId: removed.id,
    });
    return removed;
  }

  return withLock("opportunities", async () => {
    const all = await getAllOpportunities();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const [removed] = all.splice(index, 1);
    await atomicWriteJson(getCollectionPath("opportunities"), all);

    await logActivity({
      type: "opportunity_deleted",
      title: "Opportunity removed",
      detail: `Deleted ${removed.title}`,
      actor,
      entityId: removed.id,
    });

    return removed;
  });
}

/* ==================== PROJECT ENQUIRIES ==================== */

export async function getAllEnquiries() {
  assertSupabaseConfiguredForProduction();
  if (isSupabaseConfigured()) {
    const rows = await sbSelect("enquiries", "select=*&order=submitted_at.desc");
    return (Array.isArray(rows) ? rows : []).map(mapEnquiryRowToRecord);
  }
  await ensureDirs();
  const items = await readJsonFile(getCollectionPath("enquiries"), []);
  return Array.isArray(items) ? items : [];
}

export async function createEnquiry(payload) {
  assertSupabaseConfiguredForProduction();
  const now = new Date().toISOString();
  const record = {
    id: "ENQ-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    name: payload.name,
    email: payload.email,
    phone: payload.phone || "",
    company: payload.company || "",
    service: payload.service || "",
    budget: payload.budget || "",
    message: payload.message,
    status: "new",
    notes: "",
    submittedAt: now,
    updatedAt: now,
  };

  if (isSupabaseConfigured()) {
    const [row] = await sbInsert("enquiries", {
      id: record.id,
      name: record.name,
      email: record.email,
      phone: record.phone,
      company: record.company,
      service: record.service,
      budget: record.budget,
      message: record.message,
      status: record.status,
      notes: record.notes,
      submitted_at: record.submittedAt,
      updated_at: record.updatedAt,
    });
    const saved = mapEnquiryRowToRecord(row);
    await logActivity({
      type: "enquiry_received",
      title: "New project enquiry",
      detail: `${saved.name}${saved.service ? ` · ${saved.service}` : ""}`,
      actor: "Public Form",
      entityId: saved.id,
    });
    return saved;
  }

  return withLock("enquiries", async () => {
    const all = await getAllEnquiries();
    all.unshift(record);
    await atomicWriteJson(getCollectionPath("enquiries"), all);

    await logActivity({
      type: "enquiry_received",
      title: "New project enquiry",
      detail: `${record.name}${record.service ? ` · ${record.service}` : ""}`,
      actor: "Public Form",
      entityId: record.id,
    });

    return record;
  });
}

export async function updateEnquiryById(id, updates, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const existingRows = await sbSelect(
      "enquiries",
      `select=*&id=eq.${encodeURIComponent(id)}&limit=1`
    );
    if (!existingRows || existingRows.length === 0) return null;
    const current = mapEnquiryRowToRecord(existingRows[0]);
    const patch = {
      ...(updates.status && ENQUIRY_STATUSES.includes(updates.status)
        ? { status: updates.status }
        : {}),
      ...(typeof updates.notes === "string"
        ? { notes: updates.notes.trim().slice(0, 3000) }
        : {}),
      updated_at: new Date().toISOString(),
    };
    const [row] = await sbUpdate("enquiries", `id=eq.${encodeURIComponent(id)}`, patch);
    const updated = mapEnquiryRowToRecord(row);
    if (updates.status && updates.status !== current.status) {
      await logActivity({
        type: "enquiry_status",
        title: "Enquiry status updated",
        detail: `${updated.name} marked ${updated.status.toUpperCase()}`,
        actor,
        entityId: updated.id,
      });
    }
    return updated;
  }

  return withLock("enquiries", async () => {
    const all = await getAllEnquiries();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = all[index];
    const updated = {
      ...current,
      ...(updates.status && ENQUIRY_STATUSES.includes(updates.status)
        ? { status: updates.status }
        : {}),
      ...(typeof updates.notes === "string"
        ? { notes: updates.notes.trim().slice(0, 3000) }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    all[index] = updated;
    await atomicWriteJson(getCollectionPath("enquiries"), all);

    if (updates.status && updates.status !== current.status) {
      await logActivity({
        type: "enquiry_status",
        title: "Enquiry status updated",
        detail: `${updated.name} marked ${updated.status.toUpperCase()}`,
        actor,
        entityId: updated.id,
      });
    }

    return updated;
  });
}

export async function deleteEnquiryById(id, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const rows = await sbDelete("enquiries", `id=eq.${encodeURIComponent(id)}`);
    if (!rows || rows.length === 0) return null;
    const removed = mapEnquiryRowToRecord(rows[0]);
    await logActivity({
      type: "enquiry_deleted",
      title: "Enquiry deleted",
      detail: `Removed enquiry from ${removed.name}`,
      actor,
      entityId: removed.id,
    });
    return removed;
  }

  return withLock("enquiries", async () => {
    const all = await getAllEnquiries();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const [removed] = all.splice(index, 1);
    await atomicWriteJson(getCollectionPath("enquiries"), all);

    await logActivity({
      type: "enquiry_deleted",
      title: "Enquiry deleted",
      detail: `Removed enquiry from ${removed.name}`,
      actor,
      entityId: removed.id,
    });

    return removed;
  });
}

/* ==================== SITE CONTENT & APPEARANCE ==================== */

export async function getSiteSettings() {
  assertSupabaseConfiguredForProduction();
  let stored = null;
  if (isSupabaseConfigured()) {
    const rows = await sbSelect("site_settings", "select=settings&id=eq.default&limit=1");
    stored = rows?.[0]?.settings || null;
  } else {
    await ensureDirs();
    stored = await readJsonFile(getCollectionPath("site_settings"), null);
  }
  if (!stored || typeof stored !== "object") {
    return DEFAULT_SITE_SETTINGS;
  }
  const merged = deepMerge(DEFAULT_SITE_SETTINGS, stored);
  // Preserve explicit services array when edited in admin
  if (Array.isArray(stored.services)) {
    merged.services = stored.services;
  }
  if (Array.isArray(stored.footer?.pillars)) {
    merged.footer.pillars = stored.footer.pillars;
  }
  return merged;
}

export async function updateSiteSettings(patch, actor = "Admin") {
  const applyPatch = async () => {
    const current = await getSiteSettings();
    const updated = deepMerge(current, patch);

    if (Array.isArray(patch?.services)) {
      updated.services = patch.services.map((svc, idx) => ({
        id: slugify(svc.id || svc.title) || `service-${idx + 1}`,
        number: String(idx + 1).padStart(2, "0"),
        icon: String(svc.icon || "code"),
        title: String(svc.title || "").trim(),
        text: String(svc.text || "").trim(),
        enabled: svc.enabled !== false,
      }));
    }

    if (Array.isArray(patch?.footer?.pillars)) {
      updated.footer.pillars = patch.footer.pillars
        .map((item) => String(item || "").trim())
        .filter(Boolean);
    }

    if (isSupabaseConfigured()) {
      await sbUpsert(
        "site_settings",
        { id: "default", settings: updated, updated_at: new Date().toISOString() },
        "id"
      );
    } else {
      await atomicWriteJson(getCollectionPath("site_settings"), updated);
    }

    const changedKeys = Object.keys(patch || {}).join(", ");
    await logActivity({
      type: "settings_updated",
      title: "Website settings updated",
      detail: changedKeys ? `Updated: ${changedKeys}` : "Updated site configuration",
      actor,
    });

    return updated;
  };

  if (isSupabaseConfigured()) return applyPatch();
  return withLock("site_settings", applyPatch);
}

/* ==================== CLIENT REVIEWS & TESTIMONIALS ==================== */

export const REVIEW_STATUSES = ["pending", "approved", "rejected"];

export function isAllowedReviewStatus(status) {
  return REVIEW_STATUSES.includes(String(status || "").trim().toLowerCase());
}

/**
 * Validates and normalises a client website URL.
 * Accepts bare domains (e.g. "glazebakehouse.com") or full http/https URLs.
 * Rejects unsafe schemes (javascript:, data:, vbscript:, file:, etc.) and invalid hosts.
 */
export function normalizeWebsiteUrl(rawValue) {
  const input = String(rawValue || "").trim();
  if (!input || input.length > 260) return null;

  // Reject any explicit non-http(s) scheme immediately
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(input) && !/^https?:\/\//i.test(input)) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!hostname || !hostname.includes(".") || /\s/.test(hostname)) {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return {
      url: parsed.href,
      domain: hostname,
    };
  } catch {
    return null;
  }
}

function mapReviewRowToRecord(row) {
  if (!row) return null;
  const parsedUrl = normalizeWebsiteUrl(row.website_url || row.websiteUrl);
  return {
    id: row.id,
    clientName: String(row.client_name ?? row.clientName ?? "").trim(),
    businessName: String(row.business_name ?? row.businessName ?? "").trim(),
    websiteUrl: parsedUrl ? parsedUrl.url : String(row.website_url ?? row.websiteUrl ?? "").trim(),
    websiteDomain: parsedUrl ? parsedUrl.domain : "",
    rating: Math.min(5, Math.max(1, Math.round(Number(row.rating || 5)))),
    reviewText: String(row.review_text ?? row.reviewText ?? "").trim(),
    status: isAllowedReviewStatus(row.status) ? String(row.status).toLowerCase() : "pending",
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    updatedAt: row.updated_at || row.updatedAt || row.created_at || new Date().toISOString(),
    approvedAt: row.approved_at || row.approvedAt || null,
  };
}

export function toPublicReviewRecord(record) {
  const safe = mapReviewRowToRecord(record);
  if (!safe || safe.status !== "approved") return null;
  return {
    id: safe.id,
    clientName: safe.clientName,
    businessName: safe.businessName,
    websiteUrl: safe.websiteUrl,
    websiteDomain: safe.websiteDomain,
    rating: safe.rating,
    reviewText: safe.reviewText,
    approvedAt: safe.approvedAt,
  };
}

export async function getApprovedReviews() {
  assertSupabaseConfiguredForProduction();
  if (isSupabaseConfigured()) {
    try {
      const rows = await sbSelect(
        "reviews",
        "select=id,client_name,business_name,website_url,rating,review_text,status,approved_at,created_at,updated_at&status=eq.approved&order=approved_at.desc"
      );
      return (Array.isArray(rows) ? rows : [])
        .map(toPublicReviewRecord)
        .filter(Boolean);
    } catch (error) {
      // Gracefully return empty list if migration 003 hasn't been applied yet
      if (String(error?.message || "").includes("PGRST205") || error?.code === "PGRST205") {
        console.warn("[reviews] Table public.reviews not found yet. Apply supabase/migrations/003_client_reviews.sql.");
        return [];
      }
      throw error;
    }
  }
  await ensureDirs();
  const items = await readJsonFile(getCollectionPath("reviews"), []);
  return (Array.isArray(items) ? items : [])
    .filter((item) => String(item?.status).toLowerCase() === "approved")
    .sort((a, b) => new Date(b.approvedAt || b.createdAt || 0) - new Date(a.approvedAt || a.createdAt || 0))
    .map(toPublicReviewRecord)
    .filter(Boolean);
}

export async function getAllReviews() {
  assertSupabaseConfiguredForProduction();
  if (isSupabaseConfigured()) {
    const rows = await sbSelect("reviews", "select=*&order=created_at.desc");
    return (Array.isArray(rows) ? rows : []).map(mapReviewRowToRecord);
  }
  await ensureDirs();
  const items = await readJsonFile(getCollectionPath("reviews"), []);
  return (Array.isArray(items) ? items : [])
    .map(mapReviewRowToRecord)
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function createReview(payload) {
  assertSupabaseConfiguredForProduction();
  const now = new Date().toISOString();
  const id = "REV-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const record = {
    id,
    clientName: String(payload.clientName || "").trim(),
    businessName: String(payload.businessName || "").trim(),
    websiteUrl: payload.websiteUrl,
    websiteDomain: payload.websiteDomain || "",
    rating: Math.min(5, Math.max(1, Math.round(Number(payload.rating)))),
    reviewText: String(payload.reviewText || "").trim(),
    status: "pending", // Always defaults to pending — never auto-published
    createdAt: now,
    updatedAt: now,
    approvedAt: null,
  };

  if (isSupabaseConfigured()) {
    const [row] = await sbInsert("reviews", {
      id: record.id,
      client_name: record.clientName,
      business_name: record.businessName,
      website_url: record.websiteUrl,
      rating: record.rating,
      review_text: record.reviewText,
      status: "pending",
      created_at: now,
      updated_at: now,
      approved_at: null,
    });
    const saved = mapReviewRowToRecord(row);
    await logActivity({
      type: "review_submitted",
      title: "New client review submitted",
      detail: `${saved.clientName}${saved.businessName ? ` (${saved.businessName})` : ""} rated ${saved.rating}/5 — awaiting approval`,
      actor: "Client Link",
      entityId: saved.id,
    });
    return saved;
  }

  return withLock("reviews", async () => {
    await ensureDirs();
    const all = await getAllReviews();
    all.unshift(record);
    await atomicWriteJson(getCollectionPath("reviews"), all);
    await logActivity({
      type: "review_submitted",
      title: "New client review submitted",
      detail: `${record.clientName}${record.businessName ? ` (${record.businessName})` : ""} rated ${record.rating}/5 — awaiting approval`,
      actor: "Client Link",
      entityId: record.id,
    });
    return record;
  });
}

export async function updateReviewStatusById(id, nextStatus, actor = "Admin") {
  const status = String(nextStatus || "").trim().toLowerCase();
  if (!isAllowedReviewStatus(status)) {
    throw new Error("Invalid review status.");
  }
  const now = new Date().toISOString();
  const approvedAt = status === "approved" ? now : null;

  if (isSupabaseConfigured()) {
    const [row] = await sbUpdate("reviews", `id=eq.${encodeURIComponent(id)}`, {
      status,
      updated_at: now,
      approved_at: approvedAt,
    });
    if (!row) return null;
    const updated = mapReviewRowToRecord(row);
    await logActivity({
      type: "review_status",
      title: "Client review status updated",
      detail: `${updated.clientName} review marked ${status.toUpperCase()}`,
      actor,
      entityId: updated.id,
    });
    return updated;
  }

  return withLock("reviews", async () => {
    const all = await getAllReviews();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = {
      ...all[index],
      status,
      updatedAt: now,
      approvedAt,
    };
    all[index] = updated;
    await atomicWriteJson(getCollectionPath("reviews"), all);
    await logActivity({
      type: "review_status",
      title: "Client review status updated",
      detail: `${updated.clientName} review marked ${status.toUpperCase()}`,
      actor,
      entityId: updated.id,
    });
    return updated;
  });
}

export async function deleteReviewById(id, actor = "Admin") {
  if (isSupabaseConfigured()) {
    const rows = await sbDelete("reviews", `id=eq.${encodeURIComponent(id)}`);
    if (!rows || rows.length === 0) return null;
    const removed = mapReviewRowToRecord(rows[0]);
    await logActivity({
      type: "review_deleted",
      title: "Client review deleted",
      detail: `Removed review from ${removed.clientName}`,
      actor,
      entityId: removed.id,
    });
    return removed;
  }

  return withLock("reviews", async () => {
    const all = await getAllReviews();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const [removed] = all.splice(index, 1);
    await atomicWriteJson(getCollectionPath("reviews"), all);
    await logActivity({
      type: "review_deleted",
      title: "Client review deleted",
      detail: `Removed review from ${removed.clientName}`,
      actor,
      entityId: removed.id,
    });
    return removed;
  });
}
