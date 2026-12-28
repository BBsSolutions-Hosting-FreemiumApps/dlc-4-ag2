# CHANGELOG — datalabcoach.nl

## 28 dec 2026 — Ronde 83: Google Agenda met Meet-link bij intake
- Nieuwe stap `agenda` in `email_queue` (migratie `0006_agenda.sql`):
  na het vastleggen van het moment in D1 maakt `leads/agenda.js` via de
  Google Calendar API een agenda-item (OAuth refresh token uit secrets),
  met vast id op basis van het lead-id, Europe/Amsterdam, Google Meet
  (`hangoutsMeet`) en `sendUpdates=all`. De Meet-status wordt
  gecontroleerd en zo nodig teruggelezen; `google_event_id` en
  `meet_url` staan bij de lead.
- De bevestiging wacht op die stap. Lukt Google, dan bevat de mail de
  Meet-link en geen `.ics`. Bij `invalid_grant`, een definitieve fout
  of drie mislukte pogingen gaat de mail met `intake-datalabcoach.ics`
  (`METHOD:PUBLISH`) en krijgt Ben de melding `agendafout`.
- Zonder Google-secrets of zonder migratie 0006 blijft alles zoals in
  ronde 82. De leadopslag hangt nergens van Google af.
- Teksten in `content.json` > `emails` (`meetLink`, `googleInvite`,
  `agenda`, `agendafout`). Instellen: `leads/README.md`.
- `scripts/check-email.mjs`: Google nagebootst; tests voor 409 in D1,
  409 bij Google (zelfde id), `invalid_grant`, tijdelijke storing,
  Meet-status en ontbrekende migratie.
- 29 dec: privacytekst in alle vijf talen noemt Google Agenda en Google
  Meet bij een intake met moment (wat we opslaan, waar het staat);
  `privacy.version` is nu `2026-12-29.1`. `/intake/` belooft geen
  bevestiging "binnen 1 werkdag" meer, maar een directe bevestiging per
  e-mail (`intake.intro`, `intake.done`).
- 29 dec, na de AVG-check (`privacy.version` nu `2026-12-29.2`):
  - De ingesloten Google-kalender is van `/intake/` af (HTML, CSS, JS,
    `frame-src` uit de CSP in `_headers`, drie sleutels uit
    `content.json` > `intake`). De pagina laadt niets meer van Google;
    bezette momenten komen al uit `/api/intake/availability`. Het
    formulier staat nu in één kolom, naam en e-mailadres naast elkaar.
  - Privacytekst, vijf talen: grondslag is toestemming via het vakje,
    ook voor het plannen van de intake; doorgifte naar de Verenigde
    Staten met als waarborg het EU-VS Data Privacy Framework
    (Cloudflare, Resend, Google) en de standaardcontractbepalingen bij
    Cloudflare en Resend; de intake-afspraak in Google Agenda wordt met
    de hand verwijderd, uiterlijk twaalf maanden na het gesprek.
  - `/intake/` heeft een eigen tekst bij het toestemmingsvakje
    (`intake.consent`) die Google Agenda en de uitnodiging noemt.
  - `leads/README.md`: maandelijkse opruimroutine voor Google Agenda en
    jaarlijkse controle van de Data Privacy Framework-lijst.

## 28 dec 2026 — Ronde 82: agenda-uitnodiging (.ics) bij intake
- Nieuw `leads/ics.js`: maakt een geldige VCALENDAR/VEVENT (RFC 5545)
  uit `intake_slot`, 20 minuten, TZID Europe/Amsterdam met VTIMEZONE,
  naam en e-mail; regels gevouwen op 75 bytes. Geen Google Cloud nodig.
- `leads/email.js`: alleen de bevestiging bij een intake met slot krijgt
  `intake-datalabcoach.ics` (`text/calendar`) mee via Resend,
  organisator/afzender Benjamin Smit. Gewone aanvragen en meldingen
  zonder bijlage. Mislukt het opbouwen, dan gaat de mail zonder bijlage;
  leadopslag en CRM-opvolging blijven ongemoeid.
- `scripts/check-email.mjs`: test op BEGIN:VCALENDAR, DTSTART, DTEND,
  SUMMARY, UID, vouwing, ongeldig slot en geen bijlage bij gewone leads.

## 28 dec 2026 — Ronde 80: intake-beschikbaarheid
- Intake alleen op werkdagen 17:30-19:30, blokken van 20 min intake
  + 10 min buffer: starttijden 17:30, 18:00, 18:30, 19:00. Centraal in
  `content.json` > `intake` en server-side gecontroleerd in
  `POST /api/leads` (lokale tijd Europe/Amsterdam).
- Dubbele boeking of bufferoverlap geweigerd met 409 `slot_taken`
  (geen 500); migratie `0005_intake_uniek.sql` (unieke index, alleen
  waar `intake_slot` gevuld is).
- Nieuw `GET /api/intake/availability`: bezette momenten, zonder
  persoonsgegevens. `/intake/` schakelt bezette en overlappende slots
  uit, bij laden en direct na een aanvraag. Labels tonen 20 + 10 min.
  ## 28 dec 2026 — Ronde 81: naam Benjamin Smit
- Overal "BENjamin" → "Benjamin": `AGENTS.md`, `SPEC.md`, de vijf
  content-bestanden, `index.html`, `intake/`, `llms.txt`, de
  generators en de gegenereerde `pagina/`-routes. Alleen tekst.

## 28 dec 2026 — Ronde 79: mails, afsluiter en intakemoment
- Afzender en afsluiter van de mails: "Benjamin Smit" (was "BENjamin").
- Bevestiging en melding noemen bij een intake het gekozen moment,
  bv. "dinsdag 12 januari 2027 om 10:30 (Europe/Amsterdam)". Zonder
  slot komt er geen regel. Tekst in `content.json` > `emails.intakeSlot`.
- Geen schemawijziging.

## 28 dec 2026 — Ronde 77: assets met versiecode
- Scripts en stijlbladen krijgen in `dist/` een versiecode, zodat een
  wijziging op datalabcoach.nl direct zichtbaar is.
- Docs: datalabcoach.nl hangt nu aan `dlc-4-ag2-git`.

