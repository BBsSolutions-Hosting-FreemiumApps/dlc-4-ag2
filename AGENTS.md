# AGENTS.md — dlc2 ICM-testworkspace (laag 0)

Lees dit eerst, daarna `CONTEXT.md` en `STATUS.md`.

## Vaste volgorde (Ben, 24 december 2026)
**Ben -> Ben's Mother -> ICM -> gereedschap.**
Ben beslist. Mother (privé repo `bens-mother`) kent zijn verhaal en
verdeelt het werk. Deze repo is de ICM-laag voor datalabcoach als
testworkspace. GitHub is bron/backup, Cloudflare is preview/live.

## Hoofdbron-regel
`datalabcoach` blijft de hoofdbron voor live (datalabcoach.nl).
`dlc2` is alleen ICM-testworkspace: hier wordt de werkwijze getest,
niet parallel gebouwd of gedeployd. Eén bouwer tegelijk.
Vanuit dlc2 deployen alleen na Bens expliciete go én na controle
dat dlc2 niet achterloopt op de hoofdbron.

## Kaart
- `CONTEXT.md` — routing, welke stage openstaat
- `SPEC.md` — contentcontract voor deze site
- `content.json` — enige bron van tekst, beelden en links
- `index.html` — statische voorkant, haalt content.json op met fetch
- `llms.txt` — gegenereerd uit content.json (`generate-llms.py`)
- `STATUS.md` — overdrachtspunt en open punten
- `CHANGELOG.md` — wijzigingen per ronde
- `_config/` — vaste regels en procedure
- `stages/00-inventarisatie/` t/m `stages/05-live/` — contract per stap
- `deploy-pages.mjs` — deploy-script, harde poort: alleen na Bens go
