// SEA reply engine: local, rule-based replies built only from profile.js
// (the compiled form of profile.ts). Nothing typed here leaves the browser:
// no network requests, no storage, no form submission.

import { profile } from "./profile.js?v=19";

const L = profile.links;
const F = profile.faqs;
const S = profile.sampleReplies;

/** @typedef {{ label: string, href: string, external?: boolean }} SeaLink */
/** @typedef {{ intent: string, paragraphs: string[], list?: string[], links?: SeaLink[] }} SeaReply */

const youtube = {
  label: `YouTube ${profile.publicChannels.youtube.handle}`,
  href: profile.publicChannels.youtube.url,
  external: true,
};

// Ordered: the first matching rule wins. Privacy and identity guards come
// first so they can never be overridden by a topic match.
// Keywords that name one specific project. A question about one project
// gets only that project, not the whole list.
const COMMUNITY_KEYS = {
  "Sonderia": /\bsonderia\b/,
  "Lions Club Initiatives": /\blions?\b/,
  "Speaker & Panelist": /\b(speakers?|speaking|panel\w*)\b/,
  "Volunteering for education": /\bvolunteer\w*\b/,
  "Conferences & Forums": /\b(conferences?|forums?)\b/,
  "Cultural Immersion Programs": /\b(cultural|immersion)\b/,
};
const TECH_KEYS = {
  "BuyerShield AI for IndiaMart": /\b(buyershield|indiamart)\b/,
  "Uniqlo Indonesia: Does Premium-Only Distribution Still Make Sense?": /\buniqlo\b/,
  "DineFlow DBMS": /\bdine ?flow\b/,
};

function matchProjects(q, projects, keys) {
  return projects.filter((p) => keys[p.title]?.test(q));
}

