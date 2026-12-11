// Filter product sections by category chips + live search by product name.
// Links (اطلب الآن) are plain <a href> in HTML — they go directly to the
// product/store page with no intermediate page.
(function () {
  var chips = document.querySelectorAll('.chip');
  var sections = document.querySelectorAll('[data-section]');
  var cards = document.querySelectorAll('.card');
  var searchInput = document.getElementById('search');
  var emptyState = document.getElementById('empty-state');
  var currentFilter = 'all';

  function normalize(text) {
    return (text || '').toString().toLowerCase().trim();
  }

  function applyFilter() {
    var query = normalize(searchInput ? searchInput.value : '');
    var visibleCount = 0;

    sections.forEach(function (section) {
      section.style.display =
        currentFilter === 'all' || section.dataset.section === currentFilter ? '' : 'none';
    });

    cards.forEach(function (card) {
      var section = card.closest('[data-section]');
      var inSection = currentFilter === 'all' || (section && section.dataset.section === currentFilter);
      var name = normalize(card.dataset.name) + ' ' + normalize(card.querySelector('h3') ? card.querySelector('h3').textContent : '');
      var matchesQuery = !query || name.indexOf(query) !== -1;
      var show = inSection && matchesQuery;
      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });

    if (emptyState) emptyState.hidden = visibleCount !== 0;
  }

  function setFilter(name) {
    currentFilter = name;
    chips.forEach(function (chip) {
      var active = chip.dataset.filter === name;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    applyFilter();
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      setFilter(chip.dataset.filter);
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { searchInput.value = ''; applyFilter(); }
    });
  }

  // Sticky CTA: show after scrolling past the hero, dismissible.
  var sticky = document.getElementById('sticky-cta');
  var stickyClose = document.getElementById('sticky-close');
  var dismissed = false;

  function onScroll() {
    if (!sticky || dismissed) return;
    var pastHero = window.scrollY > 420;
    sticky.hidden = !pastHero;
  }

  if (stickyClose) {
    stickyClose.addEventListener('click', function () {
      dismissed = true;
      sticky.hidden = true;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
