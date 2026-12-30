"""Run with Python 3.9+ after adding a record and its images. No dependencies."""
from pathlib import Path
from html import escape as e
from string import Template
from urllib.parse import quote
import json, re
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
folder = root / 'led-mirrors'
base = 'https://nameitstudio.in'
items = json.loads((folder / 'catalog.json').read_text(encoding='utf8'))
product, listing = [Template((root / 'templates' / (n+'.inc')).read_text(encoding='utf8'))
                    for n in ('mirror','mirrors')]
pages, cards = {}, []
sitemap = (root/'sitemap.xml').read_text(encoding='utf8')
for p in items:
    slug = p['slug']
    path = folder/slug/'index.html'
    if not re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*',slug) or path in pages:
        raise ValueError(f'Invalid or duplicate slug {slug}')
    url = f'/led-mirrors/{slug}/'
    name = e(p['name'].strip())
    desc = e(p['description'].strip())
    if not (name and desc and p['images'] and (p['sizes'] or p['custom'])):
        raise ValueError(slug)
    photos = []
    for file, alt in p['images']:
        if not re.fullmatch(r'(?:\.\./reference-images/)?[a-zA-Z0-9_-]+\.(webp|jpe?g|png)',file) or not alt.strip() or not ((folder / 'reference-images' / file.rsplit('/',1)[-1]) if file.startswith('../reference-images/') else (path.parent/file)).stat().st_size:
            raise ValueError(file)
        photos.append(('/led-mirrors/reference-images/'+file.rsplit('/',1)[-1] if file.startswith('../reference-images/') else url+file,e(alt)))
    cover, alt = photos[0]
    if not cards:
        hero, label = photos[min(1,len(photos)-1)]
        hero_html = f'<a href="{url}"><img class="mirror-photo" src="{hero}" alt="{name} · {label}"></a>'
        share = base+cover
    tags = e(p['shape']+' · '+p['lighting'])
    price = e(p.get('price') or 'Request a quotation')
    ref_note = '<p class="reference-label">AI-retouched design reference · Final finish subject to approval</p>' if p.get('retouchedReference') else '<p class="reference-label">AI-generated design preview · Final finish subject to approval</p>' if p.get('generatedPreview') else ('<p class="reference-label">Design reference · Final finish subject to approval</p>' if p.get('reference') else '')
    quote_note = 'Indicative price only. Confirm final price, dimensions and features before ordering. ' if p.get('referencePrice') else ''
    sizes = p['sizes'] + (['Custom size'] if p['custom'] else [])
    summary = e(' / '.join(sizes))
    cards.append(f"""<article data-shape="{e(p['shape'])}" data-search="{e(p['name']+' '+p['shape']+' '+' '.join(p.get('features',[])))}"><a href="{url}"><img class="mirror-photo" loading="lazy" src="{cover}" alt="{alt}">
    {ref_note}<p class="eyebrow">{tags}</p><h3>{name}</h3><p>{summary}</p><strong>{price}</strong>
    <span>View design →</span></a></article>""")
    metadata = f"""<title>{name} | Name It Studio</title>
    <meta name="description" content="{desc} Supply only. Installation not provided.">
    <link rel="canonical" href="{base}{url}"><meta property="og:url" content="{base}{url}">
    <meta property="og:title" content="{name}"><meta property="og:description" content="{desc}">
    <meta property="og:image" content="{base}{cover}">"""
    thumbs = ''.join(f'<a href="{src}" aria-current="{str(i==0).lower()}"><img src="{src}" alt="{caption}"></a>'
                     for i,(src,caption) in enumerate(photos))
    if len(photos) == 1:
        thumbs = ''
    choices = ''.join(f'<option>{e(s)}</option>' for s in sizes)
    options = ''.join(f'<label><input type="checkbox" value="{e(o)}"> {e(o)} (quoted separately)</label>' for o in p['options'])
    specs = ''.join(f'<li>{e(s)}</li>' for s in p['specs'])
    enquiry = quote(f"Hello Name It Studio, please quote for {p['name']}.\n{base}{url}",safe='')
    details = f"""<div class="mirror-gallery">
    <a id="full" href="{cover}"><img class="mirror-photo" src="{cover}" alt="{alt}"></a>
    <p id="caption" aria-live="polite">{alt}</p>{ref_note}<div class="mirror-thumbs">{thumbs}</div></div>
    <div class="product-copy"><p class="eyebrow">{tags}</p><h1>{name}</h1><p class="lead">{desc}</p>
    <div class="product-price"><strong>{price}</strong>{quote_note}Supply only · Installation not provided</div>
    <div class="mirror-options"><label>Size <select>{choices}</select></label>{options}</div>
    <a class="quote-button" href="https://wa.me/919082405720?text={enquiry}" target="_blank" rel="noopener noreferrer">Request a quote on WhatsApp →</a>
    <h2>Product details</h2><ul>{specs}</ul>"""
    pages[path] = product.substitute(name=name,metadata=metadata,details=details)
    loc = f'<loc>{base}{url}</loc>'
    if loc not in sitemap:
        sitemap = sitemap.replace('</urlset>',f'  <url>{loc}</url>\n</urlset>')
active = {f'{base}/led-mirrors/{p["slug"]}/' for p in items}
sitemap = re.sub(r'\s*<url>\s*<loc>https://nameitstudio\.in/led-mirrors/[^/<]+/</loc>[\s\S]*?</url>', lambda m: m.group(0) if re.search(r'<loc>([^<]+)</loc>',m.group(0)).group(1) in active else '', sitemap)
if (folder/'collection-hero-v2.webp').is_file():
    hero_html = '<a href="#designs"><img class="mirror-photo" src="/led-mirrors/collection-hero-v2.webp" alt="Warm backlit round LED mirror above a vanity"></a>'
    share = base+'/led-mirrors/collection-hero-v2.webp'
pages[folder/'index.html'] = listing.substitute(cards='\n'.join(cards),hero=hero_html,cover=share)
ET.fromstring(sitemap)
pages[root/'sitemap.xml'] = sitemap
for dest, html in pages.items():
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(html,encoding='utf8')
print(f'Built {len(cards)} mirrors')

