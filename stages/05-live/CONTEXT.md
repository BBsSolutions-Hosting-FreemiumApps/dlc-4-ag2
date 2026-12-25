# Stage 5 — Live

Alleen na Bens expliciete go en na controle tegen hoofdbron
datalabcoach. Livegang loopt via de Git-workflow van
Cloudflare Pages-project `dlc-4-ag2-git`:

- Wijzigingen via branch + PR, nooit direct naar `main`.
  Branch naming: `feat/`, `fix/` of `docs/` + onderwerp.
- Branch/PR = automatische preview-deploy. Controleer de
  preview vóór merge (home, relevante `/pagina/...`-routes,
  taalswitch, 404 op interne bestanden).
- Merge naar `main` (squash-only, na Bens go) = automatische
  productie-deploy naar dlc-4-ag2-git.pages.dev.
- Alleen publieke bestanden komen in `dist/`, via
  `scripts/build-dist.mjs` (allowlist). Interne bestanden zoals
  `STATUS.md`, `AGENTS.md`, `stages/` en `deploy-pages.mjs`
  staan niet in `dist/` en moeten 404 geven.
- Het oude Direct Upload-project `dlc-4-ag2`
  (dlc-4-ag2.bbss.pro) en alle domeinen niet aanraken.
  `deploy-pages.mjs` is legacy: niet uitvoeren.

Output: livecontrole in `STATUS.md` (Stand en Open rondes per
stage). Zonder Bens merge-go gaat er niets naar productie.
