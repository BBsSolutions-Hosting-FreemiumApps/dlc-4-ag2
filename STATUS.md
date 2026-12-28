# STATUS — dlc-4-ag2, Antigravity-variant van datalabcoach

Laatst bijgewerkt: 29 december 2026, ronde 83 Google Agenda gemerged (staat nog uit)

## Actuele stage
Actuele stage: 4 Audit — Fase 1 audit-fixes (S-01, S-02, S-03, S-05,
S-06, S-07, S-09, S-12), zie
`stages/04-audit/2026-12-24-fase1/00-besluitentabel.md`.

## Open rondes per stage
Elke open ronde staat hier met één stage (0-5) uit `CONTEXT.md`.
Een nieuwe ronde krijgt eerst hier een regel, dan pas bouwen.

| Ronde | Stand | Stage | Wacht op |
|---|---|---|---|
| Fase 1 audit-fixes | gemerged (PR #61/#62/#64/#65), live via dlc-4-ag2-git | 4 Audit | S-08 besluit |
| S-04 GitHub Pages | geaccepteerde uitzondering (Bens besluit 25 dec 2026) | 4 Audit | — |
| S-08 llms.txt-domein | CHECK | 4 Audit | Bens besluit |
| 57-62 | gemerged, live via dlc-4-ag2-git | 5 Live | — |
| Cloudflare Git-deploy dlc-4-ag2-git | gemerged (PR #66, main d517ce7), productie getest | 5 Live | — |
| Docs Git-workflow gelijktrekken | PR #67 gemerged (squash, main 001cab5), productie-deploy 511a1431 success, productie getest | 5 Live | — |
| Ronde 63 desktop header | PR #69 gemerged (main 62316a6), productie getest | 5 Live | - |
| Ronde 64 menu-paneel | PR #71 gemerged (main 37ae83b), productie getest | 5 Live | - |
| Ronde 65 header/menu | PR #72 gemerged (main b1b7746), productie getest | 5 Live | - |
| Ronde 66 menu/gloed | PR #73 gemerged (main 2f32bd8), productie getest | 5 Live | - |
| Ronde 67 nummering | PR #74 gemerged (main 2a1aabe), productie getest | 5 Live | - |
| Ronde 68 menu/loep | PR #75 gemerged (main 21d9dbe), productie getest | 5 Live | - |
| Ronde 69 sublabels | PR #76 gemerged (main 27e5698), productie getest | 5 Live | - |
| Ronde 70 korte knoppen | PR #77 gemerged (main 1f2125f), productie getest | 5 Live | - |
| Ronde 71 menu-overlay | PR #78 gemerged (main 0039a76) | 5 Live | - |
| Ronde 72 interactieve voorkant (stap 1) | PR #79 gemerged (main c53bd25), productie-deploy geslaagd | 5 Live | - |
| Ronde 73 leadopslag (stap 2) | PR #80 gemerged (main 5c56572), productie-deploy geslaagd | 5 Live | testaanvraag op productie |
| Ronde 74 restpunten (noindex, llms.txt, mailadres) | gemerged met PR #80 (main 5c56572) | 5 Live | - |
| Ronde 75 mini-CRM (stap 3) | PR #81 gemerged (main 30b5d36), productie vraagt om login | 5 Live | inloggen en testlead op productie |
| Ronde 76 e-mailopvolging (stap 4) | PR #82 gemerged (main d20f8ef), vakje zichtbaar op datalabcoach.nl | 5 Live | testaanvraag met echte e-mail, eerste geplande run |
| Ronde 77 assets met versiecode | fix/assets-versie, go van Ben op 28 dec 2026 | 5 Live | - |
| Ronde 78 opvolging in het CRM | feat/crm-opvolgstatus, nog niet gemerged | 5 Live | Bens merge-go |
| Ronde 83 Google Agenda met Meet-link | PR #90 gemerged (squash, main 2073f08), productie-deploy geslaagd, productie gecontroleerd op 29 dec 2026 (alleen lezen, geen intake verstuurd). **Google Agenda staat nog uit**: zonder migratie 0006 en de Google-secrets op productie krijgt een intake de bevestiging met `.ics`, zoals in ronde 82 | 5 Live | Ben: migratie 0006 en de drie Google-secrets zetten op preview en productie (leads/README.md), daarna een echte intake testen. Tot dan lopen de teksten voor: het vakje op /intake/ en de privacytekst (versie 2026-12-29.2) noemen Google Agenda al. Ook open voor Ben: soort Google-account (Workspace of Gmail) en de bijbehorende verwerkersovereenkomst; elke maand oude intake-afspraken uit Google Agenda wissen (leads/README.md) |

Afgerond in stage 5: t/m ronde 62 plus Fase 1, PR #66 en PR #67
(docs Git-workflow), live
via het Git-gekoppelde Pages-project `dlc-4-ag2-git`
(dlc-4-ag2-git.pages.dev, productie-deployment 6c8eba65 op main
d517ce7, getest 25 dec 2026). Het oude Direct Upload-project
`dlc-4-ag2` (dlc-4-ag2.bbss.pro) toont nog de stand t/m PR #55
(4a4b990) en wordt niet meer aangeraakt. Historische vermeldingen
hieronder als "niet live / wacht op upload-go" slaan op die oude
Direct Upload-route en zijn achterhaald door de Git-workflow.

## Stap 1 — Interactieve voorkant (ronde 72, 27 dec 2026)
Status: gemerged (PR #79, main c53bd25), live via dlc-4-ag2-git.
- [x] `#keuzehulp`: 5 vragen, advies is altijd één van de 4 tarieven.
      Prijs, naam en uitleg komen uit `pricingTiers`.
- [x] `#stack-kiezer`: alle 42 `stackTools`, filters op kosten en doel.
- [x] `#ai-demo`: de 4 `assistantExamples`, nagebootst met verzonnen
      gegevens. Er draait geen echte AI en er gaat niets weg.
- [x] `#voortgang`: de 4 `processSteps` afvinken, stand blijft alleen
      in de eigen browser (localStorage `dlc-route`).
- [x] Alle nieuwe teksten in content.json en de EN/DE/FR/ES-varianten.
- [x] Overflow hersteld die al op main stond: header op 320px en
      kostenlijst op Stack, bij de grootste tekststand.
- [ ] Ben: indeling `costType` en `goals` per tool nakijken. Die is
      afgeleid uit de bestaande kostentekst en groep. Nod-bot, Hermes en
      "Bewust gestopt" staan op "Hangt van de inzet af".
- [ ] Ben: DE/FR/ES-teksten laten nalezen door een moedertaalspreker.
- [ ] Ben: wel of niet in het hoofdmenu. Nu te vinden via knoppen op
      Home, Tarief, Stack, Assistent en Aanpak.
- [x] `pagina/*/index.html` heeft noindex sinds ronde 74.
Controle: `node scripts/check-funnel.mjs` (alle 1024 combinaties per
taal) en Chrome-test op dist/: 5 talen, 5 thema's, 320 t/m 1920px,
geen console-fouten, geen overflow, laagste contrast van de nieuwe
onderdelen 4,57:1.

## Stap 2 — Leadopslag (ronde 73, 27 dec 2026)
Status: gemerged (PR #80, main 5c56572). Database-binding en secret
zijn op preview en productie ingesteld: het formulier geeft geen 503.
- [x] Formulier stuurt naar `POST /api/leads` (Pages Function
      `functions/api/leads.js`), opslag in Cloudflare D1.
- [x] Afgeronde keuzehulp en gekozen stackfilters gaan mee; de
      bezoeker ziet boven de knop wat er meegaat.
- [x] Toestemmingsvakje en privacypagina `#privacy` in 5 talen.
- [x] Spamafweer: honeypot, minimale invultijd, 5 per uur per IP.
- [x] Lukt opslaan niet, dan blijft de invoer staan en komt er een
      knop om te mailen.
- [x] Prijzen gelijk aan main in alle 5 talen, noindex op de
      hoofdpagina aan, geen secrets in de wijzigingen.
- [x] D1-binding `LEADS_DB` en secret `LEAD_HASH_SALT` zijn ingesteld.
- [ ] Ben: testaanvraag versturen op productie. Of de tabellen daar
      bestaan is niet gecontroleerd; de tests hieronder zijn lokaal.
- [ ] Ben: privacytekst inhoudelijk goedkeuren en DE/FR/ES laten
      nalezen door een moedertaalspreker.
- [x] Melding bij een nieuwe lead: gebouwd in ronde 76 (nog niet live).
- [x] `llms.txt` en het mailadres op 320px: opgelost in ronde 74.
Controle 27 dec 2026:
- `node scripts/check-leads.mjs` en `check-funnel.mjs`: geslaagd.
- `wrangler pages dev` met lokale D1 en de echte migratie: opslag,
  dubbel versturen, weigeringen, limiet, bewaartermijn, 503 zonder
  instellingen en 404 op interne bestanden geslaagd.
- Eerste Cloudflare-build van de PR mislukte op `with { type: "json" }`
  in de Function (nagebootst met Wrangler 3). Import aangepast; bouwt
  nu met Wrangler 3 en 4.
- Chrome: quiz naar formulier naar D1 in 5 talen, payload gelijk aan
  de opgeslagen rij. Geen overflow op 320 t/m 767px (480 combinaties
  van scherm, breedte, taal en tekstgrootte). Laagste gemeten contrast
  4,57:1 in 5 thema's. Geen onverwachte console-fouten.

## Ronde 77 — Assets met versiecode (28 dec 2026)
- [x] Oorzaak: op datalabcoach.nl kregen scripts en stijlbladen
      `max-age=14400` mee, op pages.dev `max-age=0`. Een browser kon
      het oude `leads.js` dus tot 4 uur blijven gebruiken, zonder het
      vakje voor opvolgmails.
- [x] `build-dist.mjs` zet een versiecode achter elk script en
      stijlblad in `dist/`. De bronbestanden veranderen niet.

## Stap 4 — E-mailopvolging (ronde 76, 28 dec 2026)
Status: gemerged (PR #82, main d20f8ef), live op datalabcoach.nl.
- [x] Bevestiging naar de lead en melding naar Ben, direct na opslag.
- [x] Opvolging na 3 en 7 dagen, alleen met het losse, niet
      aangevinkte vakje en zolang de status `nieuw` is.
- [x] Migratie `0003_email.sql`: wachtrij en logboek in één tabel.
- [x] Beveiligde route `/api/cron/emails`, elk uur aangeroepen door
      `.github/workflows/email-opvolging.yml`. Pages kan zelf niet plannen.
- [x] `/api/unsubscribe`: afmelden met knop of via het mailprogramma.
- [x] Storing bij Resend of ontbrekende migratie: de lead wordt altijd
      opgeslagen.
- [ ] Ben: domein in Resend verifiëren, migratie 0003 draaien en de
      instellingen zetten, zie `leads/README.md`.
- [ ] Ben: testaanvraag op de preview, met echte e-mail.
- [ ] Ben: e-mailteksten, vakje en privacytekst (versie 2026-12-28.2)
      goedkeuren; DE/FR/ES laten nalezen.
- [ ] Ben: bewaartermijn van toestemming bepalen, zie AVG in
      `leads/README.md`.
Controle 28 dec 2026, lokaal: `check-email`, `check-leads`,
`check-crm`, `check-funnel` en `build-dist`. In `wrangler pages dev`
met lokale D1 en een ongeldige sleutel: lead opgeslagen, e-mails
wachten. Chrome: formulier in 5 talen op 320, 390, 768 en 1280px zonder
horizontale overflow.

## Stap 3 — Mini-CRM (ronde 75, 28 dec 2026)
Status: gemerged (PR #81, main 30b5d36).
- [x] Beheerscherm op `/crm/`, zonder link vanaf de publieke site en
      altijd noindex. Het scherm zelf bevat geen gegevens.
- [x] `functions/api/crm/[[path]].js`: alles dicht zonder geldige
      sessie (401) of zonder volledige instellingen (503).
- [x] Inloggen met één willekeurig wachtwoord. Alleen de hash staat als
      secret `CRM_PASSWORD_HASH` in Cloudflare. Sessie van 8 uur in een
      HttpOnly-cookie, 10 inlogpogingen per uur per IP.
- [x] Leadlijst met zoeken, filteren, status (nieuw, gesproken,
      offerte, klant) en notities per lead.
- [x] Migratie `leads/migrations/0002_crm.sql`: notities en sessies.
      Notities worden samen met de lead gewist.
- [x] Teksten in 5 talen, sleutel `crm` in content*.json.
- [ ] Ben, vóór de merge: migratie 0002 draaien en
      `CRM_PASSWORD_HASH` zetten voor preview en productie, zie
      `leads/README.md`. Daarna inloggen op de preview testen.
- [ ] Ben: privacytekst goedkeuren. "Wat we opslaan" noemt nu ook
      status en korte notities, in 5 talen (versie 2026-12-28).
- [ ] Ben: DE/FR/ES laten nalezen door een moedertaalspreker.
Controle 28 dec 2026, lokaal: `node scripts/check-crm.mjs`, de
Function in `wrangler pages dev` met lokale D1, en Chrome op 320 t/m
1440px in 5 talen en 5 thema's: geen overflow en geen onverwachte
console-fouten. Laagste gemeten contrast 5,01:1.

## Ronde 74 — Restpunten (27 dec 2026)
Status: gemerged met PR #80 (main 5c56572).
- [x] Noindex op de hoofdpagina en alle 90 pagina's, met één
      schakelaar: `siteSettings.noindex` in content.json.
- [x] Sitemap is leeg en robots.txt verwijst er niet naar zolang de
      site dicht is. Crawlers blijven toegelaten, anders kunnen ze de
      noindex niet lezen.
- [x] llms.txt gebruikt de korte menunamen (`shortLabel`) en is
      opnieuw gemaakt. Hij was sinds de menurondes niet meer
      gegenereerd, en de generator kende `shortLabel` niet.
- [x] Mailadres op Contact blijft op één regel bij elke tekststand.
- [x] `generate-pages.py` leest en schrijft nu vast UTF-8; op Windows
      liep hij daar op vast.
Controle: generatoren tweemaal (geen verschil), check-funnel,
check-leads, build-dist, en Chrome op dist/ in 5 talen en 5 thema's,
320 t/m 1920px.

### Terugdraaien bij de opening (alleen na Bens "openbaar")
1. Zet in content.json `siteSettings.noindex` op `false`.
2. Draai `python generate-pages.py` en `python generate-llms.py`.
3. Controleer: index.html en de 90 pagina's op `index,follow`, 91
   adressen in sitemap.xml, een Sitemap-regel in robots.txt en geen
   "nog noindex" meer in llms.txt.
4. Commit via branch en PR; merge na Bens go.
Let op: canonical, sitemap en llms.txt wijzen naar datalabcoach.nl.
Neem eerst het domeinbesluit (S-08). De opening is in een losse kopie
geoefend: de sitemap en robots.txt zijn dan gelijk aan die van vóór
deze ronde.

## Stand
- Live op datalabcoach.nl staat deze repo (vastgesteld 28 dec 2026)
  (noindex), niet meer `datalabcoach` variant 004. Antigravity-variant
  met Git-gekoppeld Cloudflare Pages-project `dlc-4-ag2-git`:
  branch/PR = automatische preview, merge naar `main` =
  automatische productie-deploy (dlc-4-ag2-git.pages.dev,
  noindex). Alleen publieke bestanden in `dist/` via
  `scripts/build-dist.mjs`; interne bestanden geven 404. Oude
  Direct Upload-project `dlc-4-ag2` en domeinen niet aanraken.
  `dlc2` is een aparte ICM-testworkspace; Bens datalab.bbss.pro
  blijft ongemoeid.
- S-04 (25 dec 2026): repo publiek + GitHub Pages aan is een
  bewuste keuze van Ben. GitHub Pages publiceert main inclusief
  interne docs; dat is een geaccepteerde uitzondering. Productie
  en preview blijven Cloudflare dlc-4-ag2-git via dist/, waar
  interne bestanden 404 geven. Geen secrets of persoonlijk
  verhaal in de repo.
- Audit 24 dec tegen 004 (main dcf4b2d): content.json en llms.txt
  byte-identiek (6 diensten, 34 termen, 42 tools, 4 tarieven,
  prijzen €27,50 / €135–265 / €19,50 / €250–400 incl. btw).
  Index liep achter op grijs, desktop-fit en compact contact.
- Ben koos ronde 1 optie A: eerst veilig + gelijk aan 004,
  EN daarna afmaken. Extra meegenomen op Bens aanwijzing:
  mobiel geen fitView, taal-/themamenu-bug, llms.txt relatief,
  contrast en toetsenbord in de menu's.
- Stand 25 dec 2026: main op d517ce7 (PR #66). Live via
  dlc-4-ag2-git.pages.dev: actuele main inclusief pagina/ en
  sitemap.xml, getest (home, pagina-routes, EN-switch, 404 op
  STATUS.md/AGENTS.md/stages//deploy-pages.mjs). Alleen het oude
  dlc-4-ag2.bbss.pro loopt achter (t/m ronde 56) en blijft zo.
- Fase 1-audit (24 dec, tegen 114fe2d): rapporten en besluiten in
  `stages/04-audit/2026-12-24-fase1/`; fixes zie Actuele stage.
- Nooit direct naar `main`: branch + PR, preview controleren
  vóór merge, mergen (squash-only) alleen op Bens go, daarna
  productie controleren (desktop, tablet, mobiel, thema's).

## Wat ronde 1 doet
- [x] Docs van dlc2-identiteit naar dlc-4-ag2 herschreven
- [x] deploy-pages.mjs naar project dlc-4-ag2 + domein
      dlc-4-ag2.bbss.pro, content.en.json mee, harde poort
      DEPLOY_GO=ja (zonder go stopt het script, getest)
- [x] Grijs thema licht, bandvlak contrastveilig, formulier-
      toelichting op band-muted
- [x] Compacte CSS uit 004; passend schalen vanaf 768px,
      mobiel normaal scrollen zonder horizontale overflow
- [x] Menu-handlers eenmalig buiten renderSite; pijltjestoetsen,
      Home/End en Escape werken, focus terug op de menuknop
- [x] llms.txt-links relatief (./llms.txt)
- [x] EN-switch behouden

## Controle ronde 1
- JS-syntax ok, content.json/content.en.json geldig (6/34/42),
  llms.txt opnieuw genereren geeft geen verschil.
- Lokale DOM-test (jsdom) alles pass: routes top/werk/assistent/
  mensentaal/aanpak/tarief/contact/stack met inhoud, mobiel geen
  transform op Stack, tekstbandklik N8N naar #tool-n8n, taalmenu
  opent opnieuw na EN- en NL-switch, themamenu idem,
  ArrowDown/Escape met focus, llms-link relatief.
- Niet lokaal gerenderd gecontroleerd: echte layout op desktop/
  tablet/mobiel (geen bruikbare headless browser in deze
  omgeving). Dat gebeurt live na Bens upload-go; tot dan geen
  "gefixt op alle schermen"-claim.

## Open punten
- [x] Ronde 1 squash-gemerged naar main (91589e9) op Bens
      goedkeuring; mergen voortaan altijd squash, nooit normaal
- [x] Ronde 2 hero NL squash-gemerged (main 57adcac), live op
      GitHub Pages desktop gecontroleerd pass; Cloudflare-upload
      gedaan bij livegang 24 dec 2026
- [x] Ronde 3 squash-gemerged (main edfaf29)
- [x] Ronde 4 squash-gemerged (main a641c5d)
- [x] Ronde 5 squash-gemerged (main 0d0c07d)
- [x] Ronde 6 squash-gemerged (main dee2837)
- [x] Ronde 7 squash-gemerged (main 6b25de6)
- [x] Ronde 8 squash-gemerged (main 638ca6a)
- [x] Ronde 9 squash-gemerged (main ec9a03f)
- [x] Ronde 10 squash-gemerged (main 5656864)
- [x] Ronde 11 squash-gemerged (main bdec3db)
- [x] Ronde 12 squash-gemerged (main 8e2dfd9)
- [x] Ronde 13 squash-gemerged (main 2c64e75)
- [x] Ronde 14 squash-gemerged (main ca7b613)
- [x] Ronde 15 squash-gemerged (main 81913ab), live gemeten
      geen overlap op Assistent en Mensentaal
- [x] Ronde 16 squash-gemerged (main 0b6ba6a)
- [x] Ronde 17 squash-gemerged (main 370e23a)
- [x] Ronde 18 squash-gemerged (main 4d4aee2), live gemeten
- [x] Ronde 19 squash-gemerged (main 7d08b47)
- [x] Ronde 20 squash-gemerged (main e06423f)
- [x] Ronde 21 squash-gemerged (main b7046b7)
- [x] Ronde 22 squash-gemerged (main f8c3691)
- [x] Ronde 23 squash-gemerged (main da54d5e)
- [x] Ronde 24 squash-gemerged (main 7400192)
- [x] Ronde 25 squash-gemerged (main d5da3ab)
- [x] Ronde 26 squash-gemerged (main 3ac1ed2)
- [x] Ronde 27 squash-gemerged (main 081a4af)
- [x] Ronde 28 squash-gemerged (main 31ac85c)
- [x] Ronde 29 squash-gemerged (main adaa212)
- [x] Ronde 30 squash-gemerged (main 01e1d96)
- [x] Ronde 31 squash-gemerged (main 7f1a6e6)
- [x] Ronde 32 squash-gemerged (main bb755b9)
- [x] Ronde 33 squash-gemerged (main 5d9ce61)
- [x] Ronde 34 squash-gemerged (main a5a3c88)
- [x] Ronde 35 squash-gemerged (main 6440591)
- [x] Ronde 36 squash-gemerged (main b761f80)
- [x] Ronde 37 squash-gemerged (main 5043653)
- [x] Ronde 38 squash-gemerged (main cb5df92)
- [x] Ronde 39 squash-gemerged (main b6cd8f1)
- [x] Ronde 40 squash-gemerged (main 2cf11d8)
- [x] Ronde 41 squash-gemerged (main 54e517d)
- [x] Ronde 42 squash-gemerged (main 0de74d9)
- [x] Ronde 43 squash-gemerged (main 6d0000f)
- [x] Upload Cloudflare 24 dec 2026 op Bens go (deployment 715127d8), live byte-identiek gecontroleerd
- [x] Ronde 45 squash-gemerged (main af74c82) en geupload
- [x] Ronde 44 alleen docs livegang (main 29242e7)
- [x] Ronde 46 squash-gemerged (main fd33fec) en geupload
- [x] Ronde 47 alleen deploy-script gzip (main bb7c5f4)
- [x] Ronde 48 squash-gemerged (main 114fe2d), live
- [x] Ronde 49-56 squash-gemerged (t/m main 4a4b990), live
- [ ] Ronde 57-62 squash-gemerged (t/m main 78458fd), niet live;
      wacht op Bens upload-go (stage 5)
- [x] EN afgemaakt in ronde 43 (main 6d0000f)
- [x] EN-restpunten (S-07): gefixt in Fase 1 PR 4
      (4 toolnamen + UI-labels EN; DE/FR/ES UI-labels blijven NL zoals nu).
- [x] S-04 geaccepteerde uitzondering (Bens besluit 25 dec
      2026, optie c): repo blijft publiek en GitHub Pages blijft
      aan en publiceert main inclusief interne docs (STATUS.md,
      AGENTS.md, stages/). Bekende, geaccepteerde uitzondering op
      de dist/-regel; op Cloudflare dlc-4-ag2-git blijft de
      404-regel voor interne bestanden gelden. Geen secrets of
      persoonlijke verhaal-inhoud in de repo.
- [ ] llms.txt wijst naar datalabcoach.nl; domein is Bens besluit
      (S-08, CHECK voor Ben)
- [x] Werk-contrast in Grijs gemeten (3,88:1) en in ronde 3
      verhoogd via donkerder muted; placeholders idem
- [ ] Achterstand op hoofdbron per ronde opnieuw controleren;
      deze variant loopt niet automatisch mee met live-fixes

## Harde regels
- Niet deployen/uploaden zonder Bens expliciete go.
- Eén bouwer tegelijk; geen parallel werk met de hoofdbron-chat.
- noindex blijft aan tot Ben "openbaar" zegt.
- Nederlandse commits, Ben merget squash-only.

## Ronde 3 — mobiel, tablet/desktop en contrast (24 dec 2026)
- Bens Chrome-meting op main 57adcac (GitHub Pages): mobiel
  termenindex Mensentaal in kolom van 7,3px, pagina 22.285px hoog;
  tablet/desktop fitView schaalde Mensentaal/Stack/Werk naar
  6,4-8,9px met horizontale overflow; Grijs intro/kaarttekst Werk
  3,88:1 en placeholders 1,23:1. Menu's, toetsenbord, llms-links,
  N8N-klik, 90 routes NL+EN en deploy-poort waren in orde.
- Fix: indexlabel + termenindex grid-column 1/-1; fitView schaalt
  werk/mensentaal/stack nooit meer (normaal scrollen op leesbare
  grootte, alle breedtes); ereader muted/band-muted #1B1916
  (4,69:1 op bg, 5,92:1 op band); placeholders expliciet muted
  met opacity 1.
- Stand 25 dec 2026: squash-gemerged (main edfaf29), live.

## Ronde 4 — twee restpunten (24 dec 2026)
- Mensentaal-index omschrijvingen + label in Licht 2,55:1
  (--muted op donker bandvlak) -> --band-muted, alleen binnen
  .gloss zodat Stack-pagina muted houdt. Licht nu 6,82:1,
  andere thema's 5,92-7,46:1.
- Contact horizontale overflow tablet/desktop (scrollWidth
  1.033/1.704px) door fitView-schaling; tarief-intro desktop
  schaalde naar 10,46px. Contact en tarief schalen nu ook nooit
  meer: normaal scrollen. Alleen assistent, aanpak en detail-
  pagina's houden de korte-pagina-fit.
- Stand 25 dec 2026: squash-gemerged (main a641c5d), live.

## Ronde 5 — band-stijl voor 01/02/04/05 (24 dec 2026)
- Werk, Assistent, Aanpak en Tarief krijgen dezelfde band-vlak
  opzet als Mensentaal: --band over volle breedte, inhoud op
  max-breedte met dezelfde padding, --band-fg/--band-muted tekst,
  --band-line lijnen, koppen op --fs-h2. Content, routes en links
  ongewijzigd; alleen CSS in index.html.
- Nieuw --band-accent per thema voor accenten/links op bandvlak
  (Licht #E87A45 = 6,11:1, was accent 3,39:1). Alle tekst op
  bandvlak nu >= 4,5:1 in Licht/Grijs/Warm/Donker/AI:
  band-fg 6,46-18,78, band-muted 5,92-7,46, band-accent
  5,08-14,99. Mensentaal-index band-muted was al ronde 4.
- fitView schaalt nu geen enkele hoofdpagina meer (assistent en
  aanpak erbij); alleen detailpagina's houden de korte-fit.
  Normaal scrollen op leesbare grootte, geen hover-translate
  op Werk (overflow-risico).
- Stand 25 dec 2026: squash-gemerged (main 0d0c07d), live.

## Ronde 6 — blokkenraster zoals Mensentaal-top (24 dec 2026)
- Werk (6 diensten), Assistent (4 voorbeelden), Aanpak (4 stappen,
  genummerd, bestaande volgorde) en Tarief (4 tarieven met prijs en
  uitleg per blok) in hetzelfde raster als de 6 uitgelichte
  begrippen op Mensentaal: desktop label/kop/intro links sticky,
  rechts max 3 blokken; tablet (<=980px) intro boven 2 blokken;
  mobiel (<=640px) 1 blok per rij. Gap 14px, padding 16/12px,
  border band-line, radius 14px, kop 1,6rem, tekst 0,95rem.
- Assistent-tools blijven aparte groep eronder over volle breedte,
  met logo, links en contactknop in de note. Echt aantal items,
  geen opvulblokken of extra index, niets geschrapt. Mensentaal
  en Contact ongemoeid, kleuren/achtergrond ronde 5 behouden.
- Alleen CSS in index.html. Stand 25 dec 2026: squash-gemerged (main dee2837), live.

## Ronde 7 — assistentblokken aanklikbaar (24 dec 2026)
- De 4 voorbeeldblokken op Assistent zijn nu hele-blok links
  (met "Meer uitleg ->") naar nieuwe detailpagina's
  #voorbeeld-aanvragen-opvangen, #voorbeeld-agenda-en-opvolging,
  #voorbeeld-administratie-klaarzetten en
  #voorbeeld-dagstart-in-een-bericht, in dezelfde detailopzet
  als dienstpagina's: kop, intro, 3 blokken (wat er gebeurt /
  jij houdt de regie / wat je nodig hebt), logo, teruglink en
  intake-knop. Routes in VIEWS opgenomen.
- Content: slug/detailIntro/detailBlocks toegevoegd aan
  assistantExamples in content.json en content.en.json (EN nog
  Nederlands, zoals de voorbeelden al waren; EN afmaken blijft
  aparte ronde). llms.txt opnieuw genereren geeft geen verschil.
- Stand 25 dec 2026: squash-gemerged (main 6b25de6), live.

## Ronde 8 — aanpak-stappen aanklikbaar (24 dec 2026)
- De 4 stappen op Aanpak zijn hele-blok links (nummer, badge,
  kop, tekst, "Meer uitleg ->"), zelfde uitstraling op mobiel,
  tablet en desktop als de assistentblokken, naar nieuwe
  detailpagina's #stap-gratis-intake, #stap-samen-doen,
  #stap-checklist en #stap-zelf-door: kop, intro, 3 blokken,
  logo, teruglink, link naar volgende stap en intake-knop.
- slug/detailIntro/detailBlocks aan processSteps in content.json
  (NL) en content.en.json (EN, stappen waren al vertaald).
  llms.txt opnieuw genereren geeft geen verschil.
- Stand 25 dec 2026: squash-gemerged (main 638ca6a), live.

## Ronde 9 — tariefblokken aanklikbaar (24 dec 2026)
- De 4 tariefblokken zijn hele-blok links (naam, format, tekst,
  highlights, prijs, "Meer uitleg ->"), zelfde uitstraling op
  mobiel/tablet/desktop, naar #tarief-kickstart,
  #tarief-boost-traject, #tarief-op-afstand en #tarief-cms-crm:
  kop, intro, 3 blokken (voor wie / wat je krijgt / prijs en
  stoppen), logo, teruglink en intake-knop. Prijzen exact
  ongewijzigd incl. btw.
- detailIntro/detailBlocks aan pricingTiers in beide JSON's
  (NL+EN); lege EN-highlights meteen gevuld met vertaling.
  llms.txt opnieuw genereren geeft geen verschil.
- Stand 25 dec 2026: squash-gemerged (main ec9a03f), live.

## Ronde 10 — mensentaal-begrippen als blokken (24 dec 2026)
- De 6 uitgelichte begrippen bovenaan Mensentaal zijn nu echte
  blokken zoals op Werk/Assistent/Aanpak/Tarief, ook op mobiel
  (1 per rij): hele-blok link naar de termpagina, zichtbare
  band-rand (was faint --line), kop 1,6rem, plainName-label,
  uitleg en "Meer uitleg ->", hover in band-accent.
- Alleen index.html (render + CSS), geen contentwijziging.
  Termenindex onderaan ongemoeid.
- Stand 25 dec 2026: squash-gemerged (main 5656864), live.

## Ronde 11 — gereedschappen aanklikbaar (24 dec 2026)
- De 4 gereedschappen op Assistent (n8n, Composio, Make.com,
  Zapier) zijn nu blokken zoals de rest (desktop/tablet 2 naast
  elkaar, mobiel 1 per rij) en als geheel aanklikbaar naar hun
  toolpagina via stretched link op "Meer uitleg".
- Links in de tekst (workflows, server, ...) en "Officiele
  website" blijven los aanklikbaar via position+z-index boven
  de stretched link. Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main bdec3db), live.

## Ronde 12 — logo-gedrag + hamburgermenu (24 dec 2026)
- Bezoeklogica: localStorage dlc-visit {date YYYY-MM-DD,
  visitCount} + sessionStorage-vlag; navigeren binnen een
  bezoek telt niet opnieuw, nieuwe dag reset naar 1.
- Logo: op Home bovenaan -> Contact; voorbij hero/bovengedeelte
  (kop onder header) -> soepel naar boven (reduced-motion
  gerespecteerd, scroll in #app); andere pagina's bovenaan ->
  Home bij 1e bezoek van de dag, Contact vanaf 2e bezoek.
  href/aria-label dynamisch: Naar contact / Terug naar boven /
  Naar home. Listeners eenmalig buiten renderSite.
- Mobiel (<=720px): hamburgermenu i.p.v. horizontale navrij,
  Home als vaste laatste link onderin; sluiten via link,
  buitenklik of Escape. Desktop ongewijzigd.
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main 8e2dfd9), live.

## Ronde 13 — mensentaal zonder onderstreping (24 dec 2026)
- Bens screenshot: alle tekst in de 6 mensentaal-blokken was
  onderstreept omdat het hele blok een link is en de algemene
  termlink-stijl doorwerkte. Nu text-decoration:none op a.term
  en kinderen; hover/rand/Meer uitleg-kleur ongewijzigd.
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main 2c64e75), live.

## Ronde 14 — termenindex rechts (24 dec 2026)
- Bens screenshot (Firefox desktop): termenindex liep volle
  breedte door de sticky kop links heen bij scrollen.
- Desktop >980px: label + index in rechterkolom (5/-1) onder
  de 6 blokken, index 3 kolommen. Tablet/mobiel ongewijzigd
  volle breedte (kop daar niet sticky).
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main ca7b613), live.

## Ronde 15 — assistent rechts (24 dec 2026)
- Bens screenshots EN: 02 Assistent en 03 Mensentaal liepen
  door elkaar; 01/04/05 goed, niets aan doen.
- Zelfde oorzaak als ronde 14: label + gereedschappen + note
  volle breedte onder sticky kop. Desktop >980px nu rechter-
  kolom 5/-1 onder de voorbeeldblokken. Tablet/mobiel gelijk.
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main 81913ab), live.

## Ronde 16 — tarief 4 naast elkaar (24 dec 2026)
- Ben: op elke desktop/laptop de 4 tariefblokken naast elkaar
  (was 3+1 in rechterkolom).
- Desktop >980px: fare volle breedte, 4 kolommen; kop erboven
  niet sticky (anders overlap eerste blok). Note volle breedte.
  Tablet 2, mobiel 1 ongewijzigd. Prijzen exact ongewijzigd.
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main 0b6ba6a), live.

## Ronde 17 — witruimte kop (24 dec 2026)
- Ben: onder 'slaapt.' meer witruimte naar 'Jij blijft de baas.'
- Tweede zin (em) in sectiekoppen als blok met margin-top .22em,
  alle pagina's gelijk. Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 370e23a), live.

## Ronde 18 — assistent 90vh (24 dec 2026)
- Ben: alleen deze pagina; linkerkant op elke desktop 90vh,
  alle tekst leesbaar in een scherm; rechts blokken in
  2 kolommen zoals gereedschappen eronder.
- Kop hoogte min(90vh, scherm min header/band), verticaal
  gecentreerd, kopgrootte hoogtebewust, intro compacter.
  Voorbeeldblokken 2 kolommen. Tablet/mobiel ongewijzigd.
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main 4d4aee2), live.

## Ronde 19 — menu hernoemen (24 dec 2026)
- Ben: 01 Werk wordt Leer (EN Learn), 03 Mensentaal wordt
  Jargon (ook EN). Routes/hrefs ongewijzigd (#werk, #mensentaal).
- Nav + eyebrows in beide JSON's, termlabel in index.html.
- Stand 25 dec 2026: squash-gemerged (main 7d08b47), live.

## Ronde 20 — Zelf verder (24 dec 2026)
- Ben: 'Zelf door' op 2 plekken vervangen door 'Zelf verder'
  (aanpak-blok + stapkop, zelfde titelveld). Slug/route
  #stap-zelf-door ongewijzigd.
- Alleen content.json. Stand 25 dec 2026: squash-gemerged (main e06423f), live.

## Ronde 21 — assistent bovenaan + Lessen (24 dec 2026)
- Ben: niet zoveel witruimte boven de assistenttekst;
  01 Leer wordt 01 Lessen (EN Lessons).
- Kop bovenaan uitgelijnd i.p.v. verticaal gecentreerd,
  label/intro links. 90vh en 2 kolommen behouden.
- Stand 25 dec 2026: squash-gemerged (main b7046b7), live.

## Ronde 22 — termenindex alfabetisch (24 dec 2026)
- Ben: termen onder Domein/Hosting/Server op alfabetische
  volgorde. Index sorteert nu op termnaam (NL); de 6
  uitgelichte blokken bovenaan ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main f8c3691), live.

## Ronde 23 — contact formulier halverwege (24 dec 2026)
- Ben: formulier mag halverwege het scherm starten, nu
  teveel witruimte links ervan.
- Desktop: tekst links 5 kolommen, feiten+formulier vanaf
  kolom 6 (midden) tot rechts. Tablet/mobiel ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main da54d5e), live.

## Ronde 24 — menu omgewisseld (24 dec 2026)
- Ben: 02 Assistent wordt 03, 03 Jargon wordt 02.
- Menuvolgorde en paginalabels omgewisseld, links gelijk.
- Stand 25 dec 2026: squash-gemerged (main 7400192), live.

## Ronde 25 — tarief titel gecentreerd (24 dec 2026)
- Ben: op 05 de titel/hero over hele breedte gecentreerd
  in plaats van links uitgelijnd.
- Label, kop en intro gecentreerd; blokken ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main d5da3ab), live.

## Ronde 26 — regelruimte kop (24 dec 2026)
- Ben: tussen 'In volgorde' en 'van pijn.' iets meer
  witruimte. Regelafstand tweede kopzin ruimer (1.12),
  gelijk op alle sectiekoppen.
- Stand 25 dec 2026: squash-gemerged (main 3ac1ed2), live.

## Ronde 27 — aanpak zoals tarief (24 dec 2026)
- Ben: pagina 4 op dezelfde manier met blokken en hero
  als pagina 5.
- Titel gecentreerd over hele breedte, 4 stappen op
  desktop naast elkaar over volle breedte.
- Stand 25 dec 2026: squash-gemerged (main 081a4af), live.

## Ronde 28 — tarief voetnoot gecentreerd (24 dec 2026)
- Ben: 'Twijfel je? Begin met de gratis intake...' net
  zoals hero-tekst over hele breedte en gecentreerd.
- Voetnoot onder tariefblokken volle breedte gecentreerd.
- Stand 25 dec 2026: squash-gemerged (main 31ac85c), live.

## Ronde 29 — footer bij scrollen (24 dec 2026)
- Ben: footer niet zichtbaar in begin/hero, pas als je
  scrollt sticky; header verkleint maar blijft sticky.
- Footer verborgen bovenin, schuift in zodra #app
  scrollt; header 62 naar 46px, logo kleiner.
- Tekstband blijft altijd zichtbaar.
- Stand 25 dec 2026: squash-gemerged (main adaa212), live.

## Ronde 30 — labels aanpak tarief weg (24 dec 2026)
- Ben: '04 — Aanpak' en '05 — Tarief' bovenin weg,
  neemt te veel ruimte in.
- Alleen die twee labels verborgen, rest ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main 01e1d96), live.

