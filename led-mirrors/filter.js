const grid = document.querySelector('.design-grid');
const designs = [...grid.querySelectorAll('article')];
const filter = document.querySelector('#mirror-filter');
const search = document.querySelector('#mirror-search');
const lighting = document.querySelector('#mirror-light');
const budget = document.querySelector('#mirror-budget');
const sort = document.querySelector('#mirror-sort');
const count = document.querySelector('#mirror-count');
const more = document.querySelector('#mirror-more');
const reset = document.querySelector('#mirror-reset');
const batchSize = 24;
let visibleLimit = batchSize;
for (const shape of [...new Set(designs.map(card => card.dataset.shape))].sort()) {
  filter.add(new Option(shape, shape));
}
function applyFilters() {
  const term = search.value.trim().toLowerCase();
  const ordered = [...designs];
  if (sort.value) ordered.sort((a, b) => {
    const pa = a.dataset.price, pb = b.dataset.price;
    if (!pa || !pb) return !pa && !pb ? 0 : !pa ? 1 : -1;
    return sort.value === 'low' ? Number(pa) - Number(pb) : Number(pb) - Number(pa);
  });
  let matches = 0;
  for (const card of ordered) {
    const match = (!filter.value || card.dataset.shape === filter.value) &&
      (!lighting.value || card.dataset.light === lighting.value) &&
      (!budget.value || (card.dataset.price && Number(card.dataset.price) <= Number(budget.value))) &&
      (!term || card.dataset.search.toLowerCase().includes(term));
    if (match) matches++;
    card.hidden = !match || matches > visibleLimit;
    grid.append(card);
  }
  count.textContent = matches ? 'Showing ' + Math.min(visibleLimit, matches) + ' of ' + matches + ' matching designs' : 'No matching designs. Change or clear the filters.';
  more.hidden = matches <= visibleLimit;
}
function restart() {
  visibleLimit = batchSize;
  applyFilters();
}
const params = new URLSearchParams(location.search);
const chosenShape = params.get('shape');
if (chosenShape && [...filter.options].some(option => option.value === chosenShape)) filter.value = chosenShape;
search.addEventListener('input', restart);
for (const control of [filter, lighting, budget, sort]) control.addEventListener('change', () => {
  restart();
  if (typeof gtag === 'function') gtag('event', 'mirror_filter', {shape: filter.value || 'all', lighting: lighting.value || 'all', budget: budget.value || 'all', sort: sort.value || 'featured'});
});
more.addEventListener('click', () => { visibleLimit += batchSize; applyFilters(); });
reset.addEventListener('click', () => {
  for (const control of [search, filter, lighting, budget, sort]) control.value = '';
  restart();
});
applyFilters();
