// Filter product sections by category chips + live search by product name.
// Order links (اطلب الآن): Sawa9ly button opens the Sawa9ly app directly
// with the product preselected (r=114725). If the app is not installed,
// the in-page fill form opens (name/phone/wilaya/commune, total after
// commission) and the order is saved to Supabase public.orders.
// v24: "اطلب الآن" opens the Sawa9ly app directly (product + r=114725),
// in-page form + Supabase save as fallback when the app is absent.
// v20: Supabase orders insert (public.orders) + WhatsApp fallback kept;
// LTR numbers without spaces; single-line final price; no clipped cart;
// no horizontal scroll; ?order= opens the form instantly.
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
    var catVisible = {};
    sections.forEach(function (section) { section.style.display = ''; });
    cards.forEach(function (card) {
      var inSection;
      if (currentFilter === 'all') inSection = true;
      else if (currentFilter.indexOf('cat:') === 0) inSection = card.dataset.cat === currentFilter.slice(4);
      else inSection = card.dataset.store === currentFilter;
      var name = normalize(card.dataset.name) + ' ' + normalize(card.querySelector('h3') ? card.querySelector('h3').textContent : '');
      var matchesQuery = !query || name.indexOf(query) !== -1;
      var show = inSection && matchesQuery;
      card.style.display = show ? '' : 'none';
      if (show) {
        visibleCount++;
        var c = card.dataset.cat || '';
        catVisible[c] = (catVisible[c] || 0) + 1;
      }
    });
    // hide category headings with no visible cards (empty sections when filtering/searching)
    document.querySelectorAll('.cat-heading').forEach(function (h) {
      h.style.display = (catVisible[h.dataset.cat] || 0) > 0 ? '' : 'none';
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
  // In-page product + order form for Sawa9ly (fallback inside this page):
  // Sawa9ly buttons first try to open the Sawa9ly app directly; when the app
  // is not installed, this form shows (image, name, price) + order form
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

  /* ===== Supabase: save confirmed orders into public.orders =====
     Config lives in supabase-config.js (public anon key, RLS protected).
     Karim pastes the anon public key there from the Supabase dashboard —
     never send it in chat. For testing, the key can also come from
     ?sbkey=<key> (saved to localStorage on this phone only) or ?configure
     (prompt once on this phone). WhatsApp stays as fallback until the first
     test order is verified in the table. */
  function sbConfig() {
    var url = (typeof window !== 'undefined' && window.SUPABASE_URL) ? String(window.SUPABASE_URL) : '';
    var key = (typeof window !== 'undefined' && window.SUPABASE_ANON_KEY) ? String(window.SUPABASE_ANON_KEY).trim() : '';
    var table = (typeof window !== 'undefined' && window.SUPABASE_TABLE) ? String(window.SUPABASE_TABLE) : 'orders';
    var cols = (typeof window !== 'undefined' && window.SUPABASE_COLUMNS) ? window.SUPABASE_COLUMNS : null;
    try {
      var qk = new URLSearchParams(window.location.search).get('sbkey');
      if (qk && qk.trim()) { key = qk.trim(); localStorage.setItem('sawa9ly_sb_key', key); }
      if (!key) { var saved = localStorage.getItem('sawa9ly_sb_key') || ''; if (saved) key = saved; }
    } catch (e) {}
    return { url: url, key: key, table: table, cols: cols };
  }
  try {
    if (new URLSearchParams(window.location.search).has('configure')) {
      var nk = window.prompt('الصق مفتاح anon العام من لوحة Supabase (Project Settings -> API)', '');
      if (nk && nk.trim()) localStorage.setItem('sawa9ly_sb_key', nk.trim());
    }
  } catch (e) {}
  function sbPayload(o) {
    var c = sbConfig();
    var cols = c.cols || {};
    function col(k, d) { return cols[k] || d; }
    var productsText = '';
    var qtyTotal = 0;
    var beforeTotal = 0;
    var afterTotal = 0;
    var commTotal = 0;
    if (o.items && o.items.length) {
      var parts = [];
      o.items.forEach(function (it) {
        var q = Number(it.qty || 1);
        var pn = Number(it.priceNum || 0);
        var bn = Number(it.beforeNum || 0);
        var cm = Number(it.commission || 500);
        qtyTotal += q; beforeTotal += bn * q; afterTotal += pn * q; commTotal += cm * q;
        parts.push(String(it.name || it.product || '') + ' x' + q + ' = ' + pn * q + ' DZD');
      });
      productsText = parts.join(' | ');
    } else {
      var q1 = Number(o.qty_num || 1);
      var p1 = Number(o.priceNum || 0);
      var b1 = Number(o.beforeNum || 0);
      var c1 = Number(o.commission || 500);
      qtyTotal = q1; beforeTotal = b1 * q1; afterTotal = p1 * q1; commTotal = c1 * q1;
      productsText = String(o.product || '') + ' x' + q1;
    }
    var payload = {};
    payload[col('name', 'name')] = o.name;
    payload[col('phone', 'phone')] = o.phone;
    payload[col('wilaya', 'wilaya')] = o.wilaya;
    payload[col('commune', 'commune')] = o.commune;
    payload[col('products', 'products')] = productsText;
    payload[col('quantity', 'quantity')] = qtyTotal;
    payload[col('total_before', 'total_before')] = beforeTotal;
    payload[col('commission', 'commission')] = commTotal;
    payload[col('total_after', 'total_after')] = afterTotal;
    payload[col('referral', 'referral')] = 'r=114725';
    payload[col('status', 'status')] = 'new';
    payload[col('source', 'source')] = 'landing';
    return payload;
  }
  function saveOrderToSupabase(o) {
    var c = sbConfig();
    if (!c.url || !c.key) return Promise.resolve({ ok: false, reason: 'no_key' });
    var url = c.url.replace(/\/$/, '') + '/rest/v1/' + encodeURIComponent(c.table);
    var body;
    try { body = sbPayload(o); } catch (e) { return Promise.resolve({ ok: false, reason: 'payload_error' }); }
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 10000) : null;
    return fetch(url, {
      method: 'POST',
      headers: {
        'apikey': c.key,
        'Authorization': 'Bearer ' + c.key,
        'Content-Type': 'application/json',
        'Accept-Profile': 'public',
        'Content-Profile': 'public',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (resp) {
      if (timer) clearTimeout(timer);
      return resp.text().then(function (txt) {
        var ok = resp.ok;
        try { localStorage.setItem('sawa9ly_sb_last', JSON.stringify({ ok: ok, status: resp.status, body: txt.slice(0, 800), at: new Date().toISOString() })); } catch (e) {}
        if (ok) return { ok: true };
        return { ok: false, status: resp.status, body: txt.slice(0, 300) };
      });
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      try { localStorage.setItem('sawa9ly_sb_last', JSON.stringify({ ok: false, reason: 'network', at: new Date().toISOString() })); } catch (e) {}
      return { ok: false, reason: 'network' };
    });
  }
  function orderSbStatusEl() { return document.getElementById('order-sb-status'); }


  function showProductOrder(product) {
    if (!orderModal) return;
    selectedProduct = product || { name: '', price: '', url: '', id: '', img: '' };
    if (orderImg && selectedProduct.img) { orderImg.src = selectedProduct.img; orderImg.alt = selectedProduct.name || ''; }
    if (orderProductTitle) orderProductTitle.textContent = selectedProduct.name || '';
    if (orderProductPrice) orderProductPrice.textContent = selectedProduct.price || '';
    orderSuccess.hidden = true;
    var waBtnAtShow = document.getElementById('order-wa-btn');
    if (waBtnAtShow) waBtnAtShow.hidden = true;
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
    var store = link.dataset.store || '';
    // Karim's rule (11 Dec 2026): the Sawa9ly "اطلب الآن" button opens the
    // Sawa9ly app directly with the product preselected (r=114725 kept).
    // If the app is NOT installed / does not open, the customer stays on
    // this page and fills the in-page order form, and the order is saved
    // to Supabase public.orders exactly as before (total after commission).
    // The shown commission (+500 light / +1000 heavy) is unchanged.
    // La Casa keeps its plain direct link and is not intercepted here.
    if (store !== 'sawa9ly') return;
    link.addEventListener('click', function (event) {
      // Prevent the plain https navigation so we can try the app first.
      event.preventDefault();
      event.stopPropagation();
      var card = link.closest('.card');
      var imgEl = card ? card.querySelector('img') : null;
      var beforeNum = parsePrice(link.dataset.productPrice || '');
      var finalNum = finalPriceNum(card, beforeNum);
      var product = {
        name: link.dataset.productName || (card && card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : ''),
        price: fmtNum(finalNum) + ' دج',
        priceNum: finalNum,
        beforeNum: beforeNum,
        commission: commissionFor(card),
        url: link.href, // keeps ?r=114725 for tracking
        id: link.dataset.productId || '',
        img: imgEl ? imgEl.src : ''
      };
      // No product id -> cannot deep-link the app: straight to the form.
      if (!product.id) { showProductOrder(product); return; }
      // 1) Try to open the Sawa9ly app directly with the product preselected.
      var appOpened = false;
      function onVis() { if (document.hidden) appOpened = true; }
      document.addEventListener('visibilitychange', onVis);
      try {
        window.location.href = 'intent://sawa9ly.app/product/' + product.id + '?r=114725#Intent;scheme=https;package=dz.sawa9ly;end';
      } catch (e) {}
      // 2) Fallback: app not installed / did not take over -> the in-page
      // order form (name, phone, wilaya, commune, product + total after
      // commission) opens on this page; the order is saved to Supabase.
      var fallbackTimer = setTimeout(function () {
        document.removeEventListener('visibilitychange', onVis);
        if (!appOpened && !document.hidden) { showProductOrder(product); }
      }, 2500);
      // Page hidden = the app took over: cancel the form fallback.
      document.addEventListener('visibilitychange', function cancelFallback() {
        if (document.hidden) {
          clearTimeout(fallbackTimer);
          document.removeEventListener('visibilitychange', cancelFallback);
        }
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
      var totalText = selectedProduct.cartMode
        ? (selectedProduct.total || selectedProduct.price || '')
        : fmtNum((selectedProduct.priceNum || 0) * (singleQty || 1)) + ' دج';
      var order = {
        product: selectedProduct.name,
        price: selectedProduct.price,
        price_before_commission: selectedProduct.beforeNum ? fmtNum(selectedProduct.beforeNum) + ' دج' : '',
        commission: selectedProduct.commission || 0,
        qty: selectedProduct.cartMode ? 'cart' : String(singleQty || 1),
        qty_num: selectedProduct.cartMode ? 0 : (singleQty || 1),
        priceNum: selectedProduct.priceNum || 0,
        beforeNum: selectedProduct.beforeNum || 0,
        items: selectedProduct.items || null,
        total: totalText,
        url: selectedProduct.url,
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
      // WhatsApp text (fallback only - never auto-open: FB IAB blocks popups = white page)
      var waLines = [];
      waLines.push('طلب جديد — Sawa9ly DZ');
      waLines.push('الاسم: ' + name);
      waLines.push('الهاتف: ' + phone + (phone2 ? ' / ' + phone2 : ''));
      waLines.push('الولاية: ' + wilaya);
      waLines.push('البلدية: ' + commune);
      if (selectedProduct.items) {
        waLines.push('المنتجات:');
        selectedProduct.items.forEach(function (it) {
          waLines.push('- ' + (it.name || it.product) + ' × ' + it.qty + ' = ' + fmtNum((it.priceNum || 0) * (it.qty || 0)) + ' دج (قبل العمولة ' + fmtNum(it.beforeNum || 0) + ' + عمولة ' + (it.commission || 500) + ')');
        });
      } else {
        waLines.push('المنتج: ' + selectedProduct.name + ' × ' + (singleQty || 1) + ' = ' + totalText + ' (قبل العمولة ' + fmtNum(selectedProduct.beforeNum || 0) + ' + عمولة ' + (selectedProduct.commission || 500) + ')');
      }
      waLines.push('المجموع (بعد العمولة): ' + totalText);
      var waUrl = waOrderUrl(waLines);
      order.wa_url = waUrl;

      var wasCartMode = !!selectedProduct.cartMode;
      orderForm.hidden = true;
      orderSuccess.hidden = false;
      orderSummary.textContent = (selectedProduct.items ? ('طلب ' + selectedProduct.items.length + ' منتج — ' + (selectedProduct.total || totalText)) : (selectedProduct.name + ' × ' + (singleQty || 1))) + ' — ' + totalText + ' — ' + name + ' — ' + phone + ' — ' + wilaya + ' — ' + commune;
      var waBtn = document.getElementById('order-wa-btn');
      if (waBtn) { waBtn.href = waUrl; waBtn.hidden = false; }
      var sbEl = orderSbStatusEl();
      function sbNote(ok, msg, warn) {
        if (!sbEl) return;
        sbEl.hidden = false;
        sbEl.textContent = msg;
        sbEl.classList.toggle('warn', !!warn);
      }
      // Supabase first, WhatsApp button stays as fallback (same screen, no popup).
      saveOrderToSupabase(order).then(function (res) {
        if (res && res.ok) { sbNote(true, 'تم حفظ طلبك في النظام ✓', false); }
        else { sbNote(false, 'طلبك جاهز — اضغط زر واتساب لإرساله كاحتياط.', true); }
      }).catch(function () {
        sbNote(false, 'طلبك جاهز — اضغط زر واتساب لإرساله كاحتياط.', true);
      });
      if (wasCartMode) { clearCart(); }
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
    // Open form instantly (fix #5): no smooth scroll before modal.
    var btn = card.querySelector('.order-btn');
    if (!btn) return;
    var store = btn.dataset.store || '';
    if (store === 'sawa9ly') {
      var imgEl = card.querySelector('img');
      var dlBeforeNum = parsePrice(btn.dataset.productPrice || '');
      var dlFinalNum = finalPriceNum(card, dlBeforeNum);
      showProductOrder({
        name: btn.dataset.productName || (card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : ''),
        price: fmtNum(dlFinalNum) + ' دج',
        priceNum: dlFinalNum,
        beforeNum: dlBeforeNum,
        commission: commissionFor(card),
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

  /* ===== السلة: أضف للسلة + اختيار الكمية (1,2,3...) + طلب واحد بأكثر من منتج ===== */
  var CART_KEY = 'sawa9ly_cart';
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}'); } catch (e) { cart = {}; }
  var cartFab = document.getElementById('cart-fab');
  var cartCount = document.getElementById('cart-count');
  var cartDrawer = document.getElementById('cart-drawer');
  var cartItemsEl = document.getElementById('cart-items');
  var cartTotalEl = document.getElementById('cart-total');
  var cartClose = document.getElementById('cart-close');
  var cartCheckoutBtn = document.getElementById('cart-checkout');
  var cartClearBtn = document.getElementById('cart-clear');
  var orderItemsList = document.getElementById('order-items-list');
  var orderQtyVal = document.getElementById('order-qty-val');
  var orderQtyMinus = document.getElementById('order-qty-minus');
  var orderQtyPlus = document.getElementById('order-qty-plus');
  var singleQty = 1;

  function parsePrice(text) {
    var m = String(text || '').replace(/[^\d]/g, '');
    return m ? parseInt(m, 10) : 0;
  }
  function fmtNum(n) {
    // No thousands spaces: spaces inside numbers break in RTL.
    return String(Math.max(0, Math.round(Number(n) || 0)));
  }
  function priceHTML(n) {
    return '<span class="num" dir="ltr">' + fmtNum(n) + '</span> دج';
  }
  // Commission is part of the customer's total: light +500 / big +1000 DZD.
  // Card carries data-size="light|big"; data-product-price is the BEFORE price.
  function commissionFor(card) {
    return (card && card.dataset && card.dataset.size === 'big') ? 1000 : 500;
  }
  function finalPriceNum(card, beforeNum) {
    return (beforeNum || 0) + commissionFor(card);
  }
  // Orders go to Karim on WhatsApp with the full order text ready.
  var WA_NUMBER = '213781438252';
  function waOrderUrl(lines) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function clearCart() {
    cart = {};
    saveCart();
    renderCart();
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  }
  function cartEntries() {
    return Object.keys(cart).map(function (k) { return cart[k]; });
  }
  function cartTotalQty() {
    return cartEntries().reduce(function (s, it) { return s + it.qty; }, 0);
  }
  function cartTotalPrice() {
    return cartEntries().reduce(function (s, it) { return s + it.priceNum * it.qty; }, 0);
  }
  function updateCartBadge() {
    if (cartCount) cartCount.textContent = String(cartTotalQty());
  }
  function productInfoFromCard(card) {
    var btn = card ? card.querySelector('.order-btn') : null;
    var img = card ? card.querySelector('img') : null;
    var h3 = card ? card.querySelector('h3') : null;
    var name = btn ? (btn.dataset.productName || (h3 ? h3.textContent.trim() : '')) : (h3 ? h3.textContent.trim() : '');
    var priceText = btn ? (btn.dataset.productPrice || '') : '';
    var beforeNum = parsePrice(priceText);
    var commission = commissionFor(card);
    var finalNum = beforeNum + commission;
    var href = btn ? btn.href : '';
    var id = btn ? (btn.dataset.productId || href.replace(/\/$/, '').split('/').pop()) : '';
    return { id: id, name: name, priceText: fmtNum(finalNum) + ' دج', priceNum: finalNum, beforeNum: beforeNum, commission: commission, url: href, img: img ? img.src : '', store: btn ? (btn.dataset.store || '') : '' };
  }
  function renderCart() {
    updateCartBadge();
    if (!cartItemsEl) return;
    var entries = cartEntries();
    if (!entries.length) {
      cartItemsEl.innerHTML = '<p class="cart-empty">السلة فارغة — زيد منتوجات بالضغط على «أضف للسلة».</p>';
    } else {
      cartItemsEl.innerHTML = '';
      entries.forEach(function (it) {
        var row = document.createElement('div');
        row.className = 'cart-item';
        var img = document.createElement('img');
        img.src = it.img || ''; img.alt = it.name || '';
        var info = document.createElement('div');
        info.className = 'cart-item-info';
        var nm = document.createElement('strong');
        nm.textContent = it.name;
        var pr = document.createElement('span');
        pr.innerHTML = priceHTML(it.priceNum * it.qty);
        var qtyWrap = document.createElement('div');
        qtyWrap.className = 'qty';
        var minus = document.createElement('button');
        minus.className = 'qty-btn'; minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'نقص');
        var val = document.createElement('span');
        val.className = 'qty-val'; val.textContent = String(it.qty);
        var plus = document.createElement('button');
        plus.className = 'qty-btn'; plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'زيد');
        minus.addEventListener('click', function () { setCartQty(it.id, it.qty - 1); });
        plus.addEventListener('click', function () { setCartQty(it.id, it.qty + 1); });
        qtyWrap.appendChild(minus); qtyWrap.appendChild(val); qtyWrap.appendChild(plus);
        var rm = document.createElement('button');
        rm.className = 'cart-rm'; rm.type = 'button'; rm.textContent = 'نحّي'; rm.setAttribute('aria-label', 'نحّي المنتوج');
        rm.addEventListener('click', function () { delete cart[it.id]; saveCart(); renderCart(); });
        info.appendChild(nm); info.appendChild(pr); info.appendChild(qtyWrap);
        row.appendChild(img); row.appendChild(info); row.appendChild(rm);
        cartItemsEl.appendChild(row);
      });
    }
    if (cartTotalEl) cartTotalEl.innerHTML = priceHTML(cartTotalPrice());
  }
  function setCartQty(id, qty) {
    if (!cart[id]) return;
    if (qty <= 0) { delete cart[id]; } else { cart[id].qty = Math.min(10, qty); }
    saveCart(); renderCart();
  }
  function showToast(msg) {
    var t = document.createElement('div');
    t.className = 'cart-toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }
  function openCart() {
    if (!cartDrawer) return;
    renderCart();
    cartDrawer.hidden = false;
  }
  function closeCart() {
    if (!cartDrawer) return;
    cartDrawer.hidden = true;
  }

  // Quantity selectors on each card + add-to-cart
  document.querySelectorAll('.card').forEach(function (card) {
    var qtyEl = card.querySelector('.qty-val');
    var addBtn = card.querySelector('.add-cart-btn');
    if (!qtyEl || !addBtn) return;
    card.querySelectorAll('.qty-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var cur = parseInt(qtyEl.textContent, 10) || 1;
        var next = cur + (parseInt(b.dataset.qty, 10) || 1);
        qtyEl.textContent = String(Math.max(1, Math.min(10, next)));
      });
    });
    addBtn.addEventListener('click', function () {
      var info = productInfoFromCard(card);
      if (!info.id) return;
      var q = parseInt(qtyEl.textContent, 10) || 1;
      if (cart[info.id]) { cart[info.id].qty = Math.min(10, cart[info.id].qty + q); }
      else { cart[info.id] = { id: info.id, name: info.name, priceText: info.priceText, priceNum: info.priceNum, beforeNum: info.beforeNum, commission: info.commission, url: info.url, img: info.img, store: info.store, qty: q }; }
      saveCart(); renderCart();
      addBtn.textContent = 'زدتو للسلة ✓';
      setTimeout(function () { addBtn.textContent = 'أضف للسلة'; }, 1800);
      showToast('زدت "' + info.name + '" × ' + q + ' للسلة 🛒');
    });
  });

  // Order-modal quantity for single product
  function setSingleQty(v) {
    singleQty = Math.max(1, Math.min(10, v));
    if (orderQtyVal) orderQtyVal.textContent = String(singleQty);
    if (selectedProduct && selectedProduct.priceNum) {
      if (orderProductPrice) orderProductPrice.innerHTML = priceHTML(selectedProduct.priceNum) + ' × ' + singleQty + ' = ' + priceHTML(selectedProduct.priceNum * singleQty);
    }
  }
  if (orderQtyMinus) orderQtyMinus.addEventListener('click', function () { setSingleQty(singleQty - 1); });
  if (orderQtyPlus) orderQtyPlus.addEventListener('click', function () { setSingleQty(singleQty + 1); });

  // Wrap showProductOrder to reset single qty and record priceNum
  var _showProductOrder = showProductOrder;
  showProductOrder = function (product) {
    singleQty = 1;
    if (orderQtyVal) orderQtyVal.textContent = '1';
    if (orderItemsList) orderItemsList.hidden = true;
    var p = product || {};
    if (!p.priceNum) p.priceNum = parsePrice(p.price || '');
    selectedProduct = p;
    // delegate visual part of original (with priceNum kept)
    if (!orderModal) return;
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
  };

  // Cart checkout: one order with all items
  if (cartFab) cartFab.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartDrawer) cartDrawer.addEventListener('click', function (e) { if (e.target === cartDrawer) closeCart(); });
  if (cartClearBtn) cartClearBtn.addEventListener('click', function () { cart = {}; saveCart(); renderCart(); });
  if (cartCheckoutBtn) cartCheckoutBtn.addEventListener('click', function () {
    var entries = cartEntries();
    if (!entries.length) { showToast('السلة فارغة — زيد منتوجات أولاً'); return; }
    closeCart();
    var total = cartTotalPrice();
    var urls = entries.map(function (it) { return it.url; }).join(' | ');
    showProductOrder({
      name: 'طلب من ' + entries.length + ' منتج (مجموع ' + cartTotalQty() + ' قطعة)',
      price: fmtNum(total) + ' دج',
      url: urls,
      id: 'cart',
      img: entries[0].img,
      priceNum: total
    });
    // items list in modal
    if (orderItemsList) {
      orderItemsList.innerHTML = '';
      entries.forEach(function (it) {
        var li = document.createElement('li');
        li.innerHTML = '';
        li.appendChild(document.createTextNode(it.name + ' × ' + it.qty + ' = '));
        var _span = document.createElement('span'); _span.innerHTML = priceHTML(it.priceNum * it.qty); li.appendChild(_span);
        li.appendChild(document.createTextNode(' (بعد العمولة، شامل العمولة ' + fmtNum(it.commission || 500) + ' دج)'));
        orderItemsList.appendChild(li);
      });
      var totLi = document.createElement('li');
      totLi.className = 'order-items-total';
      totLi.innerHTML = 'المجموع: ' + priceHTML(total);
      orderItemsList.appendChild(totLi);
      orderItemsList.hidden = false;
    }
    // hide single-product qty row in cart mode
    if (orderQtyVal && orderQtyVal.parentElement) orderQtyVal.parentElement.style.display = 'none';
    selectedProduct.items = entries.map(function (it) { return { name: it.name, product: it.name, qty: it.qty, priceNum: it.priceNum, beforeNum: it.beforeNum, commission: it.commission, price: it.priceText, url: it.url }; });
    selectedProduct.total = fmtNum(total) + ' دج';
    selectedProduct.cartMode = true;
  });
  // restore single qty row when opening normal order via buttons
  document.querySelectorAll('.order-btn').forEach(function (link) {
    link.addEventListener('click', function () {
      if (orderQtyVal && orderQtyVal.parentElement) orderQtyVal.parentElement.style.display = '';
      if (orderItemsList) orderItemsList.hidden = true;
    });
  });

  renderCart();
})();
