# Genereert echte statische pagina's per subroute (SEO/GEO/AI-vindbaarheid)
# uit content.json. Draaien na content-wijziging; output in pagina/<slug>/.
# siteSettings.noindex stuurt de robots-meta in index.html en elke pagina,
# en bepaalt wat er in sitemap.xml en robots.txt staat.
import json, html, pathlib, re
root=pathlib.Path(__file__).parent
c=json.loads((root/'content.json').read_text(encoding='utf-8'))
dicht=c['siteSettings']['noindex']
robots_meta='<meta name="robots" content="'+('noindex,nofollow' if dicht else 'index,follow')+'">'
def write(path,text): path.write_text(text,encoding='utf-8',newline='\n')
base='https://datalabcoach.nl'
pages=[]
def page(slug,title,desc,body,ld=None):
    d=root/'pagina'/slug; d.mkdir(parents=True,exist_ok=True)
    ldhtml=''
    if ld: ldhtml='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>'
    write(d/'index.html',f'''<!doctype html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{robots_meta}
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
# Hoofdpagina: alleen de robots-regel, de rest van index.html blijft gelijk.
home=(root/'index.html').read_bytes()
new_home,n=re.subn(rb'<meta name="robots" content="[^"]*">',robots_meta.encode(),home)
assert n==1, f'robots-meta in index.html: {n} gevonden, 1 verwacht'
if new_home!=home: (root/'index.html').write_bytes(new_home)
# Dicht: geen noindex-pagina's in de sitemap en geen verwijzing ernaar.
urls=[] if dicht else [base+'/']+[f'{base}/pagina/{p}/' for p in pages]
write(root/'sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n'
 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
 ''.join(f'<url><loc>{u}</loc></url>\n' for u in urls)+'</urlset>\n')
# Crawlers blijven altijd welkom: alleen dan kunnen ze de noindex lezen.
write(root/'robots.txt','\n'.join(f'User-agent: {bot}\nAllow: /\n' for bot in ['*','GPTBot','ClaudeBot','PerplexityBot'])
 +('' if dicht else f'\nSitemap: {base}/sitemap.xml\n'))
print(len(pages),'paginas,',len(urls),'urls in sitemap,','noindex' if dicht else 'openbaar')
