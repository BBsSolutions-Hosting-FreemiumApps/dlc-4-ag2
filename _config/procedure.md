# Procedure dlc-4-ag2

Stage 00 inventarisatie (rapport) -> 01 startinfo -> 02 voorbereiding
(content.json + routekeuze) -> 03 fase 0 demo -> 04 audit (rapport)
-> 05 live alleen na Bens go + live controle.
Voor dlc-4-ag2 geldt extra: eerst vergelijken met hoofdbron
datalabcoach (variant 004), achterstand benoemen, EN-code niet
weggooien bij het gelijktrekken. Wijzigingen via branch + PR:
branch/PR geeft automatisch een preview van Pages-project
`dlc-4-ag2-git`, preview controleren vóór merge, nooit direct
naar `main`. Merge naar `main` (squash-only, na Bens go) deployt
automatisch naar productie; alleen publieke bestanden komen in
`dist/` via `scripts/build-dist.mjs`, interne bestanden geven
404. Oude Direct Upload-project `dlc-4-ag2` en domeinen niet
aanraken.
