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
  const size = options.querySelector('select').value;
  const extras = Array.from(options.querySelectorAll('input:checked'), box => box.value);
  quote.href = original + encodeURIComponent('\nSize: ' + size +
    (extras.length ? '\nExtras: ' + extras.join(', ') : '') + '\nDelivery area: ');
}
options.addEventListener('change', updateQuote);
window.addEventListener('pageshow', updateQuote);
updateQuote();
