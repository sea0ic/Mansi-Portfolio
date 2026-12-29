// SEA — Mansi's portfolio assistant: floating chat widget.
// Replies are local and rule-based (see sea-replies.js). Nothing the visitor
// types is stored, sent over the network, or submitted anywhere.

import { getReply, latestProjectReply, greeting, suggestedQuestions, widgetTitle } from "./sea-replies.js?v=19";
import { loadLatestTechProject } from "./sea-projects.js?v=8";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

// Original SEA mascot: a little loaf-shaped black cat with a curled tail,
// drawn as inline SVG (white outline so it reads on the black site).
// Purely decorative (aria-hidden). sea.css animates it: breathing, tail
// sway, blinks, glances, and soft crossfades between expressions
// (neutral -> happy ^^ -> neutral -> wink).
const CAT_SVG = `
<svg class="sea-cat" viewBox="-4 -4 100 82" aria-hidden="true" focusable="false">
  <g class="sea-cat-all">
    <g class="sea-cat-tail">
      <path class="sea-cat-tail-line" d="M73 45C86 39 90 23 84.5 13.5 79.5 4.5 68 4 61 15"/>
      <path class="sea-cat-tail-fill" d="M73 45C86 39 90 23 84.5 13.5 79.5 4.5 68 4 61 15"/>
    </g>
    <g class="sea-cat-loaf">
      <path class="sea-cat-body" d="M11 71C4.5 71 2 66.5 2 58.5 2 44 5 33 12 26.5L18.4 12 26 24.2C30 23.2 34 23.2 37.4 23.8L44.4 9.6 52 22.4C70 22.6 83 34 83 52.5 83 66 79.5 71 72 71Z"/>
      <g class="sea-cat-whiskers">
        <path d="M9.6 53.6l3.6 2.4M8.8 59.2h4.8M50.6 53.6l-3.6 2.4M51.4 59.6h-4.8"/>
      </g>
      <g class="sea-cat-glance">
        <g class="sea-cat-mood sea-cat-eye-l"><ellipse class="sea-cat-eye" cx="18" cy="53" rx="2.3" ry="3.7"/></g>
        <g class="sea-cat-mood sea-cat-eye-r"><ellipse class="sea-cat-eye" cx="41.6" cy="53" rx="2.3" ry="3.7"/></g>
      </g>
      <path class="sea-cat-line sea-cat-happy" d="M15 54.4q3-4 6 0M38.6 54.4q3-4 6 0"/>
      <path class="sea-cat-line sea-cat-wink" d="M38.6 52.4q3 3.4 6 0"/>
    </g>
  </g>
</svg>`;

function catAvatar(className) {
  const span = el("span", { class: className, "aria-hidden": "true" });
  span.innerHTML = CAT_SVG;
  return span;
}

