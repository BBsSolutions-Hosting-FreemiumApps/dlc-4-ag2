# SPEC — datalabcoach contentcontract (dlc-4-ag2)

- `content.json` is de enige bron. Sleutels: siteSettings, homePage,
  services (6), glossary (34), processSteps (4), pricingTiers (4),
  assistantExamples, assistantTools (4), stackGroups (6),
  freeVsPaid, stackTools (42).
- `content.en.json`, `content.de.json`, `content.fr.json` en
  `content.es.json` hebben dezelfde sleutels en aantallen en zijn
  de vertaalde varianten. EN is vertaald in ronde 43, DE/FR/ES in
  ronde 52. Bekende EN-restpunten staan in STATUS.md (S-07).
- `funnel` bevat alle teksten van de interactieve voorkant
  (`assets/funnel.js`): keuzehulp, stack-kiezer, AI-demo, voortgang.
  Ids, punten, `costType` en `goals` zijn in alle talen gelijk;
  controleer met `node scripts/check-funnel.mjs`. Prijzen staan
  alleen in `pricingTiers`.
- `leadForm` en `privacy` bevatten alle teksten van het
  contactformulier en de privacypagina (`assets/leads.js`).
  `privacy.version` is in alle talen gelijk en gaat mee met elke
  lead; controleer met `node scripts/check-leads.mjs`.
- `crm` bevat alle teksten en de statussen van het beheerscherm
  `/crm/` (`assets/crm.js`). Status-ids zijn in alle talen gelijk;
  controleer met `node scripts/check-crm.mjs`. `/crm/` blijft ook na
  de opening noindex en krijgt geen link op de publieke site.
- `emails` bevat alle teksten van de automatische e-mails en de
  afmeldpagina. De sleutel staat alleen in content.json: deze e-mails
  zijn altijd Nederlands. Controleer met `node scripts/check-email.mjs`.
- `index.html` rendert alles uit de gekozen content (fetch), geen
  copy hardcoded in secties. UI-teksten (knoppen,
  aria-labels) staan per taal in index.html; bekende Nederlandse
  restpunten in EN-modus staan in STATUS.md (S-07).
  Hash-routes, één scherm tegelijk. Passend schalen vanaf 768px
  (tablet/desktop); op mobiel (<768px) geen schaling maar normaal
  verticaal scrollen op leesbare tekstgrootte, zonder horizontale
  overflow.
- Tekstband vast onderaan boven de footer, woorden aanklikbaar.
  Alle technische termen en tools aanklikbaar naar hun
  uitlegpagina als die info op de site staat.
- Thema's: licht, grijs (lichtgrijs vlak, ook contact/mensentaal),
  warm, omgekeerd, AI. Tekst op het bandvlak gebruikt band-kleuren
  met voldoende contrast (minimaal 4,5:1 voor gewone tekst).
- Taal- en themamenu: handlers eenmalig buiten renderSite
  registreren; ArrowDown/ArrowUp/Home/End/Escape werken, Escape
  zet de focus terug op de menuknop.
- Links naar llms.txt zijn relatief (`./llms.txt`), zodat een
  subpath zoals GitHub Pages /dlc-4-ag2/ ook werkt.
- `llms.txt` wordt gegenereerd uit content.json, nooit handmatig.
- `pagina/<slug>/` wordt gegenereerd uit content.json met
  `generate-pages.py`, nooit handmatig.
- noindex blijft aan tot Ben "openbaar" zegt. De schakelaar is
  `siteSettings.noindex`, alleen in content.json (niet in de
  vertalingen). `generate-pages.py` zet hem door naar index.html,
  `pagina/`, sitemap.xml en robots.txt, `generate-llms.py` naar
  llms.txt. Bewerk die robots-regels en bestanden nooit met de hand.
- Prijzen incl. btw zoals in content.json; niets verzinnen:
  Kickstart €27,50, Boost €135–265, Op afstand €19,50,
  CMS·CRM €250–400. Naam exact: BENjamin Smit van BenBuilds Solutions.
- Zichtbare scrollbalk met rode/accent greep aan de rechterrand.
