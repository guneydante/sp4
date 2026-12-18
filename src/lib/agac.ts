/*
 * Gradyan artırmalı karar ağaçları (LightGBM / XGBoost tarzı), tarayıcıda çalışacak kadar küçük.
 * Kayıp: kareler toplamı. Her ağaç bir önceki ağaçların hatasını düzeltir; yaprak değerleri
 * L2 cezasıyla küçültülür (lambda), öğrenme oranı küçük tutulur. Rastgelelik yok: aynı veri
 * her zaman aynı sonucu verir.
 */

type Dugum = { yaprak: number } | { oz: number; esik: number; sol: Dugum; sag: Dugum };

export type AgacAyar = { agacSayisi: number; derinlik: number; oran: number; minYaprak: number; lambda: number };

const VARSAYILAN: AgacAyar = { agacSayisi: 120, derinlik: 2, oran: 0.1, minYaprak: 3, lambda: 1 };

function agacKur(X: number[][], r: number[], idx: number[], derinlik: number, a: AgacAyar): Dugum {
  const n = idx.length;
  const G = idx.reduce((t, i) => t + r[i], 0);
  const yaprak = { yaprak: G / (n + a.lambda) };
  if (derinlik === 0 || n < 2 * a.minYaprak) return yaprak;
  const temel = (G * G) / (n + a.lambda);
  let enIyi = { kazanc: 1e-12, oz: -1, esik: 0 };
  for (let f = 0; f < X[0].length; f++) {
    const sirali = [...idx].sort((p, q) => X[p][f] - X[q][f]);
    let GL = 0;
    for (let k = 0; k < n - 1; k++) {
      GL += r[sirali[k]];
      const nL = k + 1;
      const v = X[sirali[k]][f];
      const v2 = X[sirali[k + 1]][f];
      if (v === v2 || nL < a.minYaprak || n - nL < a.minYaprak) continue;
      const GR = G - GL;
      const kazanc = (GL * GL) / (nL + a.lambda) + (GR * GR) / (n - nL + a.lambda) - temel;
      if (kazanc > enIyi.kazanc) enIyi = { kazanc, oz: f, esik: (v + v2) / 2 };
    }
  }
  if (enIyi.oz < 0) return yaprak;
  const sol = idx.filter((i) => X[i][enIyi.oz] <= enIyi.esik);
  const sag = idx.filter((i) => X[i][enIyi.oz] > enIyi.esik);
  return {
    oz: enIyi.oz,
    esik: enIyi.esik,
    sol: agacKur(X, r, sol, derinlik - 1, a),
    sag: agacKur(X, r, sag, derinlik - 1, a),
  };
}

function agacTahmin(d: Dugum, x: number[]): number {
  while (!("yaprak" in d)) d = x[d.oz] <= d.esik ? d.sol : d.sag;
  return d.yaprak;
}

/** Ağaç topluluğunu kurar ve tahmin fonksiyonunu döndürür. */
export function artirmaliAgaclar(X: number[][], y: number[], ayar: Partial<AgacAyar> = {}) {
  const a = { ...VARSAYILAN, ...ayar };
  const n = y.length;
  const taban = y.reduce((t, v) => t + v, 0) / n;
  const f = new Array<number>(n).fill(taban);
  const agaclar: Dugum[] = [];
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let m = 0; m < a.agacSayisi; m++) {
    const r = y.map((v, i) => v - f[i]);
    const ag = agacKur(X, r, idx, a.derinlik, a);
    agaclar.push(ag);
    for (let i = 0; i < n; i++) f[i] += a.oran * agacTahmin(ag, X[i]);
  }
  return (x: number[]) => agaclar.reduce((t, ag) => t + a.oran * agacTahmin(ag, x), taban);
}