## 28 dec 2026 — Ronde 76: e-mailopvolging (stap 4)
- Bevestiging naar de lead en melding naar Ben via Resend
  (`leads/email.js`). Een storing blokkeert het opslaan niet.
- Los vakje voor opvolging na 3 en 7 dagen, in vijf talen.
- Migratie `0003_email.sql`, routes `/api/cron/emails` en
  `/api/unsubscribe`, en een GitHub-taak die elk uur verwerkt.
- E-mailteksten in content.json, sleutel `emails`.
- Privacytekst noemt Resend en de opvolging (versie 2026-12-28.2).
- Controle: `scripts/check-email.mjs`.

## 28 dec 2026 — Ronde 75: mini-CRM (stap 3)
- Beveiligd beheerscherm op `/crm/` met leadlijst, zoeken, filter,
  status en notities. API in `functions/api/crm/[[path]].js`.
- Migratie `0002_crm.sql`, secret `CRM_PASSWORD_HASH` en
  `scripts/crm-wachtwoord.mjs` om het wachtwoord te maken.
- `_headers` met strikte beveiligingsheaders voor `/crm/`.
- Privacytekst noemt status en notities (versie 2026-12-28).
- Controle: `scripts/check-crm.mjs`.

## 27 dec 2026 — Ronde 74: restpunten
- Hele site noindex via `siteSettings.noindex` in content.json.
  Sitemap leeg en geen verwijzing in robots.txt tot de opening.
- llms.txt opnieuw gemaakt met de korte menunamen.
- Mailadres op Contact breekt niet meer af bij de grootste tekst.
- `generate-pages.py` werkt nu ook op Windows (UTF-8) en maakt ook
  robots.txt en de robots-regel in index.html.

## 27 dec 2026 — Ronde 73: leadopslag (stap 2)
- Contactformulier slaat aanvragen op via `functions/api/leads.js`
  in Cloudflare D1, met keuzehulp en stackkeuze erbij. Mailen blijft
  mogelijk als opslaan niet lukt.
- Toestemming en privacypagina `#privacy` in vijf talen. Teksten in
  content*.json, sleutels `leadForm` en `privacy`.
- Spamafweer en bewaartermijn van 365 dagen (niet voor klanten).
- Instellen en beheren: `leads/README.md`. Controle:
  `scripts/check-leads.mjs`.

## 27 dec 2026 — Ronde 72: interactieve voorkant (stap 1)
- Vier nieuwe schermen: keuzehulp, stack-kiezer, AI-demo en
  voortgang, in `assets/funnel.js` en `assets/funnel.css`.
- Teksten in content.json en de vier vertalingen, sleutel `funnel`.
  `stackTools` heeft nu per tool `costType` en `goals`.
- Knoppen ernaartoe op Home, Tarief, Stack, Assistent en Aanpak.
- Geen horizontale overflow meer op smalle schermen bij de
  grootste tekststand (header en kostenlijst op Stack).
- Nieuw: `scripts/check-funnel.mjs` controleert talen en advies.

## 26 dec 2026 — Ronde 71: +/- niet door menu heen
- Tekstgrootte-knoppen verbergen zodra het menu open staat,
  op alle formaten. Menu sluiten brengt ze terug.

## 25 dec 2026 — Ronde 70: korte knoptekst, lange subtekst
- Uitklapknoppen kort: Lessen, AI / chatbot, Gratis intake.
  Aanklikken klapt de lange subtekst uit zoals ronde 69.
- Alle 5 talen vertaald. Mobiel wrappen lange subteksten
  netjes over twee regels.

## 25 dec 2026 — Ronde 69: sublabels gelijk aan hero-knoppen
- 01.1 Bekijk wat je leert, 02.1 AI (concierge werknemer)
  assistent / Chatbot, 03.1 Plan gratis intake (20 minuten).
- Uitklapknoppen tonen dezelfde tekst. Alleen NL aangepast;
  andere talen houden hun vertaling.

## 25 dec 2026 — Ronde 68: vergrootglas boven +/-, subs ingeklapt
- Vergrootglas staat boven de +/- zoals KLEUR boven de
  bolletjes.
- Menu: hoofditems 01 Aanpak, 02 Jargon, 03 Tarief met
  pijl-naar-rechts voor het cijfer; subs 01.1 Lessen,
  02.1 Assistent, 03.1 Contact niet direct zichtbaar,
  uitklappen met pijl-naar-onder die de subpagina noemt.
- Paginalabels volgen dezelfde nummering, alle 5 talen.

## 25 dec 2026 — Ronde 67: nummering menu en paginalabels logisch
- Menuvolgorde bepaalt nummering: 01 Aanpak, 02 Lessen,
  03 Jargon, 04 Assistent, 05 Tarief, 06 Contact.
- Zelfde nummers in paginalabels (eyebrows), alle 5 talen.

## 25 dec 2026 — Ronde 66: menu-herindeling + oranje gloed in grijs thema
- Menu: Aanpak met Lessen eronder, Jargon met Assistent
  eronder, Tarief met Contact eronder; subs altijd zichtbaar.
  Hero-CTA's gaan al direct naar Lessen/Assistent/Contact.
- Grijs thema: oranje gloedrand om blokken bij hover/klik,
  overal op de site op dezelfde manier.

## 25 dec 2026 — Ronde 65: KLEUR boven bolletjes, loep bij tekstgrootte, menu sluit bij scroll
- Desktop: woord KLEUR staat boven de kleurbolletjes, het
  palet staat meer naar links met meer lucht tot de
  tekstgrootte.
- Tekstgrootte helemaal rechts met loep-met-A-icoon ervoor:
  tekst vergroten/verkleinen, geen zoekicoon (zoeken/chatbot
  komt later apart).
- Uitgeklapt menu verdwijnt zodra je scrolt, zoals eerder
  afgesproken (vervangt ronde 59).

## 25 dec 2026 — Ronde 64: menu als dicht paneel
- Uitgeklapt hamburgermenu heeft nu een eigen dichte
  achtergrond met rand en schaduw. Bij scrollen met open
  menu scheen de pagina door de menuregels heen (screenshot
  Ben); dat is nu weg. Menu blijft open tijdens scrollen.

