/* Etalase Digital — Klien API & utilitas bersama v1.0 (MANDIRI) */
(function () {
  'use strict';
  var C = window.APP_CONFIG || {};

  function siap() { return !!C.GAS_URL && C.GAS_URL.indexOf('GANTI_') < 0 && /^https:\/\/script\.google\.com\//.test(C.GAS_URL); }
  function tidur(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function galat(msg, code) { var e = new Error(msg); e.code = code; return e; }

  // POST text/plain → simple request, bebas preflight CORS
  async function call(action, data, opt) {
    opt = opt || {};
    if (!siap()) throw galat('Alamat server belum diatur (js/config.js).', 'CONFIG');
    var body = { action: action, data: data || {} };
    if (opt.token) body.token = opt.token;
    var coba = opt.retry || 0, last = null;
    for (var i = 0; i <= coba; i++) {
      var ctrl = new AbortController();
      var to = setTimeout(function () { ctrl.abort(); }, opt.timeout || 35000);
      try {
        var res = await fetch(C.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctrl.signal, redirect: 'follow', cache: 'no-store' });
        var j = await res.json();
        clearTimeout(to);
        if (!j.success) throw galat(j.message || 'Permintaan gagal.', j.code || 'SERVER');
        return j.data;
      } catch (e) {
        clearTimeout(to);
        last = e;
        if (e.code && e.code !== 'SERVER') break;             // galat logika: jangan diulang
        if (i < coba) await tidur(700 * (i + 1));
      }
    }
    if (last && last.name === 'AbortError') throw galat('Koneksi lambat. Silakan coba lagi.', 'TIMEOUT');
    if (last && !last.code) throw galat('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 'NETWORK');
    throw last;
  }

  // Stale-while-revalidate: tampilkan cache lokal dulu, lalu segarkan
  function cacheGet(key, maxAgeMs) {
    try { var o = JSON.parse(localStorage.getItem(key) || 'null'); if (o && (!maxAgeMs || Date.now() - o.t < maxAgeMs)) return o.d; } catch (e) { /* abaikan */ }
    return null;
  }
  function cacheSet(key, d) { try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: d })); } catch (e) { /* penuh: abaikan */ } }

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function rp(n) { return 'Rp ' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function safeUrl(u, allowAnchor) {
    u = String(u || '').trim();
    if (!u) return '';
    if (allowAnchor && /^[#\/][\w\-\/#?=&.%]*$/.test(u)) return u;
    return /^https:\/\/[^\s<>"']+$/i.test(u) ? u : '';
  }
  function tglIndo(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '';
    var b = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return Number(m[3]) + ' ' + b[Number(m[2]) - 1] + ' ' + m[1];
  }
  function waktuWIB(s) {                                  // 'YYYY-MM-DD' atau 'YYYY-MM-DDTHH:mm[:ss]' → ms (WIB)
    s = String(s || '').trim().replace(' ', 'T');
    if (!s) return NaN;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += 'T23:59:59';
    if (/T\d{2}:\d{2}$/.test(s)) s += ':00';
    return new Date(s.slice(0, 19) + '+07:00').getTime();
  }
  function toast(msg, jenis) {
    var box = document.getElementById('toast-box');
    if (!box) { box = document.createElement('div'); box.id = 'toast-box'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div');
    t.className = 'toast toast-' + (jenis || 'info');
    var ik = { sukses: 'check_circle', error: 'error', info: 'info', peringatan: 'warning' }[jenis || 'info'];
    t.innerHTML = '<span class="ms" aria-hidden="true">' + ik + '</span><span>' + esc(msg) + '</span>';
    box.appendChild(t);
    setTimeout(function () { t.classList.add('keluar'); setTimeout(function () { t.remove(); }, 350); }, jenis === 'error' ? 6000 : 3800);
  }
  async function salin(teks) {
    try { await navigator.clipboard.writeText(teks); toast('Tersalin ke papan klip.', 'sukses'); return true; }
    catch (e) {
      var ta = document.createElement('textarea'); ta.value = teks; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
      ta.remove(); toast(ok ? 'Tersalin ke papan klip.' : 'Gagal menyalin, salin manual ya.', ok ? 'sukses' : 'error'); return ok;
    }
  }
  // Kompres gambar di browser → { base64, mime, size }
  function kompres(file, maxSisi, maxBytes) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(galat('Pilih gambar JPG, PNG, atau WebP.', 'VALIDATION'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var s = Math.min(1, maxSisi / Math.max(img.width, img.height));
        var cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
        var q = 0.85;
        (function coba() {
          var data = cv.toDataURL('image/jpeg', q);
          var b64 = data.split(',')[1], size = Math.floor(b64.length * 3 / 4);
          if (size > maxBytes && q > 0.45) { q -= 0.1; return coba(); }
          if (size > maxBytes) return reject(galat('Gambar terlalu besar walau sudah dikompres.', 'VALIDATION'));
          resolve({ base64: b64, mime: 'image/jpeg', size: size, dataUrl: data });
        })();
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(galat('Gambar tidak bisa dibaca.', 'VALIDATION')); };
      img.src = url;
    });
  }
  function ytId(u) {
    var m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : '';
  }
  // markdown ringan & aman: ## subjudul, • / - poin, paragraf
  function teksKeHtml(t) {
    var baris = String(t || '').split(/\n/), out = [], list = false;
    baris.forEach(function (b) {
      var s = b.trim();
      if (/^(•|-|\*)\s+/.test(s)) { if (!list) { out.push('<ul>'); list = true; } out.push('<li>' + esc(s.replace(/^(•|-|\*)\s+/, '')) + '</li>'); return; }
      if (list) { out.push('</ul>'); list = false; }
      if (!s) return;
      if (/^##\s+/.test(s)) out.push('<h3>' + esc(s.replace(/^##\s+/, '')) + '</h3>');
      else out.push('<p>' + esc(s) + '</p>');
    });
    if (list) out.push('</ul>');
    return out.join('');
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); }; }

  window.API = { call: call, siap: siap, cacheGet: cacheGet, cacheSet: cacheSet };
  window.U = { esc: esc, rp: rp, safeUrl: safeUrl, tglIndo: tglIndo, waktuWIB: waktuWIB, toast: toast, salin: salin, kompres: kompres, ytId: ytId, teksKeHtml: teksKeHtml, debounce: debounce };
})();
