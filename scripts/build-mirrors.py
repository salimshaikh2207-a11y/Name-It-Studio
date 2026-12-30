"""Run with Python 3.9+ after adding a record and its images. No dependencies."""
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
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
def rupees(n):
    # Indian numbering (e.g. 12,500 or 1,25,000).
    digits = str(int(n))
    tail = digits[-3:]
    prefix = digits[:-3]
    parts = []
    while prefix:
        parts.insert(0, prefix[-2:])
        prefix = prefix[:-2]
    return '₹' + ','.join(parts + [tail])

def size_amount(size, rate):
    m = re.fullmatch(r'\s*(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)\s*(?:inches|in|inch)?\s*', size)
    if not m:
        return None
    return int((Decimal(m[1]) * Decimal(m[2]) * Decimal(str(rate)) / 144).quantize(Decimal('1'), rounding=ROUND_HALF_UP))

def pricing(p):
    sizes = list(p['sizes'])
    rate = p.get('referencePrice')
    kind = p.get('pricingType')
    example = False
    if kind == 'sqft' and rate and not sizes and p['custom']:
        # Illustrative reference dimensions for custom-only designs.
        s = '18 × 18 inches' if p['shape'] == 'Round' else ('18 × 48 inches' if p['shape'] == 'Full-Length' else '18 × 24 inches')
        sizes = [s]
        example = True
    entries = []
    for size in sizes:
        amount = (size_amount(size, rate) if kind == 'sqft' and rate else int(rate) if kind == 'fixed' and rate else None)
        entries.append((size, amount, example))
    # Prefer the lowest priced listed size as the initial choice.
    entries.sort(key=lambda entry: (entry[1] is None, entry[1] or 0))
    if p['custom']:
        entries.append(('Custom size', None, False))
    return entries, example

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
    entries, example = pricing(p)
    size, amount, _ = entries[0]
    price = rupees(amount) if amount is not None else 'Request a quotation'
    if amount is not None:
        card_price = ('Example: ' if example else 'From ' if sum(v is not None for _,v,_ in entries) > 1 or p['custom'] else '') + price
        if p.get('pricingType') == 'sqft':
            card_price += ' · ' + size.replace(' inches',' in')
    else:
        card_price = price
    summary = e(' / '.join((label + (' (example)' if is_example else '')) for label,_,is_example in entries))
    quote_note = 'Base price; delivery and optional features quoted separately. ' if amount is not None else 'Share your size and requirements for a quotation. '
    rate_note = (f'<span class="mirror-rate" id="mirror-rate">Rate: {rupees(p["referencePrice"])} / sq ft</span>' if p.get('pricingType') == 'sqft' and p.get('referencePrice') else '')
    selected_size = size + (' (example)' if example else '')
    light_type = 'clock' if p['lighting']=='Decorative clock' else ('unlit' if p['lighting']=='Without LED' else 'led')
    card_amount = amount if amount is not None else ''
    cards.append(f"""<article data-light="{light_type}" data-price="{card_amount}" data-shape="{e(p['shape'])}" data-search="{e(p['name']+' '+p['shape']+' '+' '.join(p.get('features',[])))}"><a href="{url}"><img class="mirror-photo" loading="lazy" decoding="async" width="600" height="600" src="{cover}" alt="{alt}">
    <p class="eyebrow">{tags}</p><h3>{name}</h3><p>{summary}</p><strong>{e(card_price)}</strong>
    <span>View design →</span></a></article>""")
    metadata = f"""<title>{name} | Name It Studio</title>
    <meta name="description" content="{desc} Supply only. Installation not provided.">
    <link rel="canonical" href="{base}{url}"><meta property="og:url" content="{base}{url}">
    <meta property="og:title" content="{name}"><meta property="og:description" content="{desc}">
    <meta property="og:image" content="{base}{cover}">"""
    breadcrumb = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":base+"/"},{"@type":"ListItem","position":2,"name":"LED Mirrors","item":base+"/led-mirrors/"},{"@type":"ListItem","position":3,"name":p['name'],"item":base+url}]}
    schema = {"@context":"https://schema.org","@type":"Product","name":p['name'],"description":p['description'],"image":[base+src for src,_ in photos],"brand":{"@type":"Brand","name":"Name It Studio"},"url":base+url}
    if amount is not None and not example:
        schema["offers"]={"@type":"Offer","priceCurrency":"INR","price":amount,"url":base+url}
    for block in [breadcrumb,schema]:
        metadata += '<script type="application/ld+json">'+json.dumps(block,ensure_ascii=False).replace('<','\u003c')+'</script>'
    thumbs = ''.join(f'<a href="{src}" aria-current="{str(i==0).lower()}"><img src="{src}" alt="{caption}"></a>'
                     for i,(src,caption) in enumerate(photos))
    if len(photos) == 1:
        thumbs = ''
    def choice(label, value, is_example):
        display = label + (' (example)' if is_example else '')
        display_price = rupees(value) if value is not None else 'Request a quotation'
        return f'<option value="{e(display)}" data-base-price="{e(display_price)}" data-priced="{str(value is not None).lower()}">{e(display)} — {e(display_price)}</option>'
    choices = ''.join(choice(*entry) for entry in entries)
    options = ''.join(f'<label><input type="checkbox" value="{e(o)}"> {e(o)} (quoted separately)</label>' for o in p['options'])
    specs = ''.join(f'<li>{e(s)}</li>' for s in p['specs'])
    enquiry = quote(f"Hello Name It Studio, please quote for {p['name']}.\n{base}{url}",safe='')
    details = f"""<div class="mirror-gallery">
    <a id="full" href="{cover}"><img class="mirror-photo" src="{cover}" alt="{alt}"></a>
    <p id="caption" aria-live="polite">{alt}</p><div class="mirror-thumbs">{thumbs}</div></div>
    <div class="product-copy"><p class="eyebrow">{tags}</p><h1>{name}</h1><p class="lead">{desc}</p>
    <div class="product-price"><strong id="mirror-price" aria-live="polite">{e(price)}</strong><span id="mirror-priced-size">{e(selected_size)}</span>{rate_note}<span id="mirror-price-note">{e(quote_note)}</span><span>Supply only · Installation not provided</span></div>
    <div id="mirror-options" class="mirror-options"><label>Size <select>{choices}</select></label>{options}</div>
    <a class="quote-button" data-mirror-quote="1" href="https://wa.me/919082405720?text={enquiry}" target="_blank" rel="noopener noreferrer">Request a quote on WhatsApp →</a>
    <h2>Product details</h2><ul>{specs}</ul>"""
    similar = [q for q in items if q['slug']!=slug and q['shape']==p['shape'] and q['lighting']==p['lighting']][:3]
    if len(similar)<3:
        similar += [q for q in items if q['slug']!=slug and q not in similar and q['shape']==p['shape']][:3-len(similar)]
    if len(similar)<3:
        similar += [q for q in items if q["slug"]!=slug and q not in similar and q["lighting"]==p["lighting"]][:3-len(similar)]
    if len(similar)<3:
        similar += [q for q in items if q["slug"]!=slug and q not in similar][:3-len(similar)]
    related_cards=[]
    for q in similar:
        q_url='/led-mirrors/'+q['slug']+'/'
        q_file,q_alt=q['images'][0]
        q_src='/led-mirrors/reference-images/'+q_file.rsplit('/',1)[-1] if q_file.startswith('../reference-images/') else q_url+q_file
        q_entries,q_example=pricing(q)
        q_amount=q_entries[0][1]
        q_price=('Example: ' if q_example else 'From ' if q['custom'] else '')+rupees(q_amount) if q_amount is not None else 'Request a quote'
        related_cards.append(f'<a href="{e(q_url)}"><img class="mirror-photo" src="{e(q_src)}" alt="{e(q_alt)}" width="600" height="600" loading="lazy" decoding="async"><strong>{e(q["name"])}</strong><span>{e(q_price)}</span></a>')
    related='<section class="mirror-related"><h2>Explore similar designs</h2><div class="mirror-related-grid">' + ''.join(related_cards)+'</div><a href="/led-mirrors/#designs">Browse all mirrors →</a></section>' if related_cards else ''
    pages[path] = product.substitute(name=name,metadata=metadata,details=details,related=related)
    loc = f'<loc>{base}{url}</loc>'
    if loc not in sitemap:
        sitemap = sitemap.replace('</urlset>',f'  <url>{loc}</url>\n</urlset>')
    image_tags=''.join(f'<image:image><image:loc>{e(base+src)}</image:loc></image:image>' for src,_ in photos)
    sitemap=re.sub(r'(<url>\s*'+re.escape(loc)+r')(?:[\s\S]*?)(</url>)',lambda m:m.group(1)+image_tags+m.group(2),sitemap,count=1)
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

