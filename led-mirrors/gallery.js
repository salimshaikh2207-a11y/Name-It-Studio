const full = document.querySelector('#full');
const thumbnails = document.querySelectorAll('.mirror-thumbs a');
for (const link of thumbnails) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    full.href = full.firstElementChild.src = link.href;
    full.firstElementChild.alt = document.querySelector('#caption').textContent = link.firstElementChild.alt;
    thumbnails.forEach(item => item.setAttribute('aria-current', String(item === link)));
  });
}
const quote=document.querySelector('.quote-button'),options=document.querySelector('.mirror-options'),original=quote.href;
const pricing=window.MirrorPricing,select=options.querySelector('[data-size]'),finish=options.querySelector('[data-finish]'),lighting=options.querySelector('[data-lighting]'),custom=options.querySelector('[data-custom]');const estimated=options.dataset.estimate==='true';
function updateQuote(){let size=select.value,dimension=pricing.parseSize(size),e=null;
if(estimated){custom.hidden=!!dimension;if(!dimension){const w=Number(options.querySelector('[data-width]').value),h=Number(options.querySelector('[data-height]').value);if(w>0&&h>0){dimension=[w,h];size=w+' × '+h+' inches (custom)';}}const rate=pricing.rates[finish.value][Number(lighting.value)];e=dimension?pricing.estimate(...dimension,finish.value,lighting.value):null;document.querySelector('#mirror-rate').textContent='Rate: '+pricing.money(rate)+' / sq ft';for(const opt of select.options){const d=pricing.parseSize(opt.value),val=d?pricing.estimate(...d,finish.value,lighting.value):null;opt.textContent=opt.value+(val?' — '+pricing.money(val.total):'');}}
document.querySelector('#mirror-price').textContent=e?pricing.money(e.total):'Request a quotation';document.querySelector('#mirror-priced-size').textContent=size;document.querySelector('#mirror-price-note').textContent=estimated?'Indicative supply-only estimate; final construction, extras, delivery and applicable taxes confirmed separately.':'Custom quotation required; specifications and optional features confirmed before ordering.';
const extras=Array.from(options.querySelectorAll('input[type=checkbox]:checked'),box=>box.value);
quote.href=original+encodeURIComponent('\nSize: '+size+(estimated?'\nFinish: '+finish.selectedOptions[0].textContent+'\nLighting: '+lighting.selectedOptions[0].textContent:'')+(e?'\nEstimated supply-only price: '+pricing.money(e.total):'')+(extras.length?'\nExtras: '+extras.join(', '):'')+'\nDelivery area: ');const dock=document.querySelector('.mobile-quick-nav .quick-whatsapp');if(dock)dock.href=quote.href;}
options.addEventListener('input',updateQuote);options.addEventListener('change',event=>{updateQuote();if(event.target===select&&typeof gtag==='function')gtag('event','mirror_size_select',{product_id:location.pathname.split('/')[2],size:select.value});});window.addEventListener('pageshow',updateQuote);if(typeof gtag==='function')gtag('event','mirror_view',{product_id:location.pathname.split('/')[2]});updateQuote();