## 25 dec 2026 — Tekstgrootte-label ++V+++
- Grootste tekstgrootte-stand heet nu ++V+++ (was ++V++++),
  zelfde 140%. Alleen het label verandert.

## 25 dec 2026 — Ronde 63: desktop header vlag links, kleur rechts
- Desktop (>980px): vlag/taalswitch links, kleurpalet en
  tekstgrootte (- ++IV++ +) rechts als één nette groep, geen
  overlap meer linksboven. Tablet/mobiel ongewijzigd.

## 25 dec 2026 — Docs: S-04 als geaccepteerde uitzondering vastgelegd
- Bens besluit optie c: repo blijft publiek, GitHub Pages blijft
  aan en publiceert main inclusief interne docs. Vastgelegd in
  STATUS.md, AGENTS.md en _config/regels-bbss.md als bekende,
  geaccepteerde uitzondering op de dist/-regel; Cloudflare
  dlc-4-ag2-git blijft productie/preview met 404 op interne
  bestanden. S-04 niet langer open CHECK. Alleen docs, geen
  code/deploy/domeinen/instellingen gewijzigd. Niet gemerged.

## 25 dec 2026 — Docs: Cloudflare Pages Git-workflow overal gelijk
- AGENTS.md, STATUS.md, README.md, CONTEXT.md, _config/regels-bbss.md,
  _config/procedure.md en stages/03+05 gelijktrokken met de nieuwe
  workflow: branch/PR = automatische preview, merge naar main =
  automatische productie-deploy van dlc-4-ag2-git, alleen publieke
  bestanden in dist/ via scripts/build-dist.mjs, interne bestanden
  geven 404, nooit direct naar main, preview controleren vóór merge.
- deploy-pages.mjs en het oude Direct Upload-project dlc-4-ag2 als
  legacy gemarkeerd: niet uitvoeren, niet aanraken. Alleen docs,
  geen code/deploy/domeinen gewijzigd. Niet gemerged.

## 25 dec 2026 — Cloudflare Git-deploy voorbereid (dlc-4-ag2-git)
- scripts/build-dist.mjs bouwt dist/ met alleen publieke bestanden
  (allowlist gelijk aan deploy-pages.mjs): index.html, content*.json,
  llms.txt, robots.txt, sitemap.xml, pagina/*/index.html en eventuele
  assets/_headers/_redirects. Interne docs en stages/ blijven buiten dist/.
- dist/ in .gitignore. Nieuw Pages-project dlc-4-ag2-git via Git-koppeling;
  geen custom domains verhuisd, datalabcoach.nl ongemoeid.

## 25 dec 2026 — Fase 1 PR 4: EN-restpunten en llms-generator (S-07, S-09)
- Vier stackTool-namen vertaald; EN-modus heeft Engelse UI-labels,
  DE/FR/ES UI-labels blijven Nederlands.
- llms-generator haalt hoofdmenu en submenu-labels uit content.json
  en neemt detailroutes op; llms.txt opnieuw gegenereerd.
- Merge- en uploadstand staat in STATUS.md (Open rondes per stage).

## 25 dec 2026 — Fase 1 PR 3: stage-contracten (S-05, S-06)
- Elke stages/*/CONTEXT.md noemt wie, output en stop; output/LEESMIJ.md
  wijst naar waar de output echt staat.
- Stage 02: Lumo eruit, bouwer die Ben aanwijst (Muse of Antigravity).
- Merge- en uploadstand staat in STATUS.md (Open rondes per stage).

## 25 dec 2026 — Fase 1 PR 2: overdracht (S-03, S-12)
- STATUS/CHANGELOG: merge- en uploadstand per ronde gelijk aan main
  en live, ronde 44 en 47 gemarkeerd, Stand en open punten bijgewerkt.
- README begint bij AGENTS.md; README en SPEC met actuele EN-stand.
- Merge- en uploadstand staat in STATUS.md (Open rondes per stage).

## 25 dec 2026 — Fase 1 PR 1: actuele stage (S-01, S-02)
- STATUS.md: actuele stage bovenaan, open rondes per stage 0-5.
- CONTEXT.md wijst naar die kop.
- Merge- en uploadstand staat in STATUS.md (Open rondes per stage).

## 25 dec 2026 — ronde 62: hero-zin weg
- Mobiel/tablet geen datalabcoach.nl-zin in hero.
- Stand 25 dec 2026: squash-gemerged (main 78458fd), niet live; wacht op Bens upload-go.

## 25 dec 2026 — ronde 61: mobiel header
- Hamburger in beeld, 5 kleuren boven header.
- Stand 25 dec 2026: squash-gemerged (main 78458fd), niet live; wacht op Bens upload-go.

## 25 dec 2026 — ronde 60: +/- kleiner
- Kleur links van +/-, deploy in batches.
- Stand 25 dec 2026: squash-gemerged (main 318f0c7), niet live; wacht op Bens upload-go.

## 25 dec 2026 — ronde 59: menu blijft open
- Scroll-aanraking sluit menu niet.
- Stand 25 dec 2026: squash-gemerged (main 3872495), niet live; wacht op Bens upload-go.

## 25 dec 2026 — ronde 58: mobiel/tablet
- Footer onderaan, taal in menu, switches links.
- Stand 25 dec 2026: squash-gemerged (main 7f6f844), niet live; wacht op Bens upload-go.

## 25 dec 2026 — ronde 57: switches, menu, pagina's
- Footer-switches, uitklapbare subs, 90 statische pagina's + sitemap.
- Stand 25 dec 2026: squash-gemerged (main faee3e8), niet live; wacht op Bens upload-go.

## 25 dec 2026 — ronde 56: logo, vlag, palet
- Logo groter, ++V++++, vlag groter, palet-submenu's.
- Stand 25 dec 2026: squash-gemerged (main 4a4b990), live.

## 25 dec 2026 — ronde 55: JSON-LD
- Gestructureerde data Organization/Person/Service/FAQ.
- Stand 25 dec 2026: squash-gemerged (main c8db5d6), live.

