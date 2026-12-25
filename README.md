# datalabcoach.nl — dlc-4-ag2, Antigravity-variant

Lees eerst `AGENTS.md`, daarna `CONTEXT.md` en `STATUS.md`.
Regels, varianten en deploy-afspraken staan alleen in `AGENTS.md`.

1-op-1 coaching om zelf je website, hosting, CMS en persoonlijke
AI-assistent te bouwen en te beheren. Doe het zelf, ik zit ernaast.

## Rol van deze repo
`dlc-4-ag2` is de Antigravity-variant van datalabcoach, met preview
op dlc-4-ag2.bbss.pro. Hoofdbron/live, `dlc2` en de regels: zie
`AGENTS.md`. Actuele stage en open rondes: zie `STATUS.md`.

## Bestanden
- `AGENTS.md` / `CONTEXT.md` — ICM laag 0 en routing
- `SPEC.md` — contentcontract
- `content.json` — enige bron: 6 diensten, 34 termen, 42 stackTools,
  4 tarieven incl. btw
- `content.en.json` — Engelse variant (vertaald in ronde 43;
  restpunten in STATUS.md)
- `content.de.json` / `content.fr.json` / `content.es.json` —
  Duitse, Franse en Spaanse variant (ronde 52)
- `index.html` — statische voorkant, haalt content op met fetch,
  hash-routes, één scherm tegelijk, taalswitch NL/EN/DE/FR/ES
- `pagina/` — statische pagina's per subroute, gegenereerd uit
  content.json met `generate-pages.py`; `sitemap.xml` en
  `robots.txt` erbij
- `llms.txt` — gegenereerd uit content.json met `generate-llms.py`
- `stages/` — contract per stap, `STATUS.md` is het overdrachtspunt
- `deploy-pages.mjs` — alleen na Bens expliciete go:
  `DEPLOY_GO=ja node deploy-pages.mjs`