## Ronde 31 — lessen hover-rand (24 dec 2026)
- Ben: bij pagina 1 moeten blokken ook oranje randje
  krijgen als je erover zweeft, zoals andere pagina's.
- Werk/Lessen-blokken hover/focus oranje rand + kop.
- Stand 25 dec 2026: squash-gemerged (main 7f1a6e6), live.

## Ronde 32 — voetnoot + menunummers (24 dec 2026)
- Ben terecht: tarief-voetnoot stond nog smal links.
  Oorzaak: p in eerste gridkolom van de note.
- p nu grid-column 1/-1 volle breedte gecentreerd.
- Menunummers: 02 Jargon, 03 Assistent (codes omgewisseld).
- Stand 25 dec 2026: squash-gemerged (main bb755b9), live.

## Ronde 33 — tarief-intro nieuwe regel (24 dec 2026)
- Ben: tweede zin intro op nieuwe regel, geen letterlijke br.
- Intro NL+EN met regeleinde, pre-line, breder (92ch).
- Stand 25 dec 2026: squash-gemerged (main 5d9ce61), live.

## Ronde 34 — licht overal + home midden (24 dec 2026)
- Ben: bij Licht moeten 01 t/m 06 ook licht zijn,
  niet alleen home. Bandvlak Licht nu licht creme,
  donkere tekst, contrast >=4,75:1.
