/**
 * Centralised inappropriate-language validation utility for FEBIVERSE.
 * Safe for BOTH client components and server API routes (zero Node-only imports).
 */

export const INAPPROPRIATE_LANGUAGE_MESSAGE =
  "Please review your response and remove inappropriate language before submitting.";

/**
 * Maintainable, categorised dictionary of blocked terms and phrases.
 * Keep entries lowercase using standard alphabetic letters (a-z) and spaces.
 * Matching is word-boundary-aware after normalisation.
 */
export const FILTER_DICTIONARY = {
  profanity: [
    "fuck",
    "fucker",
    "fucking",
    "fucked",
    "motherfucker",
    "motherfucking",
    "shit",
    "shitty",
    "bullshit",
    "dipshit",
    "bitch",
    "bitches",
    "bitching",
    "bastard",
    "asshole",
    "arsehole",
    "dumbass",
    "jackass",
    "douchebag",
    "douche",
    "crap",
    "prick",
    "wanker",
    "twat",
    "cunt",
    "dickhead",
    "pissed off",
    "son of a bitch",
  ],
  explicitSexual: [
    "porn",
    "porno",
    "pornography",
    "blowjob",
    "handjob",
    "rimjob",
    "boobs",
    "tits",
    "titties",
    "nudes",
    "nude pics",
    "send nudes",
    "pussy",
    "penis",
    "vagina",
    "dildo",
    "masturbate",
    "masturbation",
    "orgasm",
    "slut",
    "whore",
    "hooker",
    "escort service",
    "fuck me",
    "suck my",
    "horny",
    "cumshot",
    "jizz",
    "hentai",
  ],
  abusive: [
    "idiot",
    "moron",
    "retard",
    "retarded",
    "scumbag",
    "loser",
    "trash human",
    "piece of shit",
    "piece of garbage",
    "pathetic loser",
    "shut the fuck up",
    "stfu",
    "gtfo",
    "f u",
    "wtf",
    "you suck",
    "go to hell",
    "worthless piece",
    "stupid bitch",
    "stupid idiot",
    "braindead",
    "creeper",
    "pervert",
    "nigger",
    "nigga",
    "faggot",
    "fag",
    "chink",
    "kike",
    "spic",
    "tranny",
  ],
  harassmentAndThreats: [
    "kill yourself",
    "kys",
    "i will kill you",
    "gonna kill you",
    "going to kill you",
    "i will murder you",
    "i will hurt you",
    "i will destroy you",
    "bomb you",
    "shoot you",
    "stab you",
    "rape you",
    "beat you up",
    "hunt you down",
    "dox you",
    "hope you die",
    "go die",
    "die in a fire",
    "burn in hell",
  ],
};

// Benign words/names that may resemble filtered substrings in casual matching
// or contain legitimate technical/academic terminology.
const SAFE_ALLOWLIST = new Set([
  "scunthorpe",
  "dickinson",
  "dickens",
  "cummings",
  "cockpit",
  "peacock",
  "cocktail",
  "shiitake",
  "classic",
  "classics",
  "assess",
  "assessment",
  "assume",
  "assumed",
  "assuming",
  "assistant",
  "assist",
  "password",
  "analyst",
  "analytics",
  "analysis",
  "analyze",
  "analyse",
  "compass",
  "bypass",
  "class",
  "classes",
  "classroom",
  "pass",
  "passed",
  "passing",
  "mass",
  "massive",
  "bass",
  "grass",
  "glass",
  "brass",
  "skill",
  "skills",
  "title",
  "document",
  "scrap",
  "scraping",
  "hello",
  "shell",
  "bash",
  "powershell",
  "github",
  "bitbucket",
  "assignment",
  "assignments",
  "associate",
  "associated",
  "assembly",
  "assert",
  "assertion",
  "asset",
  "assets",
  "database",
  "analytics",
  "design",
  "designer",
]);

const LEET_MAP = {
  "@": "a",
  "4": "a",
  "8": "b",
  "3": "e",
  "!": "i",
  "1": "i",
  "|": "i",
  "0": "o",
  "5": "s",
  "$": "s",
  "7": "t",
  "+": "t",
};

const ALL_BLOCKED_TERMS = Object.values(FILTER_DICTIONARY)
  .flat()
  .map((term) => term.toLowerCase().trim())
  .filter(Boolean);

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Pre-compile word-boundary-aware patterns once for fast validation
const COMPILED_PATTERNS = ALL_BLOCKED_TERMS.map((term) => ({
  term,
  isPhrase: term.includes(" "),
  regex: new RegExp(`(?<![a-z])${escapeRegExp(term)}(?![a-z])`, "i"),
}));

/**
 * Normalise user input while keeping word boundaries intact.
 */
export function normalizeForFilter(input) {
  if (!input || typeof input !== "string") return "";

  let text = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, ""); // strip combining diacritics

  // Map common leetspeak/symbol substitutions
  text = text.replace(/[@483!1|05$7+]/g, (ch) => LEET_MAP[ch] || ch);

  // Replace non-letter separators between letters with spaces or collapse dotted obfuscation
  text = text.replace(/[^a-z\s]/g, " ");
  text = text.replace(/\s+/g, " ").trim();

  // Remove benign allowlisted words before obfuscation collapsing
  const filteredWords = text
    .split(" ")
    .filter((word) => word && !SAFE_ALLOWLIST.has(word));

  return filteredWords.join(" ");
}

/**
 * Build a collapsed variant that catches repeated letters ("fuuuuck")
 * and spaced-out single-letter obfuscation ("f u c k", "s h i t").
 */
function buildCollapsedVariants(normalizedText) {
  if (!normalizedText) return [];
  const collapsedRepeats = normalizedText.replace(/([a-z])\1{2,}/g, "$1$1");
  const singleRepeats = normalizedText.replace(/([a-z])\1+/g, "$1");

  // Collapse runs of 3+ single letters separated by spaces (e.g. "f u c k" -> "fuck")
  const joinedSpaced = normalizedText.replace(
    /(?:^|\s)([a-z](?:\s+[a-z]){2,})(?=\s|$)/g,
    (_, group) => ` ${group.replace(/\s+/g, "")} `
  ).trim();

  return [
    normalizedText,
    collapsedRepeats,
    singleRepeats,
    joinedSpaced,
    joinedSpaced.replace(/([a-z])\1{2,}/g, "$1$1"),
  ];
}

/**
 * Returns true if the supplied text contains inappropriate language.
 */
export function containsInappropriateLanguage(value) {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length < 2) return false;

  const normalized = normalizeForFilter(trimmed);
  if (!normalized) return false;

  const variants = buildCollapsedVariants(normalized);

  for (const variant of variants) {
    for (const { regex } of COMPILED_PATTERNS) {
      if (regex.test(variant)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Validate an object of `{ fieldName: stringValue }` and return a map
 * of `{ fieldName: INAPPROPRIATE_LANGUAGE_MESSAGE }` for any flagged fields.
 */
export function findInappropriateFields(fields = {}) {
  const errors = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === "string" && containsInappropriateLanguage(value)) {
      errors[key] = INAPPROPRIATE_LANGUAGE_MESSAGE;
    }
  }
  return errors;
}