## 25 dec 2026 — ronde 54: logo, palet, robots
- Logo groter, kleurpalet zichtbaar, robots.txt erbij.
- Stand 25 dec 2026: squash-gemerged (main db9bcfb), live.

## 25 dec 2026 — ronde 53: menu strepen
- Enkele streep boven 01 en boven/onder Home.
- Stand 25 dec 2026: squash-gemerged (main b7e6a9f), live.

## 25 dec 2026 — ronde 52: DE/FR/ES versies
- Duitse, Franse en Spaanse versie in de taalswitch.
- Stand 25 dec 2026: squash-gemerged (main b7e6a9f), live.

## 25 dec 2026 — ronde 51: meer-uitleg gelijk
- MEER UITLEG staat onderaan op gelijke hoogte.
- Stand 25 dec 2026: squash-gemerged (main dcfdc93), live.

## 25 dec 2026 — ronde 50: tekstband klik + snelheid
- Woorden in tekstband weer aanklikbaar, balk langzamer.
- Stand 25 dec 2026: squash-gemerged (main a8436b3), live.

## 25 dec 2026 — ronde 49: menu groter gecentreerd
- Subpagina's 02 onder 01 en 05 onder 04 in menu.
- Stand 25 dec 2026: squash-gemerged (main ebd7eb6), live.

## 24 dec 2026 — ronde 48: header alle formaten
- Mobiele headerlook op tablet en desktop.
- Stand 25 dec 2026: squash-gemerged (main 114fe2d), live.

## 24 dec 2026 — ronde 47: deploy-script gzip
- deploy-pages.mjs gzipt assets tegen E2BIG; geen sitebestand.
- Stand 25 dec 2026: squash-gemerged (main bb7c5f4).

## 24 dec 2026 — ronde 46: tekstgrootte-knop
- Site-breed -/+ met 5 standen, onthouden in browser.
- Stand 25 dec 2026: squash-gemerged (main fd33fec), live.

## 24 dec 2026 — ronde 45: witruimte Assistent
- Tool-sectie sluit direct aan onder voorbeeldkaarten.
- Stand 25 dec 2026: squash-gemerged (main af74c82), live.

## 24 dec 2026 — ronde 44: live op Cloudflare
- Alleen docs (PR #44, main 29242e7).
- Stand ronde 43 geupload naar dlc-4-ag2.bbss.pro op Bens go.

## 24 dec 2026 — ronde 43: EN afmaken
- Volledige Engelse versie, incl. formulier en knoppen.
- Stand 25 dec 2026: squash-gemerged (main 6d0000f), live.

## 24 dec 2026 — ronde 42: nette punten Devin-audit
- llms, favicon, dode code, contrast, mobiele header.
- Stand 25 dec 2026: squash-gemerged (main 0de74d9), live.

## 24 dec 2026 — ronde 41: brekende punten Devin-audit
- Tablet-overflow, footer, tekstband, Lessen, logo-href.
- Stand 25 dec 2026: squash-gemerged (main 54e517d), live.

## 24 dec 2026 — ronde 40: tekstband zelf scrollen/swipen
- Handmatig horizontaal bewegen, daarna soepel verder.
- Stand 25 dec 2026: squash-gemerged (main 2cf11d8), live.

## 24 dec 2026 — ronde 39: tekstband alfabetisch
- Woorden in de tekstband op alfabetische volgorde.
- Stand 25 dec 2026: squash-gemerged (main b6cd8f1), live.

## 24 dec 2026 — ronde 38: mobiele header 3 kolommen
- <=768px: thema links, logo+hamburger midden, taal rechts.
- Desktop/tablet ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main cb5df92), live.

## 24 dec 2026 — ronde 37: tekstband halve snelheid na klik
- Na klik in tekstband: marquee op playbackRate 0,5.
- Home weer normale snelheid, geen verspringen.
- Stand 25 dec 2026: squash-gemerged (main 5043653), live.

## 24 dec 2026 — ronde 36: logo-klik op scrollpositie
- Scrollcheck op scrollTop in plaats van kop-zichtbaarheid.
- Gescrold: logo scrolt terug naar boven, zelfde pagina.
- Stand 25 dec 2026: squash-gemerged (main b761f80), live.

## 24 dec 2026 — ronde 35: korte pagina's scrollbaar tot footer
- Elke pagina minimaal schermhoogte + 150px.
- Footer bovenin verborgen, zichtbaar na scrollen.
- Stand 25 dec 2026: squash-gemerged (main 6440591), live.

## 24 dec 2026 — ronde 34: licht overal + home midden
- Thema Licht: pagina's 01-06 ook licht.
- Home-tekst verticaal gecentreerd.
- Stand 25 dec 2026: squash-gemerged (main a5a3c88), live.

## 24 dec 2026 — ronde 33: tarief-intro nieuwe regel
- Tweede zin van tarief-intro op nieuwe regel.
- Stand 25 dec 2026: squash-gemerged (main 5d9ce61), live.

## 24 dec 2026 — ronde 32: voetnoot + menunummers
- Tarief-voetnoot echt volle breedte gecentreerd.
- Menunummers 02 Jargon en 03 Assistent hersteld.
- Stand 25 dec 2026: squash-gemerged (main bb755b9), live.

## 24 dec 2026 — ronde 31: lessen hover-rand
- Lessen-blokken oranje rand bij hover zoals andere pagina's.
- Stand 25 dec 2026: squash-gemerged (main 7f1a6e6), live.

## 24 dec 2026 — ronde 30: labels aanpak tarief weg
- Labels 04 Aanpak en 05 Tarief bovenin verwijderd.
- Stand 25 dec 2026: squash-gemerged (main 01e1d96), live.

## 24 dec 2026 — ronde 29: footer bij scrollen
- Footer pas zichtbaar bij scrollen, header verkleint sticky.
- Stand 25 dec 2026: squash-gemerged (main adaa212), live.

## 24 dec 2026 — ronde 28: tarief voetnoot gecentreerd
- Voetnoot onder tariefblokken over hele breedte gecentreerd.
- Stand 25 dec 2026: squash-gemerged (main 31ac85c), live.