const rules = [
  {
    intent: "personal-data",
    // Visitor typed something that looks like an email address or phone number.
    test: (q, raw) =>
      /[^\s@]+@[^\s@]+\.[^\s@]+/.test(raw) ||
      (raw.match(/\+?\d[\d\s().-]{7,}\d/g) ?? []).some((m) => m.replace(/\D/g, "").length >= 9),
    reply: () => ({
      paragraphs: [
        "Please don't share personal details with me. I don't collect, save, or send anything, so it wouldn't reach Mansi anyway.",
        "To get in touch, use the portfolio's contact section or the consultation page.",
      ],
      links: [L.contact, L.consultation],
    }),
  },
  {
    intent: "identity",
    test: (q) =>
      /\b(are|r) (you|u) (mansi|her|real|human|a (bot|robot|person|human|ai))\b/.test(q) ||
      /\b(who|what) (are|r) (you|u)\b/.test(q) ||
      /\bis this (mansi|her|a bot|real)\b/.test(q) ||
      /\b(your name|talking to mansi|am i talking)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "I'm SEA, Mansi's portfolio guide. I'm not Mansi herself.",
        "I answer from her public portfolio profile and point you to the right part of the site. To reach Mansi directly, use the contact section.",
      ],
      links: [L.contact],
    }),
  },
  {
    intent: "latest-project",
    // sea.js swaps this fallback for the live answer from techPro.html.
    test: (q) =>
      /\b(latest|newest|recent|most recent|current|currently|new|last)\b[\w\s']*\b(projects?|work|working|built|build|building)\b/.test(q) ||
      /\b(what('s| is| has)? (she|mansi) (been )?(working on|building))\b/.test(q),
    reply: () => ({
      paragraphs: [
        "I couldn't load her newest project just now, but her Tech Projects page always has the full list, with the most recent first.",
      ],
      links: [L.techProjectsPage],
    }),
  },
  {
    intent: "sonderia-impact",
    test: (q) =>
      /\bsonderia\b/.test(q) &&
      /\b(how many|reach\w*|people|participants|countries|impact|results?|outcome|partners?|workshop|who)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "Sonderia reached 134k+ people, with 18 young participants from 6 countries over a 2-day workshop. Its partners were UNESCO APCEIU and the Biji-Biji Initiative.",
      ],
      links: [{ label: "Sonderia", href: "/socialProjects/sonderia.html", external: false }],
    }),
  },
  {
    intent: "speaking-invite",
    test: (q) =>
      /\b(speak\w*|panel\w*|webinar|workshop|guest|host|keynote)\b/.test(q) &&
      /\b(invite\w*|book\w*|hire|at (our|my|the)|for (our|my|the)|can she|would she|available)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "For speaking or workshop invitations, send a short outline through the contact section. Include the event, date, format and audience.",
      ],
      links: [L.contact],
    }),
  },
  {
    intent: "brand-pricing",
    test: (q) =>
      /\b(brands?|sponsor\w*|partner\w*|collab\w*|integrations?|feature|sponsored|video)\b/.test(q) &&
      /\b(price|pricing|prices|cost|costs|rate|rates|how much|charge|charges|fee|fees|budget|pay)\b/.test(q),
    reply: () => ({
      paragraphs: [
        `Brand collaborations start from ${profile.brandPricing.startsFrom}. The final rate depends on the format, scope and timeline.`,
        "Send a short brief through the brand collaboration page and the details can be worked out from there.",
      ],
      links: [L.partnership, L.creatives],
    }),
  },
  {
    intent: "personal-relationship",
    test: (q) => /\b(boyfriend|girlfriend|dating|crush|relationship|married|husband|wife|love life|significant other|single)\b/.test(q),
    reply: () => ({
      paragraphs: ["Curious huh? ;) I can't answer that one, though. You'll have to talk to Mansi personally. Good luck!"],
    }),
  },
  {
    intent: "personal-money",
    test: (q) =>
      /\b(salary|income|net worth|how much money)\b/.test(q) ||
      /\bhow much\b.*\b(she|mansi|her)\b.*\b(earn|earns|make|makes|paid|get|gets)\b/.test(q),
    reply: () => ({
      paragraphs: ["Ooh, bold question ^^ I can't share anything about money or income. You'll have to ask Mansi personally. Good luck!"],
    }),
  },
  {
    intent: "personal-age",
    test: (q) => /\b(how old|her age|mansi's age|her birthday|when was (she|mansi) born)\b/.test(q),
    reply: () => ({
      paragraphs: ["Haha, nice try ;) I don't share personal details like that. You'll have to ask Mansi herself. Good luck!"],
    }),
  },
  {
    intent: "personal-private",
    test: (q) =>
      /\b(where does (she|mansi) live|where (is|does) (she|mansi) (live|based)|her address|her house|her family|parents|religion)\b/.test(q),
    reply: () => ({
      paragraphs: ["That's a private one, and I'm not the right guide for it. Mansi can share what she wants to herself. Good luck!"],
    }),
  },
  // Brands and viewers asking about the channel
  {
    intent: "pricing-availability",
    test: (q) =>
      /\b(price|pricing|cost|costs|fee|fees|rate|rates|charge|paid|pay|salary|budget|free|available|availability|when can|timezone|time zone|start date)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "I don't want to guess on that one, but I can point you to the right place.",
        "Pricing and availability aren't in my notes. The consultation page or the contact section is the best place to ask.",
      ],
      links: [L.consultation, L.contact],
    }),
  },
  // Personal questions: playful, friendly, and never answered.
  {
    intent: "audience",
    test: (q) =>
      /\b(subscribers?|subs|views|audience|viewers?|followers|geograph\w*|countries|country|where are (her|the) (viewers|audience|followers))\b/.test(q),
    reply: () => ({
      paragraphs: [
        `She has ${profile.publicChannels.youtube.subscribers} subscribers and ${profile.channelStats.totalViews} total views on YouTube.`,
        `Her top viewers are in ${profile.channelStats.topGeography}.`,
      ],
      links: [youtube, L.creatives],
    }),
  },
  {
    intent: "top-videos",
    test: (q) =>
      /\b(top|popular|best|most viewed|most popular|viral)\b[\w\s]*\b(videos?|content|uploads?)\b/.test(q) ||
      /\b(videos?)\b[\w\s]*\b(top|popular|best|most viewed)\b/.test(q),
    reply: () => ({
      paragraphs: ["Here are some of her most popular videos ^^"],
      links: [
        ...profile.topVideos.map((v) => ({
          label: v.title.length > 40 ? v.title.slice(0, 37) + "…" : v.title,
          href: `https://www.youtube.com/watch?v=${v.id}`,
          external: true,
        })),
        { label: "All videos", href: "https://www.youtube.com/@seaci/videos", external: true },
      ],
    }),
  },
  // Latest upload: the site cannot see new uploads, so point to the Videos page
  {
    intent: "latest-video",
    test: (q) =>
      /\b(latest|newest|most recent|recent|last|new)\b[\w\s]{0,12}\b(videos?|uploads?|vids?|content)\b/.test(q) ||
      /\bwhat'?s? (her|the|mansi's) (latest|newest|recent|new)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "I can't see new uploads, so the newest video is always on her channel's Videos page. Her channel is " + profile.publicChannels.youtube.handle + ".",
      ],
      links: [
        { label: "All videos on YouTube", href: "https://www.youtube.com/@seaci/videos", external: true },
        youtube,
      ],
    }),
  },
  // Sonderia impact, from the project page
  // Scholarship advice: point to the tracker and her content, no personal advice
  {
    intent: "scholarship-advice",
    test: (q) =>
      /\b(scholarships?|grants?|apply|application|applying|kuliah)\b/.test(q) &&
      /\b(help|tips?|advice|how (do|can|to)|guide|recommend|where)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "Her content covers scholarship applications, interviews and documents for students. Her ARAH project is a scholarship tracker for students, and her videos go through the process step by step.",
      ],
      links: [
        { label: "ARAH scholarship tracker", href: "/techProjects/arah.html", external: false },
        { label: "All videos on YouTube", href: "https://www.youtube.com/@seaci/videos", external: true },
      ],
    }),
  },
  // ARAH on its own
  {
    intent: "arah",
    test: (q) => /\barah\b/.test(q),
    reply: () => ({
      paragraphs: [
        "ARAH (meaning \"direction\" in Indonesian) is a scholarship tracking platform that helps students discover, manage and apply to opportunities that match their profile.",
      ],
      links: [{ label: "ARAH", href: "/techProjects/arah.html", external: false }],
    }),
  },
  // Ethics and responsible AI, grounded in her case studies
  {
    intent: "ai-ethics",
    test: (q) =>
      /\b(ethic\w*|responsib\w*|bias\w*|fair\w*|safe(ty)?|trust\w*|misinformation|scams?)\b/.test(q) &&
      /\b(ai|artificial|tech|technology|model|llm|chatbot|data|her work|her projects?)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "Her work is built around practical, user-centred technology. Her BuyerShield case study looks at protecting buyers from scams while keeping genuine leads useful for suppliers.",
        "For the reasoning behind it, the case study is the best place to read.",
      ],
      links: [{ label: "BuyerShield case study", href: "/techProjects/IndiaMart.html", external: false }],
    }),
  },
  // Speaking and workshop invitations
  {
    intent: "content-topics",
    test: (q) =>
      /\b(topics?|what (kind of )?(content|videos?)|videos? about|content about|(her|your|mansi's) (videos?|content)|what (does|do) (she|mansi|her videos|her content) (make|post|create|talk|cover))\b/.test(q),
    reply: () => ({
      paragraphs: ["Her videos are mostly tech and education for students, covering:"],
      list: profile.contentTopics,
      links: [youtube],
    }),
  },
  {
    intent: "consultation",
    test: (q) => /\b(book|booking|consult\w*|appointment|schedul\w*|session|slot|call|meeting)\b/.test(q),
    reply: () => ({
      paragraphs: [
        `${F.consultation.answer} You'll find it at the link below.`,
        "I can point you there, but I can't book, submit, or confirm anything myself.",
      ],
      links: [L.consultation],
    }),
  },
  {
    intent: "community-projects",
    // Social/community terms, plus a project-ish word, or a name from the Community page.
    // Social-media and channel questions are left to the contact and YouTube answers.
    test: (q) => {
      if (/\b(social media|instagram|linkedin|tiktok|twitter|youtube|socials)\b/.test(q)) return false;
      const term = /\b(social|community|volunteer\w*|lions?|sonderia|cultural|conferences?|speakers?|panelists?|speaking|outreach|charity|youth forums?)\b/.test(q);
      const work = /\b(projects?|work|worked|initiatives?|programs?|programmes?|activities|involved|involvement|done|do|did|led|lead|events?|impact|service|talks?|forums?)\b/.test(q);
      const direct = /\b(sonderia|speakers?|panelists?|social impact|community work|volunteer\w*)\b/.test(q);
      const short = q.split(" ").length <= 2;
      return (term && (work || direct || short)) || direct;
    },
    reply: (q = "") => {
      const matched = matchProjects(q, profile.communityProjects, COMMUNITY_KEYS);
      if (matched.length === 1) {
        const p = matched[0];
        return {
          paragraphs: [`${p.title}: ${p.summary}.`],
          links: [{ label: p.title, href: "/" + p.page, external: false }],
        };
      }
      const list = matched.length > 1 ? matched : profile.communityProjects;
      return {
        paragraphs: [matched.length > 1
          ? "Here are the community projects that match:"
          : "She has worked on several community and social projects, including:"],
        list: list.map((p) => `${p.title}: ${p.summary}`),
        links: [L.communityProjectsPage],
      };
    },
  },
  {
    intent: "milestones",
    test: (q) =>
      /\b(milestones?|timeline|president|appointed|coordinator|mentor|mentorship)\b/.test(q) ||
      /\b(current(ly)?|now|present)\b[\w\s]*\b(job|role|work|position|intern|doing)\b/.test(q) ||
      /\bwhere (does|did) she (work|intern)\b/.test(q),
    reply: () => ({
      paragraphs: ["Her recent roles, newest first:"],
      list: profile.recentRoles.map((r) => `${r.role}${r.organisation ? ", " + r.organisation : ""} (${r.when})`),
      links: [L.milestones],
    }),
  },
  {
    intent: "education",
    test: (q) =>
      !/\b(case study|uniqlo|project)\b/.test(q) &&
      (/\b(education|university|degree|studied|study|studies|school|college|informatics|undergraduate)\b/.test(q) ||
      /\bwhere (did|does) (she|mansi) (study|go)\b/.test(q) ||
      /\bis (she|mansi) a student\b/.test(q)),
    reply: () => ({
      paragraphs: [profile.education],
      links: [L.milestones],
    }),
  },
  {
    intent: "recruiter",
    test: (q) => /\b(recruit\w*|hiring|hire|job|role|position|resume|cv|candidate|interview|employ\w*)\b/.test(q),
    reply: () => ({
      paragraphs: [S.recruiter, "For roles or interviews, the contact section is the best way to reach her."],
      links: [L.techProjects, L.contact],
    }),
  },
  {
    intent: "brands",
    test: (q) =>
      /\b(brands?|companies|sponsors?)\b[\w\s']*\b(worked|work|partnered|collaborated)\b/.test(q) ||
      /\b(worked|partnered|collaborated) with\b[\w\s']*\b(brands?|companies|sponsors?)\b/.test(q) ||
      /\bwho has (she|mansi) worked with\b/.test(q) ||
      // A short message that only names brands ("brands", "which brands")
      (/\b(brands?|sponsors?)\b/.test(q) && q.split(" ").length <= 3 && !/\b(partner\w*|collab\w*)\b/.test(q)),
    reply: () => {
      const b = profile.brandsWorkedWith;
      const list = b.length > 1 ? `${b.slice(0, -1).join(", ")} and ${b.at(-1)}` : b[0];
      return {
        paragraphs: [
          `She has worked with ${list}.`,
          "Interested in a brand partnership? The brand collaborations page has the details ;)",
        ],
        links: [L.partnership, L.creatives],
      };
    },
  },
  {
    intent: "collaborate",
    test: (q) =>
      /\b(collab\w*|partner\w*|brand|sponsor\w*|work (together|with (her|mansi))|team up|build together|my (idea|project))\b/.test(q),
    reply: () => ({
      paragraphs: [
        "Potentially, yes ^^ " + profile.collaboration.openTo.replace(/^Mansi is/, "She's"),
        "Please use the portfolio's contact route and include your idea, timeline, and what you need help with.",
      ],
      links: [L.partnership, L.contact, L.consultation],
    }),
  },
  {
    intent: "contact",
    test: (q) => /\b(contact|email|e-mail|mail|phone number|contact number|reach (her|mansi|out)|dm|message (her|mansi)|get in touch|linkedin|instagram|socials?)\b/.test(q),
    reply: () => ({
      paragraphs: [
        "The contact section at the bottom of this page has Mansi's public contact options.",
        "If it's about a collaboration, a short outline of your idea helps.",
      ],
      links: [L.contact],
    }),
  },
  {
    intent: "projects",
    test: (q) =>
      /\b(projects?|portfolio|work samples?|examples?|built|build|case stud\w*|github|show)\b/.test(q) ||
      /\b(buyershield|indiamart|uniqlo|dine ?flow)\b/.test(q),
    reply: (q = "") => {
      const matched = matchProjects(q, profile.techProjectNames, TECH_KEYS);
      if (matched.length === 1) {
        const p = matched[0];
        return {
          paragraphs: [p.summary ? `${p.title}: ${p.summary}.` : `${p.title} is one of her tech projects.`],
          links: [{ label: p.title, href: "/" + p.page, external: false }],
        };
      }
      return {
        paragraphs: [
          "Her tech projects include " + profile.techProjectNames.map((p) => p.title).join(", ") + ".",
          "Her community and social projects are listed on the Community page ^^",
        ],
        links: [L.techProjectsPage, L.communityProjectsPage],
      };
    },
  },
  {
    intent: "skills",
    test: (q) => /\b(skills?|strengths?|good at|expertise|stack|tools|capabilit\w*|speciali\w*)\b/.test(q),
    reply: () => ({
      paragraphs: ["The short version is: AI development, backed by hands-on technical projects."],
      list: profile.strengths,
      links: [L.techProjects],
    }),
  },
  {
    intent: "youtube",
    test: (q) => /\b(youtube|channel|videos?|content|seaci)\b/.test(q),
    reply: () => ({
      paragraphs: [
        `Mansi creates tech and educational content for students on scholarships, opportunities, and volunteering. You can find her videos on her YouTube channel, ${profile.publicChannels.youtube.handle}.`,
      ],
      links: [youtube],
    }),
  },
  {
    intent: "highlights",
    test: (q) =>
      /\b(scholarship|experience|background|highlights?|achiev\w*|accomplish\w*|intern\w*|milestones?|career)\b/.test(q),
    reply: () => ({
      paragraphs: ["Here's a quick overview of her background:"],
      list: profile.highlights,
      links: [L.milestones, L.techProjects],
    }),
  },
  {
    intent: "working-style",
    test: (q) => /\b(working style|work style|like to work|approach|personality|how does she work)\b/.test(q),
    reply: () => ({
      paragraphs: ["Her working style, in short:"],
      list: profile.workingStyle,
    }),
  },
  {
    intent: "about",
    test: (q) =>
      /\bwhat (does|do) (mansi|she|her)\b.*\bdo\b/.test(q) ||
      /\b(who is (mansi|she)|about (mansi|her)|tell me about|bio|introduce|what is (her|mansi'?s?) (job|work|role|field)|does she do)\b/.test(q),
    reply: () => ({
      paragraphs: [F.whatDoesMansiDo.answer, `In one line: ${profile.identity.headline}.`],
      links: [L.about, L.techProjects],
    }),
  },
  {
    intent: "greeting",
    test: (q) => /^(hi|hii+|hello|hey|heya|yo|good (morning|afternoon|evening)|hola)\b/.test(q),
    reply: () => ({ paragraphs: [S.greeting] }),
  },
  {
    intent: "thanks",
    test: (q) => /\b(thanks|thank you|thx|ty|appreciate)\b/.test(q),
    reply: () => ({
      paragraphs: ["Anytime ^^ For the latest details, the portfolio is the best source."],
    }),
  },
];

// Words SEA's rules look for. A visitor's misspelled word is matched to the
// closest of these, so "voluteering" still reaches the volunteer answer.
const VOCAB = [
  "volunteer", "volunteers", "volunteering", "volunteered", "volunteer work",
  "collaborated", "companies", "company",
  "social", "community", "projects", "project", "sonderia", "speaker", "speakers",
  "panelist", "conference", "conferences", "cultural", "immersion", "milestones",
  "milestone", "education", "university", "studies", "student", "brands", "brand",
  "subscribers", "subscriber", "youtube", "consultation", "collaborate",
  "collaboration", "contact", "recruiter", "resume", "portfolio", "scholarship",
  "scholarships", "skills", "highlights", "latest", "pricing", "videos", "video",
  "topics", "audience", "boyfriend", "girlfriend", "salary", "income", "hiring",
  "lions", "mentor", "president", "coordinator", "about", "work", "worked", "built",
  "build", "study", "social", "tech", "technical", "career", "experience", "intern",
  "internship", "sponsor", "sponsored", "partner", "partnership", "channel",
  "followers", "views", "email", "phone", "linkedin", "instagram", "hello", "thanks",
  "thank", "project", "portfolio", "available", "availability", "price", "rate",
];

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

function correctWord(word) {
  // Short words are left alone so ordinary words are never changed by mistake.
  if (word.length < 5 || VOCAB.includes(word)) return word;
  const maxDist = word.length >= 8 ? 2 : 1;
  let best = null;
  let bestDist = Infinity;
  let ties = 0;
  for (const candidate of VOCAB) {
    if (candidate.includes(" ")) continue;
    // Swapped letters ("brnads") count as one typo.
    const d = [...word].sort().join("") === [...candidate].sort().join("") ? 1 : editDistance(word, candidate);
    if (d < bestDist) { best = candidate; bestDist = d; ties = 1; }
    else if (d === bestDist) ties++;
  }
  return bestDist <= maxDist && ties === 1 ? best : word;
}

function normalise(text) {
  const clean = text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9@'+.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.split(" ").map(correctWord).join(" ");
}

/**
 * Build SEA's reply to a visitor message.
 * @param {string} message
 * @returns {SeaReply}
 */
export function getReply(message) {
  const raw = String(message ?? "").slice(0, 500);
  const q = normalise(raw);

  if (!q) {
    return { intent: "empty", paragraphs: [S.greeting] };
  }

  for (const rule of rules) {
    if (rule.test(q, raw)) {
      return { intent: rule.intent, ...rule.reply(q) };
    }
  }

  return {
    intent: "unknown",
    paragraphs: [S.unknown],
    links: [L.techProjects, L.contact],
  };
}

/**
 * SEA's answer once the latest tech project has been read from techPro.html.
 * @param {{ title: string, description: string, href: string }} project
 * @returns {SeaReply}
 */
export function latestProjectReply(project) {
  const paragraphs = [`Her latest tech project is “${project.title}”.`];
  if (project.description) {
    const d = project.description.replace(/\s*\.$/, "");
    paragraphs.push(d.charAt(0).toUpperCase() + d.slice(1) + ".");
  }
  paragraphs.push("You can read the full project at the link below ^^");
  return {
    intent: "latest-project",
    paragraphs,
    links: [{ label: "View project", href: project.href }, L.techProjectsPage],
  };
}

export const greeting = S.greeting;
export const suggestedQuestions = profile.suggestedQuestions;
export const widgetTitle = profile.identity.widgetTitle;
