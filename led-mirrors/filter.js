const designs = [...document.querySelectorAll('.design-grid article')];
const filter = document.querySelector('#mirror-filter');
const search = document.querySelector('#mirror-search');
const count = document.querySelector('#mirror-count');
for (const shape of [...new Set(designs.map(card => card.dataset.shape))].sort()) {
  filter.add(new Option(shape, shape));
}
function applyFilters() {
  const term = search.value.trim().toLowerCase();
  let visible = 0;
  for (const card of designs) {
    card.hidden = !!((filter.value && card.dataset.shape !== filter.value) ||
      (term && !card.dataset.search.toLowerCase().includes(term)));
    if (!card.hidden) visible++;
  }
  count.textContent = visible ? visible + ' of ' + designs.length + ' designs' : 'No matching designs. Try a different search.';
}
const chosenShape = new URLSearchParams(location.search).get('shape');
if (chosenShape && [...filter.options].some(option => option.value === chosenShape)) filter.value = chosenShape;
search.addEventListener('input', applyFilters);
filter.addEventListener('change', applyFilters);
applyFilters();
