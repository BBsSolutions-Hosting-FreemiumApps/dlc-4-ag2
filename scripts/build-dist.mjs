// Bouwt dist/ met alleen de publieke bestanden voor Cloudflare Pages.
// Allowlist, gelijk aan deploy-pages.mjs. Interne bestanden
// (AGENTS.md, STATUS.md, CHANGELOG.md, stages/, _config/, scripts)
// komen bewust NIET in dist/ terecht.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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

console.log(`dist/ gebouwd: ${count} bestanden`);
