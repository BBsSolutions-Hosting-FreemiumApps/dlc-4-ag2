# Leadopslag — instellen en beheren

Het contactformulier stuurt aanvragen naar `POST /api/leads`
(`functions/api/leads.js`). Dat is een Pages Function: ze draait op
Cloudflare Workers en gaat automatisch mee met elke deploy van
`dlc-4-ag2-git`. Er is geen aparte Worker, extra domein of deploy-token.

Zonder de instellingen hieronder antwoordt het endpoint met 503. De
bezoeker ziet dan een foutmelding met een knop om te mailen. **Doe
deze stappen dus vóór de merge naar `main`.**

## Eenmalig instellen

Voer de commando's uit vanuit de hoofdmap van de repo, na
`npx wrangler login`. Kies het Cloudflare-account van `dlc-4-ag2-git`.

1. Maak twee databases met opslag in de EU. De regio kan later niet
   meer worden gewijzigd.

   ```
   npx wrangler d1 create dlc-leads --jurisdiction eu
   npx wrangler d1 create dlc-leads-preview --jurisdiction eu
   ```

2. Kopieer `leads/wrangler.example.toml` naar `leads/wrangler.toml` en
   vul de twee id's in. Deze kopie komt niet in git.

3. Maak de tabellen aan.

   ```
   npx wrangler d1 migrations apply dlc-leads --remote -c leads/wrangler.toml
   npx wrangler d1 migrations apply dlc-leads-preview --remote -c leads/wrangler.toml
   ```

4. Koppel de databases in het dashboard: Workers & Pages >
   `dlc-4-ag2-git` > Settings > Bindings > Add > D1 database.
   De naam is in beide omgevingen `LEADS_DB`.
   - Production: `dlc-leads`
   - Preview: `dlc-leads-preview`

5. Zet het secret `LEAD_HASH_SALT`, met per omgeving een andere lange
   willekeurige waarde. Wrangler vraagt de waarde; typ die niet in het
   commando, in chat of in een bestand in de repo.

   ```
   npx wrangler pages secret put LEAD_HASH_SALT --project-name dlc-4-ag2-git
   npx wrangler pages secret put LEAD_HASH_SALT --project-name dlc-4-ag2-git --env preview
   ```

6. Start de deploy opnieuw; pas dan werken de instellingen. Verstuur op
   de preview een testaanvraag en controleer die met de query hieronder.

`ALLOWED_ORIGINS` is optioneel en alleen nodig als een andere site dit
endpoint mag gebruiken, bijvoorbeeld `https://voorbeeld.nl`. De site
zelf is altijd toegestaan.

## Leads bekijken en bijwerken

Bij een nieuwe lead krijg je een melding per e-mail, als dat hieronder is
ingesteld. Kijk daarnaast elke werkdag in het mini-CRM op `/crm/`; een
e-mail kan in de spam komen of mislukken. Het kan ook in het dashboard (D1 >
`dlc-leads` > Console) of zo:

```
npx wrangler d1 execute dlc-leads --remote -c leads/wrangler.toml --command "SELECT created_at, name, email, chosen_tier, advised_tier, build FROM leads WHERE status = 'nieuw' ORDER BY created_at"
```

Statussen: `nieuw`, `gesproken`, `offerte` en `klant`.

## Mini-CRM instellen

Zonder deze stappen blijft het CRM dicht (503 of een foutmelding). Het
formulier op de site blijft gewoon werken.

1. Voer de nieuwe migratie uit op beide databases.

   ```
   npx wrangler d1 migrations apply dlc-leads-preview --remote -c leads/wrangler.toml
   npx wrangler d1 migrations apply dlc-leads --remote -c leads/wrangler.toml
   ```

2. Maak voor preview en productie elk een eigen wachtwoord. Draai dit
   zelf, twee keer, en bewaar de wachtwoorden in je wachtwoordkluis.
   Zet ze nooit in chat of in de repo.

   ```
   node scripts/crm-wachtwoord.mjs
   ```

3. Zet alleen de hash als secret. Wrangler vraagt de waarde.

   ```
   npx wrangler pages secret put CRM_PASSWORD_HASH --project-name dlc-4-ag2-git --env preview
   npx wrangler pages secret put CRM_PASSWORD_HASH --project-name dlc-4-ag2-git
   ```

