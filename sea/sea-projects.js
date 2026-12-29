// Finds Mansi's latest tech project by reading the public Tech Projects page
// (techPro.html) on this same site, so SEA stays current without edits here.
//
// How "latest" is decided:
// - new projects are added at the END of the grid in techPro.html (the page
//   itself says "ADD MORE PROJECTS - Just copy grid-item block" at the end);
// - only items whose data-project link points into techProjects/ count, so
//   placeholders that link elsewhere are skipped;
// - anything inside an HTML comment <!-- ... --> is ignored.
//
// This only reads a public page of this site. It sends nothing about the
// visitor and stores nothing.

export const TECH_PROJECTS_PAGE = "techPro.html";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

function toText(html) {
  return (html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * @param {string} html  the Tech Projects page source
 * @param {string} baseUrl  URL the page was loaded from (to resolve links)
 * @returns {{ title: string, description: string, href: string } | null}
 */
export function parseLatestTechProject(html, baseUrl) {
  const source = String(html).replace(/<!--[\s\S]*?-->/g, "");
  const starts = [...source.matchAll(/<[^>]*\bdata-project\s*=\s*"([^"]+)"[^>]*>/g)];

  const projects = starts
    .map((match, i) => {
      const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
      const block = source.slice(match.index, end);
      return {
        link: match[1].trim(),
        title: toText(block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1]),
        description: toText(block.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1]),
      };
    })
    .filter((p) => p.title && /^(\.\/|\/)?techProjects\//.test(p.link));

  const latest = projects.at(-1);
  if (!latest) return null;
  return {
    title: latest.title,
    description: latest.description,
    href: new URL(latest.link, baseUrl).href,
  };
}

/** Loads techPro.html from this site and returns its latest tech project. */
export async function loadLatestTechProject() {
  const response = await fetch(TECH_PROJECTS_PAGE, { cache: "no-cache", credentials: "omit" });
  if (!response.ok) return null;
  return parseLatestTechProject(await response.text(), response.url);
}
