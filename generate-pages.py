# Genereert echte statische pagina's per subroute (SEO/GEO/AI-vindbaarheid)
# uit content.json. Draaien na content-wijziging; output in pagina/<slug>/.
import json, html, pathlib
root=pathlib.Path(__file__).parent
c=json.load(open(root/'content.json'))
base='https://datalabcoach.nl'
pages=[]
def page(slug,title,desc,body,ld=None):
    d=root/'pagina'/slug; d.mkdir(parents=True,exist_ok=True)
    ldhtml=''
    if ld: ldhtml='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>'
    (d/'index.html').write_text(f'''<!doctype html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)} — datalabcoach.nl</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{base}/pagina/{slug}/">{ldhtml}
<style>body{{font:1.05rem/1.6 system-ui;max-width:46rem;margin:2rem auto;padding:0 1rem;background:#ECE8E0;color:#1A1917}}a{{color:#A63D0E}}</style>
</head><body><p><a href="{base}/">← datalabcoach.nl</a></p>
<h1>{html.escape(title)}</h1>{body}
<p><a href="{base}/#contact">Plan gratis intake (20 min)</a> ·
BENjamin Smit van BenBuilds Solutions</p></body></html>''')
    pages.append(slug)
def paras(*ts): return ''.join(f'<p>{html.escape(t)}</p>' for t in ts if t)
for s_ in c['services']:
    page('dienst-'+s_['slug'],s_['title'],s_.get('summary',''),
      paras(s_.get('summary'),s_.get('detailIntro') or s_.get('description')))
for g in c['glossary']:
    page('term-'+g['slug'],f"{g['term']} ({g['plainName']})",g['summary'],
      paras(g['summary'],g['practicalNote']),
      {"@context":"https://schema.org","@type":"DefinedTerm","name":g['term'],
       "description":g['summary']})
for t in c['stackTools']:
    page('tool-'+t['slug'],t['name'],t.get('summary',''),
      paras(t.get('summary'),t.get('detail') or t.get('practicalNote')))
for e in c.get('assistantExamples',[]):
    page('voorbeeld-'+e['slug'],e['title'],e.get('summary',''),
      paras(e.get('summary'),e.get('detailIntro')))
for st in c.get('routeSteps',c.get('approachSteps',[])):
    page('stap-'+st['slug'],st['title'],st.get('summary',''),
      paras(st.get('summary'),st.get('detailIntro')))
for t in c['pricingTiers']:
    page('tarief-'+t['slug'],f"{t['name']} — {t['priceLabel']}",t['description'],
      paras(t['description'],t.get('detailIntro')),
      {"@context":"https://schema.org","@type":"Offer","name":t['name'],
       "priceCurrency":"EUR","description":t['description']})
urls=[base+'/']+[f'{base}/pagina/{p}/' for p in pages]
(root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
 ''.join(f'<url><loc>{u}</loc></url>\n' for u in urls)+'</urlset>\n')
print(len(pages),'paginas + sitemap')
