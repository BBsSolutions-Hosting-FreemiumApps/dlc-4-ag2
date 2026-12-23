# datalabcoach.nl — dlc2 ICM-testworkspace

1-op-1 coaching om zelf je website, hosting, CMS en persoonlijke
AI-assistent te bouwen en te beheren. Doe het zelf, ik zit ernaast.

## Rol van deze repo (Ben, 24 december 2026)
`dlc2` is de ICM-testworkspace voor datalabcoach, ingericht volgens
Ben -> Ben's Mother -> ICM -> gereedschap. De hoofdbron voor live
blijft de repo `datalabcoach` (live op datalabcoach.nl, nog noindex
tot Ben "openbaar" zegt). Vanuit dlc2 wordt niet parallel gebouwd
of gedeployd; één bouwer tegelijk.

## Bestanden
- `AGENTS.md` / `CONTEXT.md` — ICM laag 0 en routing
- `SPEC.md` — contentcontract
- `content.json` — enige bron: 6 diensten, 34 termen, 42 stackTools,
  4 tarieven incl. btw
- `index.html` — statische voorkant, haalt content.json op met fetch,
  hash-routes, één scherm tegelijk
- `llms.txt` — gegenereerd uit content.json met `generate-llms.py`
- `stages/` — contract per stap, `STATUS.md` is het overdrachtspunt
- `deploy-pages.mjs` — alleen gebruiken na Bens expliciete go
