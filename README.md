# datalabcoach.nl

1-op-1 coaching om zelf je website, hosting, CMS en persoonlijke AI-assistent te bouwen en te beheren. Doe het zelf, ik zit ernaast.

## Stand

- Fase 0-prototype, live als preview op https://datalab-museai.bbss.pro (noindex).
- Definitief domein wordt datalabcoach.nl; Bens bestaande datalab.bbss.pro blijft ongemoeid tot hij anders beslist.
- Eén scherm tegelijk: home is header + hero + footer, menu en CTA's wisselen via hash-routes (#werk #assistent #mensentaal #aanpak #tarief #contact). Extra pagina #stack alleen via footer, met 36 verborgen toolpagina's (#tool-<slug>) via de klikbare tekstband.
- `/llms.txt` is de kale tekstversie voor AI/LLM, met alle toolpagina's als submenu.

## Bestanden

- `index.html` — één bestand, rendert alle copy uit ingebedde JSON.
- `content.json` — enige bron van de inhoud; ingebedde JSON in index.html moet hier exact gelijk aan zijn.
- `llms.txt` — gegenereerd uit content.json met `python3 generate-llms.py`; niet met de hand bewerken.
- `deploy-pages.mjs` — deployt index.html + content.json + llms.txt naar Cloudflare Pages (direct upload, bewust handmatig).
- `STATUS.md` — overdrachtspunt en open punten.
- `CHANGELOG.md` — wijzigingen per ronde.

## Werkwijze

1. Inhoud aanpassen in `content.json`, daarna JSON opnieuw inbedden in `index.html` en `python3 generate-llms.py` draaien.
2. Lokaal controleren: ingebedde JSON gelijk aan content.json, JS-syntax, render-test.
3. Committen in het Nederlands. Eén bouwer per ronde.
4. Deployen alleen na expliciete go: `node deploy-pages.mjs`, daarna live controle.
5. Open punten (prijzen, naam, intake) staan in STATUS.md; placeholders niet invullen zonder Ben.
