/* Fixed per-product order page (Yasmin static solution, 12 Dec 2026).
   Form is static HTML, visible without this file. This script only adds:
   wilaya->commune options, validation, Supabase public.orders insert exactly
   as catalogue app.js, and WhatsApp fallback on the success screen. */
(function () {
  var form = document.getElementById('order-form');
  if (!form) return;
  var nameEl = document.getElementById('order-name');
  var phoneEl = document.getElementById('order-phone');
  var wilayaEl = document.getElementById('order-wilaya');
  var communeEl = document.getElementById('order-commune');
  var errEl = document.getElementById('order-error');
  var successEl = document.getElementById('order-success');
  var summaryEl = document.getElementById('order-summary');
  var sbEl = document.getElementById('order-sb-status');
  var waBtn = document.getElementById('order-wa-btn');
  var priceEl = document.getElementById('order-product-price');
  var qtyEl = document.getElementById('order-qty-val');
  var ds = form.dataset;
  var product = {
    name: ds.productName || '', id: ds.productId || '',
    beforeNum: parseInt(ds.before || '0', 10) || 0,
    commission: parseInt(ds.commission || '500', 10) || 500,
    priceNum: parseInt(ds.final || '0', 10) || 0,
    url: ds.url || ''
  };
  var singleQty = 1;
  function fmtNum(n) { return String(Math.max(0, Math.round(Number(n) || 0))); }
  function renderTotal() {
    if (qtyEl) qtyEl.textContent = String(singleQty);
    if (priceEl) priceEl.textContent = (singleQty > 1 ? 'السعر النهائي للكمية: ' : 'السعر النهائي: ') + fmtNum(product.priceNum * singleQty) + ' دج';
  }
  var minus = document.getElementById('order-qty-minus');
  var plus = document.getElementById('order-qty-plus');
  if (minus) minus.addEventListener('click', function () { singleQty = Math.max(1, singleQty - 1); renderTotal(); });
  if (plus) plus.addEventListener('click', function () { singleQty = Math.min(99, singleQty + 1); renderTotal(); });
  renderTotal();

  var COMMUNE_MAP = null, communeLoading = false;
  function wilayaCode(v) { var m = String(v || '').trim().match(/^(\d{1,2})/); if (!m) return ''; var n = parseInt(m[1], 10); return (n <10 ? '0' : '') + n; }
  function updateCommuneOptions() {
    if (!communeEl) return;
    var code = wilayaEl ? wilayaCode(wilayaEl.value) : '';
    communeEl.innerHTML = '';
    var ph = document.createElement('option');
    ph.value = '';
    if (!COMMUNE_MAP) {
      ph.textContent = code ? 'جارٍ تحميل البلديات…' : 'اختر الولاية أولاً…';
      communeEl.appendChild(ph); communeEl.disabled = true;
      if (code) ensureCommuneMap();
      return;
    }
    var list = COMMUNE_MAP[code] || [];
    ph.textContent = list.length ? 'اختر البلدية…' : 'اختر الولاية أولاً…';
    communeEl.appendChild(ph);
    list.forEach(function (c) { var o = document.createElement('option'); o.textContent = c; o.value = c; communeEl.appendChild(o); });
    communeEl.disabled = !list.length;
  }
  function ensureCommuneMap() {
    if (COMMUNE_MAP || communeLoading) return;
    communeLoading = true;
    var s = document.createElement('script');
    s.src = '../../communes.js?v=1';
    s.onload = function () { COMMUNE_MAP = window.COMMUNE_MAP || null; communeLoading = false; updateCommuneOptions(); };
    s.onerror = function () { communeLoading = false; };
    (document.head || document.documentElement).appendChild(s);
  }
  if (wilayaEl) wilayaEl.addEventListener('change', updateCommuneOptions);
  updateCommuneOptions();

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
  function sbPayload(o) {
    var c = sbConfig(); var cols = c.cols || {};
    function col(k, d) { return cols[k] || d; }
    var q1 = Number(o.qty_num || 1);
    var payload = {};
    payload[col('name', 'name')] = o.name;
    payload[col('phone', 'phone')] = o.phone;
    payload[col('wilaya', 'wilaya')] = o.wilaya;
    payload[col('commune', 'commune')] = o.commune;
    payload[col('products', 'products')] = String(o.product || '') + ' x' + q1;
    payload[col('quantity', 'quantity')] = q1;
    payload[col('total_before', 'total_before')] = Number(o.beforeNum || 0) * q1;
    payload[col('commission', 'commission')] = Number(o.commission || 500) * q1;
    payload[col('total_after', 'total_after')] = Number(o.priceNum || 0) * q1;
    payload[col('referral', 'referral')] = 'souqar';
    payload[col('status', 'status')] = 'new';
    payload[col('source', 'source')] = 'souqar-landing';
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
        'apikey': c.key, 'Authorization': 'Bearer ' + c.key,
        'Content-Type': 'application/json', 'Accept-Profile': 'public',
        'Content-Profile': 'public', 'Prefer': 'return=minimal'
      },
      body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined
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
  var WA_NUMBER = '213781438252';
  function waOrderUrl(lines) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n')); }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = (nameEl.value || '').trim();
    var phone = (phoneEl.value || '').trim();
    var wilaya = wilayaEl.value;
    var commune = communeEl ? (communeEl.value || '').trim() : '';
    var phoneOk = /^[+0-9][0-9\s\-()]{7,19}$/.test(phone);
    if (!name || name.length < 2 || !phoneOk || !wilaya || !commune || commune.length < 2) {
      if (errEl) { errEl.hidden = false; errEl.textContent = 'عمّر الاسم ورقم الهاتف والولاية والبلدية من فضلك.'; }
      return;
    }
    var totalText = fmtNum(product.priceNum * singleQty) + ' دج';
    var order = {
      product: product.name, price: fmtNum(product.priceNum) + ' دج',
      price_before_commission: fmtNum(product.beforeNum) + ' دج',
      commission: product.commission, qty: String(singleQty), qty_num: singleQty,
      priceNum: product.priceNum, beforeNum: product.beforeNum,
      items: null, total: totalText, url: product.url,
      name: name, phone: phone, phone2: '', wilaya: wilaya, commune: commune,
      createdAt: new Date().toISOString()
    };
    try {
      var existing = JSON.parse(localStorage.getItem('sawa9ly_orders') || '[]');
      existing.push(order); localStorage.setItem('sawa9ly_orders', JSON.stringify(existing));
    } catch (e) {}
    var waLines = [
      'طلب جديد — Sawa9ly DZ',
      'الاسم: ' + name,
      'الهاتف: ' + phone,
      'الولاية: ' + wilaya,
      'البلدية: ' + commune,
      'المنتج: ' + product.name + ' × ' + singleQty + ' = ' + totalText + ' (قبل العمولة ' + fmtNum(product.beforeNum) + ' + عمولة ' + product.commission + ')',
      'المجموع (بعد العمولة): ' + totalText
    ];
    var waUrl = waOrderUrl(waLines);
    order.wa_url = waUrl;
    form.hidden = true;
    if (successEl) successEl.hidden = false;
    if (summaryEl) summaryEl.textContent = product.name + ' × ' + singleQty + ' — ' + totalText + ' — ' + name + ' — ' + phone + ' — ' + wilaya + ' — ' + commune;
    if (waBtn) { waBtn.href = waUrl; waBtn.hidden = false; }
    function sbNote(msg, warn) {
      if (!sbEl) return;
      sbEl.hidden = false; sbEl.textContent = msg; sbEl.classList.toggle('warn', !!warn);
    }
    saveOrderToSupabase(order).then(function (res) {
      if (res && res.ok) sbNote('تم حفظ طلبك في النظام ✓', false);
      else sbNote('طلبك جاهز — اضغط زر واتساب لإرساله كاحتياط.', true);
    }).catch(function () { sbNote('طلبك جاهز — اضغط زر واتساب لإرساله كاحتياط.', true); });
  });
})();
