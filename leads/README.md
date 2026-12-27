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

Er gaat **geen melding** uit bij een nieuwe lead. Kijk dus elke werkdag,
in het dashboard (D1 > `dlc-leads` > Console) of zo:

```
npx wrangler d1 execute dlc-leads --remote -c leads/wrangler.toml --command "SELECT created_at, name, email, chosen_tier, advised_tier, build FROM leads WHERE status = 'nieuw' ORDER BY created_at"
```

Zet `status` daarna op bijvoorbeeld `contact`, `klant` of `afgesloten`.

## AVG

- Bewaartermijn: 365 dagen, behalve bij status `klant`. Oude leads
  worden gewist zodra er een nieuwe aanvraag binnenkomt. Voer bij weinig
  aanvragen elke maand dit uit:

  ```
  npx wrangler d1 execute dlc-leads --remote -c leads/wrangler.toml --command "DELETE FROM leads WHERE status <> 'klant' AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-365 days'); DELETE FROM lead_rate WHERE hour < unixepoch() / 3600"
  ```

- Verzoek om inzage of verwijdering: zoek op e-mailadres en gebruik
  `SELECT` of `DELETE FROM leads WHERE email = '...'`. D1 kan een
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
node scripts/build-dist.mjs
npx wrangler d1 migrations apply dlc-leads --local -c leads/wrangler.example.toml --persist-to .wrangler/state
npx wrangler pages dev dist --d1 LEADS_DB=VUL-IN-PRODUCTIE-ID --binding LEAD_HASH_SALT=alleen-lokaal --persist-to .wrangler/state
```