function buildWidget() {
  const root = el("div", { class: "sea-widget" });

  const launcher = el("button", {
    type: "button",
    class: "sea-launcher",
    "aria-expanded": "false",
    "aria-controls": "sea-panel",
    "aria-label": `Open ${widgetTitle}`,
  });
  launcher.append(
    el("span", { class: "sea-launcher-label", "aria-hidden": "true", text: "Ask SEA" }),
    catAvatar("sea-launcher-avatar")
  );

  const panel = el("section", {
    id: "sea-panel",
    class: "sea-panel",
    role: "dialog",
    "aria-modal": "false",
    "aria-labelledby": "sea-title",
    "aria-describedby": "sea-subtitle",
    hidden: "",
  });

  const closeBtn = el("button", {
    type: "button",
    class: "sea-close",
    "aria-label": "Minimize SEA",
    title: "Minimize",
  });
  closeBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M6 9.5l6 6 6-6"/></svg>';

  const header = el("header", { class: "sea-header" }, [
    // Name and description stay for screen readers only; the panel itself
    // just shows the conversation and a minimize button.
    el("div", { class: "sea-heading sea-visually-hidden" }, [
      seaTitle(),
      el("p", {
        id: "sea-subtitle",
        class: "sea-subtitle",
        text: "A portfolio guide, not Mansi herself. Answers come only from her public profile.",
      }),
    ]),
    closeBtn,
  ]);

  const log = el("div", {
    class: "sea-log",
    role: "log",
    "aria-live": "polite",
    "aria-relevant": "additions",
    "aria-label": "Conversation with SEA",
    tabindex: "0",
  });

  const suggestions = el("div", { class: "sea-suggestions", role: "group", "aria-label": "Suggested questions" });
  for (const question of suggestedQuestions) {
    suggestions.append(el("button", { type: "button", class: "sea-chip", text: question }));
  }

  // A plain question box: it has no action, and submit is always intercepted.
  const form = el("form", { class: "sea-form", autocomplete: "off", novalidate: "" });
  const label = el("label", { for: "sea-input", class: "sea-visually-hidden", text: "Ask SEA a question" });
  const input = el("input", {
    id: "sea-input",
    class: "sea-input",
    type: "text",
    maxlength: "200",
    placeholder: "Ask about her work, skills, projects…",
    autocomplete: "off",
    spellcheck: "true",
  });
  const send = el("button", { type: "submit", class: "sea-send", "aria-label": "Send question" });
  send.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5M6 11l6-6 6 6"/></svg>';
  form.append(label, input, send);

  const note = el("p", {
    class: "sea-note",
    text: "SEA can't book, submit forms, or take your details.",
  });

  panel.append(header, log, suggestions, form, note);
  root.append(panel, launcher);

  return { root, launcher, panel, closeBtn, log, suggestions, form, input };
}

// The heading reads as the full widget title; "SEA" is styled as the name.
function seaTitle() {
  const h2 = el("h2", { id: "sea-title", class: "sea-title" });
  const [name, ...rest] = widgetTitle.split(" — ");
  if (!rest.length) {
    h2.textContent = widgetTitle;
    return h2;
  }
  h2.append(
    el("span", { class: "sea-title-name", text: name }),
    el("span", { class: "sea-visually-hidden", text: " — " }),
    el("span", { class: "sea-title-role", text: rest.join(" — ") })
  );
  return h2;
}

function renderReply(reply) {
  const msg = el("div", { class: "sea-msg sea-msg--sea" });
  msg.append(el("span", { class: "sea-visually-hidden", text: "SEA says: " }));
  for (const paragraph of reply.paragraphs) msg.append(el("p", { text: paragraph }));

  if (reply.list?.length) {
    const ul = el("ul");
    for (const item of reply.list) ul.append(el("li", { text: item }));
    msg.append(ul);
  }

  if (reply.links?.length) {
    const links = el("div", { class: "sea-links" });
    for (const link of reply.links) {
      const a = el("a", { class: "sea-link", href: link.href, text: link.label });
      if (link.external) {
        a.target = "_blank";
        a.rel = "noopener";
        a.setAttribute("aria-label", `${link.label} (opens in a new tab)`);
      }
      links.append(a);
    }
    msg.append(links);
  }
  return msg;
}

