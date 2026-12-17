import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

const site = "https://cataly.dev";

/** @param {string} value */
const decodeEntities = (value) =>
  value.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, name) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'" })[name]);

/** @param {string} value */
const escapeXml = (value) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);

/**
 * Attributes of every <tag> element in the document head, lower-cased names, entity-decoded values.
 * @param {string} html
 * @param {"meta" | "link"} tag
 */
function headTags(html, tag) {
  const headEnd = html.search(/<\/head\s*>/i);
  const head = headEnd === -1 ? html : html.slice(0, headEnd);
  return [...head.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "gi"))].map(([, attrs]) =>
    Object.fromEntries(
      [...attrs.matchAll(/([^\s=/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(([, name, ...values]) => [
        name.toLowerCase(),
        decodeEntities(values.find((value) => value !== undefined) ?? ""),
      ]),
    ),
  );
}

/** @param {URL} dir @returns {AsyncGenerator<string>} paths of every index.html below dir, relative, "/"-separated */
async function* indexFiles(dir, prefix = "") {
  for (const entry of await readdir(new URL(prefix, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) yield* indexFiles(dir, `${prefix}${entry.name}/`);
    else if (entry.name === "index.html") yield prefix;
  }
}

/**
 * Build the sitemap and llms.txt from the same indexable pages.
 * A page is left out when its <meta name="robots"> says noindex, or its canonical names another URL.
 * Error pages (404.html) are not index.html files and never listed.
 * Pages declaring <link rel="alternate" hreflang> carry the same alternates in the sitemap.
 * @returns {import("astro").AstroIntegration}
 */
const sitemap = () => ({
  name: "cataly-sitemap",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const entries = [];
      for await (const path of indexFiles(dir)) {
        const loc = new URL(path, `${site}/`);
        const html = await readFile(new URL(`${path}index.html`, dir), "utf8");
        const meta = headTags(html, "meta");
        const links = headTags(html, "link");
        if (meta.some((attrs) => attrs.name?.toLowerCase() === "robots" && /\bnoindex\b/i.test(attrs.content ?? ""))) continue;
        const canonical = links.find((attrs) => attrs.rel?.toLowerCase() === "canonical")?.href;
        if (canonical && new URL(canonical, loc).href !== loc.href) {
          logger.warn(`${loc.pathname} is left out: its canonical is ${canonical}`);
          continue;
        }
        const alternates = links
          .filter((attrs) => attrs.rel?.toLowerCase() === "alternate" && attrs.hreflang && attrs.href)
          .map((attrs) => ({ hreflang: attrs.hreflang, href: new URL(attrs.href, loc).href }));
        const title = meta.find((attrs) => attrs.property === "og:title")?.content;
        const description = meta.find((attrs) => attrs.name === "description")?.content;
        entries.push({ loc: loc.href, alternates, title, description });
      }
      entries.sort((a, b) => a.loc.localeCompare(b.loc));
      const pages = new Map(entries.map((entry) => [entry.loc, entry]));
      for (const { loc, alternates } of entries) {
        for (const { href } of alternates) {
          if (!pages.get(href)?.alternates.some((link) => link.href === loc)) {
            throw new Error(`Missing reciprocal language link: ${loc} ↔ ${href}`);
          }
        }
      }

      const guide = ["# Cataly (카탈리)"];
      const summary = pages.get(`${site}/`)?.description;
      if (summary) guide.push("", `> ${summary}`);
      for (const [language, heading] of [["en", "English"], ["ko", "한국어"]]) {
        guide.push("", `## ${heading}`, "");
        for (const { loc, alternates, title, description } of entries) {
          if (alternates.some((link) => link.hreflang === language && link.href === loc)) {
            guide.push(`- [${title ?? loc}](${loc})${description ? `: ${description}` : ""}`);
          }
        }
      }
      await writeFile(new URL("llms.txt", dir), `${guide.join("\n")}\n`);

      const hasAlternates = entries.some((entry) => entry.alternates.length > 0);
      const urls = entries.map(({ loc, alternates }) =>
        [
          `  <url>`,
          `    <loc>${escapeXml(loc)}</loc>`,
          ...alternates.map(({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(href)}"/>`),
          `  </url>`,
        ].join("\n"),
      );
      const namespaces = `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${hasAlternates ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}`;
      await writeFile(new URL("sitemap.xml", dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${namespaces}>\n${urls.join("\n")}\n</urlset>\n`);
      logger.info(`sitemap.xml lists ${entries.length} page(s) in ${fileURLToPath(dir)}`);
    },
  },
});

export default defineConfig({
  site,
  output: "static",
  // Pages serves each page at its directory URL with a trailing slash; canonical URLs match it.
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap()],
});
