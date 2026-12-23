# SPEC — datalabcoach contentcontract (dlc2-test)

- `content.json` is de enige bron. Sleutels: siteSettings, homePage,
  services (6), glossary (34), processSteps (4), pricingTiers (4),
  assistantExamples, assistantTools (4), stackGroups (6),
  freeVsPaid, stackTools (42).
- `index.html` rendert alles uit content.json (fetch), geen copy
  hardcoded in secties. Hash-routes, één scherm tegelijk,
  mobiel/tablet zo min mogelijk scrollen.
- Alle technische termen en tools aanklikbaar naar hun uitlegpagina
  als die info op de site staat.
- `llms.txt` wordt gegenereerd uit content.json, nooit handmatig.
- noindex blijft aan tot Ben "openbaar" zegt.
- Prijzen incl. btw zoals in content.json; niets verzinnen.
- Zichtbare scrollbalk met rode/accent greep aan de rechterrand.