## 24 dec 2026 — ronde 27: aanpak zoals tarief
- Aanpak: titel gecentreerd, 4 blokken op rij zoals Tarief.
- Stand 25 dec 2026: squash-gemerged (main 081a4af), live.

## 24 dec 2026 — ronde 26: regelruimte kop
- Meer witruimte tussen de regels van de tweede kopzin.
- Stand 25 dec 2026: squash-gemerged (main 3ac1ed2), live.

## 24 dec 2026 — ronde 25: tarief titel gecentreerd
- Titel op Tarief over hele breedte gecentreerd.
- Stand 25 dec 2026: squash-gemerged (main d5da3ab), live.

## 24 dec 2026 — ronde 24: menu 02 Jargon, 03 Assistent
- Jargon en Assistent wisselen van plek in het menu.
- Stand 25 dec 2026: squash-gemerged (main 7400192), live.

## 24 dec 2026 — ronde 23: contact formulier halverwege
- Formulier start halverwege het scherm, minder witruimte.
- Stand 25 dec 2026: squash-gemerged (main da54d5e), live.

## 24 dec 2026 — ronde 22: termenindex alfabetisch
- Alle termen in de index staan op alfabetische volgorde.
- Stand 25 dec 2026: squash-gemerged (main f8c3691), live.

## 24 dec 2026 — ronde 21: assistent bovenaan + Lessen
- Geen grote witruimte meer boven de assistenttekst.
- 01 Leer wordt 01 Lessen.
- Stand 25 dec 2026: squash-gemerged (main b7046b7), live.

## 24 dec 2026 — ronde 20: Zelf verder
- Stap 4 heet nu 'Zelf verder' in plaats van 'Zelf door'.
- Alleen content.json, route ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main e06423f), live.

## 24 dec 2026 — ronde 19: menu Leer + Jargon
- 01 Werk wordt Leer (Learn), 03 Mensentaal wordt Jargon.
- Routes ongewijzigd.
- Stand 25 dec 2026: squash-gemerged (main 7d08b47), live.

## 24 dec 2026 — ronde 18: assistent 90vh
- Alleen Assistent: linkerkant 90vh met alle tekst in een
  scherm, voorbeeldblokken rechts in 2 kolommen.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 4d4aee2), live.

## 24 dec 2026 — ronde 17: witruimte kop
- Meer witruimte tussen de twee zinnen in de paginakop,
  onder meer onder 'slaapt.' op Assistent.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 370e23a), live.

## 24 dec 2026 — ronde 16: tarief 4 naast elkaar
- De 4 tariefblokken staan op desktop/laptop naast elkaar
  over de volle breedte onder de kop.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 0b6ba6a), live.

## 24 dec 2026 — ronde 15: assistent-gereedschappen rechts
- Label, gereedschappen en note op Assistent rechts onder de
  voorbeeldblokken, niet meer door de sticky kop heen.
- 01 Werk, 04 Aanpak en 05 Tarief ongemoeid.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 81913ab), live.

## 24 dec 2026 — ronde 14: termenindex rechts onder blokken
- Termenindex op Mensentaal loopt niet meer door de sticky
  kop heen; staat rechts onder de blokken (desktop).
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main ca7b613), live.

## 24 dec 2026 — ronde 13: mensentaal zonder onderstreping
- Witte tekst in de 6 mensentaal-blokken niet meer onderstreept.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 2c64e75), live.

## 24 dec 2026 — ronde 12: logo-gedrag + hamburgermenu
- Logo contextgevoelig: Home bovenaan naar Contact, voorbij
  het bovengedeelte terug naar boven, andere pagina's bovenaan
  naar Home (1e bezoek van de dag) of Contact (vanaf 2e bezoek
  die dag). Bezoeken geteld per kalenderdag met sessievlag.
- Mobiel hamburgermenu met Home als vaste link onderin.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main 8e2dfd9), live.

## 24 dec 2026 — ronde 11: gereedschappen aanklikbaar
- De 4 gereedschappen op Assistent zijn blokken die als geheel
  naar hun toolpagina linken; links in de tekst en naar de
  officiele website blijven los aanklikbaar.
- Alleen index.html.
- Stand 25 dec 2026: squash-gemerged (main bdec3db), live.

## 24 dec 2026 — ronde 10: mensentaal-begrippen als blokken
- De 6 uitgelichte begrippen op Mensentaal zijn nu hele-blok
  links met zichtbare rand, kop, uitleg en "Meer uitleg ->",
  zoals de blokken op de andere pagina's, ook op mobiel.
- Alleen index.html; termenindex ongemoeid.
- Stand 25 dec 2026: squash-gemerged (main 5656864), live.

## 24 dec 2026 — ronde 9: tariefblokken aanklikbaar
- De 4 tariefblokken linken nu als geheel naar eigen
  tariefpagina's (#tarief-...) met uitleg in 3 blokken,
  teruglink en intake-knop; prijzen ongewijzigd incl. btw.
- detailIntro/detailBlocks toegevoegd aan pricingTiers in
  content.json en content.en.json; lege EN-highlights gevuld.
- Stand 25 dec 2026: squash-gemerged (main ec9a03f), live.

## 24 dec 2026 — ronde 8: aanpak-stappen aanklikbaar
- De 4 stappen op Aanpak linken nu als geheel naar eigen
  stappagina's (#stap-...) met uitleg in 3 blokken, teruglink,
  volgende-stap-link en intake-knop; zelfde blokuitstraling op
  mobiel, tablet en desktop.
- slug/detailIntro/detailBlocks toegevoegd aan processSteps in
  content.json en content.en.json.
- Stand 25 dec 2026: squash-gemerged (main 638ca6a), live.

## 24 dec 2026 — ronde 7: assistent-voorbeeldblokken aanklikbaar
- De 4 blokken op Assistent linken nu als geheel naar eigen
  voorbeeldpagina's (#voorbeeld-...) met uitleg in 3 blokken,
  teruglink naar Assistent en intake-knop, in de bestaande
  detailpagina-opzet.
- slug/detailIntro/detailBlocks toegevoegd aan assistantExamples
  in content.json en content.en.json.
- Stand 25 dec 2026: squash-gemerged (main 6b25de6), live.