4. Start de deploy opnieuw en log in op `/crm/`.

Wachtwoord kwijt of gelekt? Herhaal stap 2 tot en met 4. Alle open
sessies stoppen dan meteen. Na 10 mislukte pogingen is inloggen vanaf dat
IP-adres tot het volgende hele uur geblokkeerd.

## E-mailopvolging instellen

| E-mail | Naar | Wanneer |
|---|---|---|
| Bevestiging | lead | direct |
| Melding | `ADMIN_NOTIFY_EMAIL` | direct |
| Opvolging 1 en 2 | lead | na 3 en 7 dagen, alleen met het losse vakje |
| Agenda-item niet gemaakt | `ADMIN_NOTIFY_EMAIL` | alleen als Google Agenda aan staat en het misgaat |

De opvolging stopt bij afmelden en zodra de status in het CRM niet meer
`nieuw` is. Zonder deze stappen blijft het formulier gewoon werken.

1. Voeg in Resend het domein van de afzender toe en zet de DNS-regels die
   Resend toont. Zonder geverifieerd domein weigert Resend e-mail aan
   anderen. Maak daarna een API-sleutel met alleen verzendrechten.

2. Voer migratie 0003 uit, eerst op preview.

   ```
   npx wrangler d1 migrations apply dlc-leads-preview --remote -c leads/wrangler.toml
   npx wrangler d1 migrations apply dlc-leads --remote -c leads/wrangler.toml
   ```

3. Zet de instellingen voor preview (`--env preview`) en productie.
   Wrangler vraagt de waarde; zet die nooit in chat of in de repo.

   ```
   npx wrangler pages secret put RESEND_API_KEY --project-name dlc-4-ag2-git --env preview
   npx wrangler pages secret put ADMIN_NOTIFY_EMAIL --project-name dlc-4-ag2-git --env preview
   npx wrangler pages secret put EMAIL_CRON_SECRET --project-name dlc-4-ag2-git --env preview
   ```

   - `EMAIL_CRON_SECRET`: willekeurig, minimaal 32 tekens, per omgeving
     anders.
   - `ADMIN_NOTIFY_EMAIL` is optioneel; standaard `siteSettings.email`.
   - `RESEND_FROM_EMAIL` is optioneel; standaard
     `Benjamin Smit <info@datalabcoach.nl>`. Het domein moet hetzelfde
     zijn als in stap 1.

4. Zet de productiewaarde van `EMAIL_CRON_SECRET` ook in GitHub:
   Settings > Secrets and variables > Actions. De taak
   "E-mailopvolging" draait na de merge elk uur, alleen op productie.

5. Start de deploy opnieuw en verstuur een testaanvraag op de preview.

### Als iets misgaat

- Een tijdelijke fout wordt later opnieuw geprobeerd, binnen een dag. Bij
  een definitieve fout, of een probleem met sleutel of domein, faalt de
  GitHub-taak. Zet meldingen voor mislukte Actions aan.
- E-mails die meer dan 2 dagen te laat zijn, worden niet meer verstuurd.
- GitHub schakelt de taak uit na 60 dagen zonder activiteit in deze
  publieke repo. Zet hem dan weer aan onder Actions.
- Eén adres krijgt maximaal 3 bevestigingen per dag.
- Vervang je `LEAD_HASH_SALT`, dan werken oude afmeldlinks niet meer.

Het CRM toont per lead de opvolging na 3 en 7 dagen. Van overgeslagen en
mislukte e-mails is alleen het geplande moment bekend. De CRM-link in de
melding gaat altijd naar https://datalabcoach.nl/crm/, ook bij een
testaanvraag op een preview. Die testlead staat alleen in het CRM van de
preview.

Stand van alle e-mails bekijken, met foutcode:

```
npx wrangler d1 execute dlc-leads --remote -c leads/wrangler.toml --command "SELECT key, status, attempts, last_error FROM email_queue ORDER BY created_at DESC LIMIT 20"
```

## Google Agenda instellen (optioneel)

