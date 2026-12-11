// Filter the product sections by category chips.
(function () {
  var chips = document.querySelectorAll('.chip');
  var sections = document.querySelectorAll('[data-section]');

  function setFilter(name) {
    chips.forEach(function (chip) {
      chip.classList.toggle('active', chip.dataset.filter === name);
    });
    sections.forEach(function (section) {
      section.style.display =
        name === 'all' || section.dataset.section === name ? '' : 'none';
    });
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      setFilter(chip.dataset.filter);
    });
  });
})();
