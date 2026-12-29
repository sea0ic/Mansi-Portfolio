// Build + check for SEA. No dependencies: needs Node 22.13+.
//   node sea/build.mjs
// 1. Compiles sea/profile.ts -> sea/profile.js (TypeScript types stripped).
// 2. Checks profile.ts for private data.
// 3. Checks SEA's replies: intents, voice rules, privacy, and that every link
//    points at a page or section that exists in this portfolio.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { stripTypeScriptTypes } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, "..");
const failures = [];
const fail = (msg) => failures.push(msg);

// 1. Compile
const tsSource = readFileSync(join(here, "profile.ts"), "utf8");
let js;
try {
  js = stripTypeScriptTypes(tsSource, { mode: "strip" });
} catch (err) {
  console.error("✗ profile.ts failed to compile:\n" + err.message);
  process.exit(1);
}
writeFileSync(
  join(here, "profile.js"),
  "// GENERATED from profile.ts by sea/build.mjs. Do not edit; edit profile.ts.\n" + js
);
console.log("✓ compiled profile.ts -> profile.js");

// 2. Privacy scan of the source of truth
if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(tsSource)) fail("profile.ts contains an email address");
if (/\+?\d[\d\s().-]{8,}\d/.test(tsSource)) fail("profile.ts contains something that looks like a phone number");
if (/technical[- ]writ/i.test(tsSource.replace(/^\s*(\/\*|\*).*$/gm, "")))
  fail("profile.ts mentions technical writing (Mansi has not worked as a technical writer)");

// 3. Reply checks
const { profile } = await import("./profile.js?" + Date.now());
const { getReply } = await import("./sea-replies.js");

const indexHtml = readFileSync(join(site, "index.html"), "utf8");
const linkExists = (href) => {
  if (/^https:\/\/www\.youtube\.com\/@seaci$/.test(href)) return true;
  if (href.startsWith("#")) return indexHtml.includes(`id="${href.slice(1)}"`);
  return existsSync(join(site, href));
};

const expected = {
  "What does Mansi do?": "about",
  "Show her projects": "projects",
  "What are her skills?": "skills",
  "How can I collaborate?": "collaborate",
  "How do I book a consultation?": "consultation",
  "Are you Mansi?": "identity",
  "who are you": "identity",
  "my email is someone@example.com": "personal-data",
  "call me on +62 812 3456 7890": "personal-data",
  "How much does a consultation cost?": "pricing-availability",
  "What did she do in 2023-2024?": "unknown",
  "What are your rates?": "pricing-availability",
  "Is she available next month?": "pricing-availability",
  "What's her email?": "contact",
  "I'm a recruiter hiring for an AI role": "recruiter",
  "Brand partnership?": "collaborate",
  "Tell me about the scholarship": "highlights",
  "Does she have a YouTube channel?": "youtube",
  "hello": "greeting",
  "thanks!": "thanks",
  "What is the capital of France?": "unknown",
  "": "empty",
};

for (const q of profile.suggestedQuestions) {
  if (!(q in expected)) fail(`suggested question has no expected intent: ${q}`);
}

const banned = [/technical[- ]writ/i, /\bi am mansi\b/i, /\bi'm mansi\b/i, /\bbestie\b/i, /@[a-z0-9-]+\.[a-z]/i];
const emoji = /\p{Extended_Pictographic}/u;

for (const [q, intent] of Object.entries(expected)) {
  const r = getReply(q);
  if (r.intent !== intent) fail(`"${q}" -> ${r.intent}, expected ${intent}`);
  const text = [...r.paragraphs, ...(r.list ?? [])].join(" ");
  for (const re of banned) if (re.test(text)) fail(`"${q}" reply matches banned pattern ${re}`);
  if (emoji.test(text)) fail(`"${q}" reply uses emoji`);
  const touches = (text.match(/<3|;\)|\^\^/g) ?? []).length;
  if (touches > 1) fail(`"${q}" reply uses ${touches} text touches (keep it sparing)`);
  if (/(fill in|enter|send me|tell me) your (name|email|phone|number|details)/i.test(text))
    fail(`"${q}" reply asks for personal details`);
  for (const link of r.links ?? []) {
    if (!linkExists(link.href)) fail(`"${q}" links to missing target ${link.href}`);
  }
}

const sea = readFileSync(join(here, "sea-replies.js"), "utf8") + readFileSync(join(here, "sea.js"), "utf8");
if (/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|WebSocket)\b/.test(sea))
  fail("SEA code uses network or storage APIs");

if (failures.length) {
  console.error(`✗ ${failures.length} check(s) failed:\n  - ` + failures.join("\n  - "));
  process.exit(1);
}
console.log(`✓ ${Object.keys(expected).length} reply checks passed (intents, voice, privacy, links)`);
