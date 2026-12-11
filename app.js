// Filter product sections by category chips + live search by product name.
// Links (اطلب الآن) are plain <a href> in HTML — they go directly to the
// product/store page with no intermediate page.
(function () {
  var chips = document.querySelectorAll('.chip');
  var sections = document.querySelectorAll('.shop-section');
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
      section.style.display = '';
    });

    cards.forEach(function (card) {
      var section = card.closest('.shop-section');
      var inSection = currentFilter === 'all' || (card.dataset.store === currentFilter || (card.querySelector('[data-store]') && card.querySelector('[data-store]').dataset.store === currentFilter));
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

  // App-first order flow with fallback form.
  var orderModal = document.getElementById('order-fallback');
  var orderForm = document.getElementById('order-form');
  var orderProduct = document.getElementById('order-product');
  var orderName = document.getElementById('order-name');
  var orderPhone = document.getElementById('order-phone');
  var orderWilaya = document.getElementById('order-wilaya');
  var orderError = document.getElementById('order-error');
  var orderSuccess = document.getElementById('order-success');
  var orderSummary = document.getElementById('order-summary');
  var selectedOrderUrl = '';

  function showOrderFallback(productName) {
    if (!orderModal) return;
    orderSuccess.hidden = true;
    orderForm.hidden = false;
    if (orderError) orderError.hidden = true;
    if (productName && orderProduct) {
      var found = false;
      for (var i = 0; i < orderProduct.options.length; i++) {
        if (orderProduct.options[i].value === productName) {
          orderProduct.selectedIndex = i;
          selectedOrderUrl = orderProduct.options[i].dataset.url || '';
          found = true;
          break;
        }
      }
      if (!found) selectedOrderUrl = '';
    } else if (orderProduct && orderProduct.selectedOptions && orderProduct.selectedOptions[0]) {
      selectedOrderUrl = orderProduct.selectedOptions[0].dataset.url || '';
    }
    orderModal.hidden = false;
    document.body.style.overflow = 'hidden';
    var firstField = orderName || orderProduct;
    if (firstField) setTimeout(function () { firstField.focus(); }, 50);
  }

  function hideOrderFallback() {
    if (!orderModal) return;
    orderModal.hidden = true;
    document.body.style.overflow = '';
  }

  function selectedProductUrl() {
    if (orderProduct && orderProduct.selectedOptions && orderProduct.selectedOptions[0]) {
      return orderProduct.selectedOptions[0].dataset.url || selectedOrderUrl;
    }
    return selectedOrderUrl;
  }

  function tryAppOrder(link) {
    var store = link.dataset.store || '';
    var productId = link.dataset.productId || '';
    var productName = link.dataset.productName || '';
    var webUrl = link.href;
    selectedOrderUrl = webUrl;

    // Sawa9ly Android app: package dz.sawa9ly (Google Play id dz.sawa9ly).
    // Keep r=114725 in both the app intent and the web fallback URL.
    if (store === 'sawa9ly' && productId) {
      var intentUrl = 'intent://product/' + encodeURIComponent(productId) + '?r=114725#Intent;scheme=https;package=dz.sawa9ly;end';
      var fallbackTimer = setTimeout(function () {
        if (!document.hidden && orderModal && orderModal.hidden) showOrderFallback(productName);
      }, 2500);
      document.addEventListener('pagehide', function () { clearTimeout(fallbackTimer); }, { once: true });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) clearTimeout(fallbackTimer);
      }, { once: true });
      window.location.href = intentUrl;
      return;
    }

    // La Casa / desktop: open the product page directly. If a popup is blocked,
    // show the fallback form instead.
    var opened = window.open(webUrl, '_blank', 'noopener');
    if (!opened) showOrderFallback(productName);
  }

  document.querySelectorAll('.order-btn').forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      tryAppOrder(link);
    });
  });

  if (orderForm) {
    orderForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = (orderName.value || '').trim();
      var phone = (orderPhone.value || '').trim();
      var wilaya = orderWilaya.value;
      var product = orderProduct.value;
      var phoneOk = /^[+0-9][0-9\s\-()]{7,19}$/.test(phone);
      if (!name || name.length < 2 || !phoneOk || !wilaya) {
        if (orderError) {
          orderError.hidden = false;
          orderError.textContent = 'عمّر الاسم ورقم الهاتف والولاية من فضلك.';
        }
        return;
      }
      var order = {
        product: product,
        name: name,
        phone: phone,
        wilaya: wilaya,
        url: selectedProductUrl(),
        createdAt: new Date().toISOString()
      };
      try {
        var existing = JSON.parse(localStorage.getItem('sawa9ly_orders') || '[]');
        existing.push(order);
        localStorage.setItem('sawa9ly_orders', JSON.stringify(existing));
      } catch (e) {}
      orderForm.hidden = true;
      orderSuccess.hidden = false;
      orderSummary.textContent = product + ' — ' + name + ' — ' + phone + ' — ' + wilaya;
    });
  }

  var orderClose = document.getElementById('order-close');
  var orderCancel = document.getElementById('order-cancel');
  var orderDone = document.getElementById('order-done');
  if (orderClose) orderClose.addEventListener('click', hideOrderFallback);
  if (orderDone) orderDone.addEventListener('click', hideOrderFallback);
  if (orderCancel) orderCancel.addEventListener('click', function () {
    var url = selectedProductUrl();
    hideOrderFallback();
    if (url) window.open(url, '_blank', 'noopener');
  });
  if (orderModal) {
    orderModal.addEventListener('click', function (event) {
      if (event.target === orderModal) hideOrderFallback();
    });
    orderModal.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hideOrderFallback();
    });
  }

})();
