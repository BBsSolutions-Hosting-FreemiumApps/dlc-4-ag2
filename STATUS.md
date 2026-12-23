# STATUS — dlc2 ICM-testworkspace

Laatst bijgewerkt: 24 december 2026

## Stand
- [x] Stage 00 inventarisatie gedaan als eerste Mother-test
      (rapport in Mother-repo, eigen/002-own/dlc2-test/)
- [x] Ben koos optie A: dlc2 wordt ICM-testworkspace,
      datalabcoach blijft hoofdbron voor live
- [x] ICM-structuur ingericht: AGENTS, CONTEXT, SPEC, _config,
      stages 00-05, .gitignore; README/STATUS bijgewerkt naar de
      echte stand (42 stackTools, content.json via fetch)
- [ ] Eerste echte testronde in dlc2: welke wijziging testen we hier
      vóór hij naar de hoofdbron gaat? Keuze aan Ben.
- [ ] Achterstand op hoofdbron per testronde opnieuw controleren;
      dlc2 loopt niet automatisch mee met live-fixes.

## Harde regels
- Niet deployen vanuit dlc2 zonder Bens expliciete go.
- Eén bouwer tegelijk; geen parallel werk met de hoofdbron-chat.
- noindex blijft aan tot Ben "openbaar" zegt.
