/* Jam WIB + tanggal Masehi dan Hijriah di Beranda.
   Hijriah dihitung otomatis dengan kriteria MABIMS (hilal >= 3 derajat, elongasi >= 6,4 derajat)
   dan berganti saat Magrib (patokan Jakarta). Hasil sidang isbat yang berbeda: isi data/hijriah.json.
   Butuh js/astronomy.min.js (astronomy-engine, lisensi MIT) dan js/prayer-times.js. */
(() => {
  const A = typeof module !== "undefined" ? require("./astronomy.min.js") : window.Astronomy;
  const HARI = 864e5;
  const NAMA = ["Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jumadilawal", "Jumadilakhir", "Rajab", "Syakban", "Ramadan", "Syawal", "Zulkaidah", "Zulhijah"];
  const sabang = new A.Observer(5.89, 95.32, 0); // ujung barat Indonesia: hilal paling tinggi

  // Apakah hilal sudah memenuhi syarat saat matahari terbenam pada tanggal ini?
  function hilalTerlihat(hari) {
    const siang = new Date(hari + 5 * 36e5); // 12.00 WIB
    const terbenam = A.SearchRiseSet(A.Body.Sun, sabang, -1, siang, 1);
    const eq = A.Equator(A.Body.Moon, terbenam, sabang, true, true);
    const tinggi = A.Horizon(terbenam, sabang, eq.ra, eq.dec, "normal").altitude;
    const elongasi = A.AngleBetween(A.GeoVector(A.Body.Sun, terbenam, true), A.GeoVector(A.Body.Moon, terbenam, true));
    return tinggi >= 3 && elongasi >= 6.4;
  }

  // Mulai dari 1 Rajab 1448 H lalu maju bulan demi bulan sampai bulan yang memuat "hari"
  const cache = new Map();
  function cari(hari, isbat) {
    let mulai = Date.parse("2026-12-10"), bulan = 6, tahun = 1448;
    if (hari < mulai) return null;
    for (;;) {
      const b2 = (bulan + 1) % 12, t2 = tahun + (bulan === 11 ? 1 : 0);
      let berikut = Date.parse(isbat[`${t2}-${b2 + 1}`] || "");
      if (!berikut) {
        if (!cache.has(mulai)) cache.set(mulai, mulai + (hilalTerlihat(mulai + 28 * HARI) ? 29 : 30) * HARI);
        berikut = cache.get(mulai);
      }
      if (hari < berikut) return { tgl: (hari - mulai) / HARI + 1, bulan, tahun };
      mulai = berikut; bulan = b2; tahun = t2;
    }
  }

  // wib = objek Date yang sudah digeser +7 jam, dibaca dengan getUTC*
  function hijriah(wib, isbat, maghrib) {
    let hari = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate());
    if (wib.getUTCHours() * 60 + wib.getUTCMinutes() >= maghrib) hari += HARI;
    const h = cari(hari, isbat);
    if (!h) return "";
    const perluIsbat = [8, 9, 11].includes(h.bulan) && !isbat[`${h.tahun}-${h.bulan + 1}`];
    return `${h.tgl} ${NAMA[h.bulan]} ${h.tahun} H` + (perluIsbat ? " (perkiraan)" : "");
  }

  if (typeof module !== "undefined") { module.exports = { hijriah, cari }; return; }

  const box = document.getElementById("jam-hijri");
  if (!box) return;
  const [jam, masehi, hijri] = ["b", "span", "strong"].map(t => box.querySelector(t));
  let isbat = {};

  // Koreksi -1 / +1 hari. Tersimpan di perangkat ini saja dan hilang sendiri saat bulan Hijriah berganti.
  let koreksi = { bulan: "", n: 0 };
  try { koreksi = JSON.parse(localStorage.getItem("koreksiHijri")) || koreksi; } catch (e) {}
  let bulanIni = "";
  const tombol = [...box.querySelectorAll("button")];
  tombol.forEach(btn => btn.addEventListener("click", () => {
    const n = Number(btn.dataset.geser);
    koreksi = { bulan: bulanIni, n: koreksi.bulan === bulanIni && koreksi.n === n ? 0 : n }; // ketuk lagi = batal
    try { localStorage.setItem("koreksiHijri", JSON.stringify(koreksi)); } catch (e) {}
    tampil();
  }));
  const tampil = () => {
    const wib = new Date(Date.now() + 7 * 36e5);
    const m = window.GRADIEND_PRAYER.compute(wib.getUTCFullYear(), wib.getUTCMonth() + 1, wib.getUTCDate(), -6.2088, 106.8456, 7).maghrib;
    const fmt = o => new Intl.DateTimeFormat("id-ID", Object.assign({ timeZone: "Asia/Jakarta" }, o)).format(new Date());
    jam.textContent = fmt({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }) + " WIB";
    masehi.textContent = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
    // bulan acuan memakai tanggal asli (belum dikoreksi), supaya koreksi tidak ikut terbawa ke bulan depan
    const h = cari(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) + (wib.getUTCHours() * 60 + wib.getUTCMinutes() >= m ? HARI : 0), isbat);
    bulanIni = h ? `${h.tahun}-${h.bulan + 1}` : "";
    const n = koreksi.bulan === bulanIni ? koreksi.n : 0;
    hijri.textContent = hijriah(new Date(wib.getTime() + n * HARI), isbat, m);
    tombol.forEach(btn => btn.setAttribute("aria-pressed", Number(btn.dataset.geser) === n));
  };
  box.hidden = false;
  tampil();
  setInterval(tampil, 1000);
  fetch("data/hijriah.json", { cache: "no-cache" }).then(r => r.json()).then(d => { isbat = d.isbat || {}; tampil(); }).catch(() => {});
})();
