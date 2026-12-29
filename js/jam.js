/* Jam WIB + tanggal Masehi dan Hijriah di Beranda.
   Hijriah dibaca dari data/hijriah.json dan berganti saat Magrib (patokan Jakarta). */
(() => {
  const LAT = -6.2088, LNG = 106.8456, HARI = 864e5;

  // wib = objek Date yang sudah digeser +7 jam, dibaca dengan getUTC*
  function hijriah(wib, bulan, maghrib) {
    let hari = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate());
    if (wib.getUTCHours() * 60 + wib.getUTCMinutes() >= maghrib) hari += HARI;
    const b = bulan.filter(x => Date.parse(x.mulai) <= hari).pop();
    if (!b) return "";
    const tgl = (hari - Date.parse(b.mulai)) / HARI + 1;
    if (tgl > 30) return ""; // tabel habis: lebih baik kosong daripada salah
    return `${tgl} ${b.nama} ${b.tahun} H` + (b.isbat === false ? " (perkiraan)" : "");
  }

  if (typeof module !== "undefined") { module.exports = hijriah; return; }

  const box = document.getElementById("jam-hijri");
  if (!box) return;
  const [jam, masehi, hijri] = ["b", "span", "strong"].map(t => box.querySelector(t));
  let bulan = [];
  const tampil = () => {
    const wib = new Date(Date.now() + 7 * 36e5);
    const m = window.GRADIEND_PRAYER.compute(wib.getUTCFullYear(), wib.getUTCMonth() + 1, wib.getUTCDate(), LAT, LNG, 7).maghrib;
    const fmt = o => new Intl.DateTimeFormat("id-ID", Object.assign({ timeZone: "Asia/Jakarta" }, o)).format(new Date());
    jam.textContent = fmt({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }) + " WIB";
    masehi.textContent = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
    hijri.textContent = hijriah(wib, bulan, m);
  };
  box.hidden = false;
  tampil();
  setInterval(tampil, 1000);
  fetch("data/hijriah.json", { cache: "no-cache" }).then(r => r.json()).then(d => { bulan = d.bulan; tampil(); }).catch(() => {});
})();
