# CONTEXT.md — routing dlc-4-ag2

Eén stage tegelijk. Actuele stage staat bovenaan `STATUS.md`
(kop "Actuele stage"); daaronder staat elke open ronde met
zijn stage uit de tabel hieronder.
Route: statisch op Cloudflare Pages via Git-koppeling (project
`dlc-4-ag2-git`): branch/PR = automatische preview, merge naar
`main` = automatische productie-deploy, alleen publieke bestanden
in `dist/` via `scripts/build-dist.mjs`. content.json als enige
bron, content.en.json als Engelse variant.
WordPress/Payload zijn hier alleen onderwerp van de coaching,
niet de bouwroute van deze site.

| Stage | Map | Wie | Stop |
|---|---|---|---|
| 0 Inventarisatie | `stages/00-inventarisatie/` | audit-AI, alleen rapport | gedaan 24 dec 2026 |
| 1 Startinfo | `stages/01-startinfo/` | Ben + Muse | Ben bevestigt |
| 2 Voorbereiding | `stages/02-voorbereiding/` | bouwer die Ben aanwijst | Ben keurt content goed |
| 3 Fase 0 | `stages/03-fase0/` | bouwer die Ben aanwijst | Ben beoordeelt demo |
| 4 Audit | `stages/04-audit/` | AI die niet gebouwd heeft | fix pas na Bens ja |
| 5 Live | `stages/05-live/` | Ben geeft go | live gecontroleerd |

Live op datalabcoach.nl staat deze repo (vastgesteld 28 dec 2026), niet
`datalabcoach` (variant 004).
dlc-4-ag2 is de Antigravity-variant met Git-gekoppeld
Pages-project `dlc-4-ag2-git` (productie dlc-4-ag2-git.pages.dev).
Niet parallel bouwen met de hoofdbron-chat, één bouwer tegelijk.
Nooit direct naar `main`: branch + PR, preview controleren vóór
merge, mergen alleen na Bens go. Oude Direct Upload-project
`dlc-4-ag2` en domeinen niet aanraken.
