/* Etalase Digital — Logika Dashboard Admin & Superadmin v1.3 (v1.1: model Gemini terbaru; v1.2: Bantu Tulis AI; v1.3: Portofolio aplikasi + gambar utuh) (MANDIRI / Cloudflare Pages)
   Keamanan sebenarnya ada di server (4 lapis). Menu yang disembunyikan di sini hanya kenyamanan tampilan. */
(function () {
  'use strict';
  var esc = U.esc, rp = U.rp, toast = U.toast;
  var KEY_TOK = 'etl_adm_tok';
  var A = { token: null, user: null, boot: null, rute: '', fokusSblm: null };
  var $ = function (id) { return document.getElementById(id); };
  var VIEW = function () { return $('view'); };
  function isSuper() { return A.user && A.user.role === 'superadmin'; }

  // ================= API dengan token =================
  async function api(action, data, opt) {
    opt = opt || {};
    try { return await API.call(action, data, { token: A.token, retry: opt.retry === undefined ? (opt.tulis ? 0 : 1) : opt.retry, timeout: opt.timeout }); }
    catch (e) {
      if (e.code === 'AUTH_REQUIRED' || e.code === 'TOKEN_EXPIRED') { keluarLokal(); toast(e.message, 'peringatan'); }
      throw e;
    }
  }
  function swrGet(k) { try { return JSON.parse(sessionStorage.getItem('adm_' + k) || 'null'); } catch (e) { return null; } }
  function swrSet(k, v) { try { sessionStorage.setItem('adm_' + k, JSON.stringify(v)); } catch (e) { /* abaikan */ } }
  // tampilkan data tersimpan dulu → segarkan dari server
  async function muat(k, action, data, render, onErr) {
    var c = swrGet(k), rute = A.rute;
    if (c) render(c, true);
    try { var d = await api(action, data); if (rute !== A.rute) return; swrSet(k, d); render(d, false); }
    catch (e) { if (rute !== A.rute) return; if (!c) (onErr || galatView)(e); else toast('Gagal menyegarkan: ' + e.message, 'error'); }
  }
  function galatView(e) {
    VIEW().innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Data gagal dimuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang"><span class="ms">refresh</span> Coba Lagi</button></div>';
  }
  function skeleton(n) { var s = ''; for (var i = 0; i < (n || 5); i++) s += '<div class="sk sk-baris" style="height:54px;width:100%;margin:10px 0"></div>'; return s; }
  function busy(b, on, teks) {
    if (!b) return;
    if (on) { b.dataset.asli = b.innerHTML; b.disabled = true; b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="spin' + (b.classList.contains('btn-krem') || b.classList.contains('btn-ik') || b.classList.contains('btn-garis') ? ' gelap' : '') + '"></span>' + (teks ? ' ' + teks : ''); }
    else { b.disabled = false; b.removeAttribute('aria-busy'); if (b.dataset.asli) b.innerHTML = b.dataset.asli; }
  }
  function kepala(crumb, judul, desk, aksi) {
    return '<div class="breadcrumb">' + esc(crumb) + '</div><div class="kepala"><div><h1>' + esc(judul) + '</h1>' + (desk ? '<p>' + desk + '</p>' : '') + '</div>' + (aksi ? '<div class="aksi">' + aksi + '</div>' : '') + '</div>';
  }
  function tgl(s) { var t = String(s || ''); if (!t) return '—'; return U.tglIndo(t) + (t.length > 10 ? ' ' + t.slice(11, 16) : ''); }
  function hariIni(off) { var d = new Date(Date.now() + 7 * 3600000 + (off || 0) * 86400000); return d.toISOString().slice(0, 10); }

  // ================= Modal =================
  var modalTutupCb = null;
  function bukaModal(html, opt) {
    opt = opt || {};
    if ($('modal').hidden) A.fokusSblm = document.activeElement;
    $('modal-isi').innerHTML = html;
    $('modal-kotak').classList.toggle('lebar', !!opt.lebar);
    $('modal').hidden = false; document.body.classList.add('modal-buka');
    modalTutupCb = opt.onTutup || null;
    $('modal-kotak').scrollTop = 0;
    setTimeout(function () { var x = $('modal-kotak').querySelector('input:not([type=hidden]):not([type=file]),textarea,select,button.btn'); if (x) x.focus({ preventScroll: true }); }, 40);
  }
  function tutupModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true; document.body.classList.remove('modal-buka'); $('modal-isi').innerHTML = '';
    if (modalTutupCb) { var f = modalTutupCb; modalTutupCb = null; f(); }
    if (A.fokusSblm && A.fokusSblm.focus) try { A.fokusSblm.focus({ preventScroll: true }); } catch (e) { /* abaikan */ }
  }
  function konfirmasi(judul, pesan, label, gaya) {
    return new Promise(function (res) {
      bukaModal('<h2 id="modal-judul">' + esc(judul) + '</h2><p>' + pesan + '</p><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-konf="0">Batal</button><button type="button" class="btn ' + (gaya || 'btn-utama') + '" data-konf="1">' + esc(label || 'Ya, lanjutkan') + '</button></div>', { onTutup: function () { res(false); } });
      $('modal-isi').querySelectorAll('[data-konf]').forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-konf') === '1'; modalTutupCb = null; tutupModal(); res(v); }); });
    });
  }

  // ================= Login =================
  function tampilLogin() {
    $('adm-app').hidden = true; $('layar-login').hidden = false;
    var k = API.cacheGet('etl_konten_v1');
    var pakai = function (d) {
      var p = (d && d.pengaturan) || {};
      if (p.brand_nama) $('login-brand').textContent = p.brand_nama;
      if (p.google_client_id && !window.google) pasangGoogle(p.google_client_id);
    };
    if (k) pakai(k);
    if (API.siap()) API.call('getKontenPublik', {}, { retry: 1 }).then(function (d) { API.cacheSet('etl_konten_v1', d); pakai(d); }).catch(function () { /* login tetap bisa */ });
    else $('login-err').textContent = 'Alamat server belum diatur di js/config.js.';
    setTimeout(function () { $('lg-email').focus(); }, 60);
  }
  function pasangGoogle(cid) {
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = function () {
      try {
        google.accounts.id.initialize({ client_id: cid, callback: function (r) { loginGoogle(r.credential); }, ux_mode: 'popup' });
        google.accounts.id.renderButton($('google-btn'), { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 300, locale: 'id' });
        $('google-wrap').hidden = false;
      } catch (e) { /* abaikan: login sandi tetap tersedia */ }
    };
    document.head.appendChild(s);
  }
  async function loginGoogle(cred) {
    $('login-err').textContent = '';
    try { var r = await API.call('loginGoogle', { credential: cred }); masuk(r); }
    catch (e) { $('login-err').textContent = e.message; }
  }
  async function loginSandi(e) {
    e.preventDefault();
    var em = $('lg-email').value.trim(), pw = $('lg-pw').value, b = $('btn-login');
    $('login-err').textContent = '';
    if (!em || !pw) { $('login-err').textContent = 'Isi email dan kata sandi.'; return; }
    busy(b, true, 'Memeriksa…');
    try { var r = await API.call('login', { email: em, password: pw }); $('lg-pw').value = ''; masuk(r); }
    catch (x) { $('login-err').textContent = x.message; }
    busy(b, false);
  }
  function masuk(r) {
    A.token = r.token; A.user = r.user;
    try { localStorage.setItem(KEY_TOK, r.token); } catch (e) { /* abaikan */ }
    mulaiApp();
  }
  function keluarLokal() {
    A.token = null; A.user = null; A.boot = null;
    try { localStorage.removeItem(KEY_TOK); sessionStorage.clear(); } catch (e) { /* abaikan */ }
    tutupModal(); tampilLogin();
  }
  async function logout() {
    var ok = await konfirmasi('Keluar dari dashboard?', 'Semua sesi akun Anda di perangkat lain juga akan diakhiri.', 'Keluar');
    if (!ok) return;
    try { await api('logout', {}, { tulis: true }); } catch (e) { /* tetap keluar lokal */ }
    keluarLokal();
  }

  // ================= Kerangka aplikasi =================
  async function mulaiApp() {
    $('layar-login').hidden = true; $('adm-app').hidden = false;
    VIEW().innerHTML = skeleton(6);
    try {
      A.boot = await api('bootstrapAdmin', {}, { retry: 2 });
      A.user = A.boot.user;
    } catch (e) { if (A.token) galatView(e); return; }
    $('tb-nama').textContent = A.user.nama; $('tb-role').textContent = A.user.role;
    $('tb-avatar').textContent = String(A.user.nama || '?').charAt(0).toUpperCase();
    $('sb-brand').textContent = A.boot.brand.nama || 'EtalaseDigital';
    $('sb-versi').textContent = A.boot.versi || 'v1.0';
    $('sb-super').hidden = !isSuper();
    badge(A.boot.badge);
    if (!location.hash) location.hash = '#leads'; else rute();
  }
  function badge(b) {
    var n = b ? b.menunggu_verifikasi : 0;
    $('badge-verif').hidden = !n; $('badge-verif').textContent = n;
    $('tb-titik').hidden = !n;
  }
  setInterval(function () {
    if (!A.token || document.hidden || !A.boot) return;
    API.call('bootstrapAdmin', {}, { token: A.token }).then(function (d) { A.boot = d; badge(d.badge); }).catch(function () { /* diam */ });
  }, 90000);

  var RUTE = {};
  function rute() {
    if (!A.token || !A.user) return;
    var h = location.hash.replace(/^#/, '') || 'leads';
    var p = h.split('/'), menu = p[0], sub = p[1] || '';
    if (!RUTE[menu]) { menu = 'leads'; sub = ''; }
    A.rute = h;
    document.querySelectorAll('#sb-nav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === menu); if (a.getAttribute('data-menu') === menu) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('sidebar').classList.remove('buka'); $('sb-latar').classList.remove('buka');
    if ((menu === 'pengaturan' || menu === 'pengguna') && !isSuper()) {
      VIEW().innerHTML = '<div class="kosong-adm"><span class="ms">lock</span><h2>Khusus Superadmin</h2><p>Menu ini hanya dapat diakses oleh Superadmin.</p><a class="btn btn-utama" href="#leads">Kembali ke Leads</a></div>';
      return;
    }
    window.scrollTo(0, 0);
    RUTE[menu](sub);
  }

  // ======================================================================
  //  LEADS & VERIFIKASI
  // ======================================================================
  var STATUS = ['Menunggu Verifikasi', 'Menunggu Pembayaran', 'Lunas', 'Ditolak'];
  var ST_CLS = { 'Lunas': 'st-hijau', 'Menunggu Verifikasi': 'st-kuning', 'Menunggu Pembayaran': 'st-biru', 'Ditolak': 'st-merah' };
  var AI_INFO = { TERIMA: ['st-hijau', 'HIJAU · TERIMA', 'check_circle'], CEK_MANUAL: ['st-kuning', 'KUNING · CEK MANUAL', 'help'], TOLAK: ['st-merah', 'MERAH · TOLAK/CURIGA', 'gpp_bad'] };
  var L = { q: '', status_bayar: '', produk_id: '', followup: '', ref: '', dari: '', sampai: '', page: 1, data: null };
  function filterLeads() { return { q: L.q, status_bayar: L.status_bayar, produk_id: L.produk_id, followup: L.followup, ref: L.ref, dari: L.dari, sampai: L.sampai, page: L.page, pageSize: 25 }; }
  RUTE.leads = function (sub) {
    if (sub === 'verifikasi') { L.status_bayar = 'Menunggu Verifikasi'; L.page = 1; }
    var produk = (A.boot.produk || []).map(function (p) { return '<option value="' + esc(p.id) + '"' + (L.produk_id === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>'; }).join('');
    VIEW().innerHTML = kepala('Utama › Leads', 'Kelola Leads & Verifikasi AI', 'Pesanan masuk, bukti transfer, rekomendasi AI, dan pengiriman akses produk 1-ketuk.',
      '<button type="button" class="btn btn-krem btn-kecil" data-aksi="ekspor" data-format="csv"><span class="ms">download</span> CSV</button><button type="button" class="btn btn-krem btn-kecil" data-aksi="ekspor" data-format="xlsx"><span class="ms">table_view</span> XLSX</button><button type="button" class="btn btn-utama btn-kecil" data-aksi="muat-ulang"><span class="ms">refresh</span> Segarkan</button>') +
      '<div class="chips" id="chips-status" role="group" aria-label="Filter status bayar"></div>' +
      '<div class="filter-bar"><input type="search" id="fl-q" placeholder="Cari nama/email/WA/ID" value="' + esc(L.q) + '" aria-label="Cari">' +
      '<select id="fl-produk" aria-label="Produk"><option value="">Semua produk</option>' + produk + '</select>' +
      '<select id="fl-followup" aria-label="Follow-up"><option value="">Semua follow-up</option>' + ['-', 'H+1 terkirim', 'H+3 terkirim'].map(function (f) { return '<option' + (L.followup === f ? ' selected' : '') + ' value="' + f + '">' + (f === '-' ? 'Belum follow-up' : f) + '</option>'; }).join('') + '</select>' +
      '<input id="fl-ref" placeholder="Kode afiliasi" value="' + esc(L.ref) + '" aria-label="Kode afiliasi">' +
      '<input type="date" id="fl-dari" value="' + esc(L.dari) + '" aria-label="Dari tanggal"><input type="date" id="fl-sampai" value="' + esc(L.sampai) + '" aria-label="Sampai tanggal"></div>' +
      '<div id="leads-isi">' + skeleton(6) + '</div>';
    var ubah = U.debounce(function () {
      L.q = $('fl-q').value.trim(); L.produk_id = $('fl-produk').value; L.followup = $('fl-followup').value; L.ref = $('fl-ref').value.trim(); L.dari = $('fl-dari').value; L.sampai = $('fl-sampai').value; L.page = 1; muatLeads();
    }, 350);
    ['fl-q', 'fl-ref'].forEach(function (id) { $(id).addEventListener('input', ubah); });
    ['fl-produk', 'fl-followup', 'fl-dari', 'fl-sampai'].forEach(function (id) { $(id).addEventListener('change', ubah); });
    muatLeads();
  };
  function muatLeads() {
    var f = filterLeads();
    muat('leads_' + JSON.stringify(f), 'listLeads', f, renderLeads, function (e) { $('leads-isi').innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Leads gagal dimuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang">Coba Lagi</button></div>'; });
  }
  function renderLeads(d) {
    L.data = d;
    var r = d.ringkas || {};
    $('chips-status').innerHTML = [''].concat(STATUS).map(function (s) {
      return '<button type="button" class="chip" data-status="' + esc(s) + '" aria-pressed="' + (L.status_bayar === s) + '">' + (s || 'Semua') + ' <b>' + (s ? (r[s] || 0) : (r.semua || 0)) + '</b></button>';
    }).join('');
    var box = $('leads-isi'); if (!box) return;
    if (!d.items.length) { box.innerHTML = '<div class="panel kosong-adm"><span class="ms">inbox</span><b>Belum ada leads yang cocok.</b><p>Ubah filter atau tunggu pesanan baru masuk.</p></div>'; return; }
    box.innerHTML = '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Waktu</th><th>Pemesan</th><th>Produk & Nominal</th><th>Bukti & Rekomendasi AI</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      d.items.map(barisLead).join('') + '</tbody></table></div>' + paginasi(d.total, d.page, d.pageSize, 'leads');
  }
  function barisLead(l) {
    var ai = AI_INFO[l.ai_rekomendasi], bisa = l.status_bayar === 'Menunggu Pembayaran' || l.status_bayar === 'Menunggu Verifikasi';
    var wa = 'https://wa.me/' + esc(l.no_wa) + '?text=' + encodeURIComponent('Halo ' + l.nama + ', terkait pesanan ' + l.produk_nama + ' (ID ' + l.id + ').');
    return '<tr data-id="' + esc(l.id) + '">' +
      '<td data-label="Waktu">' + tgl(l.waktu) + '<span class="kecil">' + esc(l.id) + '</span></td>' +
      '<td data-label="Pemesan"><b>' + esc(l.nama) + '</b><span class="kecil">' + esc(l.profesi) + '</span><span class="kecil">+' + esc(l.no_wa) + ' · ' + esc(l.email) + '</span></td>' +
      '<td data-label="Produk"><b>' + esc(l.produk_nama) + '</b><span class="kecil">' + rp(l.nominal_tagihan) + (l.kode_kupon ? ' · kupon ' + esc(l.kode_kupon) : '') + (l.kode_referral ? ' · ref ' + esc(l.kode_referral) : '') + '</span></td>' +
      '<td data-label="Bukti & AI">' + (ai ? '<span class="st ' + ai[0] + '"><span class="ms">' + ai[2] + '</span>' + ai[1] + '</span>' : '<span class="st st-abu">' + (l.ada_bukti ? 'Belum dianalisis' : 'Belum ada bukti') + '</span>') +
      (l.ai_catatan ? '<span class="kecil">' + esc(String(l.ai_catatan).slice(0, 110)) + '</span>' : '') + '</td>' +
      '<td data-label="Status"><span class="st ' + (ST_CLS[l.status_bayar] || 'st-abu') + '">' + esc(l.status_bayar) + '</span><span class="kecil">Email: ' + esc(l.status_notif_email || '-') + ' · WA: ' + esc(l.status_notif_wa || '-') + (l.status_followup && l.status_followup !== '-' ? ' · ' + esc(l.status_followup) : '') + '</span></td>' +
      '<td data-label="Aksi"><div class="aksi-sel">' +
      (l.ada_bukti ? '<button type="button" class="btn-ik" data-aksi="lihat-bukti" data-id="' + esc(l.id) + '"><span class="ms">image</span> Bukti</button>' : '') +
      (bisa ? '<button type="button" class="btn-ik hijau" data-aksi="verifikasi" data-id="' + esc(l.id) + '"><span class="ms">verified</span> Verifikasi & Kirim Akses</button><button type="button" class="btn-ik merah" data-aksi="tolak" data-id="' + esc(l.id) + '">Tolak</button>' : '') +
      (l.status_bayar === 'Lunas' ? '<button type="button" class="btn-ik" data-aksi="kirim-ulang" data-id="' + esc(l.id) + '"><span class="ms">forward_to_inbox</span> Kirim Ulang Akses</button>' : '') +
      '<a class="btn-ik wa" href="' + wa + '" target="_blank" rel="noopener"><span class="ms">chat</span> Chat WA</a>' +
      '<button type="button" class="btn-ik" data-aksi="detail-lead" data-id="' + esc(l.id) + '">Detail</button></div></td></tr>';
  }
  function paginasi(total, page, size, jenis) {
    var maks = Math.max(1, Math.ceil(total / size));
    return '<div class="paginasi"><span>Menampilkan ' + Math.min(total, (page - 1) * size + 1) + '–' + Math.min(total, page * size) + ' dari ' + total + '</span><div class="tombol">' +
      '<button type="button" class="btn-ik" data-hal="' + jenis + '" data-ke="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '><span class="ms">chevron_left</span> Sebelumnya</button>' +
      '<button type="button" class="btn-ik" data-hal="' + jenis + '" data-ke="' + (page + 1) + '"' + (page >= maks ? ' disabled' : '') + '>Berikutnya <span class="ms">chevron_right</span></button></div></div>';
  }
  function leadById(id) { return L.data && L.data.items.filter(function (x) { return x.id === id; })[0]; }

  async function verifikasi(id, tombol) {
    var l = leadById(id); if (!l) return;
    var ok = await konfirmasi('Verifikasi & kirim akses?', 'Pesanan <b>' + esc(l.nama) + '</b> — ' + esc(l.produk_nama) + ' (' + rp(l.nominal_tagihan) + ') akan ditandai <b>Lunas</b> dan tautan akses dikirim ke email & WhatsApp pembeli.', 'Verifikasi & Kirim', 'btn-hijau');
    if (!ok) return;
    var lama = l.status_bayar;
    l.status_bayar = 'Lunas'; l.status_notif_email = 'mengirim…'; l.status_notif_wa = 'mengirim…';     // optimistic UI
    renderLeads(L.data);
    try {
      var r = await api('verifikasiLead', { id: id }, { tulis: true, timeout: 60000 });
      l.status_notif_email = r.notif.email; l.status_notif_wa = r.notif.wa;
      renderLeads(L.data);
      toast('Lunas. Email: ' + r.notif.email + ' · WA: ' + r.notif.wa, 'sukses');
      if (r.peringatan) toast(r.peringatan, 'peringatan');
      sessionStorage.clear(); segarkanBadge();
    } catch (e) {
      l.status_bayar = lama; l.status_notif_email = '-'; l.status_notif_wa = '-'; renderLeads(L.data);
      toast(e.message, 'error');
    }
  }
  function tolak(id) {
    var l = leadById(id); if (!l) return;
    bukaModal('<h2 id="modal-judul">Tolak Pembayaran</h2><p>Pesanan <b>' + esc(l.nama) + '</b> — ' + esc(l.produk_nama) + '.</p><form id="form-tolak" class="form-grid"><div class="field"><label for="tl-cat">Alasan (untuk catatan internal)</label><textarea id="tl-cat" maxlength="150" placeholder="mis. Nominal tidak sesuai / bukti tidak valid"></textarea></div><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-bahaya">Tolak Pesanan</button></div></form>');
    $('form-tolak').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = e.submitter || this.querySelector('[type=submit]'); busy(b, true);
      try { await api('tolakLead', { id: id, catatan: $('tl-cat').value }, { tulis: true }); l.status_bayar = 'Ditolak'; tutupModal(); renderLeads(L.data); toast('Pesanan ditolak.', 'sukses'); sessionStorage.clear(); segarkanBadge(); }
      catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  async function kirimUlang(id, b) {
    busy(b, true);
    try { var r = await api('kirimUlangAkses', { id: id }, { tulis: true, timeout: 60000 }); toast('Akses dikirim ulang. Email: ' + r.notif.email + ' · WA: ' + r.notif.wa, 'sukses'); }
    catch (e) { toast(e.message, 'error'); }
    busy(b, false);
  }
  async function lihatBukti(id) {
    var l = leadById(id); if (!l) return;
    bukaModal('<h2 id="modal-judul">Bukti Pembayaran</h2>' + skeleton(4), { lebar: true });
    try {
      var r = await api('getBukti', { id: id }, { timeout: 60000 });
      if ($('modal').hidden) return;
      var ai = AI_INFO[r.ai_rekomendasi] || ['st-abu', 'Belum dianalisis', 'help'], bisa = l.status_bayar === 'Menunggu Pembayaran' || l.status_bayar === 'Menunggu Verifikasi';
      $('modal-isi').innerHTML = '<h2 id="modal-judul">Bukti Pembayaran</h2><div class="bukti-wrap"><div><img class="bukti-img" alt="Bukti transfer ' + esc(l.nama) + '" src="data:' + esc(r.mime) + ';base64,' + r.base64 + '"></div><div>' +
        '<div class="rek-ai ' + esc(r.ai_rekomendasi || '') + '"><span class="st ' + ai[0] + '"><span class="ms">' + ai[2] + '</span>' + ai[1] + '</span><p style="margin:8px 0 0;font-size:14px">' + esc(r.ai_catatan || 'Belum ada catatan.') + '</p></div>' +
        '<dl class="detail-list" style="margin-top:14px"><dt>Pemesan</dt><dd>' + esc(l.nama) + '</dd><dt>Produk</dt><dd>' + esc(l.produk_nama) + '</dd><dt>Tagihan</dt><dd>' + rp(r.nominal_tagihan) + '</dd><dt>Status</dt><dd>' + esc(l.status_bayar) + '</dd></dl>' +
        '<p class="bantuan" style="margin-top:12px">Rekomendasi AI bersifat bantuan. Keputusan akhir tetap di tangan Anda — cocokkan nominal dengan mutasi rekening.</p>' +
        (bisa ? '<div class="aksi-baris"><button type="button" class="btn btn-hijau" data-aksi="verifikasi" data-id="' + esc(id) + '"><span class="ms">verified</span> Verifikasi & Kirim Akses</button><button type="button" class="btn btn-krem" data-aksi="tolak" data-id="' + esc(id) + '">Tolak</button></div>' : '') + '</div></div>';
    } catch (e) { $('modal-isi').innerHTML = '<h2 id="modal-judul">Bukti Pembayaran</h2><div class="kartu-galat"><span class="ms">error</span><div><b>Bukti gagal dimuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="lihat-bukti" data-id="' + esc(id) + '">Coba Lagi</button></div>'; }
  }
  function detailLead(id) {
    var l = leadById(id); if (!l) return;
    var f = [['ID', l.id], ['Waktu', tgl(l.waktu)], ['Nama', l.nama], ['Profesi', l.profesi], ['WhatsApp', '+' + l.no_wa], ['Email', l.email], ['Produk', l.produk_nama], ['Nominal', rp(l.nominal_tagihan)], ['Kupon', l.kode_kupon || '-'], ['Afiliasi', l.kode_referral || '-'], ['Rekomendasi AI', l.ai_rekomendasi || '-'], ['Catatan AI', l.ai_catatan || '-'], ['Status bayar', l.status_bayar], ['Follow-up', l.status_followup || '-'], ['Notif email', l.status_notif_email], ['Notif WA', l.status_notif_wa]];
    var bisaUbah = l.status_bayar !== 'Lunas';
    bukaModal('<h2 id="modal-judul">Detail Pesanan</h2><dl class="detail-list">' + f.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' +
      (bisaUbah ? '<form id="form-status" class="form-grid" style="margin-top:16px"><div class="field"><label for="ds-status">Ubah status (tanpa mengirim akses)</label><select id="ds-status">' + ['Menunggu Pembayaran', 'Menunggu Verifikasi', 'Ditolak'].map(function (s) { return '<option' + (s === l.status_bayar ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><span class="bantuan">Untuk melunasi, gunakan tombol <b>Verifikasi & Kirim Akses</b>.</span></div><div class="bilah-simpan"><button type="submit" class="btn btn-utama">Simpan Status</button></div></form>' : ''));
    if (bisaUbah) $('form-status').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]'), s = $('ds-status').value; busy(b, true);
      try { await api('ubahStatusLead', { id: id, status_bayar: s }, { tulis: true }); l.status_bayar = s; tutupModal(); renderLeads(L.data); toast('Status diperbarui.', 'sukses'); sessionStorage.clear(); segarkanBadge(); }
      catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  async function ekspor(format, b) {
    busy(b, true);
    try {
      var f = filterLeads(); f.export = true; f.page = 1;
      var d = await api('listLeads', f, { timeout: 90000 });
      var H = ['ID', 'Waktu', 'Nama', 'Profesi', 'No WA', 'Email', 'Produk', 'Nominal', 'Kupon', 'Afiliasi', 'Rekomendasi AI', 'Catatan AI', 'Status Bayar', 'Follow-up', 'Notif Email', 'Notif WA'];
      var R = d.items.map(function (l) { return [l.id, l.waktu, l.nama, l.profesi, l.no_wa, l.email, l.produk_nama, Number(l.nominal_tagihan) || 0, l.kode_kupon, l.kode_referral, l.ai_rekomendasi, l.ai_catatan, l.status_bayar, l.status_followup, l.status_notif_email, l.status_notif_wa]; });
      var nama = 'leads_' + hariIni();
      if (format === 'xlsx') Ekspor.xlsx(nama, H, R); else Ekspor.csv(nama, H, R);
      toast(R.length + ' baris diekspor.', 'sukses');
    } catch (e) { toast(e.message, 'error'); }
    busy(b, false);
  }
  function segarkanBadge() { API.call('bootstrapAdmin', {}, { token: A.token }).then(function (d) { A.boot = d; badge(d.badge); }).catch(function () { /* diam */ }); }

  // ======================================================================
  //  STATISTIK
  // ======================================================================
  var ST = { rentang: '30', dari: '', sampai: '' };
  RUTE.statistik = function () {
    VIEW().innerHTML = kepala('Utama › Statistik', 'Statistik & Grafik', 'Kunjungan, leads, konversi, omzet, produk terlaris, dan performa afiliasi.',
      '<select id="st-rentang" class="input" style="min-height:40px;width:auto" aria-label="Rentang"><option value="7">7 Hari Terakhir</option><option value="30">30 Hari Terakhir</option><option value="90">90 Hari Terakhir</option><option value="kustom">Rentang kustom</option></select>') +
      '<div class="filter-bar" id="st-kustom" hidden><input type="date" id="st-dari" aria-label="Dari"><input type="date" id="st-sampai" aria-label="Sampai"><button type="button" class="btn btn-utama btn-kecil" data-aksi="st-terapkan">Terapkan</button></div>' +
      '<div id="st-isi">' + skeleton(5) + '</div>';
    $('st-rentang').value = ST.rentang;
    $('st-kustom').hidden = ST.rentang !== 'kustom';
    $('st-dari').value = ST.dari; $('st-sampai').value = ST.sampai;
    $('st-rentang').addEventListener('change', function () { ST.rentang = this.value; $('st-kustom').hidden = ST.rentang !== 'kustom'; if (ST.rentang !== 'kustom') muatStat(); });
    muatStat();
  };
  function muatStat() {
    var d = ST.rentang === 'kustom' ? { dari: ST.dari, sampai: ST.sampai } : { dari: hariIni(-(Number(ST.rentang) - 1)), sampai: hariIni() };
    muat('stat_' + JSON.stringify(d), 'statistik', d, renderStat, function (e) { $('st-isi').innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Statistik gagal dimuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang">Coba Lagi</button></div>'; });
  }
  function renderStat(s) {
    var box = $('st-isi'); if (!box) return;
    var k = s.kpi;
    var maxP = Math.max.apply(null, [1].concat(s.produk_terlaris.map(function (p) { return p.pesanan; })));
    var maxS = Math.max.apply(null, [1].concat(s.sumber.map(function (p) { return p.jumlah; })));
    box.innerHTML = '<p class="bantuan">Periode ' + U.tglIndo(s.dari) + ' – ' + U.tglIndo(s.sampai) + '</p><div class="grid-kpi">' +
      kpi('visibility', 'Kunjungan', k.kunjungan.toLocaleString('id-ID'), 'krem') + kpi('person_add', 'Leads', k.leads.toLocaleString('id-ID')) +
      kpi('percent', 'Konversi', k.konversi + '%', 'hijau') + kpi('payments', 'Estimasi Omzet', rp(k.omzet), 'hijau') + kpi('task_alt', 'Lunas', k.lunas, 'krem') + '</div>' +
      '<div class="grid-2"><div class="panel grafik"><h2>Leads & Kunjungan Harian</h2>' + grafikGaris(s.seri) + '<div class="legenda"><span><i style="background:#E8D3A0"></i>Kunjungan</span><span><i style="background:#B45309"></i>Leads</span></div></div>' +
      '<div class="panel"><h2>Produk Terlaris</h2>' + (s.produk_terlaris.length ? s.produk_terlaris.map(function (p) { return '<div class="bar-baris"><span class="nm">' + esc(p.nama) + '</span><b>' + p.pesanan + '</b><div class="bar"><span style="width:' + Math.round(p.pesanan / maxP * 100) + '%"></span></div></div>'; }).join('') : '<p class="bantuan">Belum ada pesanan pada periode ini.</p>') + '</div></div>' +
      '<div class="grid-2-rata" style="margin-top:16px"><div class="panel"><h2>Sumber Kunjungan</h2>' + (s.sumber.length ? s.sumber.map(function (p) { return '<div class="bar-baris"><span class="nm" style="text-transform:capitalize">' + esc(p.sumber) + '</span><b>' + p.jumlah + '</b><div class="bar"><span style="width:' + Math.round(p.jumlah / maxS * 100) + '%;background:#65A30D"></span></div></div>'; }).join('') : '<p class="bantuan">Belum ada data kunjungan.</p>') + '</div>' +
      '<div class="panel"><h2>Top Mitra Afiliasi</h2>' + (s.top_mitra.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Mitra</th><th>Leads</th><th>Lunas</th><th>Komisi</th></tr></thead><tbody>' + s.top_mitra.map(function (m) { return '<tr><td data-label="Mitra"><b>' + esc(m.nama_mitra) + '</b><span class="kecil">' + esc(m.kode_ref) + '</span></td><td data-label="Leads">' + m.leads + '</td><td data-label="Lunas">' + m.lunas + '</td><td data-label="Komisi">' + rp(m.komisi) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="bantuan">Belum ada transaksi melalui mitra.</p>') + '</div></div>';
  }
  function kpi(ik, label, nilai, cls) { return '<div class="kpi"><span class="ik ' + (cls || '') + '"><span class="ms">' + ik + '</span></span><div style="min-width:0"><small>' + label + '</small><b>' + esc(nilai) + '</b></div></div>'; }
  function grafikGaris(seri) {
    var W = 640, H = 240, pl = 34, pr = 34, pt = 14, pb = 28, n = seri.length || 1;
    var maxK = Math.max.apply(null, [1].concat(seri.map(function (s) { return s.kunjungan; })));
    var maxL = Math.max.apply(null, [1].concat(seri.map(function (s) { return s.leads; })));
    var lebar = (W - pl - pr) / n, x = function (i) { return pl + lebar * i + lebar / 2; };
    var yK = function (v) { return H - pb - (v / maxK) * (H - pt - pb); }, yL = function (v) { return H - pb - (v / maxL) * (H - pt - pb); };
    var bars = seri.map(function (s, i) { var h = (H - pb) - yK(s.kunjungan); return '<rect x="' + (x(i) - lebar * 0.36).toFixed(1) + '" y="' + yK(s.kunjungan).toFixed(1) + '" width="' + (lebar * 0.72).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="2" fill="#E8D3A0"><title>' + s.tanggal + ': ' + s.kunjungan + ' kunjungan</title></rect>'; }).join('');
    var pts = seri.map(function (s, i) { return x(i).toFixed(1) + ',' + yL(s.leads).toFixed(1); }).join(' ');
    var dots = seri.map(function (s, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + yL(s.leads).toFixed(1) + '" r="3" fill="#B45309"><title>' + s.tanggal + ': ' + s.leads + ' leads</title></circle>'; }).join('');
    var step = Math.max(1, Math.ceil(n / 7));
    var lbl = seri.map(function (s, i) { return i % step === 0 ? '<text x="' + x(i).toFixed(1) + '" y="' + (H - 8) + '" font-size="11" text-anchor="middle" fill="#6B5B45">' + s.tanggal.slice(8, 10) + '/' + s.tanggal.slice(5, 7) + '</text>' : ''; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik leads dan kunjungan harian"><line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '" stroke="#E8DCC0"/>' + bars +
      '<polyline points="' + pts + '" fill="none" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>' + dots + lbl +
      '<text x="4" y="' + (pt + 8) + '" font-size="11" fill="#A08A5E">' + maxK + '</text><text x="' + (W - 4) + '" y="' + (pt + 8) + '" font-size="11" fill="#B45309" text-anchor="end">' + maxL + '</text></svg>';
  }

  // ======================================================================
  //  KONTEN (CRUD generik) & ARTIKEL
  // ======================================================================
  var STATUS_OPT = [['aktif', 'Aktif (tampil)'], ['draft', 'Draft (sembunyi)']];
  var DEF = {
    hero: { label: 'Hero Slide', ikon: 'view_carousel', folder: 'hero', judul: 'judul', sub: 'subjudul', fields: [
      { k: 'judul', l: 'Judul besar', t: 'text', w: 1 }, { k: 'subjudul', l: 'Subjudul', t: 'textarea', ai: 'hero_sub' }, { k: 'gambar_url', l: 'Gambar (kanan hero)', t: 'image' },
      { k: 'cta_teks', l: 'Teks tombol', t: 'text', ph: 'Lihat Produk' }, { k: 'cta_link', l: 'Tautan tombol', t: 'text', ph: '#produk atau https://…', b: 'Gunakan #produk, #kelas, #faq, atau tautan https://' },
      { k: 'urutan', l: 'Urutan', t: 'number' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] },
    produk: { label: 'Produk', ikon: 'inventory_2', folder: 'produk', judul: 'nama', sub: 'kategori', fields: [
      { k: 'nama', l: 'Nama produk', t: 'text', w: 1 }, { k: 'kategori', l: 'Kategori', t: 'text', ph: 'Kelas / E-Book / Template / Gratis' },
      { k: 'tipe', l: 'Tipe', t: 'select', o: [['kelas', 'Kelas'], ['ebook', 'E-Book'], ['template', 'Template']] },
      { k: 'harga', l: 'Harga (Rp)', t: 'number' }, { k: 'harga_coret', l: 'Harga coret (Rp, opsional)', t: 'number' },
      { k: 'is_lead_magnet', l: 'Lead magnet (GRATIS, Rp 0 — akses langsung dikirim)', t: 'check' },
      { k: 'promo_berakhir', l: 'Promo berakhir (countdown flash sale)', t: 'date', b: 'Kosongkan bila tidak ada promo.' },
      { k: 'deskripsi', l: 'Deskripsi', t: 'textarea', ai: 'produk', b: 'Baris diawali "• " menjadi poin manfaat.' }, { k: 'gambar_url', l: 'Gambar produk', t: 'image' },
      { k: 'link_akses_produk', l: 'Link akses produk (RAHASIA — hanya dikirim ke pembeli lunas)', t: 'url', ph: 'https://…' },
      { k: 'link_beli', l: 'Link pembayaran eksternal (opsional)', t: 'url', ph: 'https://…' },
      { k: 'urutan', l: 'Urutan', t: 'number' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] },
    hasilkelas: { label: 'Hasil Kelas', ikon: 'workspace_premium', folder: 'hasil', judul: 'judul', sub: 'nama_member', fields: [
      { k: 'judul', l: 'Judul karya', t: 'text', w: 1 }, { k: 'nama_member', l: 'Nama member', t: 'text' }, { k: 'ringkasan', l: 'Ringkasan', t: 'textarea', ai: 'hasil_ringkasan', b: 'Tulis catatan singkat (opsional) lalu klik AI — AI tidak menambah angka/hasil yang tidak Anda tulis.' },
      { k: 'gambar_url', l: 'Gambar karya', t: 'image' }, { k: 'tanggal', l: 'Tanggal', t: 'date' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] },
    testimoni: { label: 'Testimoni', ikon: 'reviews', folder: 'avatar', judul: 'nama', sub: 'isi', gambar: 'avatar_url', fields: [
      { k: 'nama', l: 'Nama', t: 'text', w: 1 }, { k: 'peran', l: 'Peran / profesi', t: 'text' }, { k: 'isi', l: 'Isi testimoni', t: 'textarea', w: 1, ai: 'testimoni', aiLabel: 'Rapikan dengan AI', b: 'Tempel kata-kata asli pelanggan (mis. dari chat WA), lalu klik AI untuk merapikan bahasanya. AI tidak mengarang testimoni.' },
      { k: 'rating', l: 'Rating', t: 'select', o: [['5', '★★★★★ (5)'], ['4', '★★★★ (4)'], ['3', '★★★ (3)'], ['2', '★★ (2)'], ['1', '★ (1)']] },
      { k: 'avatar_url', l: 'Foto (opsional)', t: 'image' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] },
    kelas: { label: 'Kelas & Video', ikon: 'school', judul: 'nama', sub: 'durasi', gambar: '-', fields: [
      { k: 'nama', l: 'Nama kelas', t: 'text', w: 1 }, { k: 'durasi', l: 'Durasi', t: 'text', ph: '4 modul • ±6 jam' }, { k: 'level', l: 'Level', t: 'text', ph: 'Pemula' },
      { k: 'deskripsi', l: 'Deskripsi', t: 'textarea', ai: 'kelas_desk' }, { k: 'video_youtube_url', l: 'URL video YouTube', t: 'url', ph: 'https://www.youtube.com/watch?v=…' },
      { k: 'video_autoplay', l: 'Putar otomatis (tanpa suara) saat terlihat', t: 'check' }, { k: 'video_muted', l: 'Mulai tanpa suara', t: 'check' }] },
    kurikulum: { label: 'Kurikulum', ikon: 'view_list', judul: 'judul', sub: 'topik', gambar: '-', fields: [
      { k: 'kelas_id', l: 'Kelas', t: 'kelas' }, { k: 'modul_ke', l: 'Modul ke-', t: 'number' }, { k: 'judul', l: 'Judul modul', t: 'text', w: 1 },
      { k: 'topik', l: 'Topik / isi singkat', t: 'textarea', ai: 'topik_modul' }, { k: 'urutan', l: 'Urutan', t: 'number' }] },
    faq: { label: 'FAQ', ikon: 'quiz', judul: 'pertanyaan', sub: 'jawaban', gambar: '-', fields: [
      { k: 'pertanyaan', l: 'Pertanyaan', t: 'text', w: 1, ai: 'faq_tanya', aiLabel: 'Usulkan Pertanyaan dengan AI' }, { k: 'jawaban', l: 'Jawaban', t: 'textarea', w: 1, ai: 'faq_jawab', b: 'Jawaban disusun dari data produk, kelas & cara bayar Anda. Periksa kembali sebelum menyimpan.' }, { k: 'urutan', l: 'Urutan', t: 'number' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] },
    portofolio: { label: 'Portofolio', ikon: 'apps', folder: 'portofolio', judul: 'nama', sub: 'deskripsi', fields: [
      { k: 'nama', l: 'Nama aplikasi / landing page', t: 'text', w: 1 }, { k: 'kategori', l: 'Kategori', t: 'text', ph: 'Website Perusahaan / Laporan / HRD …' },
      { k: 'status_proyek', l: 'Status proyek', t: 'select', o: [['Live', 'Live (sudah dipakai)'], ['Demo', 'Demo'], ['Dalam Pengembangan', 'Dalam Pengembangan']] },
      { k: 'deskripsi', l: 'Deskripsi singkat', t: 'textarea', ai: 'porto_desk' }, { k: 'gambar_url', l: 'Gambar / tangkapan layar', t: 'image' },
      { k: 'link_url', l: 'Tautan landing page (https://…)', t: 'url', ph: 'https://…', b: 'Kosongkan bila belum ada — tombol otomatis menjadi "Tanya / Minta Demo" via WhatsApp.' },
      { k: 'tombol_teks', l: 'Teks tombol (opsional)', t: 'text', ph: 'Kunjungi' },
      { k: 'urutan', l: 'Urutan', t: 'number' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] },
    artikel: { label: 'Artikel', ikon: 'article', folder: 'artikel', judul: 'judul', sub: 'ringkasan', fields: [
      { k: 'judul', l: 'Judul artikel', t: 'text', w: 1 }, { k: 'slug', l: 'Slug URL', t: 'text', b: 'Kosongkan agar dibuat otomatis dari judul.' }, { k: 'kategori', l: 'Kategori', t: 'text', ph: 'Panduan / Tips' },
      { k: 'ringkasan', l: 'Ringkasan', t: 'textarea', ai: 'ringkasan' }, { k: 'meta_desc', l: 'Meta description (SEO, ideal 120–160 karakter)', t: 'textarea', hitung: 160 },
      { k: 'isi_konten', l: 'Isi artikel', t: 'textarea', ai: 'artikel', besar: 1, b: '"## " = subjudul, "• " = poin.' }, { k: 'gambar_url', l: 'Gambar sampul', t: 'image' },
      { k: 'tgl_terbit', l: 'Tanggal terbit', t: 'date' }, { k: 'status', l: 'Status', t: 'select', o: STATUS_OPT }] }
  };
  var TAB_KONTEN = ['hero', 'produk', 'hasilkelas', 'testimoni', 'kelas', 'kurikulum', 'faq', 'portofolio'];
  var K = { sheet: 'hero', items: [], q: '' };

  RUTE.konten = function (sub) {
    K.sheet = TAB_KONTEN.indexOf(sub) >= 0 ? sub : 'hero';
    VIEW().innerHTML = kepala('Utama › Konten', 'Kelola Konten', 'Semua perubahan langsung tampil di landing page (cache otomatis dibersihkan).', '<a class="btn btn-krem btn-kecil" href="/" target="_blank" rel="noopener"><span class="ms">open_in_new</span> Lihat Etalase</a>') +
      '<div class="chips" role="tablist">' + TAB_KONTEN.map(function (s) { return '<a class="chip" role="tab" href="#konten/' + s + '" aria-selected="' + (s === K.sheet) + '" style="text-decoration:none;color:inherit"><span class="ms">' + DEF[s].ikon + '</span>' + DEF[s].label + '</a>'; }).join('') + '</div>' +
      '<div id="konten-isi">' + skeleton(5) + '</div>';
    muatKonten();
  };
  RUTE.artikel = function () {
    K.sheet = 'artikel';
    VIEW().innerHTML = kepala('Utama › Artikel', 'Artikel & SEO', 'Artikel edukasi tampil di landing page, masuk JSON-LD Article, dan bisa dibagikan lewat tautan #artikel/slug.', '') + '<div id="konten-isi">' + skeleton(5) + '</div>';
    muatKonten();
  };
  function muatKonten() {
    var sh = K.sheet;
    muat('kt_' + sh, 'listKonten', { sheet: sh, pageSize: 200 }, function (d) { if (K.sheet !== sh) return; K.items = d.items; renderKonten(); },
      function (e) { $('konten-isi').innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Gagal memuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang">Coba Lagi</button></div>'; });
  }
  function renderKonten() {
    var def = DEF[K.sheet], box = $('konten-isi'); if (!box) return;
    var gk = def.gambar || 'gambar_url', q = K.q.toLowerCase();
    var list = K.items.filter(function (r) { return !q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0; });
    var head = '<div class="kepala" style="margin-bottom:12px"><input class="input" id="kt-q" placeholder="Cari ' + esc(def.label.toLowerCase()) + '…" value="' + esc(K.q) + '" style="max-width:320px;min-height:42px" aria-label="Cari"><button type="button" class="btn btn-utama btn-kecil" data-aksi="tambah-konten"><span class="ms">add</span> Tambah ' + esc(def.label) + '</button></div>';
    var body = !list.length ? '<div class="panel kosong-adm"><span class="ms">' + def.ikon + '</span><b>Belum ada data.</b><p>Klik "Tambah ' + esc(def.label) + '" untuk mulai.</p></div>' :
      '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>' + esc(def.label) + '</th>' + (K.sheet === 'produk' ? '<th>Harga</th>' : '') + (K.sheet === 'artikel' ? '<th>Terbit</th>' : '') + '<th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (r) {
        var g = gk !== '-' ? U.safeUrl(r[gk]) : '';
        var st = r.status !== undefined ? '<span class="st ' + (r.status === 'aktif' ? 'st-hijau' : 'st-abu') + '">' + esc(r.status || '—') + '</span>' : (K.sheet === 'kurikulum' ? '<span class="st st-abu">Modul ' + esc(r.modul_ke) + '</span>' : (U.ytId(r.video_youtube_url) ? '<span class="st st-biru">Video ✓</span>' : '<span class="st st-abu">Tanpa video</span>'));
        return '<tr><td data-label=""><div class="sel-gambar">' + (gk !== '-' ? '<span class="thumb">' + (g ? '<img src="' + esc(g) + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">' : '<span class="ms">' + def.ikon + '</span>') + '</span>' : '') +
          '<div style="min-width:0"><b>' + esc(r[def.judul]) + '</b><span class="kecil">' + esc(String(r[def.sub] || '').slice(0, 90)) + '</span>' + (r.is_lead_magnet === true ? '<span class="st st-hijau">LEAD MAGNET</span>' : '') + (K.sheet === 'produk' && !r.link_akses_produk ? ' <span class="st st-merah">Link akses kosong</span>' : '') + (K.sheet === 'portofolio' ? ' <span class="st st-abu">' + esc(r.status_proyek || '-') + '</span>' + (r.link_url ? ' <span class="st st-hijau">Ada link</span>' : ' <span class="st st-kuning">Belum ada link</span>') : '') + '</div></div></td>' +
          (K.sheet === 'produk' ? '<td data-label="Harga">' + (r.is_lead_magnet === true || !Number(r.harga) ? 'Gratis' : rp(r.harga)) + (Number(r.harga_coret) > Number(r.harga) ? '<span class="kecil"><s>' + rp(r.harga_coret) + '</s></span>' : '') + '</td>' : '') +
          (K.sheet === 'artikel' ? '<td data-label="Terbit">' + U.tglIndo(r.tgl_terbit) + '<span class="kecil">/' + esc(r.slug) + '</span></td>' : '') +
          '<td data-label="Status">' + st + '</td><td data-label="Aksi"><div class="aksi-sel"><button type="button" class="btn-ik" data-aksi="edit-konten" data-id="' + esc(r.id) + '"><span class="ms">edit</span> Edit</button>' +
          (r.status !== undefined ? '<button type="button" class="btn-ik" data-aksi="toggle-status" data-id="' + esc(r.id) + '">' + (r.status === 'aktif' ? 'Sembunyikan' : 'Tampilkan') + '</button>' : '') +
          (K.sheet === 'artikel' ? '<a class="btn-ik" href="/#artikel/' + encodeURIComponent(r.slug) + '" target="_blank" rel="noopener"><span class="ms">open_in_new</span></a>' : '') +
          '<button type="button" class="btn-ik merah" data-aksi="hapus-konten" data-id="' + esc(r.id) + '"><span class="ms">delete</span></button></div></td></tr>';
      }).join('') + '</tbody></table></div>';
    box.innerHTML = head + body;
    $('kt-q').addEventListener('input', U.debounce(function (e) { K.q = e.target.value; var pos = e.target.selectionStart; renderKonten(); var i = $('kt-q'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { /* abaikan */ } }, 250));
  }

  // kolom yang wajib terisi sebelum AI menulis (pesan ramah, tanpa memanggil server)
  var AI_SYARAT = {
    produk: ['nama', 'Isi Nama produk dulu agar AI punya bahan.'], artikel: ['judul', 'Isi Judul artikel dulu.'], ringkasan: ['judul', 'Isi Judul artikel dulu.'],
    hero_sub: ['judul', 'Isi Judul besar dulu agar AI punya bahan.'], hasil_ringkasan: ['judul', 'Isi Judul karya dulu.'],
    testimoni: ['isi', 'Tempel dulu kata-kata asli pelanggan di kolom Isi testimoni — AI hanya merapikan bahasanya.'],
    kelas_desk: ['nama', 'Isi Nama kelas dulu.'], porto_desk: ['nama', 'Isi Nama aplikasi dulu.'], topik_modul: ['judul', 'Isi Judul modul dulu.'], faq_tanya: [], faq_jawab: ['pertanyaan', 'Isi Pertanyaan dulu (atau klik "Usulkan Pertanyaan dengan AI").']
  };
  var kelasCache = null;
  async function formKonten(id) {
    var def = DEF[K.sheet], r = id ? K.items.filter(function (x) { return x.id === id; })[0] : {};
    if (id && !r) return;
    if (K.sheet === 'artikel' && id && r.isi_konten === undefined) {          // isi artikel tidak ikut di daftar → ambil
      bukaModal('<h2 id="modal-judul">Memuat artikel…</h2>' + skeleton(4), { lebar: true });
      try { var d = await api('listKonten', { sheet: 'artikel', id: id, pageSize: 200 }); r = Object.assign({}, r, d.items[0] || {}); } catch (e) { toast(e.message, 'error'); tutupModal(); return; }
    }
    if (def.fields.some(function (f) { return f.t === 'kelas'; }) && !kelasCache) { try { kelasCache = (await api('listKonten', { sheet: 'kelas' })).items; } catch (e) { kelasCache = []; } }
    var h = def.fields.map(function (f) { return medan(f, r[f.k], r); }).join('');
    bukaModal('<h2 id="modal-judul">' + (id ? 'Edit ' : 'Tambah ') + esc(def.label) + '</h2><form id="form-konten" class="form-modal" novalidate><div class="form-grid">' + h + '</div>' +
      '<div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-utama"><span class="ms">save</span> Simpan</button></div></form>', { lebar: true });
    $('form-konten').dataset.id = id || '';
    pasangMedan($('form-konten'), def.folder);
    $('form-konten').addEventListener('submit', async function (e) {
      e.preventDefault();
      var data = ambilMedan(this, def.fields), b = this.querySelector('[type=submit]');
      var kurang = def.fields.filter(function (f) { return f.w && !String(data[f.k] || '').trim(); });
      if (kurang.length) { toast('Isi kolom wajib: ' + kurang.map(function (f) { return f.l; }).join(', '), 'error'); return; }
      busy(b, true, 'Menyimpan…');
      try {
        var res = await api('simpanKonten', { sheet: K.sheet, id: id || '', data: data }, { tulis: true });
        var baru = Object.assign({}, r, data, { id: res.id });                // optimistic: perbarui daftar lokal
        if (id) K.items = K.items.map(function (x) { return x.id === id ? baru : x; }); else K.items.push(baru);
        tutupModal(); renderKonten(); toast('Tersimpan. Landing page diperbarui.', 'sukses');
        sessionStorage.removeItem('adm_kt_' + K.sheet); kelasCache = null; muatKonten();
      } catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  function medan(f, v, r) {
    var id = 'm-' + f.k, lbl = '<label for="' + id + '">' + esc(f.l) + (f.w ? ' <span class="wajib">*</span>' : '') + '</label>', bt = f.b ? '<span class="bantuan">' + esc(f.b) + '</span>' : '';
    v = v === undefined || v === null ? '' : v;
    var aiBtn = f.ai ? '<div class="ai-baris"><button type="button" class="ai-btn" data-ai="' + f.ai + '" data-target="' + id + '"><span class="ms">auto_awesome</span> ' + esc(f.aiLabel || 'Bantu Tulis dengan AI') + '</button><button type="button" class="link-btn ai-urung" data-urung="' + id + '" hidden><span class="ms">undo</span> Kembalikan teks sebelumnya</button></div>' : '';
    if (f.t === 'textarea') return '<div class="field">' + lbl + aiBtn + '<textarea id="' + id + '" data-k="' + f.k + '"' + (f.besar ? ' style="min-height:280px"' : '') + (f.hitung ? ' maxlength="' + (f.hitung + 40) + '"' : '') + '>' + esc(v) + '</textarea>' + (f.hitung ? '<span class="bantuan" data-hitung="' + id + '">' + String(v).length + ' karakter</span>' : '') + bt + '</div>';
    if (f.t === 'select') return '<div class="field">' + lbl + '<select id="' + id + '" data-k="' + f.k + '">' + f.o.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + bt + '</div>';
    if (f.t === 'kelas') return '<div class="field">' + lbl + '<select id="' + id + '" data-k="' + f.k + '">' + (kelasCache || []).map(function (k) { return '<option value="' + esc(k.id) + '"' + (String(v) === String(k.id) ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>' + ((kelasCache || []).length ? '' : '<span class="pesan-salah">Buat Kelas terlebih dahulu.</span>') + '</div>';
    if (f.t === 'check') return '<label class="cek"><input type="checkbox" id="' + id + '" data-k="' + f.k + '"' + (v === true || v === 'true' ? ' checked' : '') + '> ' + esc(f.l) + '</label>';
    if (f.t === 'image') { var g = U.safeUrl(v); return '<div class="field">' + lbl + '<div class="unggah-gambar"><input type="url" id="' + id + '" data-k="' + f.k + '" value="' + esc(v) + '" placeholder="https://… atau unggah"><label class="btn btn-krem btn-kecil" style="cursor:pointer"><span class="ms">upload</span> Unggah<input type="file" accept="image/jpeg,image/png,image/webp" data-unggah="' + id + '" hidden></label></div><img class="pratinjau" id="pv-' + id + '" alt="Pratinjau"' + (g ? ' src="' + esc(g) + '"' : ' hidden') + '><span class="bantuan">JPG/PNG/WebP, dikompres otomatis (maks 2 MB).</span></div>'; }
    var typ = f.t === 'number' ? 'number' : (f.t === 'date' ? 'date' : (f.t === 'url' ? 'url' : 'text'));
    if (f.t === 'date') v = String(v).slice(0, 10);
    return '<div class="field">' + lbl + aiBtn + '<input type="' + typ + '" id="' + id + '" data-k="' + f.k + '" value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (typ === 'number' ? ' inputmode="numeric" min="0" step="1"' : '') + '>' + bt + '</div>';
  }
  function ambilMedan(form, fields) {
    var d = {};
    fields.forEach(function (f) {
      var el = form.querySelector('[data-k="' + f.k + '"]'); if (!el) return;
      if (f.t === 'check') d[f.k] = el.checked;
      else if (f.t === 'number') d[f.k] = el.value === '' ? 0 : Number(el.value);
      else d[f.k] = el.value.trim();
    });
    return d;
  }
  function pasangMedan(form, folder) {
    form.querySelectorAll('[data-unggah]').forEach(function (inp) {
      inp.addEventListener('change', async function () {
        var f = inp.files[0]; if (!f) return;
        var tid = inp.getAttribute('data-unggah'), lab = inp.parentNode, ik = lab.querySelector('.ms');
        lab.style.pointerEvents = 'none'; lab.style.opacity = '.6'; if (ik) ik.textContent = 'hourglass_top'; toast('Mengunggah gambar…', 'info');
        try {
          var k = await U.kompres(f, 1600, 1.9 * 1024 * 1024);
          var r = await api('unggahGambar', { folder: folder || 'brand', mime: k.mime, base64: k.base64, nama: f.name }, { tulis: true, timeout: 90000 });
          $(tid).value = r.url; var pv = $('pv-' + tid); pv.src = k.dataUrl; pv.hidden = false;
          toast('Gambar terunggah ke Google Drive.', 'sukses');
        } catch (e) { toast(e.message, 'error'); }
        lab.style.pointerEvents = ''; lab.style.opacity = ''; if (ik) ik.textContent = 'upload'; inp.value = '';
      });
    });
    form.querySelectorAll('input[type=url]').forEach(function (i) {
      var pv = $('pv-' + i.id); if (!pv) return;
      i.addEventListener('change', function () { var g = U.safeUrl(i.value); pv.hidden = !g; if (g) pv.src = g; });
    });
    form.querySelectorAll('[data-hitung]').forEach(function (s) { var ta = $(s.getAttribute('data-hitung')); ta.addEventListener('input', function () { s.textContent = ta.value.length + ' karakter' + (ta.value.length > 160 ? ' (terlalu panjang)' : ''); }); });
    form.querySelectorAll('[data-ai]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var jenis = b.getAttribute('data-ai'), t = $(b.getAttribute('data-target')), sy = AI_SYARAT[jenis] || [];
        var konteks = { id: form.dataset.id || '' };
        form.querySelectorAll('[data-k]').forEach(function (el) { if (el.type !== 'checkbox' && el.type !== 'file' && el.type !== 'url') konteks[el.getAttribute('data-k')] = el.value; });
        if (sy[0] && !String(konteks[sy[0]] || '').trim()) { toast(sy[1], 'peringatan'); var f0 = form.querySelector('[data-k="' + sy[0] + '"]'); if (f0) f0.focus(); return; }
        if (jenis !== 'testimoni' && t.value.trim() && !(await konfirmasiInline(b))) return;
        var sebelum = t.value;
        busy(b, true, 'AI menulis…');
        try {
          var r = await api('aiTulis', { jenis: jenis, konteks: konteks }, { timeout: 60000 });
          t.value = r.teks; t.dispatchEvent(new Event('input'));
          var u = form.querySelector('[data-urung="' + t.id + '"]');
          if (u) { u.hidden = !sebelum.trim(); u.dataset.teks = sebelum; }
          toast(jenis === 'testimoni' ? 'Bahasa testimoni dirapikan — cek kembali maknanya.' : 'Draf AI siap — silakan sunting.', 'sukses');
        } catch (e) { toast(e.message, 'error'); }
        busy(b, false);
      });
    });
    form.querySelectorAll('[data-urung]').forEach(function (u) {
      u.addEventListener('click', function () { var t = $(u.getAttribute('data-urung')); t.value = u.dataset.teks || ''; t.dispatchEvent(new Event('input')); u.hidden = true; toast('Teks sebelumnya dikembalikan.', 'info'); });
    });
  }
  function konfirmasiInline(b) {              // konfirmasi di dalam modal (tanpa menutup form)
    return new Promise(function (res) {
      if (b.dataset.yakin === '1') { b.dataset.yakin = ''; return res(true); }
      b.dataset.yakin = '1'; var asli = b.innerHTML; b.innerHTML = '<span class="ms">warning</span> Ketuk lagi — AI menulis ulang dari teks ini';
      setTimeout(function () { if (b.dataset.yakin === '1') { b.dataset.yakin = ''; b.innerHTML = asli; } }, 4000);
      res(false);
    });
  }
  async function hapusKonten(id) {
    var r = K.items.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var ok = await konfirmasi('Hapus ' + DEF[K.sheet].label + '?', '<b>' + esc(r[DEF[K.sheet].judul]) + '</b> akan dihapus permanen' + (K.sheet === 'kelas' ? ' beserta kurikulumnya' : '') + '.', 'Hapus', 'btn-bahaya');
    if (!ok) return;
    var cadang = K.items.slice();
    K.items = K.items.filter(function (x) { return x.id !== id; }); renderKonten();
    try { await api('hapusKonten', { sheet: K.sheet, id: id }, { tulis: true }); toast('Terhapus.', 'sukses'); sessionStorage.removeItem('adm_kt_' + K.sheet); kelasCache = null; }
    catch (e) { K.items = cadang; renderKonten(); toast(e.message, 'error'); }
  }
  async function toggleStatus(id) {
    var r = K.items.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var lama = r.status; r.status = lama === 'aktif' ? 'draft' : 'aktif'; renderKonten();
    try { await api('simpanKonten', { sheet: K.sheet, id: id, data: { status: r.status } }, { tulis: true }); toast(r.status === 'aktif' ? 'Ditampilkan.' : 'Disembunyikan.', 'sukses'); sessionStorage.removeItem('adm_kt_' + K.sheet); }
    catch (e) { r.status = lama; renderKonten(); toast(e.message, 'error'); }
  }

  // ======================================================================
  //  KUPON & MITRA AFILIASI
  // ======================================================================
  var KP = { tab: 'kupon', kupon: [], mitra: [] };
  RUTE.kupon = function (sub) {
    KP.tab = sub === 'mitra' ? 'mitra' : 'kupon';
    VIEW().innerHTML = kepala('Utama › Promosi', 'Kupon & Afiliasi', 'Kode diskon untuk checkout dan mitra yang membagikan tautan <code>?ref=KODE</code> (tersimpan 30 hari di browser pengunjung).',
      '<button type="button" class="btn btn-utama btn-kecil" data-aksi="' + (KP.tab === 'kupon' ? 'tambah-kupon' : 'tambah-mitra') + '"><span class="ms">add</span> ' + (KP.tab === 'kupon' ? 'Tambah Kupon' : 'Tambah Mitra') + '</button>') +
      '<div class="chips" role="tablist"><a class="chip" role="tab" href="#kupon" style="text-decoration:none;color:inherit" aria-selected="' + (KP.tab === 'kupon') + '"><span class="ms">confirmation_number</span>Kupon Diskon</a><a class="chip" role="tab" href="#kupon/mitra" style="text-decoration:none;color:inherit" aria-selected="' + (KP.tab === 'mitra') + '"><span class="ms">handshake</span>Mitra Afiliasi</a></div>' +
      '<div id="kp-isi">' + skeleton(4) + '</div>';
    if (KP.tab === 'kupon') muat('kupon', 'listKupon', {}, function (d) { KP.kupon = d.items; renderKupon(); });
    else muat('mitra', 'listMitra', {}, function (d) { KP.mitra = d.items; renderMitra(); });
  };
  function renderKupon() {
    var box = $('kp-isi'); if (!box) return;
    if (!KP.kupon.length) { box.innerHTML = '<div class="panel kosong-adm"><span class="ms">confirmation_number</span><b>Belum ada kupon.</b><p>Buat kupon pertama untuk promo Anda.</p></div>'; return; }
    var pm = {}; (A.boot.produk || []).forEach(function (p) { pm[p.id] = p.nama; });
    box.innerHTML = '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Kode</th><th>Diskon</th><th>Pemakaian</th><th>Berlaku hingga</th><th>Target</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + KP.kupon.map(function (k) {
      var habis = Number(k.kuota) > 0 && Number(k.terpakai) >= Number(k.kuota), lewat = k.berlaku_hingga && String(k.berlaku_hingga).slice(0, 10) < hariIni();
      var pct = Number(k.kuota) > 0 ? Math.min(100, Math.round(Number(k.terpakai) / Number(k.kuota) * 100)) : 0;
      var tg = String(k.produk_target || '').split(',').filter(Boolean).map(function (i) { return pm[i] || i; }).join(', ');
      return '<tr><td data-label="Kode"><b>' + esc(k.kode) + '</b> <button type="button" class="btn-ik" data-salin="' + esc(k.kode) + '" aria-label="Salin kode"><span class="ms">content_copy</span></button></td>' +
        '<td data-label="Diskon">' + (k.tipe_diskon === 'persen' ? esc(k.nilai) + '%' : rp(k.nilai)) + '</td>' +
        '<td data-label="Pemakaian">' + esc(k.terpakai) + ' / ' + (Number(k.kuota) > 0 ? esc(k.kuota) : '∞') + (Number(k.kuota) > 0 ? '<div class="progres"><span style="width:' + pct + '%"></span></div>' : '') + '</td>' +
        '<td data-label="Berlaku">' + (k.berlaku_hingga ? U.tglIndo(k.berlaku_hingga) : 'Tanpa batas') + '</td><td data-label="Target">' + esc(tg || 'Semua produk') + '</td>' +
        '<td data-label="Status"><span class="st ' + (k.status !== 'aktif' ? 'st-abu' : (habis || lewat ? 'st-merah' : 'st-hijau')) + '">' + (k.status !== 'aktif' ? 'Nonaktif' : (habis ? 'Kuota habis' : (lewat ? 'Kedaluwarsa' : 'Aktif'))) + '</span></td>' +
        '<td data-label="Aksi"><div class="aksi-sel"><button type="button" class="btn-ik" data-aksi="edit-kupon" data-id="' + esc(k.id) + '"><span class="ms">edit</span> Edit</button>' + (Number(k.kuota) > 0 ? '<button type="button" class="btn-ik" data-aksi="topup" data-id="' + esc(k.id) + '"><span class="ms">add_circle</span> Kuota</button>' : '') + '<button type="button" class="btn-ik merah" data-aksi="hapus-kupon" data-id="' + esc(k.id) + '"><span class="ms">delete</span></button></div></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function acakKode(pfx) { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; var a = new Uint8Array(6); crypto.getRandomValues(a); a.forEach(function (x) { s += c[x % c.length]; }); return (pfx || '') + s; }
  function formKupon(id) {
    var k = id ? KP.kupon.filter(function (x) { return x.id === id; })[0] : { tipe_diskon: 'persen', nilai: 20, kuota: 100, status: 'aktif', berlaku_hingga: hariIni(30), produk_target: '' };
    var pr = A.boot.produk || [], tg = String(k.produk_target || '').split(',').filter(Boolean);
    var semua = !tg.length;
    bukaModal('<h2 id="modal-judul">' + (id ? 'Edit' : 'Tambah') + ' Kupon Diskon</h2><form id="form-kupon" class="form-modal" novalidate><div class="form-grid dua-kolom">' +
      '<div class="field"><label for="kp-kode">Kode kupon <span class="wajib">*</span></label><div class="baris-kupon"><input id="kp-kode" value="' + esc(k.kode || '') + '" maxlength="30" placeholder="DISKON25" style="text-transform:uppercase"><button type="button" class="btn btn-krem btn-kecil" data-aksi="acak-kupon"><span class="ms">shuffle</span> Acak</button></div><span class="bantuan">Huruf & angka tanpa spasi, otomatis kapital.</span></div>' +
      '<div class="field"><span class="label">Tipe potongan</span><div class="tab-bayar" role="radiogroup" style="margin:0"><button type="button" role="radio" data-tipe="persen" aria-selected="' + (k.tipe_diskon === 'persen') + '">Persentase (%)</button><button type="button" role="radio" data-tipe="nominal" aria-selected="' + (k.tipe_diskon === 'nominal') + '">Nominal (Rp)</button></div></div>' +
      '<div class="field"><label for="kp-nilai">Besaran diskon <span class="wajib">*</span></label><input id="kp-nilai" type="number" inputmode="numeric" min="1" value="' + esc(k.nilai) + '"><span class="bantuan" id="kp-nilai-b"></span></div>' +
      '<div class="simulasi"><div class="label">Simulasi potongan checkout</div><select id="kp-sim" class="input" style="min-height:38px;margin:6px 0">' + pr.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nama) + '</option>'; }).join('') + '</select><div id="kp-sim-hasil" class="bantuan">Pilih produk.</div></div>' +
      '<div class="field"><label for="kp-kuota">Batas kuota penggunaan</label><input id="kp-kuota" type="number" inputmode="numeric" min="0" value="' + esc(Number(k.kuota) || '') + '"' + (Number(k.kuota) ? '' : ' disabled') + '><label class="cek"><input type="checkbox" id="kp-tanpa"' + (Number(k.kuota) ? '' : ' checked') + '> Tanpa batas</label></div>' +
      '<div class="field"><label for="kp-tgl">Masa berlaku</label><input type="date" id="kp-tgl" value="' + esc(String(k.berlaku_hingga || '').slice(0, 10)) + '"><div class="preset">Preset: <button type="button" data-hari="7">7 Hari</button><button type="button" data-hari="14">14 Hari</button><button type="button" data-hari="30">30 Hari</button><button type="button" data-hari="akhir">Akhir Bulan</button><button type="button" data-hari="">Tanpa batas</button></div></div>' +
      '<div class="field" style="grid-column:1/-1"><span class="label">Target produk</span><label class="cek"><input type="checkbox" id="kp-semua"' + (semua ? ' checked' : '') + '> Semua produk & kelas</label><div id="kp-daftar" class="grid-saklar"' + (semua ? ' hidden' : '') + '>' + pr.map(function (p) { return '<label class="cek"><input type="checkbox" data-target-produk="' + esc(p.id) + '"' + (tg.indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(p.nama) + '</label>'; }).join('') + '</div></div>' +
      '<label class="cek"><input type="checkbox" id="kp-aktif"' + (k.status === 'aktif' ? ' checked' : '') + '> Aktifkan langsung</label>' +
      '</div><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-utama"><span class="ms">publish</span> Simpan & Rilis Kupon</button></div></form>', { lebar: true });
    var tipe = k.tipe_diskon || 'persen';
    var harga = {}; ((API.cacheGet('etl_konten_v1') || {}).produk || []).forEach(function (p) { harga[p.id] = Number(p.harga) || 0; });
    function sim() {
      var n = Number($('kp-nilai').value) || 0, h = harga[$('kp-sim').value];
      $('kp-nilai-b').textContent = tipe === 'persen' ? 'Maksimal 100%.' : 'Potongan dalam rupiah.';
      if (h === undefined) { $('kp-sim-hasil').innerHTML = 'Harga produk belum termuat (buka etalase sekali agar tersimpan).'; return; }
      var dis = tipe === 'persen' ? Math.floor(h * Math.min(100, n) / 100) : Math.min(h, n);
      $('kp-sim-hasil').innerHTML = 'Harga asli <s>' + rp(h) + '</s> → <span class="harga-akhir">' + rp(h - dis) + '</span> <span class="st st-kuning">Hemat ' + rp(dis) + '</span>';
    }
    if (!Object.keys(harga).length && API.siap()) API.call('getKontenPublik', {}).then(function (d) { API.cacheSet('etl_konten_v1', d); (d.produk || []).forEach(function (p) { harga[p.id] = Number(p.harga) || 0; }); sim(); }).catch(function () { /* simulasi opsional */ });
    var f = $('form-kupon');
    f.querySelectorAll('[data-tipe]').forEach(function (b) { b.addEventListener('click', function () { tipe = b.getAttribute('data-tipe'); f.querySelectorAll('[data-tipe]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); sim(); }); });
    $('kp-nilai').addEventListener('input', sim); $('kp-sim').addEventListener('change', sim);
    $('kp-tanpa').addEventListener('change', function () { $('kp-kuota').disabled = this.checked; if (!this.checked && !$('kp-kuota').value) $('kp-kuota').value = 100; });
    $('kp-semua').addEventListener('change', function () { $('kp-daftar').hidden = this.checked; });
    f.querySelectorAll('[data-hari]').forEach(function (b) { b.addEventListener('click', function () {
      var v = b.getAttribute('data-hari');
      if (v === '') $('kp-tgl').value = '';
      else if (v === 'akhir') { var d = new Date(Date.now() + 7 * 3600000); $('kp-tgl').value = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); }
      else $('kp-tgl').value = hariIni(Number(v));
    }); });
    sim();
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); var b = f.querySelector('[type=submit]');
      var target = $('kp-semua').checked ? '' : Array.prototype.map.call(f.querySelectorAll('[data-target-produk]:checked'), function (x) { return x.getAttribute('data-target-produk'); }).join(',');
      if (!$('kp-semua').checked && !target) { toast('Pilih minimal satu produk target, atau centang "Semua produk".', 'error'); return; }
      var data = { kode: $('kp-kode').value, tipe_diskon: tipe, nilai: Number($('kp-nilai').value), kuota: $('kp-tanpa').checked ? 0 : Number($('kp-kuota').value), berlaku_hingga: $('kp-tgl').value, produk_target: target, status: $('kp-aktif').checked ? 'aktif' : 'nonaktif' };
      busy(b, true, 'Menyimpan…');
      try { await api('simpanKupon', { id: id || '', data: data }, { tulis: true }); tutupModal(); toast('Kupon tersimpan.', 'sukses'); sessionStorage.removeItem('adm_kupon'); RUTE.kupon('kupon'); }
      catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  function topUp(id) {
    var k = KP.kupon.filter(function (x) { return x.id === id; })[0]; if (!k) return;
    bukaModal('<h2 id="modal-judul">Tambah Kuota — ' + esc(k.kode) + '</h2><p>Terpakai <b>' + esc(k.terpakai) + '</b> dari <b>' + esc(k.kuota) + '</b>.</p><form id="form-topup" class="form-grid"><div class="field"><label for="tp-n">Tambah kuota</label><input id="tp-n" type="number" min="1" inputmode="numeric" value="50"><div class="preset"><button type="button" data-tp="10">+10</button><button type="button" data-tp="50">+50</button><button type="button" data-tp="100">+100</button><button type="button" data-tp="500">+500</button></div></div><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-utama">Tambah Kuota</button></div></form>');
    $('form-topup').querySelectorAll('[data-tp]').forEach(function (b) { b.addEventListener('click', function () { $('tp-n').value = b.getAttribute('data-tp'); }); });
    $('form-topup').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]'); busy(b, true);
      try { var r = await api('topUpKuota', { id: id, tambah: Number($('tp-n').value) }, { tulis: true }); k.kuota = r.kuota; tutupModal(); renderKupon(); toast('Kuota sekarang ' + r.kuota + '.', 'sukses'); sessionStorage.removeItem('adm_kupon'); }
      catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  async function hapusKupon(id) {
    var k = KP.kupon.filter(function (x) { return x.id === id; })[0]; if (!k) return;
    if (!(await konfirmasi('Hapus kupon ' + k.kode + '?', 'Kupon tidak bisa dipakai lagi. Riwayat leads yang memakai kupon ini tetap tersimpan.', 'Hapus', 'btn-bahaya'))) return;
    try { await api('hapusKupon', { id: id }, { tulis: true }); KP.kupon = KP.kupon.filter(function (x) { return x.id !== id; }); renderKupon(); toast('Kupon dihapus.', 'sukses'); sessionStorage.removeItem('adm_kupon'); }
    catch (e) { toast(e.message, 'error'); }
  }
  function linkRef(kode) { var base = (A.boot.brand.site_url || location.origin).replace(/\/+$/, ''); return base + '/?ref=' + encodeURIComponent(kode); }
  function renderMitra() {
    var box = $('kp-isi'); if (!box) return;
    if (!KP.mitra.length) { box.innerHTML = '<div class="panel kosong-adm"><span class="ms">handshake</span><b>Belum ada mitra afiliasi.</b><p>Tambahkan mitra lalu bagikan tautan referral uniknya.</p></div>'; return; }
    box.innerHTML = '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Mitra</th><th>Kontak</th><th>Komisi</th><th>Leads / Lunas</th><th>Omzet</th><th>Komisi Rp</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + KP.mitra.map(function (m) {
      var s = m.ringkasan || {};
      return '<tr><td data-label="Mitra"><b>' + esc(m.nama_mitra) + '</b><span class="kecil">' + esc(m.kode_ref) + '</span></td><td data-label="Kontak">' + (m.no_wa ? '+' + esc(m.no_wa) : '—') + '<span class="kecil">' + esc(m.email || '') + '</span></td>' +
        '<td data-label="Komisi">' + esc(m.komisi_persen) + '%</td><td data-label="Leads/Lunas">' + (s.leads || 0) + ' / ' + (s.lunas || 0) + '</td><td data-label="Omzet">' + rp(s.omzet) + '</td><td data-label="Komisi Rp"><b>' + rp(s.komisi) + '</b></td>' +
        '<td data-label="Status"><span class="st ' + (m.status === 'aktif' ? 'st-hijau' : 'st-abu') + '">' + esc(m.status) + '</span></td>' +
        '<td data-label="Aksi"><div class="aksi-sel"><button type="button" class="btn-ik" data-salin="' + esc(linkRef(m.kode_ref)) + '"><span class="ms">link</span> Salin Link</button><button type="button" class="btn-ik" data-aksi="edit-mitra" data-id="' + esc(m.id) + '"><span class="ms">edit</span></button><button type="button" class="btn-ik merah" data-aksi="hapus-mitra" data-id="' + esc(m.id) + '"><span class="ms">delete</span></button></div></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function formMitra(id) {
    var m = id ? KP.mitra.filter(function (x) { return x.id === id; })[0] : { komisi_persen: 10, status: 'aktif' };
    bukaModal('<h2 id="modal-judul">' + (id ? 'Edit' : 'Tambah') + ' Mitra Afiliasi</h2><form id="form-mitra" class="form-modal" novalidate><div class="form-grid dua-kolom">' +
      '<div class="field"><label for="mt-nama">Nama mitra <span class="wajib">*</span></label><input id="mt-nama" maxlength="80" value="' + esc(m.nama_mitra || '') + '"></div>' +
      '<div class="field"><label for="mt-kode">Kode referral <span class="wajib">*</span></label><div class="baris-kupon"><input id="mt-kode" maxlength="30" value="' + esc(m.kode_ref || '') + '" style="text-transform:uppercase"><button type="button" class="btn btn-krem btn-kecil" data-aksi="acak-ref"><span class="ms">shuffle</span></button></div><span class="bantuan" id="mt-link"></span></div>' +
      '<div class="field"><label for="mt-wa">No. WhatsApp</label><input id="mt-wa" inputmode="tel" value="' + esc(m.no_wa || '') + '"></div>' +
      '<div class="field"><label for="mt-email">Email</label><input id="mt-email" type="email" value="' + esc(m.email || '') + '"></div>' +
      '<div class="field"><label for="mt-kom">Komisi (%)</label><input id="mt-kom" type="number" min="0" max="100" value="' + esc(m.komisi_persen) + '"></div>' +
      '<div class="field"><label for="mt-st">Status</label><select id="mt-st"><option value="aktif"' + (m.status === 'aktif' ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + (m.status !== 'aktif' ? ' selected' : '') + '>Nonaktif</option></select></div>' +
      '</div><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-utama"><span class="ms">save</span> Simpan Mitra</button></div></form>', { lebar: true });
    var upd = function () { var k = $('mt-kode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('mt-link').textContent = k ? 'Tautan: ' + linkRef(k) : ''; };
    $('mt-kode').addEventListener('input', upd); upd();
    $('form-mitra').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]');
      var data = { nama_mitra: $('mt-nama').value, kode_ref: $('mt-kode').value, no_wa: $('mt-wa').value, email: $('mt-email').value, komisi_persen: Number($('mt-kom').value), status: $('mt-st').value };
      busy(b, true, 'Menyimpan…');
      try { await api('simpanMitra', { id: id || '', data: data }, { tulis: true }); tutupModal(); toast('Mitra tersimpan.', 'sukses'); sessionStorage.removeItem('adm_mitra'); RUTE.kupon('mitra'); }
      catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  async function hapusMitra(id) {
    var m = KP.mitra.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    if (!(await konfirmasi('Hapus mitra ' + m.nama_mitra + '?', 'Tautan ?ref=' + esc(m.kode_ref) + ' tidak lagi tercatat sebagai afiliasi. Data leads lama tetap ada.', 'Hapus', 'btn-bahaya'))) return;
    try { await api('hapusMitra', { id: id }, { tulis: true }); KP.mitra = KP.mitra.filter(function (x) { return x.id !== id; }); renderMitra(); toast('Mitra dihapus.', 'sukses'); sessionStorage.removeItem('adm_mitra'); }
    catch (e) { toast(e.message, 'error'); }
  }

  // ======================================================================
  //  SUPERADMIN — BRAND & SISTEM (8 bagian)
  // ======================================================================
  var SETNAV = [
    ['brand', 'palette', '1. Brand & Logo'], ['kontak', 'qr_code_2', '2. Kontak & Rekening QRIS'], ['legal', 'gavel', '3. Legalitas & Lisensi'],
    ['pixel', 'query_stats', '4. Pixel & Tracking'], ['fitur', 'toggle_on', '5. Toggle Fitur & Notifikasi'], ['template', 'sms', '6. Template WA & Email'],
    ['kunci', 'key', '7. Kunci API & Integrasi'], ['bahaya', 'warning', '8. Zona Bahaya & Reset']
  ];
  var PS = { nilai: null };
  RUTE.pengaturan = function (sub) {
    var tab = SETNAV.some(function (x) { return x[0] === sub; }) ? sub : 'brand';
    var info = SETNAV.filter(function (x) { return x[0] === tab; })[0];
    VIEW().innerHTML = kepala('Superadmin › Pengaturan › ' + info[2].replace(/^\d\. /, ''), info[2].replace(/^\d\. /, ''), '<span class="st st-hijau"><span class="ms">lock</span>Kunci rahasia tersimpan di Google Apps Script Script Properties</span>', '') +
      '<div class="set-layout"><nav class="set-nav" aria-label="Kategori pengaturan">' + SETNAV.map(function (x) { return '<a href="#pengaturan/' + x[0] + '" class="' + (x[0] === tab ? 'aktif ' : '') + (x[0] === 'bahaya' ? 'bahaya' : '') + '"' + (x[0] === tab ? ' aria-current="page"' : '') + '><span class="ms">' + x[1] + '</span>' + x[2] + '</a>'; }).join('') + '</nav>' +
      '<div id="set-isi">' + skeleton(5) + '</div></div>';
    if (tab === 'kunci') return tabKunci();
    if (tab === 'bahaya') return tabBahaya();
    var lanjut = function () { if ($('set-isi')) tabUmum(tab); };
    if (PS.nilai) lanjut();
    api('getPengaturan', {}).then(function (d) { PS.nilai = d.nilai; lanjut(); }).catch(function (e) { if (!PS.nilai && $('set-isi')) $('set-isi').innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Gagal memuat pengaturan.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang">Coba Lagi</button></div>'; });
  };
  var SETF = {
    brand: [['brand_nama', 'Nama brand', 'text'], ['brand_tagline', 'Tagline (tampil di hero)', 'text'], ['brand_deskripsi', 'Deskripsi singkat (footer & SEO)', 'textarea'], ['logo_url', 'Logo (persegi, latar transparan disarankan)', 'image'],
      ['site_url', 'Domain situs (untuk tautan afiliasi)', 'url', 'https://etalase-anda.pages.dev'], ['teks_pengantar', 'Judul bagian pengantar', 'textarea'], ['teks_cta_akhir', 'Teks banner CTA akhir', 'textarea'], ['hero_interval_detik', 'Jeda slide hero (detik)', 'number'],
      ['porto_judul', 'Judul bagian Portofolio', 'text'], ['porto_sub', 'Keterangan bagian Portofolio', 'textarea']],
    kontak: [['wa_admin', 'No. WhatsApp admin (tombol WA & notifikasi admin)', 'tel', '08xxxxxxxxxx'], ['email_admin', 'Email admin (notifikasi)', 'email'], ['bank_nama', 'Nama bank', 'text', 'BCA'], ['bank_norek', 'Nomor rekening', 'text'], ['bank_atas_nama', 'Atas nama', 'text'],
      ['qris_url', 'Gambar QRIS', 'image'], ['sosmed_instagram', 'Instagram (URL)', 'url'], ['sosmed_tiktok', 'TikTok (URL)', 'url'], ['sosmed_youtube', 'YouTube (URL)', 'url'], ['sosmed_facebook', 'Facebook (URL)', 'url']],
    legal: [['legal_privasi', 'Kebijakan Privasi', 'textarea-besar'], ['legal_syarat', 'Syarat & Ketentuan', 'textarea-besar'], ['legal_garansi', 'Kebijakan Garansi', 'textarea-besar']],
    pixel: [['meta_pixel_id', 'Meta (Facebook) Pixel ID', 'text', '123456789012345'], ['tiktok_pixel_id', 'TikTok Pixel ID', 'text', 'C1ABCDEF…'], ['ga4_id', 'Google Analytics 4 (Measurement ID)', 'text', 'G-XXXXXXX'],
      ['google_client_id', 'Google OAuth Client ID (opsional, untuk tombol "Masuk dengan Google")', 'text', 'xxxx.apps.googleusercontent.com']],
    fitur: [['fitur_chat_ai', 'Asisten AI 24 jam', 'saklar', 'Widget chat di landing page'], ['fitur_social_proof', 'Pop-up social proof', 'saklar', 'Nama pembeli disamarkan otomatis'], ['fitur_kode_unik', 'Kode unik 3 digit', 'saklar', 'Memudahkan pencocokan transfer'],
      ['fitur_upload_bukti', 'Unggah bukti transfer', 'saklar', 'Pembeli unggah bukti di checkout'], ['fitur_bukti_ai', 'Verifikasi bukti dengan AI', 'saklar', 'Rekomendasi HIJAU/KUNING/MERAH'], ['fitur_pasang_app', 'Tombol Pasang Aplikasi (PWA)', 'saklar', 'Tampil di menu & footer'], ['fitur_portofolio', 'Bagian Portofolio aplikasi', 'saklar', 'Daftar aplikasi & landing page Anda di etalase'],
      ['fitur_followup', 'Auto follow-up H+1 & H+3', 'saklar', 'Pengingat ke leads yang belum bayar'], ['notif_email_pembeli', 'Email ke pembeli', 'saklar', 'Konfirmasi & akses produk'], ['notif_wa_pembeli', 'WhatsApp ke pembeli', 'saklar', 'Butuh token WA Gateway'],
      ['notif_email_admin', 'Email ke admin', 'saklar', 'Setiap leads/bukti baru'], ['notif_wa_admin', 'WhatsApp ke admin', 'saklar', 'Setiap leads/bukti baru']],
    template: [['tpl_wa_konfirmasi', 'WA — konfirmasi pesanan', 'textarea'], ['tpl_email_konfirmasi', 'Email — konfirmasi pesanan', 'textarea'], ['tpl_wa_akses', 'WA — kirim akses produk', 'textarea'], ['tpl_email_akses', 'Email — kirim akses produk', 'textarea'],
      ['tpl_wa_followup1', 'WA — follow-up H+1', 'textarea'], ['tpl_wa_followup3', 'WA — follow-up H+3', 'textarea'], ['tpl_email_followup', 'Email — follow-up', 'textarea'], ['tpl_wa_admin', 'WA/Email — notifikasi admin', 'textarea']]
  };
  function tabUmum(tab) {
    var n = PS.nilai || {}, F = SETF[tab];
    var h = F.map(function (f) {
      var k = f[0], v = n[k] === undefined ? '' : n[k], id = 's-' + k;
      if (f[2] === 'saklar') return '<div class="baris-saklar"><div><b>' + esc(f[1]) + '</b><small>' + esc(f[3] || '') + '</small></div><label class="saklar"><input type="checkbox" data-set="' + k + '" id="' + id + '"' + (String(v) !== 'false' ? ' checked' : '') + ' aria-label="' + esc(f[1]) + '"><span></span></label></div>';
      var lbl = '<label for="' + id + '">' + esc(f[1]) + '</label>';
      if (f[2] === 'image') { var g = U.safeUrl(v); return '<div class="field">' + lbl + '<div class="unggah-gambar"><input type="url" id="' + id + '" data-set="' + k + '" value="' + esc(v) + '" placeholder="https://… atau unggah"><label class="btn btn-krem btn-kecil" style="cursor:pointer"><span class="ms">upload</span> Unggah<input type="file" accept="image/jpeg,image/png,image/webp" data-unggah="' + id + '" hidden></label></div><img class="pratinjau" id="pv-' + id + '" alt="Pratinjau"' + (g ? ' src="' + esc(g) + '"' : ' hidden') + '></div>'; }
      if (f[2].indexOf('textarea') === 0) return '<div class="field">' + lbl + '<textarea id="' + id + '" data-set="' + k + '"' + (f[2] === 'textarea-besar' ? ' style="min-height:220px"' : '') + '>' + esc(v) + '</textarea></div>';
      return '<div class="field">' + lbl + '<input id="' + id + '" data-set="' + k + '" type="' + (f[2] === 'tel' ? 'tel' : f[2]) + '" value="' + esc(v) + '"' + (f[3] ? ' placeholder="' + esc(f[3]) + '"' : '') + '></div>';
    }).join('');
    var ekstra = tab === 'template' ? '<div class="kotak-info" style="margin-bottom:12px"><span class="ms">data_object</span><div>Variabel yang bisa dipakai: <div class="vars">' + ['{nama}', '{produk}', '{nominal}', '{link_akses}', '{id_pesanan}', '{rekening}', '{brand}', '{no_wa}', '{jenis}'].map(function (x) { return '<code>' + x + '</code>'; }).join('') + '</div></div></div>' :
      tab === 'pixel' ? '<div class="kotak-info" style="margin-bottom:12px"><span class="ms">info</span><span>Pixel & GA4 otomatis dipasang di landing page bila ID diisi, dan mencatat ViewContent, InitiateCheckout, Lead, dan Purchase (saat bukti diunggah).</span></div>' :
      tab === 'legal' ? '<div class="kotak-info" style="margin-bottom:12px"><span class="ms">gavel</span><span>Halaman legalitas wajib untuk lolos review iklan Meta/Google. Tampil sebagai modal di footer.</span></div>' : '';
    $('set-isi').innerHTML = '<form id="form-set" class="panel" novalidate>' + ekstra + '<div class="' + (tab === 'fitur' ? 'grid-saklar' : 'form-grid') + '">' + h + '</div><div class="bilah-simpan"><button type="submit" class="btn btn-utama"><span class="ms">save</span> Simpan Perubahan</button></div></form>';
    pasangMedan($('form-set'), 'brand');
    $('form-set').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]'), nilai = {};
      this.querySelectorAll('[data-set]').forEach(function (el) { nilai[el.getAttribute('data-set')] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
      busy(b, true, 'Menyimpan…');
      try { await api('simpanPengaturan', { nilai: nilai }, { tulis: true }); Object.assign(PS.nilai, nilai); toast('Pengaturan tersimpan & langsung aktif.', 'sukses'); }
      catch (x) { toast(x.message, 'error'); }
      busy(b, false);
    });
  }
  async function tabKunci() {
    var box = $('set-isi');
    try {
      var r = await Promise.all([api('statusRahasia', {}), PS.nilai ? Promise.resolve({ nilai: PS.nilai }) : api('getPengaturan', {})]);
      var s = r[0]; PS.nilai = r[1].nilai; if (!$('set-isi')) return;
      var kartu = function (key, judul, desk, link) {
        var st = s[key] || {};
        return '<div class="panel" style="margin-bottom:16px"><div class="kepala" style="margin-bottom:10px"><div><h2 style="margin:0">' + judul + '</h2><p>' + desk + '</p></div><span class="st ' + (st.terisi ? 'st-hijau' : 'st-kuning') + '">' + (st.terisi ? 'Terpasang ' + esc(st.mask) : 'Belum diisi') + '</span></div>' +
          '<form class="form-grid" data-rahasia="' + key + '"><div class="field"><label for="r-' + key + '">' + (st.terisi ? 'Ganti kunci' : 'Masukkan kunci') + '</label><div class="input-ikon"><input id="r-' + key + '" type="password" autocomplete="off" spellcheck="false" placeholder="Tempel di sini — tidak akan ditampilkan lagi"><button type="button" class="ikon-btn" data-lihat="r-' + key + '" aria-label="Tampilkan"><span class="ms">visibility</span></button></div>' + (link ? '<span class="bantuan">' + link + '</span>' : '') + '</div>' +
          '<div class="aksi-baris" style="margin-top:0"><button type="submit" class="btn btn-utama btn-kecil"><span class="ms">save</span> Simpan Kunci</button><button type="button" class="btn btn-krem btn-kecil" data-uji="' + (key === 'GEMINI_API_KEY' ? 'gemini' : 'wa') + '"><span class="ms">bolt</span> Uji Koneksi</button>' + (st.terisi ? '<button type="button" class="btn btn-garis btn-kecil" data-hapus-rahasia="' + key + '">Hapus</button>' : '') + '</div></form></div>';
      };
      var n = PS.nilai;
      box.innerHTML = '<div class="status-ok' + (s.GEMINI_API_KEY.terisi && s.WA_TOKEN.terisi ? '' : ' kuning') + '"><span class="ms">' + (s.GEMINI_API_KEY.terisi && s.WA_TOKEN.terisi ? 'wifi' : 'info') + '</span><div><b>' + (s.GEMINI_API_KEY.terisi && s.WA_TOKEN.terisi ? 'Semua layanan AI & WhatsApp terpasang' : 'Sebagian layanan belum dipasang') + '</b><p class="bantuan" style="margin:0">Kunci disimpan di Script Properties (server), tidak pernah muncul di HTML publik atau repo GitHub. Tanpa kunci Gemini, bukti otomatis berlabel CEK_MANUAL.</p></div></div>' +
        kartu('GEMINI_API_KEY', 'Gemini AI (Vision & Teks)', 'Membaca bukti transfer, Asisten AI 24 jam, dan AI Copywriter.', 'Dapatkan di Google AI Studio → Get API key.') +
        '<form class="panel" id="form-ai" style="margin-bottom:16px"><h2>Model & Ambang Verifikasi</h2><div class="form-grid dua-kolom"><div class="field"><label for="s-gemini_model">Model Gemini</label><input id="s-gemini_model" list="dl-model" value="' + esc(n.gemini_model || 'gemini-3.8-flash') + '"><datalist id="dl-model"><option value="gemini-3.8-flash"><option value="gemini-3.5-flash-lite"><option value="gemini-3.7-flash"><option value="gemini-3.6-flash"></datalist><span class="bantuan">Disarankan <b>gemini-3.8-flash</b> (akurat) atau <b>gemini-3.5-flash-lite</b> (paling hemat). Bila model tidak tersedia, sistem otomatis memakai cadangan.</span></div>' +
        '<div class="field"><label for="s-ai_ambang">Ambang keyakinan: <b id="ambang-v">' + esc(n.ai_ambang || 90) + '%</b></label><input id="s-ai_ambang" type="range" min="50" max="100" step="5" value="' + esc(n.ai_ambang || 90) + '"><span class="bantuan">Di bawah ambang → otomatis KUNING (cek manual).</span></div></div><div class="bilah-simpan"><button type="submit" class="btn btn-utama btn-kecil">Simpan</button></div></form>' +
        kartu('WA_TOKEN', 'WhatsApp Gateway (Fonnte)', 'Kirim konfirmasi, akses produk, notifikasi admin, dan follow-up otomatis.', 'Token perangkat dari dashboard fonnte.com. Uji koneksi mengirim pesan ke WA admin.') +
        '<div class="panel panel-krem"><h2>Trigger Terjadwal</h2><p class="bantuan">Follow-up harian, antrean ulang notifikasi, dan pemanasan cache dipasang otomatis. Kelola di <a href="#pengaturan/bahaya">Zona Bahaya & Reset</a>.</p></div>';
      $('s-ai_ambang').addEventListener('input', function () { $('ambang-v').textContent = this.value + '%'; });
      $('form-ai').addEventListener('submit', async function (e) {
        e.preventDefault(); var b = this.querySelector('[type=submit]'); busy(b, true);
        try { var v = { gemini_model: $('s-gemini_model').value.trim(), ai_ambang: $('s-ai_ambang').value }; await api('simpanPengaturan', { nilai: v }, { tulis: true }); Object.assign(PS.nilai, v); toast('Tersimpan.', 'sukses'); } catch (x) { toast(x.message, 'error'); }
        busy(b, false);
      });
      box.querySelectorAll('[data-rahasia]').forEach(function (f) {
        f.addEventListener('submit', async function (e) {
          e.preventDefault(); var key = f.getAttribute('data-rahasia'), inp = $('r-' + key), b = f.querySelector('[type=submit]');
          if (!inp.value.trim()) { toast('Tempel kunci terlebih dahulu.', 'error'); inp.focus(); return; }
          busy(b, true);
          try { await api('simpanRahasia', { kunci: key, nilai_rahasia: inp.value.trim() }, { tulis: true }); inp.value = ''; toast('Kunci tersimpan aman di Script Properties.', 'sukses'); tabKunci(); }
          catch (x) { busy(b, false); toast(x.message, 'error'); }
        });
      });
    } catch (e) { if ($('set-isi')) $('set-isi').innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Gagal memuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang">Coba Lagi</button></div>'; }
  }
  async function tabBahaya() {
    var box = $('set-isi');
    try {
      var s = await api('statusSistem', {}); if (!$('set-isi')) return;
      var aktif = s.trigger.filter(function (t) { return t.aktif; }).length;
      box.innerHTML = '<div class="kepala" style="margin-bottom:12px"><span class="st st-merah"><span class="ms">priority_high</span>Tindakan kritis & permanen</span><a class="btn btn-krem btn-kecil" href="' + esc(U.safeUrl(s.spreadsheet_url)) + '" target="_blank" rel="noopener"><span class="ms">cloud_download</span> Buka Database (File › Download untuk backup)</a></div>' +
        '<div class="panel zona-bahaya"><div class="kepala" style="margin-bottom:8px"><div><span class="eyebrow" style="color:var(--merah)">Fungsi: hapusDataDummy()</span><h2 style="margin:0">Pembersihan Data Dummy (Pra-Peluncuran)</h2></div><span class="st ' + (s.dummy ? 'st-merah' : 'st-hijau') + '">' + s.dummy + ' record dummy</span></div>' +
        '<p>Menghapus seluruh data contoh (hero, produk, hasil kelas, testimoni, kelas & kurikulum, FAQ, artikel, kupon, mitra, leads, kunjungan berawalan <code>dm_</code>). <b>Akun Superadmin, pengaturan, kunci API, dan struktur 15 sheet tetap aman.</b></p>' +
        (s.dummy ? '<div class="konfirmasi-ketik"><label for="ketik-dummy">Ketik tepat <code>HAPUS-DATA-DUMMY</code> untuk membuka kunci:</label><div class="baris-kupon" style="margin-top:8px"><input id="ketik-dummy" class="input" autocomplete="off" placeholder="HAPUS-DATA-DUMMY"><button type="button" class="btn btn-bahaya" id="btn-hapus-dummy" data-aksi="hapus-dummy" disabled><span class="ms">delete_forever</span> Hapus Data Dummy</button></div></div>' :
          '<div class="aksi-baris"><button type="button" class="btn btn-krem" data-aksi="isi-dummy"><span class="ms">dataset</span> Isi Ulang Data Dummy (untuk uji coba)</button></div>') + '</div>' +
        '<div class="panel"><div class="kepala" style="margin-bottom:8px"><div><span class="eyebrow">Infrastruktur Google Apps Script</span><h2 style="margin:0">Sinkronisasi Database & Trigger Terjadwal</h2></div><span class="st st-hijau">Server ' + esc(s.versi) + '</span></div>' +
        '<div class="grid-kpi">' + kpi('schedule', 'Trigger aktif', aktif + ' / ' + s.trigger.length, aktif === s.trigger.length ? 'hijau' : 'krem') + kpi('table_chart', 'Sheet', s.sheet_ok + ' / ' + s.sheet_total + ' OK', 'hijau') + kpi('mail', 'Sisa kuota email', s.kuota_email < 0 ? '—' : s.kuota_email, 'krem') + kpi('sync_problem', 'Antrean gagal', s.antrean_gagal, s.antrean_gagal ? 'krem' : 'hijau') + '</div>' +
        '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Fungsi</th><th>Jadwal</th><th>Keterangan</th><th>Status</th></tr></thead><tbody>' + s.trigger.map(function (t) { return '<tr><td data-label="Fungsi"><code>' + esc(t.fn) + '()</code></td><td data-label="Jadwal">' + esc(t.jadwal) + '</td><td data-label="Keterangan">' + esc(t.deskripsi) + '</td><td data-label="Status"><span class="st ' + (t.aktif ? 'st-hijau' : 'st-merah') + '">' + (t.aktif ? 'Aktif' : 'Belum aktif') + '</span></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="aksi-baris"><button type="button" class="btn btn-utama" data-aksi="sinkron-trigger"><span class="ms">sync</span> Sinkronkan Semua Trigger</button><button type="button" class="btn btn-krem" data-aksi="purge-cache"><span class="ms">cached</span> Bersihkan Cache Server</button></div></div>' +
        '<div class="panel"><div class="kepala" style="margin-bottom:8px"><div><h2 style="margin:0">Reset Antrean Notifikasi Gagal</h2><p>Notifikasi gagal dicoba ulang otomatis tiap 15 menit (maks 5x). Kosongkan bila tidak ingin pesan lama terkirim.</p></div><span class="st ' + (s.antrean_gagal ? 'st-kuning' : 'st-hijau') + '">' + s.antrean_gagal + ' antrean gagal</span></div>' +
        '<button type="button" class="btn btn-krem" data-aksi="kosongkan-antrean"' + (s.antrean_gagal ? '' : ' disabled') + '><span class="ms">clear_all</span> Kosongkan Antrean Gagal</button></div>' +
        '<div class="panel panel-krem"><span class="st st-abu"><span class="ms">lock</span>Terkunci</span><h2 style="margin:8px 0 4px">Reset Total Pabrik</h2><p class="bantuan" style="margin:0">Dinonaktifkan untuk mencegah kehilangan data pembeli. Bila benar-benar diperlukan, hapus spreadsheet & Script Properties secara manual lalu jalankan <code>setupAwal()</code> dari editor Apps Script.</p></div>';
      var ik = $('ketik-dummy'); if (ik) ik.addEventListener('input', function () { $('btn-hapus-dummy').disabled = ik.value.trim() !== 'HAPUS-DATA-DUMMY'; });
    } catch (e) { if ($('set-isi')) $('set-isi').innerHTML = '<div class="kartu-galat"><span class="ms">cloud_off</span><div><b>Gagal memuat status sistem.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="muat-ulang">Coba Lagi</button></div>'; }
  }
  async function aksiSistem(action, data, b, pesan, setelah) {
    busy(b, true);
    try { var r = await api(action, data || {}, { tulis: true, timeout: 120000 }); toast(typeof pesan === 'function' ? pesan(r) : pesan, 'sukses'); sessionStorage.clear(); if (setelah) setelah(r); }
    catch (e) { toast(e.message, 'error'); }
    busy(b, false);
  }

  // ======================================================================
  //  SUPERADMIN — PENGGUNA & LOG
  // ======================================================================
  var PG = { tab: 'pengguna', items: [], logQ: '', logAksi: '', logPage: 1 };
  RUTE.pengguna = function (sub) {
    PG.tab = sub === 'log' ? 'log' : 'pengguna';
    VIEW().innerHTML = kepala('Superadmin › Pengguna & Log', 'Manajemen Pengguna & Log Aktivitas', 'Tambah/nonaktifkan akun Admin. Setiap aksi tulis, login, dan penolakan akses tercatat otomatis.',
      PG.tab === 'pengguna' ? '<button type="button" class="btn btn-utama btn-kecil" data-aksi="tambah-pengguna"><span class="ms">person_add</span> Tambah Pengguna</button>' : '') +
      '<div class="chips" role="tablist"><a class="chip" role="tab" href="#pengguna" style="text-decoration:none;color:inherit" aria-selected="' + (PG.tab === 'pengguna') + '"><span class="ms">group</span>Pengguna</a><a class="chip" role="tab" href="#pengguna/log" style="text-decoration:none;color:inherit" aria-selected="' + (PG.tab === 'log') + '"><span class="ms">history</span>Log Aktivitas</a></div><div id="pg-isi">' + skeleton(5) + '</div>';
    if (PG.tab === 'pengguna') muat('pengguna', 'listPengguna', {}, function (d) { PG.items = d.items; renderPengguna(); });
    else renderLogKerangka();
  };
  function renderPengguna() {
    var box = $('pg-isi'); if (!box) return;
    box.innerHTML = '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Pengguna</th><th>Role</th><th>Status</th><th>Login terakhir</th><th>Aksi</th></tr></thead><tbody>' + PG.items.map(function (u) {
      return '<tr><td data-label="Pengguna"><div class="sel-gambar"><span class="avatar">' + esc(String(u.nama || '?').charAt(0).toUpperCase()) + '</span><div style="min-width:0"><b>' + esc(u.nama) + (u.id === A.user.id ? ' <span class="st st-biru">Anda</span>' : '') + '</b><span class="kecil">' + esc(u.email) + '</span></div></div></td>' +
        '<td data-label="Role"><span class="st ' + (u.role === 'superadmin' ? 'st-kuning' : 'st-abu') + '">' + esc(u.role) + '</span></td><td data-label="Status"><span class="st ' + (u.status === 'aktif' ? 'st-hijau' : 'st-merah') + '">' + esc(u.status) + '</span></td>' +
        '<td data-label="Login">' + tgl(u.last_login) + '</td><td data-label="Aksi"><button type="button" class="btn-ik" data-aksi="edit-pengguna" data-id="' + esc(u.id) + '"><span class="ms">edit</span> Edit</button></td></tr>';
    }).join('') + '</tbody></table></div><p class="bantuan" style="margin-top:12px"><span class="ms">info</span> Mengubah sandi, role, atau menonaktifkan akun langsung mengakhiri semua sesi akun tersebut.</p>';
  }
  function formPengguna(id) {
    var u = id ? PG.items.filter(function (x) { return x.id === id; })[0] : { role: 'admin', status: 'aktif' };
    bukaModal('<h2 id="modal-judul">' + (id ? 'Edit' : 'Tambah') + ' Pengguna</h2><form id="form-pg" class="form-modal" novalidate><div class="form-grid dua-kolom">' +
      '<div class="field"><label for="pg-nama">Nama <span class="wajib">*</span></label><input id="pg-nama" value="' + esc(u.nama || '') + '" maxlength="80"></div>' +
      '<div class="field"><label for="pg-email">Email login <span class="wajib">*</span></label><input id="pg-email" type="email" value="' + esc(u.email || '') + '" autocomplete="off"></div>' +
      '<div class="field"><label for="pg-role">Role</label><select id="pg-role"><option value="admin"' + (u.role === 'admin' ? ' selected' : '') + '>Admin — konten, leads, kupon, statistik</option><option value="superadmin"' + (u.role === 'superadmin' ? ' selected' : '') + '>Superadmin — akses penuh</option></select></div>' +
      '<div class="field"><label for="pg-status">Status</label><select id="pg-status"><option value="aktif"' + (u.status === 'aktif' ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + (u.status !== 'aktif' ? ' selected' : '') + '>Nonaktif</option></select></div>' +
      '<div class="field" style="grid-column:1/-1"><label for="pg-pw">' + (id ? 'Kata sandi baru (kosongkan bila tidak diganti)' : 'Kata sandi awal <span class="wajib">*</span>') + '</label><div class="input-ikon"><input id="pg-pw" type="password" minlength="8" autocomplete="new-password"><button type="button" class="ikon-btn" data-lihat="pg-pw" aria-label="Tampilkan"><span class="ms">visibility</span></button></div><span class="bantuan">Minimal 8 karakter. <button type="button" class="link-btn" data-aksi="buat-sandi">Buat sandi acak</button></span></div>' +
      '</div><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-utama"><span class="ms">save</span> Simpan Pengguna</button></div></form>', { lebar: true });
    $('form-pg').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]');
      var data = { nama: $('pg-nama').value, email: $('pg-email').value, role: $('pg-role').value, status: $('pg-status').value, password: $('pg-pw').value };
      busy(b, true, 'Menyimpan…');
      try { await api('simpanPengguna', { id: id || '', data: data }, { tulis: true }); tutupModal(); toast('Pengguna tersimpan.' + (data.password ? ' Sampaikan kata sandi secara pribadi.' : ''), 'sukses'); sessionStorage.removeItem('adm_pengguna'); RUTE.pengguna(''); }
      catch (x) { busy(b, false); toast(x.message, 'error'); }
    });
  }
  function renderLogKerangka() {
    $('pg-isi').innerHTML = '<div class="filter-bar"><input id="lg-q" type="search" placeholder="Cari pengguna, aksi, target…" value="' + esc(PG.logQ) + '" aria-label="Cari log"><select id="lg-aksi" aria-label="Jenis aksi"><option value="">Semua aksi</option>' +
      [['login', 'Login'], ['DITOLAK', 'Akses ditolak'], ['simpan', 'Simpan'], ['hapus', 'Hapus'], ['verifikasiLead', 'Verifikasi'], ['simpanRahasia', 'Kunci API'], ['hapusDataDummyApi', 'Hapus dummy']].map(function (x) { return '<option value="' + x[0] + '"' + (PG.logAksi === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div><div id="log-isi">' + skeleton(6) + '</div>';
    var go = U.debounce(function () { PG.logQ = $('lg-q').value.trim(); PG.logAksi = $('lg-aksi').value; PG.logPage = 1; muatLog(); }, 350);
    $('lg-q').addEventListener('input', go); $('lg-aksi').addEventListener('change', go);
    muatLog();
  }
  function muatLog() {
    var f = { q: PG.logQ, aksi: PG.logAksi, page: PG.logPage, pageSize: 30 };
    muat('log_' + JSON.stringify(f), 'listLog', f, function (d) {
      var box = $('log-isi'); if (!box) return;
      box.innerHTML = !d.items.length ? '<div class="panel kosong-adm"><span class="ms">history</span><b>Belum ada log.</b></div>' :
        '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Target</th><th>Detail</th></tr></thead><tbody>' + d.items.map(function (l) {
          var bahaya = /DITOLAK|GAGAL/.test(l.aksi);
          return '<tr><td data-label="Waktu">' + tgl(l.waktu) + '</td><td data-label="Pengguna"><b>' + esc(l.pengguna) + '</b><span class="kecil">' + esc(l.role) + '</span></td><td data-label="Aksi"><span class="st ' + (bahaya ? 'st-merah' : 'st-abu') + '">' + esc(l.aksi) + '</span></td><td data-label="Target"><span class="kecil">' + esc(l.target) + '</span></td><td data-label="Detail"><span class="kecil">' + esc(l.detail) + '</span></td></tr>';
        }).join('') + '</tbody></table></div>' + paginasi(d.total, d.page, 30, 'log');
    });
  }

  // ======================================================================
  //  UBAH SANDI
  // ======================================================================
  function ubahSandi() {
    bukaModal('<h2 id="modal-judul">Ubah Kata Sandi</h2><form id="form-sandi" class="form-grid" novalidate><div class="field"><label for="us-lama">Kata sandi lama</label><input id="us-lama" type="password" autocomplete="current-password"></div><div class="field"><label for="us-baru">Kata sandi baru (min. 8)</label><input id="us-baru" type="password" autocomplete="new-password"></div><div class="field"><label for="us-ulang">Ulangi kata sandi baru</label><input id="us-ulang" type="password" autocomplete="new-password"></div><span class="pesan-salah" id="us-err"></span><div class="bilah-simpan"><button type="button" class="btn btn-krem" data-aksi="tutup-modal">Batal</button><button type="submit" class="btn btn-utama">Simpan Sandi</button></div></form>');
    $('form-sandi').addEventListener('submit', async function (e) {
      e.preventDefault(); var b = this.querySelector('[type=submit]'), err = $('us-err');
      err.textContent = '';
      if ($('us-baru').value.length < 8) { err.textContent = 'Kata sandi baru minimal 8 karakter.'; return; }
      if ($('us-baru').value !== $('us-ulang').value) { err.textContent = 'Ulangan kata sandi tidak sama.'; return; }
      busy(b, true);
      try { await api('ubahSandi', { password_lama: $('us-lama').value, password_baru: $('us-baru').value }, { tulis: true }); toast('Kata sandi diganti. Silakan masuk lagi.', 'sukses'); keluarLokal(); }
      catch (x) { busy(b, false); err.textContent = x.message; }
    });
  }

  // ======================================================================
  //  DELEGASI EVENT
  // ======================================================================
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-aksi],[data-status],[data-hal],[data-salin],[data-lihat],[data-uji],[data-hapus-rahasia]');
    if (!e.target.closest('.tb-user')) { $('tb-menu').hidden = true; $('btn-user').setAttribute('aria-expanded', 'false'); }
    if (!t) return;
    if (t.hasAttribute('data-salin')) { U.salin(t.getAttribute('data-salin')); return; }
    if (t.hasAttribute('data-lihat')) { var i = $(t.getAttribute('data-lihat')); i.type = i.type === 'password' ? 'text' : 'password'; t.querySelector('.ms').textContent = i.type === 'password' ? 'visibility' : 'visibility_off'; return; }
    if (t.hasAttribute('data-status')) { L.status_bayar = t.getAttribute('data-status'); L.page = 1; muatLeads(); return; }
    if (t.hasAttribute('data-hal')) { var j = t.getAttribute('data-hal'), ke = Number(t.getAttribute('data-ke')); if (j === 'leads') { L.page = ke; muatLeads(); } else { PG.logPage = ke; muatLog(); } window.scrollTo(0, 0); return; }
    if (t.hasAttribute('data-uji')) {
      var tg = t.getAttribute('data-uji'); busy(t, true, 'Menguji…');
      api('ujiKoneksi', { target: tg }, { timeout: 60000 }).then(function (r) { toast(r.pesan + (r.ms ? ' (' + r.ms + ' ms)' : ''), r.ok ? 'sukses' : 'error'); }).catch(function (x) { toast(x.message, 'error'); }).then(function () { busy(t, false); });
      return;
    }
    if (t.hasAttribute('data-hapus-rahasia')) {
      var key = t.getAttribute('data-hapus-rahasia');
      konfirmasi('Hapus kunci ' + key + '?', 'Fitur yang memakai kunci ini akan berhenti (bukti → CEK_MANUAL, WA tidak terkirim).', 'Hapus Kunci', 'btn-bahaya').then(function (ok) {
        if (!ok) return; api('simpanRahasia', { kunci: key, hapus: true }, { tulis: true }).then(function () { toast('Kunci dihapus.', 'sukses'); tabKunci(); }).catch(function (x) { toast(x.message, 'error'); });
      });
      return;
    }
    var a = t.getAttribute('data-aksi'), id = t.getAttribute('data-id');
    switch (a) {
      case 'tutup-modal': tutupModal(); break;
      case 'muat-ulang': sessionStorage.clear(); if (A.boot) rute(); else mulaiApp(); break;
      case 'lihat-sandi': var p = $('lg-pw'); p.type = p.type === 'password' ? 'text' : 'password'; t.querySelector('.ms').textContent = p.type === 'password' ? 'visibility' : 'visibility_off'; break;
      case 'buka-sidebar': $('sidebar').classList.add('buka'); $('sb-latar').classList.add('buka'); break;
      case 'tutup-sidebar': $('sidebar').classList.remove('buka'); $('sb-latar').classList.remove('buka'); break;
      case 'menu-user': var m = $('tb-menu'); m.hidden = !m.hidden; t.setAttribute('aria-expanded', String(!m.hidden)); break;
      case 'logout': logout(); break;
      case 'ubah-sandi': $('tb-menu').hidden = true; ubahSandi(); break;
      case 'ekspor': ekspor(t.getAttribute('data-format'), t); break;
      case 'verifikasi': if (!$('modal').hidden) tutupModal(); verifikasi(id, t); break;
      case 'tolak': if (!$('modal').hidden) tutupModal(); tolak(id); break;
      case 'kirim-ulang': kirimUlang(id, t); break;
      case 'lihat-bukti': lihatBukti(id); break;
      case 'detail-lead': detailLead(id); break;
      case 'tambah-konten': formKonten(''); break;
      case 'edit-konten': formKonten(id); break;
      case 'hapus-konten': hapusKonten(id); break;
      case 'toggle-status': toggleStatus(id); break;
      case 'tambah-kupon': formKupon(''); break;
      case 'edit-kupon': formKupon(id); break;
      case 'hapus-kupon': hapusKupon(id); break;
      case 'topup': topUp(id); break;
      case 'acak-kupon': $('kp-kode').value = acakKode('PROMO'); break;
      case 'acak-ref': $('mt-kode').value = (($('mt-nama').value || 'MITRA').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) || 'MITRA') + acakKode('').slice(0, 3); $('mt-kode').dispatchEvent(new Event('input')); break;
      case 'tambah-mitra': formMitra(''); break;
      case 'edit-mitra': formMitra(id); break;
      case 'hapus-mitra': hapusMitra(id); break;
      case 'tambah-pengguna': formPengguna(''); break;
      case 'edit-pengguna': formPengguna(id); break;
      case 'buat-sandi': var pw = acakKode('') + acakKode('').toLowerCase() + '7'; $('pg-pw').type = 'text'; $('pg-pw').value = pw; break;
      case 'st-terapkan': ST.dari = $('st-dari').value; ST.sampai = $('st-sampai').value; if (!ST.dari || !ST.sampai) { toast('Isi kedua tanggal.', 'error'); break; } muatStat(); break;
      case 'sinkron-trigger': aksiSistem('sinkronTrigger', {}, t, '3 trigger otomatis disinkronkan.', tabBahaya); break;
      case 'purge-cache': aksiSistem('bersihkanCache', {}, t, 'Cache server dibersihkan.'); break;
      case 'kosongkan-antrean': aksiSistem('kosongkanAntrean', {}, t, function (r) { return r.dikosongkan + ' antrean dikosongkan.'; }, tabBahaya); break;
      case 'isi-dummy': aksiSistem('isiDataDummy', {}, t, function (r) { return r.ditambah + ' baris dummy ditambahkan.'; }, tabBahaya); break;
      case 'hapus-dummy':
        konfirmasi('Hapus semua data dummy?', 'Tindakan ini permanen. Akun Superadmin dan struktur sheet tetap aman.', 'Ya, Hapus Permanen', 'btn-bahaya').then(function (ok) {
          if (ok) aksiSistem('hapusDataDummyApi', { konfirmasi: 'HAPUS-DATA-DUMMY' }, t, function (r) { return r.dihapus + ' baris dummy dihapus. Siap go-live!'; }, function () { A.boot.produk = []; segarkanBadge(); tabBahaya(); });
        });
        break;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!$('modal').hidden) tutupModal(); else { $('sidebar').classList.remove('buka'); $('sb-latar').classList.remove('buka'); $('tb-menu').hidden = true; } }
  });
  $('form-login').addEventListener('submit', loginSandi);
  $('tb-cari').addEventListener('submit', function (e) { e.preventDefault(); L.q = $('tb-q').value.trim(); L.page = 1; if (location.hash === '#leads') RUTE.leads(''); else location.hash = '#leads'; });
  window.addEventListener('hashchange', function () { tutupModal(); rute(); });

  // ================= Mulai =================
  try { A.token = localStorage.getItem(KEY_TOK); } catch (e) { A.token = null; }
  if (A.token) { A.user = { role: 'admin' }; mulaiApp(); } else tampilLogin();
})();
