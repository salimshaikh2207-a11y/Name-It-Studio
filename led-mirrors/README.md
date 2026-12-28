# Adding an LED mirror
1. Copy a record in catalog.json. Use a unique lowercase hyphenated slug. The first record supplies the collection hero (second photo if available). The homepage category photo is independent.
2. Place the photos in led-mirrors/<slug>/ and list each as [filename, description]. First image is the card and sharing image. Use WebP, JPG or PNG. Put the size guide last.
3. Confirm name, shape, lighting, description, sizes, custom (true/false), options and specs. Leave price absent for quotations or provide a confirmed display string such as "From ₹…". Supply only applies to all mirrors.
4. Run python3 scripts/build-mirrors.py from the repository root. Preview the collection, new page and enquiry. Commit the JSON, images, generated pages and sitemap.xml together. No build runs on the host.
5. Do not rename or remove existing slugs without handling redirects and obsolete sitemap entries separately.

Imported designs can reference one shared category photo using "../reference-images/<filename>.jpg".
Set reference=true when an image shows a category rather than the exact design. Include indicative
price wording pending the seller's final quote. Do not advertise guaranteed features or installation.

Curated catalogue (18 supplied designs plus Aurelia): keep a product-specific image in each product directory. Use the catalogue record as the source of truth. Removed designs must be excluded from catalog.json and sitemap.xml; keep a noindex redirect from the old URL to the collection instead of leaving obsolete product pages live.
