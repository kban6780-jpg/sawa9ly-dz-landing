// Filter product sections by category chips + live search by product name.
// Order links (اطلب الآن): Sawa9ly shows product + order form in-page
// (name/phone/optional phone2/wilaya/commune) then success; r=114725 kept
// in the saved order record. La Casa opens the product page directly.
(function () {

  /* ===== Facebook / Instagram in-app browser helper =====
     FB IAB blocks target=_blank (about:blank + "open external app" dialog).
     All order links are now same-tab; this banner just helps open in Chrome if needed. */
  (function iabHelper() {
    var ua = (navigator.userAgent || '').toLowerCase();
    var isFB = ua.indexOf('fban/') !== -1 || ua.indexOf('fbav/') !== -1 || ua.indexOf('fb_iab') !== -1;
    var isIG = ua.indexOf('instagram') !== -1;
    if (!isFB && !isIG) return;
    var notice = document.getElementById('iab-notice');
    if (!notice) return;
    notice.hidden = false;
    var openBtn = document.getElementById('iab-open-chrome');
    var copyBtn = document.getElementById('iab-copy');
    var closeBtn = document.getElementById('iab-close');
    var PAGE = window.location.href.split('#')[0]; // keep ?order= deep link
    if (openBtn) openBtn.addEventListener('click', function () {
      var isAndroid = /android/i.test(navigator.userAgent || '');
      if (isAndroid) {
        window.location.href = 'intent://kban6780-jpg.github.io/sawa9ly-dz-landing/#Intent;scheme=https;package=com.android.chrome;end';
      } else {
        window.open(PAGE, '_blank', 'noopener');
      }
    });
    if (copyBtn) copyBtn.addEventListener('click', function () {
      function done() { copyBtn.textContent = 'تم النسخ ✓'; setTimeout(function () { copyBtn.textContent = 'نسخ الرابط'; }, 2000); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(PAGE).then(done).catch(function () { copyBtn.textContent = PAGE; });
      } else {
        var ta = document.createElement('textarea');
        ta.value = PAGE; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { copyBtn.textContent = PAGE; }
        document.body.removeChild(ta);
      }
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { notice.hidden = true; });
  })();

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
    sections.forEach(function (section) { section.style.display = ''; });
    cards.forEach(function (card) {
      var inSection = currentFilter === 'all' || card.dataset.store === currentFilter;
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
    chip.addEventListener('click', function () { setFilter(chip.dataset.filter); });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { searchInput.value = ''; applyFilter(); }
    });
  }

  var sticky = document.getElementById('sticky-cta');
  var stickyClose = document.getElementById('sticky-close');
  var dismissed = false;
  function onScroll() {
    if (!sticky || dismissed) return;
    sticky.hidden = !(window.scrollY > 420);
  }
  if (stickyClose) stickyClose.addEventListener('click', function () { dismissed = true; sticky.hidden = true; });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  // In-page product + order form for Sawa9ly (La Casa-style flow, inside this page).
  // Sawa9ly buttons do NOT open sawa9ly.app (login screen) and do NOT use the app
  // as primary path: they show the product (image, name, price) + order form
  // (full name, phone, optional second phone, wilaya, commune), then success.
  // The Sawa9ly product URL with r=114725 is kept in the saved order record
  // for tracking. La Casa buttons keep their plain direct links and are not
  // intercepted here.
  var orderModal = document.getElementById('order-fallback');
  var orderForm = document.getElementById('order-form');
  var orderName = document.getElementById('order-name');
  var orderPhone = document.getElementById('order-phone');
  var orderPhone2 = document.getElementById('order-phone2');
  var orderWilaya = document.getElementById('order-wilaya');
  var orderCommune = document.getElementById('order-commune');
  var orderError = document.getElementById('order-error');
  var orderSuccess = document.getElementById('order-success');
  var orderSummary = document.getElementById('order-summary');
  var orderImg = document.getElementById('order-img');
  var orderProductTitle = document.getElementById('order-product-title');
  var orderProductPrice = document.getElementById('order-product-price');
  var selectedProduct = { name: '', price: '', url: '', id: '', img: '' };

  function showProductOrder(product) {
    if (!orderModal) return;
    selectedProduct = product || { name: '', price: '', url: '', id: '', img: '' };
    if (orderImg && selectedProduct.img) { orderImg.src = selectedProduct.img; orderImg.alt = selectedProduct.name || ''; }
    if (orderProductTitle) orderProductTitle.textContent = selectedProduct.name || '';
    if (orderProductPrice) orderProductPrice.textContent = selectedProduct.price || '';
    orderSuccess.hidden = true;
    orderForm.hidden = false;
    orderForm.reset();
    if (orderError) orderError.hidden = true;
    orderModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (orderName) setTimeout(function () { orderName.focus(); }, 50);
  }

  function hideOrderFallback() {
    if (!orderModal) return;
    orderModal.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.order-btn').forEach(function (link) {
    if ((link.dataset.store || '') !== 'sawa9ly') return; // La Casa: plain direct link
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var card = link.closest('.card');
      var imgEl = card ? card.querySelector('img') : null;
      showProductOrder({
        name: link.dataset.productName || (card && card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : ''),
        price: link.dataset.productPrice || '',
        url: link.href, // keeps ?r=114725 for tracking
        id: link.dataset.productId || '',
        img: imgEl ? imgEl.src : ''
      });
    });
  });

  if (orderForm) {
    orderForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = (orderName.value || '').trim();
      var phone = (orderPhone.value || '').trim();
      var phone2 = orderPhone2 ? (orderPhone2.value || '').trim() : '';
      var wilaya = orderWilaya.value;
      var commune = orderCommune ? (orderCommune.value || '').trim() : '';
      var phoneRe = /^[+0-9][0-9\s\-()]{7,19}$/;
      var phoneOk = phoneRe.test(phone);
      var phone2Ok = !phone2 || phoneRe.test(phone2);
      if (!name || name.length < 2 || !phoneOk || !phone2Ok || !wilaya || !commune || commune.length < 2) {
        if (orderError) {
          orderError.hidden = false;
          orderError.textContent = 'عمّر الاسم ورقم الهاتف والولاية والبلدية من فضلك.';
        }
        return;
      }
      var order = {
        product: selectedProduct.name,
        price: selectedProduct.price,
        url: selectedProduct.url, // sawa9ly.app link with r=114725, tracking only
        name: name,
        phone: phone,
        phone2: phone2,
        wilaya: wilaya,
        commune: commune,
        createdAt: new Date().toISOString()
      };
      try {
        var existing = JSON.parse(localStorage.getItem('sawa9ly_orders') || '[]');
        existing.push(order);
        localStorage.setItem('sawa9ly_orders', JSON.stringify(existing));
      } catch (e) {}
      orderForm.hidden = true;
      orderSuccess.hidden = false;
      orderSummary.textContent = selectedProduct.name + ' — ' + name + ' — ' + phone + ' — ' + wilaya + ' — ' + commune;
    });
  }

  var orderClose = document.getElementById('order-close');
  var orderCancel = document.getElementById('order-cancel');
  var orderDone = document.getElementById('order-done');
  if (orderClose) orderClose.addEventListener('click', hideOrderFallback);
  if (orderDone) orderDone.addEventListener('click', hideOrderFallback);
  if (orderCancel) orderCancel.addEventListener('click', hideOrderFallback);
  if (orderModal) {
    orderModal.addEventListener('click', function (event) {
      if (event.target === orderModal) hideOrderFallback();
    });
    orderModal.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hideOrderFallback();
    });
  }


  /* ===== Deep-link auto-open (direct product links from Facebook posts) =====
     Examples:
       ?order=6734        -> opens Sawa9ly product 6734 + order form immediately
       ?product=6734      -> same (alias)
       #product-6734      -> same (alias, survives Facebook link preview)
       ?order=panineuse   -> La Casa: scrolls to the card and highlights it
     Goal: customer lands directly on the product with the order form ready,
     fewest steps, no questions needed. */
  function findCardById(id) {
    var wanted = String(id || '').trim();
    if (!wanted) return null;
    var found = null;
    document.querySelectorAll('.card').forEach(function (card) {
      if (found) return;
      var btn = card.querySelector('.order-btn');
      var pid = btn ? (btn.dataset.productId || '') : '';
      var store = btn ? (btn.dataset.store || '') : '';
      if (pid && pid === wanted) found = card;
      else if (store === 'lacasa') {
        var slug = (card.dataset.name || '').replace(/\s+/g, '-').toLowerCase();
        if (slug.indexOf(wanted.toLowerCase()) !== -1) found = card;
      }
    });
    return found;
  }

  function openDeepLink() {
    var params = new URLSearchParams(window.location.search);
    var key = params.get('order') || params.get('product') || params.get('p') || '';
    if (!key && window.location.hash) {
      key = window.location.hash.replace(/^#/, '').replace(/^(product-|order-)/, '');
    }
    if (!key) return;
    var card = findCardById(key);
    if (!card) return;
    // Make sure the card is visible (reset any chip/search filter)
    if (searchInput) searchInput.value = '';
    setFilter('all');
    card.style.display = '';
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var btn = card.querySelector('.order-btn');
    if (!btn) return;
    var store = btn.dataset.store || '';
    if (store === 'sawa9ly') {
      var imgEl = card.querySelector('img');
      showProductOrder({
        name: btn.dataset.productName || (card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : ''),
        price: btn.dataset.productPrice || '',
        url: btn.href,
        id: btn.dataset.productId || key,
        img: imgEl ? imgEl.src : ''
      });
    } else {
      // La Casa: highlight the card; its order form lives on casadalgerie.com
      card.classList.add('flash');
      setTimeout(function () { card.classList.remove('flash'); }, 4000);
      btn.focus && btn.focus();
    }
  }

  // Run on load and if hash changes (same-tab navigation, no reload needed)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(openDeepLink, 300); });
  } else {
    setTimeout(openDeepLink, 300);
  }
  window.addEventListener('hashchange', openDeepLink);

})();
