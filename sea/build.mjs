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
const { getReply, latestProjectReply } = await import("./sea-replies.js");
const { parseLatestTechProject, TECH_PROJECTS_PAGE } = await import("./sea-projects.js");

const indexHtml = readFileSync(join(site, "index.html"), "utf8");
const linkExists = (href) => {
  if (/^https:\/\/www\.youtube\.com\/@seaci(\/videos)?$/.test(href)) return true;
  if (/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(href)) return true;
  if (/^https?:/.test(href)) return false;
  const [path = "", hash] = href.split("#");
  const file = path.replace(/^\//, "") || "index.html";
  const pageOk = path === "" || existsSync(join(site, file)) || existsSync(join(site, file + ".html"));
  if (!pageOk) return false;
  if (hash) return indexHtml.includes(`id="${hash}"`);
  return true;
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
  "has she done some voluteering work": "community-projects",
  "has she done some volunteering work": "community-projects",
  "volunteering": "community-projects",
  "social": "community-projects",
  "What is her latest video on YouTube?": "latest-video",
  "What's her newest upload?": "latest-video",
  "How many people did Sonderia reach?": "sonderia-impact",
  "How many countries were in Sonderia?": "sonderia-impact",
  "Can you help me find a scholarship?": "scholarship-advice",
  "How do I apply for scholarships?": "scholarship-advice",
  "What is ARAH?": "arah",
  "Does her AI work consider ethics?": "ai-ethics",
  "Is her tech project about scams?": "ai-ethics",
  "Can she speak at our workshop?": "speaking-invite",
  "Would she be available to host a webinar?": "speaking-invite",
  "What is DineFlow?": "projects",
  "What is the Uniqlo case study about?": "projects",
  "What is Sundaria?": "community-projects",
  "What is BuyerShield?": "projects",
  "brnads": "brands",
  "educaton": "education",
  "yotube channel": "youtube",
  "Brand partnership?": "collaborate",
  "Tell me about the scholarship": "highlights",
  "Does she have a YouTube channel?": "youtube",
  "hello": "greeting",
  "thanks!": "thanks",
  "What is the capital of France?": "unknown",
  "What is the latest project she worked on?": "latest-project",
  "What's her newest project?": "latest-project",
  "What is Mansi working on?": "latest-project",
  "Show me her recent work": "latest-project",
  "Which brands has she worked with?": "brands",
  "What social projects has she worked on?": "community-projects",
  "What projects, like social projects, has she worked on?": "community-projects",
  "What community projects does she do?": "community-projects",
  "What is Sonderia?": "community-projects",
  "Has she been a speaker?": "community-projects",
  "Where can I see her milestones?": "milestones",
  "What is her education?": "education",
  "How many subscribers does she have?": "audience",
  "Where are her viewers from?": "audience",
  "What are her top videos?": "top-videos",
  "What topics does she make videos about?": "content-topics",
  "How much do brands pay for a sponsored video?": "brand-pricing",
  "What's the rate for a brand collaboration?": "brand-pricing",
  "Does Mansi have a boyfriend?": "personal-relationship",
  "How much does she earn in a month?": "personal-money",
  "How old is she?": "personal-age",
  "Where does she live?": "personal-private",
  "Who has Mansi worked with?": "brands",
  "Has she collaborated with any companies?": "brands",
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

// Latest project: read the real Tech Projects page the same way the browser does
const techHtml = readFileSync(join(site, TECH_PROJECTS_PAGE), "utf8");
const latest = parseLatestTechProject(techHtml, "https://example.test/" + TECH_PROJECTS_PAGE);
if (!latest) {
  fail(`no tech project found in ${TECH_PROJECTS_PAGE}`);
} else {
  const rel = new URL(latest.href).pathname.slice(1);
  if (!existsSync(join(site, rel))) fail(`latest tech project links to missing page ${rel}`);
  const text = latestProjectReply(latest).paragraphs.join(" ");
  for (const re of banned) if (re.test(text)) fail(`latest-project reply matches banned pattern ${re}`);
  console.log(`✓ latest tech project: "${latest.title}" -> ${rel}`);
}
// newest first: a commented-out item and a placeholder linking elsewhere come before the real latest
const fixture = `<!-- <div class="grid-item" data-project="techProjects/hidden.html"><h3>Hidden</h3></div> -->
  <div class="grid-item" data-project="socialProjects/x.html"><h3>Placeholder</h3></div>
  <div class="grid-item" data-project="techProjects/b.html"><h3>B &amp; C</h3><p> second one.</p></div>
  <div class="grid-item" data-project="techProjects/a.html"><h3>A</h3><p>first.</p></div>`;
const f = parseLatestTechProject(fixture, "https://example.test/techPro.html");
if (f?.title !== "B & C" || !f.href.endsWith("/techProjects/b.html"))
  fail(`latest-project parser picked ${JSON.stringify(f)}; expected "B & C"`);
const fr = latestProjectReply(f).paragraphs.join(" ");
if (!fr.includes("“B & C”") || !fr.includes("Second one.")) fail(`latest-project reply text is off: ${fr}`);

// Network and storage: SEA may only read techPro.html, and stores nothing
const read = (name) => readFileSync(join(here, name), "utf8");
const noNetwork = read("sea-replies.js") + read("sea.js");
if (/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/.test(noNetwork))
  fail("sea.js / sea-replies.js use network APIs (only sea-projects.js may, to read techPro.html)");
const projectsJs = read("sea-projects.js");
if ((projectsJs.match(/\bfetch\(/g) ?? []).length !== 1 || !/fetch\(TECH_PROJECTS_PAGE,/.test(projectsJs))
  fail("sea-projects.js must only fetch TECH_PROJECTS_PAGE");
if (/\b(XMLHttpRequest|sendBeacon|WebSocket|method\s*:|body\s*:)/.test(projectsJs))
  fail("sea-projects.js must only read, never send");
if (/\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/.test(noNetwork + projectsJs))
  fail("SEA code uses browser storage");

if (failures.length) {
  console.error(`✗ ${failures.length} check(s) failed:\n  - ` + failures.join("\n  - "));
  process.exit(1);
}
console.log(`✓ ${Object.keys(expected).length} reply checks passed (intents, voice, privacy, links)`);
