# Regels BBs Solutions — dlc-4-ag2

- Volgorde Ben -> Mother -> ICM -> gereedschap.
- datalabcoach is hoofdbron voor live; dlc-4-ag2 is de
  Antigravity-variant met eigen preview. dlc2 is een aparte
  ICM-testworkspace. Niet parallel bouwen, één bouwer tegelijk.
- Audit eerst alleen rapport, fix pas na Bens expliciete ja.
- Cloudflare is basis/preview/live, GitHub is bron.
  Pages-project `dlc-4-ag2-git` is Git-gekoppeld aan deze repo.
- Nooit direct naar `main` pushen; wijzigingen via branch + PR
  (`feat/`, `fix/` of `docs/` + onderwerp).
- Branch/PR = automatische preview; preview controleren vóór merge.
- Merge naar `main` (squash-only, na Bens go) = automatische
  productie-deploy van `dlc-4-ag2-git`; daarna productie controleren.
- Alleen publieke bestanden in `dist/` via
  `scripts/build-dist.mjs`; interne bestanden zoals STATUS.md,
  AGENTS.md, stages/ en deploy-pages.mjs geven 404.
- Oude Direct Upload-project `dlc-4-ag2` en domeinen niet
  aanraken; `deploy-pages.mjs` is legacy, niet uitvoeren.
- Geen secrets in chat, repo of screenshots. .gitignore bewaakt dit.
- content.json enige bron; content.en.json Engelse variant;
  llms.txt alleen genereren.
- Nederlandse commits, nooit pushen met falende tests.
  Ben merget squash-only.
- Preview before execute.