- Home-tekst links verticaal in het midden,
  evenveel witruimte boven als onder, zoals Engels.
- Stand 25 dec 2026: squash-gemerged (main a5a3c88), live.

## Ronde 35 — korte pagina's scrollbaar (24 dec 2026)
- Ben: pagina's zonder scroll toch scrollbaar maken,
  zodat scrollen bij de zichtbare footer uitkomt;
  bovenin blijft footer verborgen.
- Elke view minimaal schermhoogte + 150px.
- Stand 25 dec 2026: squash-gemerged (main 6440591), live.

## Ronde 36 — logo-klik op scrollpositie (24 dec 2026)
- Ben: kop-zichtbaarheid werkt niet bij sticky kop
  (Assistent/Jargon desktop) en korte pagina's
  (Contact desktop/tablet, Home mobiel).
- Nu echte scrollTop van #app: gescrold = terug
  naar boven op zelfde pagina; bovenaan normale
  actie (Home->Contact, 1e bezoek->Home,
  vanaf 2e bezoek->Contact, dagreset).
- href/aria-label dynamisch; hamburger, rasters,
  inhoud en routes ongemoeid.
- Stand 25 dec 2026: squash-gemerged (main b761f80), live.

## Ronde 37 — tekstband rustiger na klik (24 dec 2026)
- Ben: na klik op link in tekstband blijft band
  zichtbaar doorlopen op halve snelheid; Home
  weer normaal; geen stop/verspringen.