## 24 dec 2026 — ronde 6: blokkenraster zoals Mensentaal-top
- Werk (6), Assistent (4 voorbeelden), Aanpak (4 genummerde
  stappen) en Tarief (4, prijs en uitleg per blok) in hetzelfde
  compacte blokkenraster als de uitgelichte begrippen op
  Mensentaal: desktop kop links + 3 blokken, tablet 2 blokken,
  mobiel 1 per rij, zelfde gap/padding/blokstijl.
- Assistent-tools als aparte groep eronder met logo, links en
  contactknop. Geen opvulblokken, geen inhoud geschrapt,
  Mensentaal en Contact ongemoeid.
- Alleen CSS in index.html. Stand 25 dec 2026: squash-gemerged (main dee2837), live.

## 24 dec 2026 — ronde 5: band-stijl zoals Mensentaal voor 01/02/04/05
- Werk, Assistent, Aanpak en Tarief in dezelfde band-vlak opzet
  als Mensentaal: --band achtergrond volle breedte, --band-fg en
  --band-muted tekst, --band-line scheidingslijnen, zelfde padding
  en kopgrootte. Content en routes ongewijzigd.
- --band-accent toegevoegd zodat accenten en vaktaallinks op het
  bandvlak in alle 5 thema's minimaal 4,5:1 halen (Licht 6,11:1).
- Assistent en Aanpak schalen niet meer via fitView; alle
  hoofdpagina's scrollen normaal op leesbare grootte.
- Alleen index.html. Stand 25 dec 2026: squash-gemerged (main 0d0c07d), live.

## 24 dec 2026 — ronde 4: indexcontrast en contact/tarief zonder schaling
- Omschrijvingen en label in de mensentaal-index gebruiken
  --band-muted in plaats van --muted (alleen binnen .gloss):
  Licht van 2,55:1 naar 6,82:1 op het donkere vlak.
- fitView schaalt contact en tarief niet meer: geen horizontale
  overflow op tablet/desktop (was scrollWidth 1.033/1.704px) en
  tarief-intro blijft op normale grootte (was 10,46px geschaald).
- Alleen index.html; inhoud ongewijzigd. Stand 25 dec 2026: squash-gemerged (main a641c5d), live.

## 24 dec 2026 — ronde 3: mobiel mensentaal, lange pagina's, contrast
- Termenindex op Mensentaal loopt over de volle gridbreedte
  (grid-column 1/-1). Was op mobiel een kolom van 7,3px met
  letter-voor-letter afbrekende woorden en 22.285px paginahoogte;
  op desktop gaf dezelfde plaatsing horizontale overflow.
- fitView schaalt werk, mensentaal en stack niet meer, ook niet
  op tablet/desktop: normaal verticaal scrollen op leesbare
  tekstgrootte in plaats van 6-9px geschaalde tekst.