function init() {
  if (document.querySelector(".sea-widget")) return;
  const ui = buildWidget();
  document.body.append(ui.root);

  let started = false;
  let busy = false;

  const scrollToEnd = () => {
    ui.log.scrollTop = ui.log.scrollHeight;
  };

  function addSea(reply) {
    ui.log.append(renderReply(reply));
    scrollToEnd();
  }

  function addVisitor(text) {
    const msg = el("div", { class: "sea-msg sea-msg--visitor" }, [
      el("span", { class: "sea-visually-hidden", text: "You asked: " }),
      el("p", { text }),
    ]);
    ui.log.append(msg);
    scrollToEnd();
  }

  // Suggested questions are only a starting point: they fade away once the
  // first question has been asked (typed or tapped).
  function hideSuggestions() {
    if (ui.suggestions.hidden || ui.suggestions.classList.contains("is-leaving")) return;
    if (ui.suggestions.contains(document.activeElement)) {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      (coarse ? ui.log : ui.input).focus();
    }
    ui.suggestions.classList.add("is-leaving");
    window.setTimeout(
      () => {
        ui.suggestions.hidden = true;
        ui.suggestions.classList.remove("is-leaving");
      },
      reduceMotion ? 0 : 300
    );
  }

  function ask(text) {
    const question = text.trim();
    if (!question || busy) return;
    busy = true;
    hideSuggestions();
    addVisitor(question);

    const typing = el("div", { class: "sea-msg sea-msg--sea sea-typing", "aria-hidden": "true" }, [
      el("span"),
      el("span"),
      el("span"),
    ]);
    ui.log.append(typing);
    scrollToEnd();

    const wait = new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 0 : 450));
    Promise.all([resolveReply(question), wait]).then(([reply]) => {
      typing.remove();
      addSea(reply);
      busy = false;
    });
  }

  // Most replies are instant. "Latest project" reads techPro.html first and
  // falls back to the static reply if that page can't be read.
  async function resolveReply(question) {
    const reply = getReply(question);
    if (reply.intent !== "latest-project") return reply;
    try {
      const project = await loadLatestTechProject();
      return project ? latestProjectReply(project) : reply;
    } catch {
      return reply;
    }
  }

  let closeTimer = 0;

  function open() {
    window.clearTimeout(closeTimer);
    ui.panel.classList.remove("is-closing");
    ui.panel.hidden = false;
    ui.root.classList.add("is-open");
    ui.launcher.setAttribute("aria-expanded", "true");
    ui.launcher.setAttribute("aria-label", `Close ${widgetTitle}`);
    if (!started) {
      started = true;
      addSea({ paragraphs: [greeting] });
    }
    // Avoid popping the on-screen keyboard on touch devices.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    (coarse ? ui.closeBtn : ui.input).focus();
  }

  function close({ returnFocus = true } = {}) {
    // Let the exit animation play, then hide the panel as before.
    window.clearTimeout(closeTimer);
    ui.panel.classList.add("is-closing");
    closeTimer = window.setTimeout(
      () => {
        ui.panel.hidden = true;
        ui.panel.classList.remove("is-closing");
      },
      reduceMotion ? 0 : 280
    );
    ui.root.classList.remove("is-open");
    ui.launcher.setAttribute("aria-expanded", "false");
    ui.launcher.setAttribute("aria-label", `Open ${widgetTitle}`);
    if (returnFocus) ui.launcher.focus();
  }

  ui.launcher.addEventListener("click", () => (ui.root.classList.contains("is-open") ? close() : open()));
  ui.closeBtn.addEventListener("click", () => close());

  ui.panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  });

  ui.suggestions.addEventListener("click", (event) => {
    const chip = event.target.closest(".sea-chip");
    if (chip) ask(chip.textContent);
  });

  ui.form.addEventListener("submit", (event) => {
    event.preventDefault(); // never submitted anywhere
    ask(ui.input.value);
    ui.input.value = "";
  });

  // Section links on this page scroll smoothly (offset for the fixed nav).
  // Links to another page just open that page. On small screens the panel
  // closes so the section is visible.
  ui.log.addEventListener("click", (event) => {
    const link = event.target.closest("a.sea-link");
    if (!link) return;
    const url = new URL(link.getAttribute("href"), location.href);
    const norm = (p) => p.replace(/index\.html$/, "").replace(/\/+$/, "") || "/";
    const samePage = url.origin === location.origin && norm(url.pathname) === norm(location.pathname);
    const target = url.hash && samePage ? document.querySelector(url.hash) : null;
    if (!target) return;
    event.preventDefault();
    const navH = document.querySelector(".navbar, .top-nav")?.offsetHeight ?? 0;
    const top = target.getBoundingClientRect().top + window.scrollY - navH;
    window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    if (window.innerWidth <= 768) close({ returnFocus: false });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
