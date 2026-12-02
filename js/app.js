/* Etalase Digital — Logika Landing Page v1.3 (MANDIRI / Cloudflare Pages) — v1.3: gambar utuh + portofolio aplikasi */
(function () {
  'use strict';
  var esc = U.esc, rp = U.rp, toast = U.toast;
  var KEY_KONTEN = 'etl_konten_v1', KEY_REF = 'etl_ref', KEY_CID = 'etl_cid', KEY_ORDER = 'etl_pesanan', KEY_PEMESAN = 'etl_pemesan';
  var S = { k: null, kat: 'Semua', q: '', hero: 0, heroTimer: null, heroJeda: false, produkTerakhir: null, deferPrompt: null, pixel: false, artikelCache: {}, fokusSblm: null, spIdx: 0, spTampil: 0, spTimer: null, chatSibuk: false };
  var $ = function (id) { return document.getElementById(id); };
  var IKON_TIPE = { kelas: 'school', ebook: 'menu_book', template: 'dashboard_customize' };

  // ================= Identitas pengunjung & afiliasi =================
  function cid() {
    var c = localStorage.getItem(KEY_CID);
    if (!c) { c = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(KEY_CID, c); } catch (e) { /* abaikan */ } }
    return c;
  }
  function normKode(k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30); }
  function simpanRef() {
    var r = normKode(new URLSearchParams(location.search).get('ref'));
    if (r) { try { localStorage.setItem(KEY_REF, JSON.stringify({ kode: r, exp: Date.now() + 30 * 86400000 })); } catch (e) { /* abaikan */ } }
  }
  function ambilRef() {
    try { var o = JSON.parse(localStorage.getItem(KEY_REF) || 'null'); if (o && o.exp > Date.now()) return o.kode; localStorage.removeItem(KEY_REF); } catch (e) { /* abaikan */ }
    return '';
  }
  function sumber() {
    var p = new URLSearchParams(location.search);
    if (p.get('ref')) return 'afiliasi';
    var u = String(p.get('utm_source') || '').toLowerCase();
    var ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { ref = ''; }
    var s = u || ref;
    if (!s || ref === location.hostname) return 'langsung';
    var map = [['whatsapp', /wa\.me|whatsapp/], ['instagram', /instagram|ig\b/], ['facebook', /facebook|fb\b|fbclid/], ['tiktok', /tiktok/], ['google', /google/], ['youtube', /youtube|youtu\.be/]];
    for (var i = 0; i < map.length; i++) if (map[i][1].test(s)) return map[i][0];
    return 'lainnya';
  }
  function catatKunjungan() {
    try { if (sessionStorage.getItem('etl_kj')) return; sessionStorage.setItem('etl_kj', '1'); } catch (e) { /* abaikan */ }
    API.call('catatKunjungan', { sumber: sumber(), cid: cid() }).catch(function () { /* tidak mengganggu pengunjung */ });
  }

  // ================= Muat konten (SWR) =================
  async function muat(paksa) {
    var c = API.cacheGet(KEY_KONTEN, 7 * 86400000);
    if (c && !S.k) render(c);
    if (!API.siap()) { tampilGalat('Alamat server belum diatur. Admin: isi GAS_URL di js/config.js.'); return; }
    try {
      var d = await API.call('getKontenPublik', paksa ? { fresh: false } : {}, { retry: 2 });
      API.cacheSet(KEY_KONTEN, d);
      render(d);
      $('galat-muat').hidden = true;
    } catch (e) {
      if (!S.k) tampilGalat(e.message);
    }
  }
  function tampilGalat(m) {
    $('galat-teks').textContent = m;
    $('galat-muat').hidden = false;
    $('grid-produk').innerHTML = '<div class="kosong"><span class="ms">cloud_off</span>Produk belum bisa dimuat. <br><button type="button" class="btn btn-utama btn-kecil" data-aksi="muat-ulang" style="margin-top:12px"><span class="ms">refresh</span> Coba Lagi</button></div>';
  }

  function set(k, def) { var v = S.k && S.k.pengaturan ? S.k.pengaturan[k] : ''; return (v === undefined || v === null || v === '') ? (def || '') : String(v); }
  function on(k, def) { var v = set(k, ''); if (v === '') return def; return v === 'true'; }

  function render(d) {
    var pertama = !S.k;
    S.k = d;
    renderBrand(); renderHero(pertama); renderLeadMagnet(); renderKategori(); renderProduk(); renderKelas(); renderHasil(); renderPortofolio(); renderArtikel(); renderFaq();
    renderJsonLd(); muatPixel(); renderMengambang(); cekPesananTertunda(); amatiFade();
    if (pertama) bukaDariHash();
  }

  // ================= Brand, kontak, footer =================
  function waLink(teks) { var w = set('wa_admin'); return w ? 'https://wa.me/' + w.replace(/\D/g, '') + (teks ? '?text=' + encodeURIComponent(teks) : '') : ''; }
  function renderBrand() {
    var b = set('brand_nama', 'Etalase Digital');
    ['brand-nama', 'footer-brand', 'footer-brand2'].forEach(function (id) { $(id).textContent = b; });
    $('footer-desk').textContent = set('brand_deskripsi', set('brand_tagline'));
    $('pengantar-teks').textContent = set('teks_pengantar', 'Semua yang kamu butuhkan untuk belajar, berkarya, dan menghasilkan.');
    $('cta-teks').textContent = set('teks_cta_akhir', 'Mulai hari ini. Satu langkah kecil, hasilnya terasa besar.');
    var logo = U.safeUrl(set('logo_url'));
    if (logo) { $('logo-ikon').innerHTML = '<img src="' + esc(logo) + '" alt="Logo ' + esc(b) + '" width="40" height="40">'; }
    var k = $('nav-kontak'), wa = waLink('Halo admin ' + b + ', saya ingin bertanya.');
    if (wa) { k.href = wa; k.target = '_blank'; } else if (set('email_admin')) { k.href = 'mailto:' + set('email_admin'); k.removeAttribute('target'); } else { k.href = '#faq'; k.removeAttribute('target'); }
    var fk = [];
    if (set('wa_admin')) fk.push('<a href="' + esc(waLink()) + '" target="_blank" rel="noopener"><span class="ms">chat</span> WhatsApp +' + esc(set('wa_admin')) + '</a>');
    if (set('email_admin')) fk.push('<a href="mailto:' + esc(set('email_admin')) + '"><span class="ms">mail</span> ' + esc(set('email_admin')) + '</a>');
    $('footer-kontak').innerHTML = fk.join('') || '<p>Kontak admin belum diatur.</p>';
    var sm = [['sosmed_instagram', 'Instagram'], ['sosmed_tiktok', 'TikTok'], ['sosmed_youtube', 'YouTube'], ['sosmed_facebook', 'Facebook']]
      .filter(function (x) { return U.safeUrl(set(x[0])); })
      .map(function (x) { return '<a href="' + esc(U.safeUrl(set(x[0]))) + '" target="_blank" rel="noopener">' + x[1] + '</a>'; });
    $('sosmed').innerHTML = sm.join('');
    $('tahun').textContent = new Date().getFullYear();
  }

  // ================= Hero slideshow =================
  // Gambar selalu tampil UTUH (tidak terpotong): gambar utama "contain" + latar buram dari gambar yang sama
  function imgUtuh(url, alt, segera) {
    var a = segera ? 'fetchpriority="high"' : 'loading="lazy"';
    return '<div class="img-utuh"><img class="latar" src="' + esc(url) + '" alt="" aria-hidden="true" ' + a + ' decoding="async"><img class="utama" src="' + esc(url) + '" alt="' + esc(alt) + '" ' + a + ' decoding="async"></div>';
  }
  function heroVisual(h, i) {
    var g = U.safeUrl(h.gambar_url);
    if (g) return '<div class="hero-bingkai">' + imgUtuh(g, h.judul, i === 0) + '</div>';
    var ik = ['auto_stories', 'dashboard_customize', 'task_alt', 'school'][i % 4];
    return '<div class="hero-ilus" role="img" aria-label="Ilustrasi"><span class="ms">' + ik + '</span></div>';
  }
  function renderHero(pertama) {
    var list = (S.k.hero || []);
    if (!list.length) list = [{ judul: set('brand_nama', 'Etalase Digital'), subjudul: set('brand_tagline'), cta_teks: 'Lihat Produk', cta_link: '#produk' }];
    if (S.hero >= list.length) S.hero = 0;
    $('hero-slides').innerHTML = list.map(function (h, i) {
      var link = U.safeUrl(h.cta_link, true) || '#produk', luar = /^https:/.test(link);
      var tag = i === 0 ? 'h1' : 'p';
      return '<div class="hero-slide' + (i === S.hero ? ' aktif' : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' dari ' + list.length + '"' + (i === S.hero ? '' : ' aria-hidden="true"') + '>' +
        '<div class="hero-teks"><span class="hero-pill"><span class="ms">auto_awesome</span>' + esc(set('brand_tagline', 'Produk digital & kelas')) + '</span>' +
        '<' + tag + ' class="h1">' + esc(h.judul) + '</' + tag + '>' +
        (h.subjudul ? '<p class="hero-sub">' + esc(h.subjudul) + '</p>' : '') +
        '<div class="hero-cta"><a class="btn btn-gelap btn-besar" href="' + esc(link) + '"' + (luar ? ' target="_blank" rel="noopener"' : '') + '>' + esc(h.cta_teks || 'Lihat Produk') + ' <span class="ms">arrow_forward</span></a>' +
        ((S.k.kelas) ? '<a class="btn btn-garis btn-besar" href="#kelas">Lihat Kurikulum</a>' : '') + '</div></div>' +
        '<div class="hero-visual">' + heroVisual(h, i) + '</div></div>';
    }).join('');
    var dots = $('hero-dots');
    dots.innerHTML = list.map(function (h, i) { return '<button type="button" role="tab" aria-label="Slide ' + (i + 1) + '" aria-selected="' + (i === S.hero) + '" data-hero="' + i + '"></button>'; }).join('');
    $('hero-kontrol').hidden = list.length < 2;
    mulaiHero();
    if (pertama) {
      var x0 = null, box = $('hero-slides');
      box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) geserHero(dx < 0 ? 1 : -1); x0 = null; }, { passive: true });
      var hero = document.querySelector('.hero');
      hero.addEventListener('mouseenter', function () { S.heroJeda = true; });
      hero.addEventListener('mouseleave', function () { S.heroJeda = false; });
      hero.addEventListener('focusin', function () { S.heroJeda = true; });
      hero.addEventListener('focusout', function () { S.heroJeda = false; });
    }
  }
  function keHero(i) {
    var sl = document.querySelectorAll('.hero-slide'); if (!sl.length) return;
    S.hero = (i + sl.length) % sl.length;
    sl.forEach(function (s, j) { s.classList.toggle('aktif', j === S.hero); if (j === S.hero) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); });
    document.querySelectorAll('#hero-dots button').forEach(function (b, j) { b.setAttribute('aria-selected', String(j === S.hero)); });
  }
  function geserHero(n) { keHero(S.hero + n); mulaiHero(); }
  function mulaiHero() {
    clearInterval(S.heroTimer);
    var n = document.querySelectorAll('.hero-slide').length;
    if (n < 2) return;
    var det = Math.max(3, Number(set('hero_interval_detik', '5')) || 5);
    S.heroTimer = setInterval(function () { if (!S.heroJeda && !document.hidden) keHero(S.hero + 1); }, det * 1000);
  }

  // ================= Produk =================
  function media(p, ikonDef) {
    var g = U.safeUrl(p.gambar_url);
    if (g) return imgUtuh(g, p.nama || p.judul || '', false);
    return '<div class="ph" aria-hidden="true"><span class="ms">' + (ikonDef || 'image') + '</span></div>';
  }
  function produkById(id) { return (S.k && S.k.produk || []).filter(function (p) { return String(p.id) === String(id); })[0]; }
  function promoAktif(p) { var t = U.waktuWIB(p.promo_berakhir); return !isNaN(t) && t > Date.now() ? t : 0; }
  function renderLeadMagnet() {
    var lm = (S.k.produk || []).filter(function (p) { return p.gratis; })[0];
    $('lead-magnet-slot').innerHTML = lm ? '<div class="lead-magnet fade-up"><span class="lm-ikon"><span class="ms">redeem</span></span><div><span class="badge badge-hijau">GRATIS</span><h3>' + esc(lm.nama) + '</h3><p>' + esc(String(lm.deskripsi || '').split('\n')[0]) + '</p></div><button type="button" class="btn btn-hijau" data-beli="' + esc(lm.id) + '"><span class="ms">download</span> Ambil Gratis</button></div>' : '';
  }
  function renderKategori() {
    var kats = ['Semua'];
    (S.k.produk || []).forEach(function (p) { if (p.kategori && kats.indexOf(p.kategori) < 0) kats.push(p.kategori); });
    if (kats.indexOf(S.kat) < 0) S.kat = 'Semua';
    $('tab-kat').innerHTML = kats.length > 2 ? kats.map(function (k) { return '<button type="button" role="tab" aria-selected="' + (k === S.kat) + '" data-kat="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') : '';
  }
  function kartuProduk(p) {
    var hemat = p.harga_coret > p.harga && p.harga > 0 ? Math.round((1 - p.harga / p.harga_coret) * 100) : 0;
    var promo = promoAktif(p);
    var badge = (p.gratis ? '<span class="badge badge-hijau">GRATIS</span>' : '') + (hemat ? '<span class="badge badge-merah">Hemat ' + hemat + '%</span>' : '') + (p.tipe ? '<span class="badge badge-gelap">' + esc(p.tipe) + '</span>' : '');
    return '<article class="kartu-produk fade-up">' +
      '<div class="kp-media">' + media(p, IKON_TIPE[p.tipe]) + '<div class="kp-badge">' + badge + '</div></div>' +
      '<div class="kp-isi"><span class="kp-kat">' + esc(p.kategori || '') + '</span><h3 class="kp-nama">' + esc(p.nama) + '</h3>' +
      '<p class="kp-desk">' + esc(String(p.deskripsi || '').split('\n')[0]) + '</p>' +
      (promo ? '<span class="hitung-mundur" data-akhir="' + promo + '"><span class="ms">timer</span><span class="cd-teks">…</span></span>' : '') +
      '<div class="kp-harga"><b>' + (p.gratis ? 'Gratis' : rp(p.harga)) + '</b>' + (p.harga_coret > p.harga ? '<s>' + rp(p.harga_coret) + '</s>' : '') + '</div>' +
      '<div class="kp-aksi"><button type="button" class="btn btn-krem btn-kecil" data-detail="' + esc(p.id) + '">Detail</button>' +
      '<button type="button" class="btn ' + (p.gratis ? 'btn-hijau' : 'btn-utama') + ' btn-kecil" data-beli="' + esc(p.id) + '">' + (p.gratis ? 'Ambil Gratis' : 'Beli Sekarang') + '</button></div></div></article>';
  }
  function renderProduk() {
    var q = S.q.toLowerCase();
    var list = (S.k.produk || []).filter(function (p) {
      if (S.kat !== 'Semua' && p.kategori !== S.kat) return false;
      return !q || (p.nama + ' ' + p.kategori + ' ' + p.deskripsi).toLowerCase().indexOf(q) >= 0;
    });
    $('grid-produk').innerHTML = list.length ? list.map(kartuProduk).join('') :
      '<div class="kosong"><span class="ms">search_off</span>' + ((S.k.produk || []).length ? 'Tidak ada produk yang cocok. Coba kata kunci lain.' : 'Produk akan segera hadir.') + '</div>';
    tikHitung();
    amatiFade();
  }
  function tikHitung() {
    document.querySelectorAll('.hitung-mundur[data-akhir]').forEach(function (el) {
      var sisa = Number(el.getAttribute('data-akhir')) - Date.now(), t = el.querySelector('.cd-teks');
      if (!t) return;
      if (sisa <= 0) { t.textContent = 'Promo berakhir'; return; }
      var h = Math.floor(sisa / 86400000), j = Math.floor(sisa % 86400000 / 3600000), m = Math.floor(sisa % 3600000 / 60000), d = Math.floor(sisa % 60000 / 1000);
      var dua = function (n) { return (n < 10 ? '0' : '') + n; };
      t.textContent = 'Promo berakhir ' + (h ? h + 'h ' : '') + dua(j) + ':' + dua(m) + ':' + dua(d);
    });
    var tb = $('timer-bayar-teks');
    if (tb) {
      var s = Number(tb.getAttribute('data-batas')) - Date.now();
      if (s <= 0) tb.textContent = 'Batas waktu lewat — tetap bisa bayar, hubungi admin bila perlu.';
      else tb.textContent = 'Selesaikan dalam ' + Math.floor(s / 3600000) + ' jam ' + Math.floor(s % 3600000 / 60000) + ' menit ' + Math.floor(s % 60000 / 1000) + ' dtk';
    }
  }

  function bukaDetail(id) {
    var p = produkById(id); if (!p) return;
    S.produkTerakhir = p; perbaruiWa();
    var promo = promoAktif(p);
    bukaModal('<div class="kp-media" style="border-radius:16px;overflow:hidden;margin:-4px 0 16px;border:1.5px solid var(--garis)">' + media(p, IKON_TIPE[p.tipe]) + '</div>' +
      '<span class="kp-kat">' + esc(p.kategori) + '</span><h2 id="modal-judul">' + esc(p.nama) + '</h2>' +
      (promo ? '<p><span class="hitung-mundur" data-akhir="' + promo + '"><span class="ms">timer</span><span class="cd-teks">…</span></span></p>' : '') +
      '<div class="artikel-isi">' + U.teksKeHtml(p.deskripsi) + '</div>' +
      '<div class="kp-harga" style="margin:8px 0 4px"><b>' + (p.gratis ? 'Gratis' : rp(p.harga)) + '</b>' + (p.harga_coret > p.harga ? '<s>' + rp(p.harga_coret) + '</s>' : '') + '</div>' +
      '<div class="aksi-baris"><button type="button" class="btn ' + (p.gratis ? 'btn-hijau' : 'btn-utama') + ' btn-besar" data-beli="' + esc(p.id) + '">' + (p.gratis ? 'Ambil Gratis' : 'Beli Sekarang') + '</button>' +
      (set('wa_admin') ? '<a class="btn btn-krem btn-besar" target="_blank" rel="noopener" href="' + esc(waLink('Halo admin, saya ingin bertanya tentang ' + p.nama + '.')) + '"><span class="ms">chat</span> Tanya Admin</a>' : '') + '</div>');
    tikHitung();
    track('ViewContent', { content_name: p.nama, content_ids: [p.id], value: p.harga, currency: 'IDR' });
  }

  // ================= Kelas & video =================
  function renderKelas() {
    var k = S.k.kelas;
    $('kelas').hidden = !k;
    if (!k) return;
    $('kelas-nama').textContent = k.nama;
    $('kelas-meta').innerHTML = (k.durasi ? '<span class="badge badge-krem"><span class="ms">schedule</span>' + esc(k.durasi) + '</span>' : '') + (k.level ? '<span class="badge badge-hijau"><span class="ms">signal_cellular_alt</span>' + esc(k.level) + '</span>' : '') + ((S.k.kurikulum || []).length ? '<span class="badge badge-krem"><span class="ms">view_list</span>' + S.k.kurikulum.length + ' modul</span>' : '');
    $('kelas-desk').textContent = k.deskripsi || '';
    $('kurikulum').innerHTML = (S.k.kurikulum || []).map(function (m, i) {
      return '<div class="ak-item"><button type="button" class="ak-tombol" aria-expanded="' + (i === 0) + '" aria-controls="kur-' + i + '"><span class="no">' + esc(m.modul_ke) + '</span><span class="t">' + esc(m.judul) + '</span><span class="ms">expand_more</span></button><div class="ak-isi" id="kur-' + i + '"' + (i === 0 ? '' : ' hidden') + '>' + esc(m.topik) + '</div></div>';
    }).join('');
    var id = U.ytId(k.video_youtube_url), vb = $('video-box');
    if (!id) { vb.innerHTML = '<div class="hero-ilus" style="box-shadow:8px 8px 0 var(--teks)"><span class="ms">play_lesson</span></div>'; return; }
    if (vb.getAttribute('data-yt') === id) return;
    vb.setAttribute('data-yt', id);
    vb.innerHTML = '<div class="video-bingkai" id="video-bingkai"><img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="Video profil kelas" loading="lazy"><button type="button" class="video-putar" data-aksi="putar-video" aria-label="Putar video"><span class="ms">play_arrow</span></button></div>' +
      '<button type="button" class="btn btn-krem btn-suara" id="btn-suara" data-aksi="suara" hidden><span class="ms">volume_up</span> Aktifkan Suara</button>';
    if (k.video_autoplay && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); pasangVideo(true); } }, { threshold: 0.5 });
      io.observe(vb);
    }
  }
  function pasangVideo(otomatis) {
    var id = $('video-box').getAttribute('data-yt'), b = $('video-bingkai'); if (!id || !b || b.querySelector('iframe')) return;
    var mute = otomatis ? 1 : 0;
    b.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=' + mute + '&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '" title="Video profil kelas" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    $('btn-suara').hidden = !mute;
  }
  function aktifkanSuara() {
    var f = document.querySelector('#video-bingkai iframe'); if (!f) return;
    ['unMute', 'playVideo'].forEach(function (fn) { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), 'https://www.youtube-nocookie.com'); });
    $('btn-suara').hidden = true;
  }

  // ================= Hasil, testimoni, artikel, FAQ =================
  function renderHasil() {
    var h = S.k.hasil_kelas || [], t = S.k.testimoni || [];
    $('hasil').hidden = !h.length && !t.length;
    $('grid-hasil').innerHTML = h.map(function (x) {
      return '<article class="kartu-hasil fade-up"><div class="kp-media">' + media(x, 'workspace_premium') + '</div><div class="isi"><h3>' + esc(x.judul) + '</h3><div class="oleh"><span class="ms">person</span> ' + esc(x.nama_member) + (x.tanggal ? ' · ' + U.tglIndo(x.tanggal) : '') + '</div><p>' + esc(x.ringkasan) + '</p></div></article>';
    }).join('');
    $('grid-testi').innerHTML = t.map(function (x) {
      var r = Math.max(1, Math.min(5, Number(x.rating) || 5)), av = U.safeUrl(x.avatar_url);
      return '<figure class="kartu-testi" style="margin:0"><div class="bintang" aria-label="Rating ' + r + ' dari 5">' + '★★★★★'.slice(0, r) + '<span style="opacity:.25">' + '★★★★★'.slice(r) + '</span></div><blockquote>“' + esc(x.isi) + '”</blockquote><figcaption class="testi-orang"><span class="avatar">' + (av ? '<img src="' + esc(av) + '" alt="" loading="lazy">' : esc(String(x.nama || '?').charAt(0).toUpperCase())) + '</span><span><b>' + esc(x.nama) + '</b><small>' + esc(x.peran) + '</small></span></figcaption></figure>';
    }).join('');
    document.querySelector('#hasil .sub-judul').hidden = !t.length;
  }
  // ================= Portofolio aplikasi (v1.3) =================
  var STATUS_PORTO = { 'Live': 'badge-hijau', 'Demo': 'badge-biru', 'Dalam Pengembangan': 'badge-kuning' };
  function renderPortofolio() {
    var all = S.k.portofolio || [], tampil = on('fitur_portofolio', true) && all.length > 0;
    $('portofolio').hidden = !tampil; $('nav-porto').hidden = !tampil; $('foot-porto').hidden = !tampil;
    if (!tampil) return;
    $('porto-judul').textContent = set('porto_judul', 'Aplikasi & Landing Page yang Sudah Kami Bangun');
    $('porto-sub').textContent = set('porto_sub', ''); $('porto-sub').hidden = !set('porto_sub');
    var BATAS = 6, list = S.portoSemua ? all : all.slice(0, BATAS);
    $('grid-porto').innerHTML = list.map(function (p) {
      var link = U.safeUrl(p.link_url), wa = waLink('Halo admin, saya tertarik dengan aplikasi ' + p.nama + '. Boleh minta info/demo?');
      var tombol = link ? '<a class="btn btn-utama btn-kecil" href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(p.tombol_teks || 'Kunjungi') + ' <span class="ms">open_in_new</span></a>'
        : (wa ? '<a class="btn btn-krem btn-kecil" href="' + esc(wa) + '" target="_blank" rel="noopener"><span class="ms">chat</span> ' + esc(p.tombol_teks || 'Tanya / Minta Demo') + '</a>' : '');
      return '<article class="kartu-porto fade-up"><div class="kp-media">' + media(p, 'apps') + '<div class="kp-badge">' + (p.status_proyek ? '<span class="badge ' + (STATUS_PORTO[p.status_proyek] || 'badge-krem') + '">' + esc(p.status_proyek) + '</span>' : '') + '</div></div>' +
        '<div class="isi"><span class="kp-kat">' + esc(p.kategori || '') + '</span><h3>' + esc(p.nama) + '</h3><p>' + esc(p.deskripsi || '') + '</p>' + (tombol ? '<div class="aksi">' + tombol + '</div>' : '') + '</div></article>';
    }).join('');
    var lebih = all.length > BATAS;
    $('porto-lainnya').hidden = !lebih;
    if (lebih) document.querySelector('[data-aksi="porto-semua"]').textContent = S.portoSemua ? 'Tampilkan lebih sedikit' : 'Lihat semua (' + all.length + ' aplikasi)';
    amatiFade();
  }
  function renderArtikel() {
    var a = S.k.artikel || [];
    $('artikel').hidden = !a.length;
    $('grid-artikel').innerHTML = a.map(function (x) {
      return '<a class="kartu-artikel fade-up" href="#artikel/' + encodeURIComponent(x.slug) + '"><div class="kp-media">' + media(x, 'article') + '</div><div class="isi"><span class="kp-kat">' + esc(x.kategori || 'Artikel') + ' · ' + U.tglIndo(x.tgl_terbit) + '</span><h3>' + esc(x.judul) + '</h3><p>' + esc(x.ringkasan) + '</p><span class="baca">Baca selengkapnya →</span></div></a>';
    }).join('');
    document.querySelectorAll('.kartu-artikel').forEach(function (el) { el.style.textDecoration = 'none'; el.style.color = 'inherit'; });
  }
  function renderFaq() {
    var f = S.k.faq || [];
    $('faq').hidden = !f.length;
    $('faq-list').innerHTML = f.map(function (x, i) {
      return '<div class="ak-item"><button type="button" class="ak-tombol" aria-expanded="false" aria-controls="faq-' + i + '"><span class="t">' + esc(x.pertanyaan) + '</span><span class="ms">expand_more</span></button><div class="ak-isi" id="faq-' + i + '" hidden>' + U.teksKeHtml(x.jawaban) + '</div></div>';
    }).join('');
  }

  var metaAsli = null;
  function bukaDariHash() {
    var m = location.hash.match(/^#artikel\/(.+)$/);
    if (m) bukaArtikel(decodeURIComponent(m[1]));
  }
  async function bukaArtikel(slug) {
    var ring = (S.k && S.k.artikel || []).filter(function (a) { return a.slug === slug; })[0];
    bukaModal('<div class="sk sk-judul"></div><div class="sk sk-baris"></div><div class="sk sk-baris"></div><div class="sk sk-baris pendek"></div>', { lebar: true, onTutup: function () {
      if (/^#artikel\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      if (metaAsli) { document.title = metaAsli.t; document.querySelector('meta[name=description]').content = metaAsli.d; }
    } });
    try {
      var a = S.artikelCache[slug] || await API.call('getArtikel', { slug: slug }, { retry: 1 });
      S.artikelCache[slug] = a;
      if (!metaAsli) metaAsli = { t: document.title, d: document.querySelector('meta[name=description]').content };
      document.title = a.judul + ' — ' + set('brand_nama', 'Etalase Digital');
      document.querySelector('meta[name=description]').content = a.meta_desc || a.ringkasan || '';
      $('modal-isi').innerHTML = '<article>' + (U.safeUrl(a.gambar_url) ? '<div class="kp-media" style="border-radius:16px;margin-bottom:16px;border:1.5px solid var(--garis)">' + imgUtuh(U.safeUrl(a.gambar_url), a.judul, true) + '</div>' : '') +
        '<h2 id="modal-judul">' + esc(a.judul) + '</h2><div class="artikel-meta"><span class="badge badge-krem">' + esc(a.kategori || 'Artikel') + '</span><span>' + U.tglIndo(a.tgl_terbit) + '</span></div>' +
        '<div class="artikel-isi">' + U.teksKeHtml(a.isi_konten) + '</div>' +
        '<div class="kotak-info hijau" style="margin-top:18px"><span class="ms">lightbulb</span><span>Ingin praktik lebih cepat? Lihat produk & kelas yang relevan.</span></div>' +
        '<div class="aksi-baris"><a href="#produk" class="btn btn-utama" data-aksi="tutup-modal">Lihat Produk Terkait</a><button type="button" class="btn btn-krem" data-aksi="bagikan" data-url="' + esc(location.origin + location.pathname + '#artikel/' + encodeURIComponent(a.slug)) + '" data-judul="' + esc(a.judul) + '"><span class="ms">share</span> Bagikan</button></div></article>';
    } catch (e) {
      $('modal-isi').innerHTML = '<h2 id="modal-judul">' + esc(ring ? ring.judul : 'Artikel') + '</h2><div class="kartu-galat"><span class="ms">error</span><div><b>Artikel gagal dimuat.</b><p>' + esc(e.message) + '</p></div><button type="button" class="btn btn-utama" data-aksi="ulang-artikel" data-slug="' + esc(slug) + '">Coba Lagi</button></div>';
    }
  }

  // ================= SEO: JSON-LD dinamis =================
  function renderJsonLd() {
    var url = location.origin + '/', brand = set('brand_nama', 'Etalase Digital');
    var g = [{ '@type': 'Organization', '@id': url + '#org', name: brand, url: url, logo: U.safeUrl(set('logo_url')) || (location.origin + '/icons/icon-512.png') }];
    (S.k.produk || []).forEach(function (p) {
      var o = { '@type': 'Product', name: p.nama, description: String(p.deskripsi || '').slice(0, 300), category: p.kategori, brand: { '@type': 'Brand', name: brand },
        offers: { '@type': 'Offer', price: String(p.harga || 0), priceCurrency: 'IDR', availability: 'https://schema.org/InStock', url: url + '#produk' } };
      if (U.safeUrl(p.gambar_url)) o.image = U.safeUrl(p.gambar_url);
      var pr = promoAktif(p); if (pr) o.offers.priceValidUntil = new Date(pr).toISOString().slice(0, 10);
      g.push(o);
    });
    if (S.k.kelas) {
      var c = { '@type': 'Course', name: S.k.kelas.nama, description: S.k.kelas.deskripsi || S.k.kelas.nama, provider: { '@id': url + '#org' } };
      var t = S.k.testimoni || [];
      if (t.length) c.aggregateRating = { '@type': 'AggregateRating', ratingValue: (t.reduce(function (s, x) { return s + (Number(x.rating) || 5); }, 0) / t.length).toFixed(1), reviewCount: t.length, bestRating: '5' };
      g.push(c);
    }
    if ((S.k.faq || []).length) g.push({ '@type': 'FAQPage', mainEntity: S.k.faq.map(function (f) { return { '@type': 'Question', name: f.pertanyaan, acceptedAnswer: { '@type': 'Answer', text: f.jawaban } }; }) });
    (S.k.artikel || []).forEach(function (a) { g.push({ '@type': 'Article', headline: a.judul, description: a.meta_desc || a.ringkasan, datePublished: a.tgl_terbit, url: url + '#artikel/' + a.slug, author: { '@id': url + '#org' }, publisher: { '@id': url + '#org' } }); });
    var el = $('ld-dinamis');
    if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'ld-dinamis'; document.head.appendChild(el); }
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': g });
  }

  // ================= Pixel iklan & GA4 (aktif bila ID diisi) =================
  function muatScript(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  function muatPixel() {
    if (S.pixel) return; S.pixel = true;
    var ga = set('ga4_id'), fb = set('meta_pixel_id'), tt = set('tiktok_pixel_id');
    if (/^G-[A-Z0-9]+$/i.test(ga)) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', ga);
      muatScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga));
    }
    if (/^\d{6,20}$/.test(fb)) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!window._fbq) window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      muatScript('https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', fb); window.fbq('track', 'PageView');
    }
    if (/^[A-Z0-9]{8,30}$/i.test(tt)) {
      window.TiktokAnalyticsObject = 'ttq';
      var q = window.ttq = window.ttq || [];
      q.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
      q.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < q.methods.length; i++) q.setAndDefer(q, q.methods[i]);
      q._i = {}; q._i[tt] = []; q._t = {}; q._t[tt] = +new Date(); q._o = {}; q._o[tt] = {};
      muatScript('https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + encodeURIComponent(tt) + '&lib=ttq');
      q.page();
    }
  }
  function track(ev, p) {
    try {
      if (window.fbq) window.fbq('track', ev, p);
      if (window.ttq) window.ttq.track({ ViewContent: 'ViewContent', InitiateCheckout: 'InitiateCheckout', Lead: 'SubmitForm', Purchase: 'CompletePayment' }[ev] || ev, { value: p && p.value, currency: 'IDR', content_id: p && p.content_ids && p.content_ids[0] });
      if (window.gtag) window.gtag('event', { ViewContent: 'view_item', InitiateCheckout: 'begin_checkout', Lead: 'generate_lead', Purchase: 'purchase' }[ev] || ev, { value: p && p.value, currency: 'IDR', items: p && p.content_ids ? [{ item_id: p.content_ids[0], item_name: p.content_name }] : undefined });
    } catch (e) { /* pelacakan tidak boleh mengganggu */ }
  }

  // ================= Komponen mengambang =================
  function perbaruiWa() {
    var a = $('fab-wa'), p = S.produkTerakhir;
    var link = waLink('Halo admin ' + set('brand_nama', '') + ', saya ingin bertanya' + (p ? ' tentang ' + p.nama : '') + '.');
    a.hidden = !link; if (link) a.href = link;
  }
  function renderMengambang() {
    perbaruiWa();
    $('fab-chat').hidden = !on('fitur_chat_ai', true);
    var sp = S.k.social_proof || [];
    clearTimeout(S.spTimer);
    if (on('fitur_social_proof', true) && sp.length) S.spTimer = setTimeout(putarSosial, 9000);
  }
  function relatif(w) {
    var t = U.waktuWIB(w); if (isNaN(t)) return '';
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 2) return 'baru saja'; if (m < 60) return m + ' menit lalu';
    var j = Math.round(m / 60); if (j < 24) return j + ' jam lalu';
    return Math.round(j / 24) + ' hari lalu';
  }
  function putarSosial() {
    var sp = S.k.social_proof || [], box = $('sosial-proof');
    if (!sp.length || S.spTampil >= 6) return;
    if (!$('modal').hidden || !$('chat-panel').hidden) { S.spTimer = setTimeout(putarSosial, 8000); return; }
    var x = sp[S.spIdx++ % sp.length]; S.spTampil++;
    box.innerHTML = '<span class="ms">verified</span><span><b>' + esc(x.nama) + '</b> baru saja memesan <b>' + esc(x.produk) + '</b><small>' + esc(relatif(x.waktu)) + '</small></span>';
    box.hidden = false;
    setTimeout(function () { box.hidden = true; }, 6000);
    S.spTimer = setTimeout(putarSosial, 20000);
  }
  function aturSticky() {
    var s = $('sticky-cta'), lewat = window.scrollY > 360;
    var f = document.querySelector('.footer').getBoundingClientRect().top < window.innerHeight;
    s.classList.toggle('sembunyi', !lewat || f || !$('modal').hidden);
  }

  // ================= Chat AI =================
  var chatLog = [];
  try { chatLog = JSON.parse(sessionStorage.getItem('etl_chat') || '[]'); } catch (e) { chatLog = []; }
  function renderChat() {
    var box = $('chat-isi');
    var awal = '<div class="pesan bot">Halo! 👋 Saya asisten ' + esc(set('brand_nama', 'Etalase Digital')) + '. Tanyakan apa saja tentang produk, kelas, atau cara pembayaran.</div>';
    var saran = chatLog.length ? '' : '<div class="chat-saran"><button type="button" data-tanya="Produk apa saja yang tersedia?">Produk apa saja?</button><button type="button" data-tanya="Bagaimana cara pembayarannya?">Cara bayar?</button><button type="button" data-tanya="Apa saja materi kelasnya?">Materi kelas</button></div>';
    box.innerHTML = awal + saran + chatLog.map(function (m) { return '<div class="pesan ' + (m.dari === 'bot' ? 'bot' : 'saya') + '">' + esc(m.teks) + '</div>'; }).join('') + (S.chatSibuk ? '<div class="pesan bot mengetik">Sedang mengetik…</div>' : '');
    box.scrollTop = box.scrollHeight;
  }
  function bukaChat() { $('chat-panel').hidden = false; $('sosial-proof').hidden = true; renderChat(); setTimeout(function () { $('chat-input').focus(); }, 50); }
  async function kirimChat(teks) {
    teks = String(teks || '').trim(); if (!teks || S.chatSibuk) return;
    chatLog.push({ dari: 'saya', teks: teks.slice(0, 500) }); S.chatSibuk = true; renderChat();
    try {
      var r = await API.call('chatAI', { pesan: teks, riwayat: chatLog.slice(-7, -1), cid: cid() }, { timeout: 45000 });
      chatLog.push({ dari: 'bot', teks: r.jawaban });
    } catch (e) {
      chatLog.push({ dari: 'bot', teks: e.message + (set('wa_admin') ? ' Anda juga bisa chat admin via WhatsApp.' : '') });
    }
    S.chatSibuk = false;
    chatLog = chatLog.slice(-30);
    try { sessionStorage.setItem('etl_chat', JSON.stringify(chatLog)); } catch (e) { /* abaikan */ }
    renderChat();
  }

  // ================= Modal =================
  var modalOnTutup = null;
  function bukaModal(html, opt) {
    opt = opt || {};
    if ($('modal').hidden) S.fokusSblm = document.activeElement;
    if (modalOnTutup) { var f = modalOnTutup; modalOnTutup = null; f(); }
    $('modal-isi').innerHTML = html;
    $('modal-kotak').classList.toggle('lebar', !!opt.lebar);
    $('modal').hidden = false;
    document.body.classList.add('modal-buka');
    modalOnTutup = opt.onTutup || null;
    $('modal-kotak').scrollTop = 0;
    setTimeout(function () { var x = $('modal-kotak').querySelector('input:not([type=hidden]):not([tabindex="-1"]),button.btn,a.btn'); (x || $('modal-kotak')).focus({ preventScroll: true }); }, 30);
    aturSticky();
  }
  function tutupModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true; document.body.classList.remove('modal-buka'); $('modal-isi').innerHTML = '';
    if (modalOnTutup) { var f = modalOnTutup; modalOnTutup = null; f(); }
    if (S.fokusSblm && S.fokusSblm.focus) try { S.fokusSblm.focus({ preventScroll: true }); } catch (e) { /* abaikan */ }
    aturSticky();
  }
  function bukaLegal(k) {
    var judul = { legal_privasi: 'Kebijakan Privasi', legal_syarat: 'Syarat & Ketentuan', legal_garansi: 'Kebijakan Garansi' }[k];
    bukaModal('<h2 id="modal-judul">' + judul + '</h2><div class="artikel-isi">' + (U.teksKeHtml(set(k)) || '<p>Belum diatur oleh admin.</p>') + '</div>', { lebar: true });
  }

  // ================= Pesanan tersimpan (lanjutkan pembayaran) =================
  function daftarPesanan() { try { return JSON.parse(localStorage.getItem(KEY_ORDER) || '[]'); } catch (e) { return []; } }
  function simpanPesanan(o) {
    var l = daftarPesanan().filter(function (x) { return x.lead_id !== o.lead_id; });
    l.unshift(o); try { localStorage.setItem(KEY_ORDER, JSON.stringify(l.slice(0, 5))); } catch (e) { /* abaikan */ }
  }
  function pesananTertunda() { return daftarPesanan().filter(function (o) { return o.status_bayar === 'Menunggu Pembayaran' && Date.now() - o.t < 3 * 86400000; })[0]; }
  function cekPesananTertunda() {
    var o = pesananTertunda(), el = $('pesanan-tertunda');
    if (!o) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'pesanan-tertunda'; el.className = 'banner-inapp'; el.style.background = 'var(--cta)'; document.getElementById('navbar').insertAdjacentElement('afterend', el); }
    el.innerHTML = '<span class="ms">receipt_long</span><span>Pesanan <b>' + esc(o.produk_nama) + '</b> menunggu pembayaran (' + rp(o.nominal) + ').</span><button type="button" class="btn-mini" data-aksi="lanjut-bayar">Lanjutkan</button><button type="button" class="ikon-btn" data-aksi="abaikan-pesanan" aria-label="Sembunyikan"><span class="ms">close</span></button>';
  }

  // ================= Checkout =================
  var CO = null;   // { p, kupon, hitung }
  function bukaCheckout(id) {
    var p = produkById(id); if (!p) { toast('Produk tidak ditemukan. Muat ulang halaman.', 'error'); return; }
    S.produkTerakhir = p; perbaruiWa();
    CO = { p: p, kupon: null };
    var pm = {}; try { pm = JSON.parse(localStorage.getItem(KEY_PEMESAN) || '{}'); } catch (e) { pm = {}; }
    var unik = on('fitur_kode_unik', true) && !p.gratis;
    bukaModal('<div class="langkah" aria-hidden="true"><span class="on"></span><span' + (p.gratis ? ' class="on"' : '') + '></span><span></span></div>' +
      '<h2 id="modal-judul">' + (p.gratis ? 'Ambil Produk Gratis' : 'Data Pemesan') + '</h2>' +
      '<div class="produk-mini"><div class="kp-media">' + media(p, IKON_TIPE[p.tipe]) + '</div><div><b>' + esc(p.nama) + '</b><span class="kp-kat">' + esc(p.kategori) + '</span></div></div>' +
      '<form id="form-co" class="form-grid" novalidate>' +
      fld('nama', 'Nama lengkap', 'text', pm.nama, 'autocomplete="name" maxlength="80"') +
      fld('profesi', 'Profesi', 'text', pm.profesi, 'maxlength="80" placeholder="mis. Guru, Mahasiswa, Desainer"') +
      fld('no_wa', 'Nomor WhatsApp', 'tel', pm.no_wa, 'inputmode="tel" autocomplete="tel" maxlength="20" placeholder="08xxxxxxxxxx"') +
      fld('email', 'Email', 'email', pm.email, 'inputmode="email" autocomplete="email" maxlength="254" placeholder="nama@email.com"') +
      (p.gratis ? '' : '<div class="field"><label for="co-kupon">Kode kupon <span class="bantuan">(opsional)</span></label><div class="baris-kupon"><input id="co-kupon" maxlength="30" autocomplete="off" placeholder="Masukkan kode"><button type="button" class="btn btn-krem btn-kecil" data-aksi="terapkan-kupon">Terapkan</button></div><span class="pesan-salah" id="err-kupon"></span></div>') +
      '<div class="hp-field" aria-hidden="true"><label for="co-website">Website</label><input id="co-website" tabindex="-1" autocomplete="off"></div>' +
      '<div class="ringkasan-bayar" id="ringkasan"></div>' +
      (unik ? '<p class="bantuan" style="margin:0"><span class="ms">info</span> Kode unik 3 digit ditambahkan ke total agar pembayaran Anda cepat terverifikasi.</p>' : '') +
      '<p class="bantuan" style="margin:0">Dengan melanjutkan, Anda menyetujui <button type="button" class="link-btn" data-legal="legal_syarat">Syarat & Ketentuan</button> dan <button type="button" class="link-btn" data-legal="legal_privasi">Kebijakan Privasi</button>.</p>' +
      '<button type="submit" class="btn ' + (p.gratis ? 'btn-hijau' : 'btn-utama') + ' btn-besar btn-penuh" id="btn-co">' + (p.gratis ? '<span class="ms">send</span> Kirim Akses Gratis' : 'Lanjut ke Pembayaran <span class="ms">arrow_forward</span>') + '</button></form>');
    renderRingkasan();
    track('InitiateCheckout', { content_name: p.nama, content_ids: [p.id], value: p.harga, currency: 'IDR' });
  }
  function fld(n, label, type, val, attr) {
    return '<div class="field" id="f-' + n + '"><label for="co-' + n + '">' + label + ' <span class="wajib">*</span></label><input id="co-' + n + '" name="' + n + '" type="' + type + '" value="' + esc(val || '') + '" ' + attr + ' required><span class="pesan-salah" id="err-' + n + '"></span></div>';
  }
  function renderRingkasan() {
    var p = CO.p, k = CO.kupon, el = $('ringkasan'); if (!el) return;
    var diskon = k ? k.diskon : 0, total = Math.max(0, p.harga - diskon);
    el.innerHTML = '<div class="baris"><span>Harga</span><span>' + (p.gratis ? 'Gratis' : rp(p.harga)) + '</span></div>' +
      (k ? '<div class="baris" style="color:var(--hijau-g)"><span>Diskon (' + esc(k.kode) + ')</span><span>−' + rp(diskon) + ' <button type="button" class="link-btn" data-aksi="hapus-kupon" aria-label="Hapus kupon">hapus</button></span></div>' : '') +
      '<div class="baris total"><span>Total</span><span>' + (total ? rp(total) + (on('fitur_kode_unik', true) ? ' + kode unik' : '') : 'Gratis') + '</span></div>';
  }
  async function terapkanKupon() {
    var inp = $('co-kupon'), err = $('err-kupon'), kode = normKode(inp.value), b = document.querySelector('[data-aksi="terapkan-kupon"]');
    err.textContent = '';
    if (!kode) { err.textContent = 'Masukkan kode kupon.'; inp.focus(); return; }
    b.disabled = true; b.innerHTML = '<span class="spin gelap"></span>';
    try {
      var r = await API.call('validasiKupon', { produk_id: CO.p.id, kode: kode, cid: cid() }, { retry: 1 });
      if (!r.valid) { err.textContent = r.pesan; CO.kupon = null; }
      else { CO.kupon = { kode: r.kode, diskon: r.diskon }; inp.value = r.kode; toast(r.pesan, 'sukses'); }
    } catch (e) { err.textContent = e.message; }
    b.disabled = false; b.textContent = 'Terapkan';
    renderRingkasan();
  }
  function validasiForm() {
    var v = {}, ok = true;
    ['nama', 'profesi', 'no_wa', 'email'].forEach(function (n) { v[n] = $('co-' + n).value.trim(); $('err-' + n).textContent = ''; $('f-' + n).classList.remove('salah'); });
    var salah = function (n, m) { if (ok) $('co-' + n).focus(); ok = false; $('err-' + n).textContent = m; $('f-' + n).classList.add('salah'); };
    if (v.nama.length < 2) salah('nama', 'Nama minimal 2 karakter.');
    if (v.profesi.length < 2) salah('profesi', 'Isi profesi Anda.');
    var wa = v.no_wa.replace(/\D/g, ''); if (wa.indexOf('0') === 0) wa = '62' + wa.slice(1); else if (wa.indexOf('8') === 0) wa = '62' + wa;
    if (!/^62\d{8,13}$/.test(wa)) salah('no_wa', 'Nomor WhatsApp tidak valid (contoh: 08123456789).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) salah('email', 'Format email tidak valid.');
    v.no_wa = wa; v.email = v.email.toLowerCase();
    return ok ? v : null;
  }
  async function kirimCheckout(e) {
    e.preventDefault();
    var v = validasiForm(); if (!v) return;
    var b = $('btn-co'); if (b.getAttribute('aria-busy') === 'true') return;
    var asli = b.innerHTML; b.setAttribute('aria-busy', 'true'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Memproses…';
    try { localStorage.setItem(KEY_PEMESAN, JSON.stringify({ nama: v.nama, profesi: v.profesi, no_wa: $('co-no_wa').value.trim(), email: v.email })); } catch (x) { /* abaikan */ }
    try {
      var r = await API.call('buatLead', { nama: v.nama, profesi: v.profesi, no_wa: v.no_wa, email: v.email, produk_id: CO.p.id, kupon: CO.kupon ? CO.kupon.kode : '', ref: ambilRef(), website: $('co-website').value }, { retry: 1, timeout: 45000 });
      var o = { lead_id: r.lead_id, tk: r.tk, nominal: r.nominal, status_bayar: r.status_bayar, produk_id: CO.p.id, produk_nama: CO.p.nama, link_beli: (r.produk && r.produk.link_beli) || '', t: Date.now() };
      track('Lead', { content_name: CO.p.nama, content_ids: [CO.p.id], value: r.nominal, currency: 'IDR' });
      if (r.status_bayar === 'Lunas') { tampilSuksesGratis(r); o.status_bayar = 'Lunas'; simpanPesanan(o); cekPesananTertunda(); return; }
      simpanPesanan(o); cekPesananTertunda();
      tampilBayar(o);
    } catch (x) {
      b.removeAttribute('aria-busy'); b.disabled = false; b.innerHTML = asli;
      toast(x.message, 'error');
      if (x.code === 'VALIDATION' && /kupon/i.test(x.message) && $('err-kupon')) { $('err-kupon').textContent = x.message; CO.kupon = null; renderRingkasan(); }
    }
  }
  function tampilSuksesGratis(r) {
    var link = U.safeUrl(r.link_akses);
    bukaModal('<div class="langkah" aria-hidden="true"><span class="on"></span><span class="on"></span><span class="on"></span></div><div style="text-align:center"><div class="sukses-ikon"><span class="ms">check_circle</span></div>' +
      '<h2 id="modal-judul" style="padding:0">Akses Siap! 🎉</h2><p>Terima kasih. Akses <b>' + esc(CO.p.nama) + '</b> juga dikirim ke email & WhatsApp Anda.</p></div>' +
      (link ? '<a class="btn btn-hijau btn-besar btn-penuh" href="' + esc(link) + '" target="_blank" rel="noopener"><span class="ms">open_in_new</span> Buka Akses Sekarang</a>' : '<div class="kotak-info"><span class="ms">info</span><span>Tautan akses akan dikirim admin ke email/WhatsApp Anda.</span></div>') +
      '<div class="aksi-baris"><a href="#produk" class="btn btn-krem" data-aksi="tutup-modal">Lihat Produk Lainnya</a></div>');
  }
  function tampilBayar(o) {
    var bank = set('bank_norek') && set('bank_nama'), qris = U.safeUrl(set('qris_url')), upload = on('fitur_upload_bukti', true);
    var nom = rp(o.nominal), unik = on('fitur_kode_unik', true) && o.nominal >= 1000;
    var nomHtml = unik ? esc(nom.slice(0, -3)) + '<span class="unik">' + esc(nom.slice(-3)) + '</span>' : esc(nom);
    var waKonfirm = waLink('Halo admin, saya sudah memesan ' + o.produk_nama + ' (ID ' + o.lead_id + ') sebesar ' + nom + '. Berikut bukti pembayarannya.');
    var tabs = (bank && qris) ? '<div class="tab-bayar" role="tablist"><button type="button" role="tab" aria-selected="true" data-bayar="bank">Transfer Bank</button><button type="button" role="tab" aria-selected="false" data-bayar="qris">QRIS</button></div>' : '';
    var panelBank = bank ? '<div class="info-rek" data-panel="bank"><span class="bantuan">' + esc(set('bank_nama')) + '</span><div class="norek"><span>' + esc(set('bank_norek')) + '</span><button type="button" class="btn-mini" data-salin="' + esc(set('bank_norek').replace(/\s/g, '')) + '">Salin</button></div><span>a.n. <b>' + esc(set('bank_atas_nama')) + '</b></span></div>' : '';
    var panelQris = qris ? '<div data-panel="qris"' + (bank ? ' hidden' : '') + ' style="text-align:center"><img class="qris-img" src="' + esc(qris) + '" alt="Kode QRIS pembayaran"><p class="bantuan">Scan dengan aplikasi bank / e-wallet. Masukkan nominal persis.</p></div>' : '';
    var tanpa = (!bank && !qris) ? '<div class="kotak-info"><span class="ms">info</span><span>Admin akan mengirimkan detail pembayaran via WhatsApp/email Anda.</span></div>' : '';
    bukaModal('<div class="langkah" aria-hidden="true"><span class="on"></span><span class="on"></span><span></span></div>' +
      '<h2 id="modal-judul">Pembayaran</h2><p class="bantuan" style="margin-top:-6px">ID Pesanan: <b>' + esc(o.lead_id) + '</b> · ' + esc(o.produk_nama) + '</p>' +
      '<div class="nominal-besar"><small>Total yang harus dibayar</small><b>' + nomHtml + '</b>' + (unik ? '<small>Transfer tepat hingga 3 digit terakhir</small>' : '') + '<button type="button" class="btn-mini" style="margin-top:8px" data-salin="' + o.nominal + '">Salin Nominal</button></div>' +
      '<div class="timer-bayar"><span class="ms">schedule</span><span id="timer-bayar-teks" data-batas="' + (o.t + 86400000) + '"></span></div>' +
      tabs + panelBank + panelQris + tanpa +
      (upload ? '<label class="dropzone" id="dropzone" for="file-bukti"><span class="ms">upload_file</span><b>Unggah bukti transfer</b><span class="bantuan">JPG/PNG/WebP · otomatis dikompres</span><img id="prev-bukti" alt="Pratinjau bukti" hidden></label><input type="file" id="file-bukti" accept="image/jpeg,image/png,image/webp" hidden>' +
        '<button type="button" class="btn btn-utama btn-besar btn-penuh" id="btn-bukti" data-aksi="kirim-bukti" style="margin-top:12px" disabled><span class="ms">verified</span> Kirim Bukti Pembayaran</button>' : '') +
      '<div class="aksi-baris">' + (U.safeUrl(o.link_beli) ? '<a class="btn btn-krem" href="' + esc(U.safeUrl(o.link_beli)) + '" target="_blank" rel="noopener"><span class="ms">payments</span> Halaman Pembayaran</a>' : '') +
      (waKonfirm ? '<a class="btn btn-krem" href="' + esc(waKonfirm) + '" target="_blank" rel="noopener"><span class="ms">chat</span> Konfirmasi via WA</a>' : '') +
      '<button type="button" class="btn btn-garis" data-aksi="tutup-modal">Bayar Nanti</button></div>');
    CO = CO || {}; CO.order = o; CO.file = null;
    tikHitung();
    var inp = $('file-bukti');
    if (inp) {
      inp.addEventListener('change', function () { pilihBukti(inp.files[0]); });
      var dz = $('dropzone');
      ['dragover', 'dragenter'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); if (ev === 'drop' && e.dataTransfer.files[0]) pilihBukti(e.dataTransfer.files[0]); }); });
    }
  }
  async function pilihBukti(f) {
    if (!f) return;
    try {
      var k = await U.kompres(f, 1600, 2.6 * 1024 * 1024);
      CO.file = k;
      var pv = $('prev-bukti'); pv.src = k.dataUrl; pv.hidden = false;
      $('btn-bukti').disabled = false;
    } catch (e) { toast(e.message, 'error'); }
  }
  async function kirimBukti() {
    if (!CO || !CO.file || !CO.order) return;
    var b = $('btn-bukti'); if (b.getAttribute('aria-busy') === 'true') return;
    b.setAttribute('aria-busy', 'true'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Mengunggah & memeriksa…';
    try {
      await API.call('unggahBukti', { lead_id: CO.order.lead_id, tk: CO.order.tk, mime: CO.file.mime, base64: CO.file.base64 }, { timeout: 120000 });
      CO.order.status_bayar = 'Menunggu Verifikasi'; simpanPesanan(CO.order); cekPesananTertunda();
      track('Purchase', { content_name: CO.order.produk_nama, content_ids: [CO.order.produk_id], value: CO.order.nominal, currency: 'IDR' });
      bukaModal('<div class="langkah" aria-hidden="true"><span class="on"></span><span class="on"></span><span class="on"></span></div><div style="text-align:center"><div class="sukses-ikon"><span class="ms">task_alt</span></div><h2 id="modal-judul" style="padding:0">Bukti Terkirim!</h2>' +
        '<p>Terima kasih. Pembayaran <b>' + esc(CO.order.produk_nama) + '</b> sedang diverifikasi. Tautan akses dikirim ke <b>email & WhatsApp</b> Anda setelah terverifikasi.</p><p class="bantuan">ID Pesanan: ' + esc(CO.order.lead_id) + '</p></div>' +
        '<div class="aksi-baris">' + (set('wa_admin') ? '<a class="btn btn-krem" target="_blank" rel="noopener" href="' + esc(waLink('Halo admin, saya sudah mengunggah bukti untuk pesanan ' + CO.order.lead_id + '.')) + '"><span class="ms">chat</span> Hubungi Admin</a>' : '') + '<button type="button" class="btn btn-utama" data-aksi="tutup-modal">Selesai</button></div>');
    } catch (e) {
      toast(e.message, 'error');
      b.removeAttribute('aria-busy'); b.disabled = false; b.innerHTML = '<span class="ms">refresh</span> Coba Kirim Lagi';
    }
  }

  // ================= PWA =================
  var iOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(navigator.userAgent);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function tombolPasang(tampil) { document.querySelectorAll('[data-aksi="pasang-app"]').forEach(function (b) { b.hidden = !tampil; }); }
  function initPwa() {
    if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('/service-worker.js').catch(function () { /* abaikan */ }); });
    if (standalone) return;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.deferPrompt = e; tombolPasang(true); });
    window.addEventListener('appinstalled', function () { S.deferPrompt = null; tombolPasang(false); toast('Aplikasi berhasil dipasang!', 'sukses'); });
    if (iOS || inApp) tombolPasang(true);
    if (inApp) { try { if (!sessionStorage.getItem('etl_inapp')) $('banner-inapp').hidden = false; } catch (e) { $('banner-inapp').hidden = false; } }
  }
  async function pasangApp() {
    if (S.deferPrompt) { S.deferPrompt.prompt(); var r = await S.deferPrompt.userChoice; S.deferPrompt = null; if (r.outcome !== 'accepted') tombolPasang(true); return; }
    if (inApp) { bukaModal('<h2 id="modal-judul">Buka di Browser</h2><p>Browser bawaan aplikasi ini tidak mendukung pemasangan. Ketuk menu <b>⋮</b> atau <b>…</b> lalu pilih <b>"Buka di Chrome/Safari/Browser"</b>, kemudian tekan tombol Pasang Aplikasi lagi.</p><button type="button" class="btn btn-utama btn-penuh" data-aksi="salin-link"><span class="ms">content_copy</span> Salin Link Halaman</button>'); return; }
    if (iOS) { bukaModal('<h2 id="modal-judul">Pasang di iPhone/iPad</h2><ol style="padding-left:20px;line-height:1.9"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk ikon <b>Bagikan</b> <span class="ms">ios_share</span> di bawah layar.</li><li>Pilih <b>"Tambah ke Layar Utama"</b>.</li><li>Ketuk <b>Tambah</b>. Selesai!</li></ol>'); return; }
    bukaModal('<h2 id="modal-judul">Pasang Aplikasi</h2><p>Buka menu browser <b>⋮</b> lalu pilih <b>"Instal aplikasi"</b> atau <b>"Tambahkan ke layar utama"</b>.</p>');
  }

  // ================= Animasi fade-up =================
  var ioFade = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('terlihat'); ioFade.unobserve(e.target); } }); }, { rootMargin: '0px 0px -40px 0px' }) : null;
  function amatiFade() { document.querySelectorAll('.fade-up:not(.terlihat)').forEach(function (el) { if (ioFade) ioFade.observe(el); else el.classList.add('terlihat'); }); }

  // ================= Delegasi event =================
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-aksi],[data-beli],[data-detail],[data-legal],[data-kat],[data-hero],[data-salin],[data-tanya],[data-bayar],.ak-tombol');
    if (!t) { if (e.target.closest('#nav-menu a')) tutupMenu(); return; }
    if (t.hasAttribute('data-beli')) { e.preventDefault(); bukaCheckout(t.getAttribute('data-beli')); return; }
    if (t.hasAttribute('data-detail')) { bukaDetail(t.getAttribute('data-detail')); return; }
    if (t.hasAttribute('data-legal')) { bukaLegal(t.getAttribute('data-legal')); return; }
    if (t.hasAttribute('data-kat')) { S.kat = t.getAttribute('data-kat'); renderKategori(); renderProduk(); return; }
    if (t.hasAttribute('data-hero')) { keHero(Number(t.getAttribute('data-hero'))); mulaiHero(); return; }
    if (t.hasAttribute('data-salin')) { U.salin(t.getAttribute('data-salin')); return; }
    if (t.hasAttribute('data-tanya')) { kirimChat(t.getAttribute('data-tanya')); return; }
    if (t.hasAttribute('data-bayar')) {
      var j = t.getAttribute('data-bayar');
      document.querySelectorAll('[data-bayar]').forEach(function (b) { b.setAttribute('aria-selected', String(b === t)); });
      document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== j; });
      return;
    }
    if (t.classList.contains('ak-tombol')) {
      var buka = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(buka)); $(t.getAttribute('aria-controls')).hidden = !buka; return;
    }
    var a = t.getAttribute('data-aksi');
    switch (a) {
      case 'tutup-modal': tutupModal(); break;
      case 'muat-ulang': $('galat-muat').hidden = true; muat(true); break;
      case 'porto-semua': var kembali = S.portoSemua; S.portoSemua = !S.portoSemua; renderPortofolio(); if (kembali) $('portofolio').scrollIntoView({ behavior: 'smooth' }); break;
      case 'hero-prev': geserHero(-1); break;
      case 'hero-next': geserHero(1); break;
      case 'cari': tutupMenu(); document.getElementById('produk').scrollIntoView({ behavior: 'smooth' }); setTimeout(function () { $('cari-produk').focus({ preventScroll: true }); }, 450); break;
      case 'putar-video': pasangVideo(false); break;
      case 'suara': aktifkanSuara(); break;
      case 'terapkan-kupon': terapkanKupon(); break;
      case 'hapus-kupon': CO.kupon = null; if ($('co-kupon')) $('co-kupon').value = ''; renderRingkasan(); break;
      case 'kirim-bukti': kirimBukti(); break;
      case 'lanjut-bayar': var o = pesananTertunda(); if (o) { CO = { p: produkById(o.produk_id) || { nama: o.produk_nama }, order: o }; tampilBayar(o); } break;
      case 'abaikan-pesanan': var el = $('pesanan-tertunda'); if (el) el.remove(); break;
      case 'pasang-app': tutupMenu(); pasangApp(); break;
      case 'salin-link': U.salin(location.href.split('#')[0]); break;
      case 'tutup-inapp': $('banner-inapp').hidden = true; try { sessionStorage.setItem('etl_inapp', '1'); } catch (x) { /* abaikan */ } break;
      case 'tutup-chat': $('chat-panel').hidden = true; $('fab-chat').focus(); break;
      case 'ulang-artikel': bukaArtikel(t.getAttribute('data-slug')); break;
      case 'bagikan':
        var url = t.getAttribute('data-url'), jd = t.getAttribute('data-judul');
        if (navigator.share) navigator.share({ title: jd, url: url }).catch(function () { /* dibatalkan */ }); else U.salin(url);
        break;
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'form-co') kirimCheckout(e);
    if (e.target.id === 'chat-form') { e.preventDefault(); var i = $('chat-input'); kirimChat(i.value); i.value = ''; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!$('modal').hidden) tutupModal(); else if (!$('chat-panel').hidden) $('chat-panel').hidden = true; else tutupMenu(); }
    if (e.key === 'Tab' && !$('modal').hidden) {               // jebak fokus di modal
      var f = $('modal-kotak').querySelectorAll('a[href],button:not([disabled]),input:not([tabindex="-1"]):not([hidden]),select,textarea,[tabindex="0"]');
      if (!f.length) return;
      var pertama = f[0], akhir = f[f.length - 1];
      if (e.shiftKey && document.activeElement === pertama) { e.preventDefault(); akhir.focus(); }
      else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); pertama.focus(); }
    }
  });
  function tutupMenu() { $('nav-menu').classList.remove('buka'); $('btn-menu').setAttribute('aria-expanded', 'false'); }
  $('btn-menu').addEventListener('click', function () { var b = !$('nav-menu').classList.contains('buka'); $('nav-menu').classList.toggle('buka', b); this.setAttribute('aria-expanded', String(b)); });
  $('fab-chat').addEventListener('click', function () { if ($('chat-panel').hidden) bukaChat(); else $('chat-panel').hidden = true; });
  $('cari-produk').addEventListener('input', U.debounce(function (e) { S.q = e.target.value.trim(); if (S.k) renderProduk(); }, 180));
  window.addEventListener('hashchange', function () { if (/^#artikel\//.test(location.hash)) bukaDariHash(); else if (!$('modal').hidden && document.querySelector('#modal-isi article')) tutupModal(); });
  window.addEventListener('scroll', U.debounce(aturSticky, 60), { passive: true });
  document.addEventListener('mouseover', function (e) { var k = e.target.closest('[data-beli],[data-detail]'); if (k) { var p = produkById(k.getAttribute('data-beli') || k.getAttribute('data-detail')); if (p && p !== S.produkTerakhir) { S.produkTerakhir = p; perbaruiWa(); } } });
  document.body.classList.add('ada-sticky');

  // ================= Mulai =================
  simpanRef();
  initPwa();
  setInterval(tikHitung, 1000);
  muat(false);
  catatKunjungan();
  aturSticky();
})();