Bij een intake met een gekozen moment maakt de site een agenda-item in
jouw Google Agenda, met een Google Meet-link. Google stuurt de deelnemer
de uitnodiging, met de knoppen Ja en Nee. De bevestiging via Resend
bevat dan de Meet-link en geen `.ics`-bijlage.

Zonder deze stappen verandert er niets: de bevestiging gaat met de
`.ics`-bijlage. Lees eerst de punten over Google onder AVG.

1. Voer migratie 0006 uit, eerst op preview.

   ```
   npx wrangler d1 migrations apply dlc-leads-preview --remote -c leads/wrangler.toml
   npx wrangler d1 migrations apply dlc-leads --remote -c leads/wrangler.toml
   ```

2. Google Cloud Console: maak een project en zet de Google Calendar API
   aan. Stel het toestemmingsscherm (OAuth consent screen) in met scope
   `https://www.googleapis.com/auth/calendar.events`. Zet de
   publicatiestatus op "In production". Bij "Testing" verloopt het
   refresh token na 7 dagen.

3. Maak een OAuth-client van het type "Web application" met precies deze
   redirect-URI, zonder schuine streep aan het eind:
   `https://developers.google.com/oauthplayground`

4. Haal het refresh token op in de OAuth 2.0 Playground
   (https://developers.google.com/oauthplayground): tandwiel >
   "Use your own OAuth credentials" > client-ID en client-secret
   invullen. Vul bij stap 1 de scope uit punt 2 in, klik "Authorize
   APIs" en log in met het account van de agenda. Klik bij stap 2 op
   "Exchange authorization code for tokens" en kopieer het refresh
   token naar je wachtwoordkluis. Niet in chat of in de repo.

5. Zet de drie secrets, voor preview (`--env preview`) en productie.

   ```
   npx wrangler pages secret put GOOGLE_CLIENT_ID --project-name dlc-4-ag2-git --env preview
   npx wrangler pages secret put GOOGLE_CLIENT_SECRET --project-name dlc-4-ag2-git --env preview
   npx wrangler pages secret put GOOGLE_REFRESH_TOKEN --project-name dlc-4-ag2-git --env preview
   ```

   `GOOGLE_CALENDAR_ID` is optioneel; standaard de hoofdagenda
   (`primary`) van het account uit stap 4.

6. Start de deploy opnieuw en vraag op de preview een intake aan met je
   eigen adres. Let op: ook de preview maakt een echt agenda-item en
   Google stuurt een echte uitnodiging. Verwijder het daarna zelf.

### Als iets misgaat

- Je krijgt een e-mail "Agenda-item niet gemaakt" met de foutcode. De
  deelnemer kreeg dan de bevestiging met `.ics`, zonder Meet-link. Maak
  het agenda-item zelf aan en stuur de link na.
- `invalid_grant`: de toegang is verlopen of ingetrokken. Herhaal stap 4
  en 5. Een refresh token vervalt ook na 6 maanden zonder gebruik.
- Tijdelijke storing bij Google: hoogstens drie pogingen (direct, na 10
  en na 30 minuten). De bevestiging wacht daarop. Omdat de geplande taak
  elk uur draait, kan dat tot ongeveer 2 uur duren. Op een preview draait
  geen geplande taak; daar blijft de bevestiging dan wachten.
- Lukt het agenda-item wel maar de Meet-link niet, dan krijg je de
  e-mail "Agenda-item zonder Meet-link". Er gaat dan geen `.ics` mee,
  anders staat de afspraak dubbel in de agenda van de deelnemer.
- Dezelfde lead geeft nooit een tweede agenda-item: het id is vast
  (`dlc` plus het lead-id zonder streepjes).
- Verwijder je een agenda-item in Google, dan blijft het moment in D1
  bezet. Verwijder je een lead in D1, dan blijft het agenda-item staan.
  Doe bij afzeggen dus allebei.

Stand van de agenda-stappen bekijken:

```
npx wrangler d1 execute dlc-leads --remote -c leads/wrangler.toml --command "SELECT key, status, attempts, last_error FROM email_queue WHERE kind IN ('agenda', 'agendafout') ORDER BY created_at DESC LIMIT 20"
```

## AVG

- Met Google Agenda aan gaan naam, e-mailadres en het gekozen moment
  van de deelnemer naar Google (agenda-item, uitnodiging en Meet). Dat
  staat in de privacytekst sinds versie `2026-12-29.1`. `/intake/` laadt
  zelf niets van Google: bezette momenten komen uit de eigen database.
- Welke rol Google heeft, hangt af van het account. Met Google Workspace
  is Google verwerker: accepteer dan de Cloud Data Processing Addendum
  in de Admin-console (Account > Account settings > Legal and
  compliance). Voor een gewoon Gmail-account biedt Google geen
  verwerkersovereenkomst; Google is dan zelf verantwoordelijke.
- Agenda-items worden niet automatisch gewist. De privacytekst belooft:
  uiterlijk twaalf maanden na het gesprek weg. Doe daarom elke maand,
  tegelijk met het opruimcommando hieronder, dit in Google Agenda: zoek
  op `Intake Datalab Coach`, verwijder elke afspraak van meer dan twaalf
  maanden geleden en leeg daarna de prullenbak van de agenda (anders
  bewaart Google het item nog 30 dagen). Wis je een lead op verzoek,
  verwijder dan ook meteen zijn afspraak.
- Doorgifte: Cloudflare, Resend en Google zijn Amerikaanse bedrijven. De
  privacytekst noemt als waarborg het EU-VS Data Privacy Framework
  (adequaatheidsbesluit) en de standaardcontractbepalingen in de
  overeenkomsten met Cloudflare en Resend. Controleer één keer per jaar
  op dataprivacyframework.gov of alle drie nog op de lijst staan; valt
  er één af of vervalt het besluit, pas dan de privacytekst aan.
- Grondslag: toestemming via het vakje bij het formulier. `/intake/` heeft
  een eigen tekst bij dat vakje (`intake.consent`) die Google Agenda en
  de uitnodiging noemt.
- Toestemming voor de opvolgmails staat in `followup_consent_at`. De ACM
  vraagt dat je die tot 5 jaar na verzending kunt bewijzen, maar leads
  worden na 365 dagen gewist. Kies hoe je dit bewijs bewaart.
- Accepteer ook de verwerkersovereenkomst van Resend.
- Bewaartermijn: 365 dagen, behalve bij status `klant`. Notities gaan
  mee met de lead. Haal je `klant` weg bij een lead die ouder is dan
  365 dagen, dan wordt die bij de volgende aanvraag gewist. Oude leads
  worden gewist zodra er een nieuwe aanvraag binnenkomt. Voer bij weinig
  aanvragen elke maand dit uit:

  ```
  npx wrangler d1 execute dlc-leads --remote -c leads/wrangler.toml --command "DELETE FROM leads WHERE status <> 'klant' AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-365 days'); DELETE FROM lead_rate WHERE hour < unixepoch() / 3600"
  ```

- Verzoek om inzage of verwijdering: zoek op e-mailadres en gebruik
  `SELECT` of `DELETE FROM leads WHERE email = '...'`. Geef bij inzage
  ook de notities uit het mini-CRM. D1 kan een
  verwijderde rij nog tijdelijk in herstelpunten (Time Travel) bewaren.
- Wijzigt de privacytekst? Pas dan ook `privacy.version` aan in alle
  vijf contentbestanden. Bij elke lead staat welke versie gold.
- Accepteer de verwerkersovereenkomst van Cloudflare in je account.

## Spamafweer

Honeypot, minimale invultijd (2 seconden), maximaal 5 aanvragen per uur
per IP-adres, maximaal 5 links, vaste herkomst (origin), maximaal 20 kB
en alleen bekende velden. Een gevulde honeypot krijgt een nepbevestiging
en wordt niet opgeslagen. Komt er toch spam door, dan is Cloudflare
Turnstile de volgende stap.

## Lokaal testen

```
node scripts/check-leads.mjs
node scripts/check-crm.mjs
node scripts/check-email.mjs
node scripts/build-dist.mjs
npx wrangler d1 migrations apply dlc-leads --local -c leads/wrangler.example.toml --persist-to .wrangler/state
npx wrangler pages dev dist --d1 LEADS_DB=VUL-IN-PRODUCTIE-ID --binding LEAD_HASH_SALT=alleen-lokaal --persist-to .wrangler/state
```
