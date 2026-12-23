# CONTEXT.md — routing dlc2

Eén stage tegelijk. Actuele stage staat in `STATUS.md`.
Route: statisch op Cloudflare Pages, content.json als enige bron.
WordPress/Payload zijn hier alleen onderwerp van de coaching,
niet de bouwroute van deze site.

| Stage | Map | Wie | Stop |
|---|---|---|---|
| 0 Inventarisatie | `stages/00-inventarisatie/` | audit-AI, alleen rapport | gedaan 24 dec, zie Mother-rapport |
| 1 Startinfo | `stages/01-startinfo/` | Ben + Muse | Ben bevestigt |
| 2 Voorbereiding | `stages/02-voorbereiding/` | Lumo of Muse | Ben keurt content goed |
| 3 Fase 0 | `stages/03-fase0/` | bouwer die Ben aanwijst | Ben beoordeelt demo |
| 4 Audit | `stages/04-audit/` | AI die niet gebouwd heeft | fix pas na Bens ja |
| 5 Live | `stages/05-live/` | Ben geeft go | live gecontroleerd |

Hoofdbron voor live blijft `datalabcoach`. dlc2 deployt niet
parallel en loopt nooit vóór op de hoofdbron zonder Bens go.