- playbackRate 0,5 op de marquee-animatie
  (geen duration-wissel, dus geen sprong).
- Reduced-motion blijft stilstaan; links, positie,
  logo en layouts ongemoeid.
- Stand 25 dec 2026: squash-gemerged (main 5043653), live.

## Ronde 38 — mobiele header 3 kolommen (24 dec 2026)
- Ben: <=768px links thema, midden logo+hamburger
  als een pil, rechts taal; desktop/tablet gelijk.
- Grid 1fr auto 1fr, knoppen 44px, menu's binnen
  scherm, Home onderin mobiel menu.
- Getest 375x667 + desktop/tablet in Chromium:
  18 checks pass, screenshots gemaakt.
- Stand 25 dec 2026: squash-gemerged (main cb5df92), live.

## Ronde 39 — tekstband alfabetisch (24 dec 2026)
- Marquee-woorden sorteren op label (nl) bij render.
- Stand 25 dec 2026: squash-gemerged (main b6cd8f1), live.

## Ronde 40 — tekstband zelf bewegen (24 dec 2026)
- JS-offset i.p.v. CSS-animatie; swipe/sleep/wheel.
- Pauze tijdens beweging, verder vanaf positie.
- Sleep >6px onderdrukt klik; geen scrollbar/overflow.
- Getest Chromium desktop+mobiel: 18 checks pass.
- Stand 25 dec 2026: squash-gemerged (main 2cf11d8), live.

