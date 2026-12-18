/*
 * Türkiye takvimi: resmî tatiller ve dinî bayramlar. Gelecek tahmininde "dış etken" olarak
 * her dönemin (gün, hafta, ay, çeyrek) tatil günü ve iş günü sayısı kullanılır.
 * Dinî bayramların ilk günleri Diyanet takvimine göre; tablo dışındaki yıllarda takvim
 * etkeni kullanılmaz.
 */

const GUN = 86400000;
const gun = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / GUN);

/** Ramazan Bayramı ilk günü (ay, gün). */
const RAMAZAN: Record<number, [number, number]> = {
  2014: [7, 28], 2015: [7, 17], 2016: [7, 5], 2017: [6, 25], 2018: [6, 15], 2019: [6, 4],
  2020: [5, 24], 2021: [5, 13], 2022: [5, 2], 2023: [4, 21], 2024: [4, 10], 2025: [3, 30],
  2026: [3, 20], 2027: [3, 9], 2028: [2, 26], 2029: [2, 14], 2030: [2, 5],
};
/** Kurban Bayramı ilk günü (ay, gün). */
const KURBAN: Record<number, [number, number]> = {
  2014: [10, 4], 2015: [9, 24], 2016: [9, 12], 2017: [9, 1], 2018: [8, 21], 2019: [8, 11],
  2020: [7, 31], 2021: [7, 20], 2022: [7, 9], 2023: [6, 28], 2024: [6, 16], 2025: [6, 6],
  2026: [5, 27], 2027: [5, 16], 2028: [5, 5], 2029: [4, 24], 2030: [4, 13],
};
export const TAKVIM_ILK = gun(2014, 1, 1);
export const TAKVIM_SON = gun(2030, 12, 31);

/** Gün numarası -> tatil ağırlığı (1 tam gün, 0,5 arife / 28 Ekim). */
const tatiller = (() => {
  const h = new Map<number, number>();
  const ekle = (g: number, w: number) => h.set(g, Math.max(h.get(g) ?? 0, w));
  for (let y = 2014; y <= 2030; y++) {
    for (const [m, d] of [[1, 1], [4, 23], [5, 1], [5, 19], [8, 30], [10, 29]]) ekle(gun(y, m, d), 1);
    if (y >= 2017) ekle(gun(y, 7, 15), 1);
    ekle(gun(y, 10, 28), 0.5);
    const r = gun(y, ...RAMAZAN[y]);
    ekle(r - 1, 0.5);
    for (let i = 0; i < 3; i++) ekle(r + i, 1);
    const k = gun(y, ...KURBAN[y]);
    ekle(k - 1, 0.5);
    for (let i = 0; i < 4; i++) ekle(k + i, 1);
  }
  return h;
})();

/** [ilk, son) gün aralığında hafta içine düşen tatil günleri ve kalan iş günleri. */
export function takvimSay(ilk: number, son: number): { tatil: number; isGunu: number } | null {
  if (ilk < TAKVIM_ILK || son - 1 > TAKVIM_SON) return null;
  let tatil = 0;
  let haftaIci = 0;
  for (let g = ilk; g < son; g++) {
    const hg = new Date(g * GUN).getUTCDay();
    if (hg === 0 || hg === 6) continue;
    haftaIci++;
    tatil += tatiller.get(g) ?? 0;
  }
  return { tatil, isGunu: haftaIci - tatil };
}
