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
const quote = document.querySelector('.quote-button');
const options = document.querySelector('.mirror-options');
const original = quote.href;
function updateQuote() {
  const select = options.querySelector('select');
  const choice = select.selectedOptions[0];
  const size = select.value;
  const price = choice?.dataset.basePrice;
  const priced = choice?.dataset.priced === 'true';
  if (price) {
    document.querySelector('#mirror-price').textContent = price;
    document.querySelector('#mirror-priced-size').textContent = size;
    document.querySelector('#mirror-price-note').textContent = priced ? 'Base price; delivery and optional features quoted separately.' : 'Share your size and requirements for a quotation.';
  }
  const extras = Array.from(options.querySelectorAll('input:checked'), box => box.value);
  quote.href = original + encodeURIComponent('\nSize: ' + size +
    (priced && price ? '\nBase price: ' + price : '') +
    (extras.length ? '\nExtras: ' + extras.join(', ') : '') + '\nDelivery area: ');
  const dockQuote = document.querySelector('.mobile-quick-nav .quick-whatsapp');
  if (dockQuote) dockQuote.href = quote.href;
}
options.addEventListener('change', event => {
  updateQuote();
  if (event.target.tagName === 'SELECT' && typeof gtag === 'function') {
    gtag('event', 'mirror_size_select', {product_id: location.pathname.split('/')[2], size: event.target.value});
  }
});
document.addEventListener('DOMContentLoaded', updateQuote);
if (typeof gtag === 'function') gtag('event', 'mirror_view', {product_id: location.pathname.split('/')[2]});
window.addEventListener('pageshow', updateQuote);
updateQuote();

