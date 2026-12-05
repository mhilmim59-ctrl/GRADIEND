document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("quran-root");
  if (!root) return;

  const SURAH_SLUGS = [
    "al-fatihah", "al-baqarah", "ali-imran", "an-nisa", "al-maidah", "al-anam", "al-araf", "al-anfal",
    "at-taubah", "yunus", "hud", "yusuf", "ar-rad", "ibrahim", "al-hijr", "an-nahl", "al-isra",
    "al-kahf", "maryam", "ta-ha", "al-anbiya", "al-hajj", "al-muminun", "an-nur", "al-furqan",
    "asy-syuara", "an-naml", "al-qasas", "al-ankabut", "ar-rum", "luqman", "as-sajdah", "al-ahzab",
    "saba", "fatir", "ya-sin", "as-saffat", "sad", "az-zumar", "gafir", "fussilat", "asy-syura",
    "az-zukhruf", "ad-dukhan", "al-jasiyah", "al-ahqaf", "muhammad", "al-fath", "al-hujurat", "qaf",
    "az-zariyat", "at-tur", "an-najm", "al-qamar", "ar-rahman", "al-waqiah", "al-hadid", "al-mujadalah",
    "al-hasyr", "al-mumtahanah", "as-saff", "al-jumuah", "al-munafiqun", "at-tagabun", "at-talaq",
    "at-tahrim", "al-mulk", "al-qalam", "al-haqqah", "al-maarij", "nuh", "al-jinn", "al-muzzammil",
    "al-muddassir", "al-qiyamah", "al-insan", "al-mursalat", "an-naba", "an-naziat", "abasa",
    "at-takwir", "al-infitar", "al-mutaffifin", "al-insyiqaq", "al-buruj", "at-tariq", "al-ala",
    "al-gasyiyah", "al-fajr", "al-balad", "asy-syams", "al-lail", "ad-duha", "asy-syarh", "at-tin",
    "al-alaq", "al-qadr", "al-bayyinah", "az-zalzalah", "al-adiyat", "al-qariah", "at-takasur",
    "al-asr", "al-humazah", "al-fil", "quraisy", "al-maun", "al-kausar", "al-kafirun", "an-nasr",
    "al-lahab", "al-ikhlas", "al-falaq", "an-nas"
  ];
  const surahHref = n => `quran/${SURAH_SLUGS[(n || 1) - 1] || n}.html`;

  const API = String(GRADIEND.config.quranApiBase || "https://equran.id/api/v2").replace(/\/+$/, "");
  const QARI = "05", QARI_NAME = "Misyari Rasyid Al-Afasy"; // kode 05 = Mishary Rashid Al-Afasy
  const cache = new Map();
  const TAJWID_API = String(GRADIEND.config.tajwidApiBase || "https://api.quran.com/api/v4").replace(/\/+$/, "");

  /* preferensi tampilan (tersimpan di perangkat) */
  const PREF_KEY = "gradiend_quran_prefs";
  const prefs = { latin: true, id: true, tajwid: true, size: matchMedia("(max-width:680px)").matches ? 28 : 32 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || "{}")); } catch {}
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {} };

  async function api(path) {
    if (cache.has(path)) return cache.get(path);
    const res = await fetch(API + path, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const json = await res.json();
    if (!json || json.data == null) throw new Error("Format data tidak dikenali");
    cache.set(path, json.data);
    return json.data;
  }
  function showError(retry) {
    root.innerHTML = `<div class="empty">Data Al-Qur'an belum bisa dimuat. Periksa koneksi internet, lalu coba lagi.<br><br>
   <button class="btn btn-primary" id="retry"><i class="fa-solid fa-rotate-right"></i> Coba lagi</button>
   <a class="btn btn-secondary" href="https://quran.kemenag.go.id" target="_blank" rel="noopener">Buka Quran Kemenag</a></div>`;
    document.getElementById("retry").onclick = retry;
  }
  const strip = t => String(t || "").replace(/<[^>]*>/g, "");
  const plainAr = t => String(t || "").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/\u0671/g, "ا");
  const normLatin = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

  /* ---------- TAJWID: data warna dari Quran.com ---------- */
  // Nama kelas dari API dipetakan ke kategori (daftar putih), sisanya tampil tanpa warna.
  function tjCat(raw) {
    const c = String(raw || "").toLowerCase().replace(/[^a-z_]/g, "");
    if (/shafawi/.test(c)) return /ikh/.test(c) ? "ikhfa-syafawi" : "idgham-mimi";
    if (/^ikh/.test(c)) return "ikhfa";
    if (/^idgham/.test(c)) {
      if (/mutajan/.test(c)) return "idgham-mutajanisain";
      if (/mutaqarib/.test(c)) return "idgham-mutaqaribain";
      if (/wo_ghunnah|without|bila/.test(c)) return "idgham-bilaghunnah";
      return "idgham-bighunnah";
    }
    if (/^iqlab/.test(c)) return "iqlab";
    if (/^ghunnah/.test(c)) return "ghunnah";
    if (/^qalqal/.test(c)) return "qalqalah";
    if (/^ham/.test(c)) return "wasl";
    if (/^(laam|lam)/.test(c)) return "syams";
    if (/^(slnt|silent)/.test(c)) return "slnt";
    if (/^madda?_?normal/.test(c)) return "mad-asli";
    if (/^madda?_?permiss/.test(c)) return "mad-jaiz";
    if (/^madda?_?necess/.test(c)) return "mad-lazim";
    if (/^madda?_?oblig/.test(c)) return "mad-wajib";
    return "";
  }
  /* ---------- WARNA TAJWID DI ATAS TEKS KEMENAG ----------
     Teks yang ditampilkan selalu teks Kemenag (gaya Mushaf Indonesia) supaya harakat lengkap dan tidak bertabrakan.
     Data Quran.com hanya dipakai sebagai petunjuk warna: tiap huruf dicocokkan (LCS) ke huruf yang sama
     di teks Kemenag, lalu warnanya dipasang per "huruf + harakatnya" (tidak pernah memecah huruf dari harakat).
     Bila kecocokan terlalu rendah, ayat ditampilkan polos tanpa warna. */
  const TJ_LETTER = /[ء-ؿف-يٱ-ۓ]/, TJ_ATTACH = /[ً-ٰٟۖ-ۭـ]/;
  const tjNorm = c => ({ "آ": "ا", "أ": "ا", "إ": "ا", "ٱ": "ا", "ؤ": "و", "ئ": "ي", "ى": "ي" }[c] || c);
  function tajwidLetters(raw) {
    const s = String(raw || "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "").replace(/<span[^>]*class=["']?end["']?[^>]*>.*?<\/span>/gi, "");
    const re = /<tajweed\s+class=["']?([a-z_]+)["']?[^>]*>|<\/tajweed\s*>|<[^>]*>|[^<]+/gi;
    const out = []; let cat = "", m;
    while ((m = re.exec(s))) {
      const t = m[0];
      if (m[1] !== undefined) { cat = tjCat(m[1]); }
      else if (/^<\/tajweed/i.test(t)) { cat = ""; }
      else if (t[0] !== "<") {
        for (const ch of t) {
          if (TJ_LETTER.test(ch)) out.push({ n: tjNorm(ch), cat });
          else if (TJ_ATTACH.test(ch) && out.length && !out[out.length - 1].cat && cat) out[out.length - 1].cat = cat;
        }
      }
    }
    return out;
  }
  function colorize(text, letters) {
    const cl = [];
    for (const ch of String(text || "")) {
      if (TJ_LETTER.test(ch)) cl.push({ t: ch, n: tjNorm(ch), L: true, cat: "" });
      else if (TJ_ATTACH.test(ch) && cl.length) cl[cl.length - 1].t += ch;
      else cl.push({ t: ch, L: false, cat: "" });
    }
    const B = cl.filter(c => c.L), A = letters || [];
    if (!A.length || !B.length) return null;
    const na = A.length, nb = B.length, w = nb + 1, dp = new Uint16Array((na + 1) * w);
    for (let i = na - 1; i >= 0; i--) for (let j = nb - 1; j >= 0; j--)
      dp[i * w + j] = A[i].n === B[j].n ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    if (dp[0] < 0.85 * Math.max(na, nb)) return null;
    let i = 0, j = 0;
    while (i < na && j < nb) {
      if (A[i].n === B[j].n) { B[j].cat = A[i].cat; i++; j++; }
      else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++; else j++;
    }
    let out = "", cur = null;
    const close = () => { if (cur !== null && cur !== "") out += "</span>"; };
    for (const c of cl) {
      const cat = c.L ? c.cat : (cur || "");
      if (cat !== cur) { close(); cur = cat; if (cat) out += `<span class="tj tj-${cat}">`; }
      out += escapeHtml(c.t);
    }
    close();
    return out;
  }
  const TJ_LEGEND = [
    ["mad-asli", "Mad Thabi'i", "dibaca 2 harakat"],
    ["mad-jaiz", "Mad Jaiz", "dibaca 2, 4, atau 6 harakat (mis. mad munfasil)"],
    ["mad-wajib", "Mad Wajib", "dibaca 4–5 harakat"],
    ["mad-lazim", "Mad Lazim", "dibaca 6 harakat"],
    ["ghunnah", "Ghunnah", "dengung 2 harakat pada nun atau mim bertasydid"],
    ["ikhfa", "Ikhfa", "nun mati atau tanwin dibaca samar sebelum 15 huruf ikhfa"],
    ["ikhfa-syafawi", "Ikhfa Syafawi", "mim mati bertemu ba', dibaca samar dengan dengung"],
    ["iqlab", "Iqlab", "nun mati atau tanwin bertemu ba' dibaca seperti mim samar"],
    ["idgham-bighunnah", "Idgham Bighunnah", "nun mati atau tanwin lebur ke huruf ي ن م و dengan dengung"],
    ["idgham-bilaghunnah", "Idgham Bilaghunnah", "nun mati atau tanwin lebur ke huruf ل ر tanpa dengung"],
    ["idgham-mimi", "Idgham Mimi", "mim mati bertemu mim, dilebur dengan dengung"],
    ["idgham-mutajanisain", "Idgham Mutajanisain / Mutaqaribain", "dua huruf sejenis atau berdekatan makhraj bertemu, dilebur"],
    ["qalqalah", "Qalqalah", "pantulan bunyi pada huruf ق ط ب ج د yang sukun"],
    ["slnt", "Tidak dibaca / lebur", "hamzah wasal, lam syamsiyah, dan huruf yang tidak dilafalkan"]
  ];
  async function fetchTajwid(n) {
    const key = "tajwid:" + n;
    if (cache.has(key)) return cache.get(key);
    const res = await fetch(`${TAJWID_API}/quran/verses/uthmani_tajweed?chapter_number=${n}`, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const json = await res.json();
    if (!json || !Array.isArray(json.verses)) throw new Error("Format tajwid tidak dikenali");
    const map = {};
    json.verses.forEach(v => { const i = parseInt(String(v.verse_key).split(":")[1], 10); if (i && v.text_uthmani_tajweed) map[i] = tajwidLetters(v.text_uthmani_tajweed); });
    cache.set(key, map);
    return map;
  }

  /* ---------- TAFSIR: dari equran.id (Kemenag RI) ---------- */
  async function fetchTafsir(n) {
    const data = await api("/tafsir/" + n);
    const map = {};
    (data.tafsir || []).forEach(t => { const i = parseInt(t.ayat, 10); if (i && t.teks) map[i] = String(t.teks); });
    return map;
  }
  const tafsirHtml = t => strip(t).split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${escapeHtml(x)}</p>`).join("");

  /* ---------- DAFTAR SURAH ---------- */
  async function showList() {
    root.innerHTML = '<div class="empty">Memuat daftar surah...</div>';
    let list; try { list = await api("/surat"); } catch (e) { console.error(e); return showError(showList); }
    root.innerHTML = `<div class="card quran-tools"><input id="q-search" class="input" type="search" placeholder="Cari surah: nama, arti, atau nomor (mis. Al-Kahfi, 18)" aria-label="Cari surah" autocomplete="off"><div class="helper" id="q-count" style="margin-top:8px"></div></div><div class="surah-grid" id="surah-grid"></div>`;
    const input = document.getElementById("q-search"), grid = document.getElementById("surah-grid"), count = document.getElementById("q-count");
    const render = () => {
      const raw = input.value.trim(), q = normLatin(raw);
      const out = list.filter(s => !raw || String(s.nomor) === raw || (q && (normLatin(s.namaLatin).includes(q) || normLatin(s.arti).includes(q))) || String(s.nama).includes(raw));
      grid.innerHTML = out.map(s => `<a class="card surah-card" href="${surahHref(s.nomor)}"><span class="surah-no">${s.nomor}</span><span class="surah-info"><b>${escapeHtml(s.namaLatin)}</b><span>${escapeHtml(s.arti)} · ${s.jumlahAyat} ayat · ${escapeHtml(s.tempatTurun)}</span></span><span class="surah-ar" lang="ar">${escapeHtml(s.nama)}</span></a>`).join("") || '<div class="empty" style="grid-column:1/-1">Surah tidak ditemukan.</div>';
      count.textContent = `${out.length} dari ${list.length} surah`;
    };
    input.oninput = render; render();
  }

  /* ---------- BACA SURAH ---------- */
  async function showSurah(n) {
    const hero = document.querySelector(".page-hero");
    if (hero) hero.hidden = true;
    const canonicalPath = surahHref(n);
    try {
      const SITE = ((window.GRADIEND_CONFIG || {}).siteUrl || location.origin).replace(/\/$/, "");
      const canonUrl = SITE + "/" + canonicalPath;
      document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonUrl);
      document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonUrl);
      if (new URLSearchParams(location.search).has("s") && history.replaceState) {
        history.replaceState(null, "", "/" + canonicalPath + location.hash);
      }
    } catch (e) {}

    root.innerHTML = '<div class="empty">Memuat surah...</div>';
    let d; try { d = await api("/surat/" + n); } catch (e) { console.error(e); return showError(() => showSurah(n)); }
    document.title = `Surat ${d.namaLatin}${d.arti ? " (" + d.arti + ")" : ""}: Arab, Latin & Terjemahan | GRADIEND Rohis 62`;
    try {
      const ringkas = strip(d.deskripsi || "").replace(/\s+/g, " ").trim().slice(0, 110);
      const md = `Baca Surat ${d.namaLatin}${d.arti ? " (" + d.arti + ")" : ""}, ${d.jumlahAyat || ""} ayat: teks Arab, tajwid berwarna, Latin, terjemahan Indonesia, dan murottal. ${ringkas}`.replace(/\s+/g, " ").trim().slice(0, 300);
      document.querySelector('meta[name="description"]')?.setAttribute("content", md);
    } catch (e) {}
    const ayat = d.ayat || [], total = ayat.length || d.jumlahAyat;
    const prev = d.suratSebelumnya || (n > 1 ? { nomor: n - 1, namaLatin: "Surah sebelumnya" } : null);
    const next = d.suratSelanjutnya || (n < 114 ? { nomor: n + 1, namaLatin: "Surah berikutnya" } : null);
    const needBismillah = n !== 1 && n !== 9 && !(ayat[0] && plainAr(ayat[0].teksArab).startsWith("بسم الله"));
    const fullSrc = d.audioFull && d.audioFull[QARI];
    const desc = strip(d.deskripsi).trim();

    root.innerHTML = `<a class="back-link" href="quran.html"><i class="fa-solid fa-arrow-left"></i> Semua surah</a>
  <div class="card reader-head">
   <div class="eyebrow">Surah ke-${d.nomor} · ${escapeHtml(d.tempatTurun)} · ${d.jumlahAyat} ayat</div>
   <div class="reader-ar" lang="ar">${escapeHtml(d.nama)}</div>
   <h1>${escapeHtml(d.namaLatin)}</h1><p>${escapeHtml(d.arti)}</p>
   ${desc ? `<details class="reader-desc"><summary>Tentang surah ini</summary><p>${escapeHtml(desc)}</p></details>` : ""}
   ${fullSrc ? `<div class="reader-audio"><small>Murottal surah penuh · ${QARI_NAME}</small><audio id="full-audio" controls preload="none" src="${escapeHtml(fullSrc)}"></audio></div>` : ""}
  </div>
  <div class="card quran-tools"><div class="tool-row">
   <button type="button" class="btn" id="t-tajwid" aria-pressed="true">Tajwid</button>
   <button type="button" class="btn" id="t-latin" aria-pressed="true">Latin</button>
   <button type="button" class="btn" id="t-id" aria-pressed="true">Terjemahan</button>
   <button type="button" class="btn btn-secondary" id="t-tafsir" aria-pressed="false">Tafsir</button>
   <button type="button" class="btn btn-secondary" id="size-down" aria-label="Perkecil teks Arab">A−</button>
   <button type="button" class="btn btn-secondary" id="size-up" aria-label="Perbesar teks Arab">A+</button>
   <label class="jump">Ke ayat <input id="jump" class="input" type="number" inputmode="numeric" min="1" max="${total}" placeholder="1–${total}"></label>
  </div></div>
  <details class="card tj-legend" id="tj-legend" hidden><summary><i class="fa-solid fa-palette"></i> Panduan warna tajwid</summary>
   <div class="tj-grid">${TJ_LEGEND.map(([c, nm, ds]) => `<div class="tj-item"><span class="tj-sw" style="background:var(--tj-${c})"></span><div><b>${nm}</b><span>${ds}</span></div></div>`).join("")}</div>
   <p class="helper">Teks mengikuti Kemenag RI, warna mengikuti data tajwid Quran.com. Huruf tanpa warna dibaca biasa (termasuk izhar). Untuk belajar tajwid, tetap bimbingan guru.</p>
  </details>
  <div class="reader" id="reader">
   ${needBismillah ? '<div class="bismillah" lang="ar">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' : ""}
   <div id="ayat-list">${ayat.map(a => `<article class="card ayah" id="a-${a.nomorAyat}">
    <div class="ayah-top"><span class="ayah-no">${a.nomorAyat}</span><span class="ayah-actions"><button type="button" class="btn btn-secondary ayah-tafsir-btn" data-n="${a.nomorAyat}" aria-expanded="false" aria-controls="tf-${a.nomorAyat}"><i class="fa-solid fa-book-open"></i> Tafsir</button><button type="button" class="icon-btn ayah-play" data-n="${a.nomorAyat}" aria-label="Putar ayat ${a.nomorAyat}"><i class="fa-solid fa-play"></i></button></span></div>
    <div class="ayah-ar" lang="ar" dir="rtl">${escapeHtml(a.teksArab)}</div>
    <div class="ayah-latin">${escapeHtml(a.teksLatin)}</div>
    <div class="ayah-id">${escapeHtml(a.teksIndonesia)}</div>
    <div class="ayah-tafsir" id="tf-${a.nomorAyat}" hidden></div></article>`).join("")}</div>
  </div>
  <div class="reader-nav">
   ${prev ? `<a class="btn btn-secondary" href="${surahHref(prev.nomor)}"><i class="fa-solid fa-chevron-left"></i> ${escapeHtml(prev.namaLatin)}</a>` : "<span></span>"}
   ${next ? `<a class="btn btn-primary" href="${surahHref(next.nomor)}">${escapeHtml(next.namaLatin)} <i class="fa-solid fa-chevron-right"></i></a>` : "<span></span>"}
  </div>
  <p class="helper quran-credit">Teks, terjemahan, dan tafsir: Kementerian Agama RI, melalui equran.id. Warna tajwid: Quran.com.</p>`;

    /* tampilan: tajwid / Latin / terjemahan / ukuran teks */
    const reader = document.getElementById("reader"), tj = document.getElementById("t-tajwid"), tl = document.getElementById("t-latin"), ti = document.getElementById("t-id"), legend = document.getElementById("tj-legend");
    let tjMap = null, tjState = "idle";
    const arEl = num => document.querySelector(`#a-${num} .ayah-ar`);
    const renderArabic = () => {
      const on = !!(prefs.tajwid && tjMap);
      ayat.forEach(a => {
        const el = arEl(a.nomorAyat); if (!el) return;
        const h = on && tjMap[a.nomorAyat] ? colorize(a.teksArab, tjMap[a.nomorAyat]) : null;
        if (h) el.innerHTML = h; else el.textContent = a.teksArab;
      });
      legend.hidden = !on;
    };
    const applyView = () => {
      reader.classList.toggle("hide-latin", !prefs.latin); reader.classList.toggle("hide-id", !prefs.id);
      reader.style.setProperty("--ar", prefs.size + "px");
      tj.textContent = tjState === "loading" ? "Tajwid…" : "Tajwid";
      [[tj, prefs.tajwid], [tl, prefs.latin], [ti, prefs.id]].forEach(([b, on]) => {
        b.setAttribute("aria-pressed", on);
        b.classList.toggle("btn-primary", on);
        b.classList.toggle("btn-secondary", !on);
      });
    };
    async function ensureTajwid() {
      if (tjMap || tjState === "loading") return;
      tjState = "loading"; applyView();
      try { tjMap = await fetchTajwid(n); tjState = "ok"; }
      catch (e) { console.error(e); tjState = "fail"; toast("Warna tajwid belum bisa dimuat. Teks ditampilkan tanpa warna."); }
      applyView(); renderArabic();
    }
    tj.onclick = () => { prefs.tajwid = !prefs.tajwid; savePrefs(); if (prefs.tajwid && tjState === "fail") tjState = "idle"; applyView(); renderArabic(); if (prefs.tajwid) ensureTajwid(); };
    tl.onclick = () => { prefs.latin = !prefs.latin; savePrefs(); applyView(); };
    ti.onclick = () => { prefs.id = !prefs.id; savePrefs(); applyView(); };
    document.getElementById("size-down").onclick = () => { prefs.size = Math.max(22, prefs.size - 4); savePrefs(); applyView(); };
    document.getElementById("size-up").onclick = () => { prefs.size = Math.min(56, prefs.size + 4); savePrefs(); applyView(); };
    applyView();
    if (prefs.tajwid) ensureTajwid();

    /* tafsir per ayat */
    const tfBtnAll = document.getElementById("t-tafsir"); let tfMap = null, tfPromise = null, tfAll = false;
    const ensureTafsir = () => tfMap ? Promise.resolve(tfMap) : (tfPromise || (tfPromise = fetchTafsir(n).then(m => (tfMap = m)).catch(e => { tfPromise = null; throw e; })));
    const tfBox = num => document.getElementById("tf-" + num), tfBtn = num => document.querySelector(`.ayah-tafsir-btn[data-n="${num}"]`);
    function closeTafsir(num) { tfBox(num).hidden = true; tfBtn(num).setAttribute("aria-expanded", "false"); }
    async function openTafsir(num) {
      const box = tfBox(num); tfBtn(num).setAttribute("aria-expanded", "true"); box.hidden = false;
      if (box.dataset.filled) return true;
      box.innerHTML = '<p class="tf-loading">Memuat tafsir...</p>';
      try {
        await ensureTafsir();
        box.innerHTML = '<div class="tf-title">Tafsir Kemenag RI</div>' + (tfMap[num] ? tafsirHtml(tfMap[num]) : '<p class="tf-empty">Tafsir untuk ayat ini belum tersedia.</p>');
        box.dataset.filled = "1"; return true;
      } catch (e) { console.error(e); closeTafsir(num); toast("Tafsir belum bisa dimuat. Periksa koneksi lalu coba lagi."); return false; }
    }
    document.getElementById("ayat-list").addEventListener("click", e => {
      const b = e.target.closest(".ayah-tafsir-btn"); if (!b) return;
      const num = parseInt(b.dataset.n, 10);
      if (b.getAttribute("aria-expanded") === "true") closeTafsir(num); else openTafsir(num);
    });
    tfBtnAll.onclick = async () => {
      tfAll = !tfAll; tfBtnAll.setAttribute("aria-pressed", tfAll); tfBtnAll.classList.toggle("btn-primary", tfAll); tfBtnAll.classList.toggle("btn-secondary", !tfAll);
      if (!tfAll) { ayat.forEach(a => closeTafsir(a.nomorAyat)); return; }
      try { await ensureTafsir(); } catch (e) { console.error(e); toast("Tafsir belum bisa dimuat. Periksa koneksi lalu coba lagi."); tfAll = false; tfBtnAll.setAttribute("aria-pressed", "false"); tfBtnAll.classList.remove("btn-primary"); tfBtnAll.classList.add("btn-secondary"); return; }
      ayat.forEach(a => openTafsir(a.nomorAyat));
    };

    /* lompat ke ayat */
    const jump = document.getElementById("jump");
    const goAyah = v => { const el = document.getElementById("a-" + v); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); else toast("Ayat tidak ditemukan."); };
    jump.onchange = () => { const v = parseInt(jump.value, 10); if (v >= 1 && v <= total) goAyah(v); else toast(`Masukkan angka 1–${total}.`); };
    if (/^#a-\d+$/.test(location.hash)) setTimeout(() => goAyah(location.hash.slice(3)), 150);

    /* audio per ayat */
    const player = new Audio(), fullAudio = document.getElementById("full-audio"); let cur = null;
    const setPlaying = num => {
      document.querySelectorAll(".ayah").forEach(el => {
        const on = String(num) === el.id.slice(2); el.classList.toggle("playing", on);
        el.querySelector(".ayah-play i").className = "fa-solid " + (on ? "fa-pause" : "fa-play");
      });
    };
    function playAyah(num, auto) {
      const a = ayat.find(x => x.nomorAyat === num), src = a && a.audio && a.audio[QARI];
      if (!src) { toast("Audio ayat ini belum tersedia."); return; }
      if (!auto && cur === num && !player.paused) { player.pause(); setPlaying(null); cur = null; return; }
      if (fullAudio) fullAudio.pause();
      cur = num; player.src = src; player.play().catch(() => { toast("Audio gagal diputar."); setPlaying(null); }); setPlaying(num);
      if (auto) document.getElementById("a-" + num)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    player.onended = () => { const nx = cur + 1; if (ayat.some(x => x.nomorAyat === nx)) playAyah(nx, true); else { setPlaying(null); cur = null; } };
    if (fullAudio) fullAudio.onplay = () => { player.pause(); setPlaying(null); cur = null; };
    document.getElementById("ayat-list").addEventListener("click", e => {
      const b = e.target.closest(".ayah-play"); if (b) playAyah(parseInt(b.dataset.n, 10), false);
    });
  }

  const s = window.GRADIEND_SURAH_NO || parseInt(new URLSearchParams(location.search).get("s"), 10);
  if (s >= 1 && s <= 114) showSurah(s); else showList();
});