- Grijs thema: muted en band-muted donkerder (#1B1916), intro- en
  kaarttekst op Werk van 3,88:1 naar 4,69:1; veldplaceholders
  expliciet op muted met volle dekking (was 1,23:1 in Grijs).
- Alleen index.html; inhoud en tekst ongewijzigd. Stand 25 dec 2026: squash-gemerged (main edfaf29), live.

## 23 dec 2026 — fase 0, inhoud als enige bron
- Originele HTML omgebouwd: alle copy komt nu uit de aangeleverde JSON
  (`siteSettings`, `homePage`, `services`, `glossary`, `processSteps`, `pricingTiers`),
  niets meer hardcoded in de secties. Extra zin die alleen in de HTML stond
  ("zodat sectie 01 meteen landt") is eruit, want die stond niet in de JSON.
- Kleine fixes meegenomen: themamenu loopt op mobiel niet meer uit beeld,
  ankers vallen niet onder de mobiele header, opgeslagen donker thema flitst
  niet eerst licht, taalkeuze zet de paginataal niet meer nep om,
  grijs thema heeft iets sterker contrast, zichtbare scrollbalk met accentgreep.
- Gecontroleerd: ingebedde JSON is exact gelijk aan de bijlage, JS-syntax ok,
  render-test toont alle secties en items (5 nav, 12 ticker, 6 werk, 6 mensentaal,
  4 stappen, 4 tarieven, 4 contactfeiten). Niet visueel in een browser gecontroleerd.

## 23 dec 2026 — hero-labels linksboven gestapeld
- Op Bens aanwijzing (screenshots datalab.bbss.pro): "1-op-1 begeleiding · gewoon in je
  eigen taal" staat nu linksboven, met "Doe het zelf, ik zit ernaast" eronder.
  Het label rechts boven de introtekst is verplaatst, niet gedupliceerd.
  Inhoud/JSON ongewijzigd, alleen plaatsing. Alleen lokaal aangepast, live niet gewijzigd.

## 23 dec 2026 — live op datalab-museai.bbss.pro
- Op Bens go gedeployd naar Cloudflare Pages-project `datalab-museai`
  (deployment bd6ede82-d1cf-406c-a484-f4d8b90b08e1, status success).
  Custom domain datalab-museai.bbss.pro toegevoegd (initializing),
  CNAME naar datalab-museai.pages.dev aangemaakt (proxied).
  Mee gedeployd: index.html + content.json. Deploy-script: deploy-pages.mjs.

## 23 dec 2026 — één scherm tegelijk + assistent-pagina
- Op Bens verzoek: home is alleen header + hero + compacte footer. Menu en CTA's
  wisselen via hash-routes (#werk #assistent #mensentaal #aanpak #tarief #contact)
  van scherm; nooit alles onder elkaar. App-shell 100dvh, alleen de inhoud van het
  actieve scherm scrollt als het op mobiel niet past.
- Nieuwe pagina Assistent: persoonlijke assistent uitgelegd voor mensen met weinig
  of juist meer kennis, vier voorbeelden en vier tools in mensentaal
  (n8n = de motor, Composio = de stekkerdoos, Make.com = visueel bouwen,
  Zapier = de snelste start). Inhoud in content.json (assistentSection,
  assistantExamples, assistantTools), menu hernummerd 01-06.
- Gedeployd naar datalab-museai.bbss.pro, deployment ad453a16, status success,
  custom domain existing:active. Eerste deploypoging liep vast op een
  goedkeuringskaart die pas na stoppen werd goedgekeurd; daarna opnieuw gedraaid.

## 23 dec 2026 — Stack-pagina + llms.txt
- Op Bens verzoek: extra pagina #stack, alleen via footer (niet in menu), met zijn
  GitHub/repo-kennis, hele stack in vijf groepen, wat gratis/open source is versus
  waar de kosten zitten, en hoe hij het klanten leert. Inhoud in content.json
  (stackSection, stackGroups, freeVsPaid).
- Echte /llms.txt toegevoegd (kale Markdown-tekst voor AI/LLM, menselijk leesbaar),
  gelinkt in de footer naast Stack. Deploy a006de56, status success.
- SEO: Google negeert llms.txt (helpt noch schaadt); een open gelinkte footerpagina
  is normaal en geen cloaking. Preview blijft noindex tot livegang op echt domein.

## 23 dec 2026 — klikbare ticker + 36 toolpagina's
- Op Bens verzoek: tekstband onderin is klikbaar (pauzeert bij hover/focus),
  elke tool linkt naar een eigen verborgen uitlegpagina #tool-<slug>, niet in menu.
- 36 tools uit Bens abonnementen/stack/workflow in content.json (stackTools),
  zes groepen: Bouwen & code, Website & CMS, Hosting & servers, Automatisering,
  AI-team, Kantoor & bestanden. Per tool simpel: wat het is, wat de klant eraan
  heeft, gratis of betaald, zo leren we het samen. Inclusief bewust gestopt
  (Vibe/Cline/Devin) als kostenbewust verhaal. Geen prijzen van Bens abonnementen,
  geen accountnamen of interne hostnames gepubliceerd.
- Stack-pagina heeft nu index van alle toolpagina's. llms.txt wordt gegenereerd
  uit content.json (generate-llms.py) met submenu van alle 36 pagina's plus
  werkwijze/workflow-sectie.
- Deploy-script gesplitst in stappen (check-missing, per asset uploaden,
  deployment) na E2BIG op te grote execute-call. Deployment 42a399af success.

## 23 dec 2026 — stack-woorden aanklikbaar + privé repo
- Op Bens verzoek: elk woord op de Stack-pagina dat een actieve stack-tool is,
  linkt naar de eigen uitlegpagina (ook in intro, groepen, gratis-lijst en
  leertekst; op toolpagina's behalve de eigen tool). Groepen compleet gemaakt
  met alle actieve tools, zesde groep Kantoor en bestanden erbij.
- Privé GitHub-repo BBsSolutions-Hosting-FreemiumApps/datalabcoach aangemaakt
  (via browser met Bens inlog; connector geeft 403 in org). Bron erin als
  snapshot-commit; deployen blijft bewust via direct upload.

## 23 dec 2026 — AI-stack compleet en duidelijker
- Op Bens verzoek: hele nieuwe AI-stack mooi en duidelijk op de Stack-pagina,
  alles behouden. Losse pagina's voor ChatGPT Dots/Code, Claude Duet/Code,
  GitHub Copilot/Codespaces, Grok Bots, Vibe van Mistral (Frankrijk, gratis),
  Devin AI en Replit AI (vroeger Cline); Gemini-pagina heet nu Gemini Agents /
  Antigravity, Nod heet Nod-bot (eigen server via n8n), Muse assistent apart
  van Muse Code. Nu 42 toolpagina's.
- Elke toolpagina heeft een blok Officiële website met links naar de echte
  site(s); llms.txt neemt die links ook mee.
- Eerlijk vermeld: Claude Duet nog niet in Europa, Vibe gratis na gestopt
  abonnement, Devin bouwt af.

## 23 dec 2026 — gekoppeld aan datalabcoach.nl
- Op Bens go: datalabcoach.nl + www als custom domains aan Pages-project
  datalab-museai, DNS CNAME naar datalab-museai.pages.dev (proxied).
  Oude apex A/AAAA naar eigen server verwijderd.
- Mail behouden: mail.datalabcoach.nl A/AAAA naar oude server (dns-only),
  MX omgezet naar mail.datalabcoach.nl. SPF/DMARC ongemoeid.
- Preview blijft noindex met placeholders tot Ben openbaar zegt.

## 23 dec 2026 — prijzen ingevuld
- Kickstart € 27,50 incl. btw, Boost-traject € 135–265 incl. btw,
  Op afstand € 19,50 incl. btw, CMS · CRM € 250–400 incl. btw.
- llms.txt-links naar definitief domein datalabcoach.nl, prijzen erin.

## 23 dec 2026 — dienstpagina's + naam ingevuld
- Elk Werk-blok (01-06) heeft een eigen extra pagina #dienst-<slug> met
  superduidelijke uitleg: wat het is, wat we samen doen, termen simpel
  uitgelegd, voordeel, gratis/betaald. Technische woorden linken naar de
  bestaande toolpagina's. Werk-kaarten linken nu naar de dienstpagina.
- Assistent-tools (n8n, Composio, Make.com, Zapier) duidelijker beschreven,
  met Meer uitleg naar toolpagina en Officiële website-link op de kaart.
- Naam ingevuld: BENjamin Smit van BenBuilds Solutions (contact + llms.txt).
- llms.txt heeft nu ook de zes dienstpagina's als submenu onder Werk.

## 23 dec 2026 — logo's + contactformulier
- Logo 1 (badge DATALAB *coach) in header en footer, thema-bewust.
- Logo 2 (*coach) in de tekstblokken onderaan pagina's, klikbaar naar
  het contactformulier.
- Contactformulier gebouwd op #contact: naam, e-mail, traject met prijzen,
  wat wil je bouwen, waar loop je vast. Versturen opent het eigen
  e-mailprogramma met alles ingevuld naar info@datalabcoach.nl (geen backend,
  geen gegevens naar derden).
- Technisch: index.html haalt content.json nu op in plaats van ingebed
  (bestand werd te groot voor upload); content.json blijft enige bron.

## 23 dec 2026 — alles aanklikbaar + mobiel/tablet compact
- 34 termpagina's #term-<slug> (DNS, VPS, CMS, CRM, headless, domeinnaam,
  hosting, server, repo, commit, deploy, preview, cache, plugin, thema,
  licentie, workflow, back-up, A/MX/TXT-record, CNAME, SSL, API, agent,
  prompt, open source, dashboard, database, cloud, SEO, intake, abonnement).
- Linkify nu overal in lopende tekst: hero, intro's, voorbeelden, aanpak,
  tarief, contact, dienst-, tool- en termpagina's. Mensentaal toont 6 groot
  plus index van alle termen. llms.txt heeft termen-submenu.
- Mobiel/tablet: compactere secties, grids in 2 kolommen op tablet,
  kleinere koppen en padding, zodat elk gedeelte als eigen pagina voelt
  met zo min mogelijk scrollen.

## 23 dec 2026 — mobiel/tablet: schermen in plaats van scrollen
- Op schermen tot 1024px breed wordt elke pagina (Werk, Assistent,
  Mensentaal, Aanpak, Tarief, Stack, dienst-, tool- en termpagina's)
  opgedeeld in schermen die in het venster passen, met Vorige/Volgende
  en "Scherm x van y". Elke menu-tab blijft een eigen pagina, net als desktop.
- Compactere padding en tekst op mobiel/tablet.

## 23 dec 2026 — paginering teruggedraaid, passend schalen
- Schermen-met-knoppen werkte slecht (eerste scherm te leeg, volgende wit
  door rise-animatie). Vervangen door passend schalen op mobiel/tablet:
  hele pagina zichtbaar in het venster, minimaal 62% schaal, daarna
  hooguit een beetje scrollen. Alle rise-elementen direct zichtbaar.

## 23 dec 2026 — tekstband altijd onderaan
- De scrollende tekstband staat nu vast onderaan, net boven de footer,
  zichtbaar op elke pagina (ook desktop, ook lage schermen).

## 24 dec 2026 — pagina's na homepage leeg: gefixt
- Bij het verplaatsen van de tekstband verdween de sluit-div van de
  home-view, waardoor alle andere pagina's erin genest zaten en
  verborgen werden. Sluit-div hersteld.

## 24 december 2026 — ICM-testworkspace (Mother-test, optie A)
- Stage 00 inventarisatie als eerste test van Ben -> Mother -> ICM.
  Bevinding: dubbele bron naast datalabcoach, verouderde README/STATUS,
  geen ICM-structuur. Alleen rapport, niets gedeployd.
- Op Bens keuze A ingericht als ICM-testworkspace: AGENTS.md,
  CONTEXT.md, SPEC.md, _config/regels-bbss.md + procedure.md,
  stages 00-05 met contracten, .gitignore tegen secrets.
- README/STATUS bijgewerkt: 42 stackTools, content.json via fetch,
  datalabcoach blijft hoofdbron voor live. index.html, content.json
  en llms.txt inhoudelijk ongemoeid gelaten in deze ronde.


## 24 dec 2026 — Antigravity-fixes en NL/EN-switch (repo)
- Commit b88de72: JS uit style verwijderd, dode paginate-code weg,
  prijzen in het contactformulier dynamisch uit content.json,
  UTF-8 expliciet in generate-llms.py.
- Commit 2521b4e: werkende NL/EN-taalswitch met content.en.json.
  Nog deels vertaald: diensten, termen, assistent en stack zijn
  nog Nederlands en formulierlabels staan hardcoded in index.html.
  Op de Cloudflare-preview stond deze versie nog niet; alleen de
  GitHub Pages-preview toonde EN.

## 24 dec 2026 — Ronde 1 optie A: veilig + gelijk aan 004
- Audit tegen datalabcoach variant 004 (main dcf4b2d): content.json
  en llms.txt waren al byte-identiek; index liep achter op grijs
  thema, desktop-fit en compact contact/mensentaal.
- Docs van dlc2-identiteit naar dlc-4-ag2 herschreven (STATUS,
  README, AGENTS, CONTEXT, SPEC, _config, stages 00 en 05).
  dlc2 blijft een aparte ICM-testworkspace.
- deploy-pages.mjs wijst nu naar Pages-project dlc-4-ag2 en
  dlc-4-ag2.bbss.pro, neemt content.en.json mee en stopt zonder
  DEPLOY_GO=ja. Niet gedraaid in deze ronde.
- Grijs thema licht zoals 004, bandvlak extra lichter voor
  contrast; toelichting onder het contactformulier gebruikt nu
  band-muted in plaats van muted.
- Compacte CSS uit 004 overgenomen (stack/mensentaal/contact,
  geen horizontale scrollbar). Passend schalen vanaf 768px;
  op mobiel uit, daar normaal scrollen op leesbare grootte en
  geen horizontale overflow op Stack.
- Taal-/themamenu-bug gefixt: handlers stonden in renderSite en
  werden bij elke taalwissel opnieuw geregistreerd, waardoor een
  menu in een klik opende en sloot. Nu eenmalig buiten renderSite,
  met ArrowDown/ArrowUp/Home/End/Escape en focus terug op de knop.
- llms.txt-links relatief (./llms.txt) voor subpaths.
- EN-code behouden; EN afmaken is de volgende ronde.
- Stand 25 dec 2026: squash-gemerged (main 91589e9), live.

## 24 dec 2026 — Ronde 2: Nederlandse hero past in beeld
- Ben zag op de GitHub Pages-preview dat de Engelse hero netjes
  in een scherm past, maar de Nederlandse kop te laag stond en
  onder de tekstband verdween. Oorzaak: de Nederlandse zijtekst
  is bijna twee keer zo lang als de Engelse (304 tegen 156
  tekens), waardoor de hero hoger werd dan het venster.
- Fix alleen in CSS, tekst ongewijzigd: vanaf 981px is de hero
  hoogtebewust (kopgrootte maximaal 11,5vh, compactere zijtekst,
  knoppen, rijafstand en padding). Zo tonen NL en EN allebei
  compleet boven tekstband en footer.
- Stand 25 dec 2026: squash-gemerged (main 57adcac), live.
