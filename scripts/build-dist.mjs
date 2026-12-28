// Bouwt dist/ met alleen de publieke bestanden voor Cloudflare Pages.
// Allowlist, gelijk aan deploy-pages.mjs. Interne bestanden
// (AGENTS.md, STATUS.md, CHANGELOG.md, stages/, _config/, scripts)
// komen bewust NIET in dist/ terecht.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");

const files = [
  "index.html",
  "content.json",
  "content.en.json",
  "content.de.json",
  "content.fr.json",
  "content.es.json",
  "llms.txt",
  "robots.txt",
  "sitemap.xml",
  "crm/index.html",
  "intake/index.html",
];

// Optioneel publiek, alleen als ze bestaan:
const optionalFiles = ["_headers", "_redirects", "favicon.ico"];
const optionalDirs = ["assets"];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

let count = 0;
for (const rel of files) {
  mkdirSync(dirname(join(dist, rel)), { recursive: true });
  cpSync(join(root, rel), join(dist, rel));
  count++;
}
for (const rel of optionalFiles) {
  if (existsSync(join(root, rel))) {
    cpSync(join(root, rel), join(dist, rel));
    count++;
  }
}
for (const rel of optionalDirs) {
  if (existsSync(join(root, rel))) {
    cpSync(join(root, rel), join(dist, rel), { recursive: true });
    count++;
  }
}

// Versiecode achter elk script en stijlblad. Op datalabcoach.nl mag een browser
// assets/ 4 uur bewaren; met een nieuw adres laadt een wijziging toch direct.
let versioned = 0;
for (const rel of ["index.html", "crm/index.html", "intake/index.html"]) {
  const page = join(dist, rel);
  const html = readFileSync(page, "utf8").replace(/((?:src|href)=")([^"?]*assets\/[^"?]+\.(?:js|css))"/g, (_, start, url) => {
    const file = join(dist, url.startsWith("/") ? "" : dirname(rel), url);
    const hash = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 10);
    versioned++;
    return `${start}${url}?v=${hash}"`;
  });
  if (!html.includes("?v=")) throw new Error(`${rel}: geen assets met versiecode`);
  writeFileSync(page, html);
}

// Alleen pagina/<slug>/index.html, niets anders uit pagina/
const paginaDir = join(root, "pagina");
if (existsSync(paginaDir)) {
  for (const slug of readdirSync(paginaDir)) {
    const src = join(paginaDir, slug, "index.html");
    if (existsSync(src)) {
      mkdirSync(join(dist, "pagina", slug), { recursive: true });
      cpSync(src, join(dist, "pagina", slug, "index.html"));
      count++;
    }
  }
}

// 404.html: onbekende paden geven echt 404 in plaats van SPA-fallback
writeFileSync(join(dist, "404.html"), `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Pagina niet gevonden — datalabcoach.nl</title></head>
<body><h1>Pagina niet gevonden</h1>
<p>Deze pagina bestaat niet. <a href="/">Naar de homepage</a></p>
</body></html>
`);
count++;

console.log(`dist/ gebouwd: ${count} bestanden, ${versioned} assets met versiecode`);
