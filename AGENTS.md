# AGENTS.md — dlc-4-ag2, Antigravity-variant van datalabcoach (laag 0)

Lees dit eerst, daarna `CONTEXT.md` en `STATUS.md`.

## Vaste volgorde (Ben, 24 december 2026)
**Ben -> Ben's Mother -> ICM -> gereedschap.**
Ben beslist. Mother (privé repo `bens-mother`) kent zijn verhaal en
verdeelt het werk; deel per klus alleen de nodige slice. Persoonlijk
verhaal nooit in een klant-repo, secrets nergens in chat.
GitHub is bron, Cloudflare is basis/preview/live. Deploy loopt via
de Git-workflow hieronder: branch/PR = automatische preview, merge
naar `main` = automatische productie-deploy. Nooit direct naar
`main` pushen; mergen alleen na Bens go.

## Varianten, niet door elkaar halen
- `datalabcoach` = variant 004. Privé repo
  `BBsSolutions-Hosting-FreemiumApps/datalabcoach`, Cloudflare Pages
  `datalab-museai` (direct upload), op datalab-museai.pages.dev.
  Staat niet meer op datalabcoach.nl (vastgesteld 28 dec 2026).
- `dlc-4-ag2` = deze repo, de Antigravity-variant. Repo
  `BBsSolutions-Hosting-FreemiumApps/dlc-4-ag2` (nu publiek, zie
  STATUS), branch `main`. Cloudflare Pages-project
  `dlc-4-ag2-git` is Git-gekoppeld aan deze repo: preview per
  branch/PR, productie op datalabcoach.nl (vastgesteld 28 dec
  2026) en dlc-4-ag2-git.pages.dev, noindex tot Ben "openbaar" zegt.
  Het oude Direct Upload-project `dlc-4-ag2`
  (dlc-4-ag2.bbss.pro) blijft staan maar wordt niet aangeraakt.
- `dlc2` = aparte ICM-testworkspace. Daaruit wordt niets gedeployd.
  Deze repo is niet dlc2, ook al kwam de ICM-structuur daarvandaan.
- Bens eigen datalab.bbss.pro niet aanraken.

## Staging-workflow voor AI-LLM's (Cloudflare Pages Git, 25 dec 2026)
- Nooit direct naar `main` pushen. Elke wijziging via een branch
  + PR. Branch naming: `feat/<onderwerp>`, `fix/<onderwerp>`,
  `docs/<onderwerp>` (kort, kleine letters, koppeltekens).
- Branch/PR = automatische preview-deploy van het Git-gekoppelde
  Pages-project `dlc-4-ag2-git` (preview-URL in de PR/Cloudflare).
  Controleer de preview vóór merge: home, relevante
  `/pagina/...`-routes, taalswitch en de 404-checks hieronder.
- Merge naar `main` (squash-only, pas na Bens go) = automatische
  productie-deploy van `dlc-4-ag2-git` naar
  dlc-4-ag2-git.pages.dev. Controleer productie na de merge.
- Alleen publieke bestanden komen in `dist/`, via
  `scripts/build-dist.mjs` (allowlist: index.html, content*.json,
  llms.txt, robots.txt, sitemap.xml, crm/index.html,
  pagina/*/index.html,
  eventuele assets/_headers/_redirects, gegenereerde 404.html).
  Interne bestanden zoals `STATUS.md`, `AGENTS.md`, `stages/` en
  `deploy-pages.mjs` staan niet in `dist/` en moeten 404 geven.
- Het oude Direct Upload-project `dlc-4-ag2`
  (dlc-4-ag2.bbss.pro) en alle domeinen niet aanraken.
  `deploy-pages.mjs` is legacy: niet uitvoeren.
- Uitzondering S-04 (Bens besluit 25 dec 2026): de repo blijft
  publiek en GitHub Pages blijft aan en publiceert `main`
  inclusief interne docs zoals `STATUS.md`, `AGENTS.md` en
  `stages/`. Dat is een bekende, geaccepteerde uitzondering op
  de dist/-regel; op Cloudflare `dlc-4-ag2-git` blijft de
  404-regel voor interne bestanden gelden. Geen secrets of
  persoonlijke verhaal-inhoud in de repo; dat blijft verboden.

## Regels
- Eerst audit/rapport, fix pas na Bens expliciete ja.
  Eén bouwer per ronde, nooit twee AI's tegelijk op dezelfde repo.
- `STATUS.md` is overdrachtspunt, `CHANGELOG.md` bijhouden,
  Nederlandse commits, Ben merget squash-only.
- Preview before execute: preview-URL controleren vóór merge.
- Nooit mergen, publiceren of klanten/leads benaderen zonder go.
  Een merge-go is ook een go voor de automatische
  productie-deploy van `dlc-4-ag2-git`.
- `content.json` is de enige inhoudsbron; `content.en.json` is de
  Engelse variant daarvan. Prijzen incl. btw: Kickstart €27,50,
  Boost €135–265, Op afstand €19,50, CMS·CRM €250–400.
  Naam exact: BENjamin Smit van BenBuilds Solutions.
- Elke pagina één scherm, zo min mogelijk scrollen op
  tablet/desktop. Op mobiel (<768px) geen passend schalen:
  normaal scrollen op leesbare tekstgrootte. Tekstband vast
  onderaan boven de footer, woorden
  aanklikbaar. Vaktaal aanklikbaar naar uitleg op de site zelf.
- Geeft dezelfde stap opnieuw dezelfde uitkomst, stop met herhalen
  en wissel van aanpak of leg Ben een keuze voor.

## Kaart
- `CONTEXT.md` — routing, welke stage openstaat
- `SPEC.md` — contentcontract voor deze site
- `content.json` / `content.en.json` — inhoud NL / EN
- `index.html` — statische voorkant, haalt content op met fetch
- `llms.txt` — gegenereerd uit content.json (`generate-llms.py`)
- `STATUS.md` — overdrachtspunt en open punten
- `CHANGELOG.md` — wijzigingen per ronde
- `_config/` — vaste regels en procedure
- `stages/00-inventarisatie/` t/m `stages/05-live/` — contract per stap
- `scripts/build-dist.mjs` — bouwt `dist/` met alleen publieke
  bestanden (allowlist); Cloudflare publiceert uit `dist/`
- `deploy-pages.mjs` — legacy Direct Upload, niet uitvoeren
