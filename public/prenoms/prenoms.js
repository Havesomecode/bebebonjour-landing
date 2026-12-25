const input = document.querySelector('#search');
const search = document.querySelector('.search');
const status = document.querySelector('.search-status');
const clear = document.querySelector('.clear-search');
const sections = [...document.querySelectorAll('.letter-section')];
const letters = [...document.querySelectorAll('.letters a')];
const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function filter() {
  const query = input.value.trim(), term = normalize(query);
  let count = 0;
  for (const section of sections) {
    let found = 0;
    for (const item of section.querySelectorAll('[data-search]')) {
      item.hidden = !normalize(item.dataset.search).includes(term);
      if (!item.hidden) found++;
    }
    count += found;
    section.hidden = found === 0;
    const letter = letters.find(link => link.dataset.letter === section.dataset.letter);
    letter.hidden = section.hidden;
  }
  status.textContent = !query ? '' : count ? `${count} prénom${count === 1 ? '' : 's'}` : `Aucun prénom trouvé pour « ${query} ».`;
  clear.hidden = !query || count > 0;
  const url = new URL(location.href);
  if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
  history.replaceState(null, '', url);
}
input.value = new URL(location.href).searchParams.get('q') || '';
input.addEventListener('input', filter);
clear.addEventListener('click', () => { input.value = ''; filter(); input.focus(); });
filter();
search.hidden = false;