## Ronde 41 — brekende punten Devin-audit (24 dec 2026)
- fitView uit op detailpagina's, tablet-header krimpt.
- Scrollruimte tot footer op korte routes.
- Tekstband pointer-capture, Lessen heel klikbaar,
  logo-href in scrollstand = huidige route.
- Getest Chromium: 24 checks pass.
- Stand 25 dec 2026: squash-gemerged (main 54e517d), live.

## Ronde 42 — nette punten Devin-audit (24 dec 2026)
- llms Zelf verder uit content.json, favicon inline.
- Dode code weg, accentcontrast Licht 5,22 Grijs 4,57.
- Mobiele header krimpt 62 naar 54px bij scrollen.
- Stand 25 dec 2026: squash-gemerged (main 0de74d9), live.

## Ronde 43 — EN afmaken (24 dec 2026)
- Alle secties content.en.json Engels; UI-teksten
  taalafhankelijk in index.html.
- Getest Chromium desktop+mobiel: 34 checks pass.
- Stand 25 dec 2026: squash-gemerged (main 6d0000f), live.

## Ronde 44 — livegang Cloudflare (24 dec 2026)
- Alleen docs (PR #44, main 29242e7).
- Op Bens go geupload naar dlc-4-ag2.bbss.pro.
- index/content/content.en/llms live byte-identiek.
- noindex blijft; datalabcoach.nl ongemoeid.

## Ronde 45 — witruimte Assistent (24 dec 2026)
- Kop beslaat alle rijen desktop, rechterkolom doorlopend.
- Gap kaarten-subkopje 421/480 naar 32px; Mensentaal 84 naar 32px.
- Getest NL+EN 4 viewports: 16 checks pass.
- Stand 25 dec 2026: squash-gemerged (main af74c82), live.

## Ronde 46 — tekstgrootte-knop (24 dec 2026)
- -/+ met 5 standen 0/+1/+2+/+3++/++IV++ (88-125%).
- Standaard +2+, localStorage, aria-labels NL/EN.
- Header desktop/tablet, mobiel pil rechtsonder.
- Getest 3 viewports incl ++IV++ overflow: pass.
- Stand 25 dec 2026: squash-gemerged (main fd33fec), live.

## Ronde 47 — deploy-script gzip (24 dec 2026)
- deploy-pages.mjs gzipt assets tegen E2BIG; geen sitebestand.
- Stand 25 dec 2026: squash-gemerged (main bb7c5f4).

## Ronde 48 — header alle formaten (24 dec 2026)
- 3 kolommen overal, nav alleen via hamburger, Home onderin.
- Bovenaan logo+hamburger menu; gescrold logo Contact.
- Getest 4 viewports: 48 checks pass.
- Stand 25 dec 2026: squash-gemerged (main 114fe2d), live.

## Ronde 49 — menu groter gecentreerd (25 dec 2026)
- Menu breder, teksten gecentreerd en groter.
- 02 Jargon sub onder 01, 05 Tarief sub onder 04.
- Getest desktop+mobiel: pass.
- Stand 25 dec 2026: squash-gemerged (main ebd7eb6), live.

## Ronde 50 — tekstband klik + snelheid (25 dec 2026)
- Pointer-capture pas na sleep; klik op woord werkt weer.
- Snelheid 145 naar 95px/s desktop, 132 naar 86 mobiel.
- Getest klik + sleep desktop/mobiel: pass.
- Stand 25 dec 2026: squash-gemerged (main a8436b3), live.

## Ronde 51 — meer-uitleg gelijk (25 dec 2026)
- MEER UITLEG onderaan gelijk in alle kaarten.
- Getest 5 pagina's desktop: go-bottoms per rij gelijk.
- Stand 25 dec 2026: squash-gemerged (main dcfdc93), live.

## Ronde 52 — DE/FR/ES (25 dec 2026)
- content.de/fr/es.json volledig vertaald, UI-teksten mee.
- Taalswitch NL/EN/DE/FR/ES met vlaggen, onthouden.
- Deploy neemt 3 nieuwe JSON's mee.
- Getest 3 talen desktop: pass, prijzen exact.
- Stand 25 dec 2026: squash-gemerged (main b7e6a9f), live.

## Ronde 53 — menu strepen (25 dec 2026)
- 1 streep boven 01, 1 boven Home, 1 onder Home.
- Stand 25 dec 2026: squash-gemerged (main b7e6a9f), live.

## Ronde 54 — logo, palet, robots (25 dec 2026)
- Logo header/footer helft groter.
- Desktop start tekstgrootte +3++.
- Kleurpalet 5 zichtbaar in header, knippert tot keuze.
- Grijs thema kaders donkerder/zichtbaar.
- robots.txt exact Bens tekst, deploy neemt mee.
- Getest 4 viewports: pass.
- Stand 25 dec 2026: squash-gemerged (main db9bcfb), live.

## Ronde 55 — JSON-LD (25 dec 2026)
- Schema.org Organization, Person, Service, FAQPage.
- FAQ uit 6 mensentaal-begrippen, offers met prijzen.
- Getest: parseert, geen JS-fouten.
- Stand 25 dec 2026: squash-gemerged (main c8db5d6), live.

## Ronde 56 — logo, vlag, palet (25 dec 2026)
- Logo header/footer nog 1,5x groter (68/90px).
- Tekstgrootte 6e stand ++V+++ (140%).
- Vlag 33% groter, vullend in vierkant.
- Palet: licht submenu onder grijs, ai onder donker.
- Getest 4 viewports: pass.
- Stand 25 dec 2026: squash-gemerged (main 4a4b990), live.

## Ronde 57 — switches, menu, echte pagina's (25 dec 2026)
- Tekstgrootte links van vlag; taal+vergroot ook in footer.
- Palet: licht/ai verborgen, uitklapbaar onder grijs/donker.
- Menu: 02/05 verborgen, pijl bij 01/04 klapt uit, rechts versprongen.
- Header gescrold: alles boven de lijn.
- 90 echte statische pagina's /pagina/<slug>/ + sitemap.xml.
- Getest: pass. Stand 25 dec 2026: squash-gemerged (main faee3e8), niet live; wacht op Bens upload-go.

## Ronde 58 — mobiel/tablet (25 dec 2026)
- Footer pas zichtbaar helemaal onderaan (<=980px).
- Taalswitch bovenin hamburgermenu, niet los in header.
- +/- helemaal links, kleur knippert en klapt uit.
- Getest 375/820/1440: pass.
- Stand 25 dec 2026: squash-gemerged (main 7f6f844), niet live; wacht op Bens upload-go.

## Ronde 59 — menu blijft open (25 dec 2026)
- Scrollen sluit menu niet meer; menu scrollbaar in header.
- Getest mobiel: open na scroll. Stand 25 dec 2026: squash-gemerged (main 3872495), niet live; wacht op Bens upload-go.

## Ronde 60 — +/- kleiner, kleur links (25 dec 2026)
- Mobiel/tablet +/- 78%, kleurswitch links ervan.
- Deploy uploadt in batches (minder goedkeuringskaarten).
- Stand 25 dec 2026: squash-gemerged (main 318f0c7), niet live; wacht op Bens upload-go.

## Ronde 61 — mobiel header (25 dec 2026)
- Hamburger weer in beeld, alle 5 kleuren boven header.
- Getest 375px. Stand 25 dec 2026: squash-gemerged (main 78458fd), niet live; wacht op Bens upload-go.

## Ronde 62 — hero-zin weg mobiel/tablet (25 dec 2026)
- Stand 25 dec 2026: squash-gemerged (main 78458fd), niet live; wacht op Bens upload-go.
