# STATUS — datalabcoach.nl

Stand: 23 dec 2026, fase 0 prototype (één bestand, offline te openen, noindex).
Hero: beide labels linksboven gestapeld (1-op-1 boven, Doe het zelf eronder), op Bens aanwijzing.
Live sinds 23 dec 2026 op https://datalab-museai.bbss.pro (Cloudflare Pages-project datalab-museai,
laatste deployment 7df5e2ca, custom domain active; ook https://datalab-museai.pages.dev).
Structuur: één scherm tegelijk (header + hero + footer op home), hash-routes naar
Werk/Assistent/Mensentaal/Aanpak/Tarief/Contact. Assistent-pagina legt n8n, Composio,
Make.com en Zapier in mensentaal uit.
Bens bestaande datalab.bbss.pro is ongemoeid.

## Wat er staat
- `index.html` — design van het origineel, alle teksten worden gerenderd uit de JSON-inhoud
  (ingebed in het bestand, exact gelijk aan de aangeleverde bijlage).
- `content.json` — dezelfde inhoud los, klaar om later te koppelen (statisch of Payload CMS).
  Wijzig je teksten, wijzig dan beide, tot de koppeling er is.
- Secties: hero, ticker, Werk (6), Mensentaal (6), Aanpak (4), Tarief (4), Contact, voet.
  Thema's: licht, grijs, warm, omgekeerd, AI. Taalkeuze NL/EN/DE/FR met eerlijke notitie
  "Vertaalde versie volgt" (tekst blijft Nederlands, paginataal verandert niet mee).

## Open punten (uit de inhoud zelf)
- Prijzen: `€ [bedrag] excl. btw` bij Kickstart en Op afstand.
- Naam: `[Jouw naam]` in de contactsectie.
- Intake is nu een mailto-link, geen echte boeking/agenda.
- "Meest gekozen" bij Boost-traject staat in de inhoud; bewijs/voorbeelden ontbreken nog.
- Geen repo. Preview blijft noindex tot Ben anders beslist.

Extra: #stack-pagina alleen via footer + echte /llms.txt voor AI/LLM.
Ticker klikbaar naar 36 verborgen toolpagina's #tool-<slug>; llms.txt met submenu, gegenereerd via generate-llms.py.
Privé repo: BBsSolutions-Hosting-FreemiumApps/datalabcoach, eerste commit dbe8815. Stack-woorden aanklikbaar naar toolpagina's.
