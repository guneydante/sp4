// Saf TypeScript istatistik fonksiyonları. Hepsi tarayıcıda çalışır, dış bağımlılık yok.

export function toplam(a: number[]): number {
  let s = 0;
  for (const v of a) s += v;
  return s;
}

export function ortalama(a: number[]): number {
  return a.length ? toplam(a) / a.length : NaN;
}

export function varyans(a: number[]): number {
  const n = a.length;
  if (n < 2) return NaN;
  const m = ortalama(a);
  let s = 0;
  for (const v of a) s += (v - m) ** 2;
  return s / (n - 1);
}

export function stdSapma(a: number[]): number {
  return Math.sqrt(varyans(a));
}

/** Doğrusal ara değerli yüzdelik (Excel YÜZDEBİRLİK.DHL ile aynı, tip 7). */
export function yuzdelik(a: number[], p: number): number {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const h = (s.length - 1) * p;
  const alt = Math.floor(h);
  const ust = Math.ceil(h);
  return s[alt] + (h - alt) * (s[ust] - s[alt]);
}

export type Tanimlayici = {
  n: number;
  ortalama: number;
  medyan: number;
  stdSapma: number;
  min: number;
  q1: number;
  q3: number;
  max: number;
  carpiklik: number;
  basiklik: number;
  degiskenlikKatsayisi: number;
};

export function tanimlayici(a: number[]): Tanimlayici {
  const n = a.length;
  const m = ortalama(a);
  const sd = stdSapma(a);
  let m3 = 0;
  let m4 = 0;
  for (const v of a) {
    m3 += (v - m) ** 3;
    m4 += (v - m) ** 4;
  }
  // Örneklem düzeltmeli çarpıklık ve fazla basıklık (Excel ÇARPIKLIK / BASIKLIK)
  const carpiklik = n > 2 ? ((n / ((n - 1) * (n - 2))) * m3) / sd ** 3 : NaN;
  const basiklik =
    n > 3
      ? ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * (m4 / sd ** 4) -
        (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))
      : NaN;
  return {
    n,
    ortalama: m,
    medyan: yuzdelik(a, 0.5),
    stdSapma: sd,
    min: n ? Math.min(...a) : NaN,
    q1: yuzdelik(a, 0.25),
    q3: yuzdelik(a, 0.75),
    max: n ? Math.max(...a) : NaN,
    carpiklik,
    basiklik,
    degiskenlikKatsayisi: m !== 0 ? (sd / Math.abs(m)) * 100 : NaN,
  };
}

// ---------- Dağılım fonksiyonları ----------

function lnGamma(x: number): number {
  const c = [
    76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5,
  ];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (const ci of c) ser += ci / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betaSurekliKesir(a: number, b: number, x: number): number {
  const MAKS = 300;
  const EPS = 3e-14;
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAKS; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** Düzenlenmiş tamamlanmamış beta fonksiyonu I_x(a, b). */
export function tamamlanmamisBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    lnGamma(a + b) -
      lnGamma(a) -
      lnGamma(b) +
      a * Math.log(x) +
      b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) return (bt * betaSurekliKesir(a, b, x)) / a;
  return 1 - (bt * betaSurekliKesir(b, a, 1 - x)) / b;
}

/** t dağılımı için çift kuyruklu p-değeri. */
export function tIkiKuyrukP(t: number, sd: number): number {
  if (!isFinite(t)) return 0;
  return tamamlanmamisBeta(sd / (sd + t * t), sd / 2, 0.5);
}

/** F dağılımı için sağ kuyruk p-değeri. */
export function fSagKuyrukP(f: number, d1: number, d2: number): number {
  if (!isFinite(f)) return 0;
  if (f <= 0) return 1;
  return tamamlanmamisBeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
}

/** Çift kuyruklu güven aralığı için t kritik değeri (ör. %95 için alfa=0.05). */
export function tKritik(alfa: number, sd: number): number {
  let alt = 0;
  let ust = 1000;
  for (let i = 0; i < 200; i++) {
    const orta = (alt + ust) / 2;
    if (tIkiKuyrukP(orta, sd) > alfa) alt = orta;
    else ust = orta;
  }
  return (alt + ust) / 2;
}

const Z_975 = 1.959963984540054;

// ---------- Korelasyon ----------

export type Korelasyon = {
  r: number;
  p: number;
  n: number;
  gaAlt: number;
  gaUst: number;
};

export function pearson(x: number[], y: number[]): Korelasyon {
  const n = x.length;
  const mx = ortalama(x);
  const my = ortalama(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
  return korelasyonSonucu(r, n);
}

function korelasyonSonucu(rHam: number, n: number): Korelasyon {
  const r = Math.max(-1, Math.min(1, rHam));
  if (!isFinite(r) || n < 3) return { r, p: NaN, n, gaAlt: NaN, gaUst: NaN };
  const sd = n - 2;
  const t = Math.abs(r) >= 1 ? Infinity : r * Math.sqrt(sd / (1 - r * r));
  const p = tIkiKuyrukP(t, sd);
  // Fisher z dönüşümü ile %95 güven aralığı
  let gaAlt = NaN;
  let gaUst = NaN;
  if (n > 3 && Math.abs(r) < 1) {
    const z = Math.atanh(r);
    const se = 1 / Math.sqrt(n - 3);
    gaAlt = Math.tanh(z - Z_975 * se);
    gaUst = Math.tanh(z + Z_975 * se);
  }
  return { r, p, n, gaAlt, gaUst };
}

/** Eşit değerlere ortalama sıra veren sıralama. */
export function siralar(a: number[]): number[] {
  const idx = a.map((v, i) => [v, i] as const).sort((p, q) => p[0] - q[0]);
  const s = new Array<number>(a.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const ort = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) s[idx[k][1]] = ort;
    i = j + 1;
  }
  return s;
}

export function spearman(x: number[], y: number[]): Korelasyon {
  const r = pearson(siralar(x), siralar(y)).r;
  const n = x.length;
  const sonuc = korelasyonSonucu(r, n);
  // Spearman için Fisher aralığında Bonett-Wright düzeltmesi: se = sqrt((1 + r²/2)/(n-3))
  if (n > 3 && Math.abs(r) < 1) {
    const z = Math.atanh(r);
    const se = Math.sqrt((1 + (r * r) / 2) / (n - 3));
    sonuc.gaAlt = Math.tanh(z - Z_975 * se);
    sonuc.gaUst = Math.tanh(z + Z_975 * se);
  }
  return sonuc;
}

// ---------- Regresyon ----------

export type ModelTuru =
  | "dogrusal"
  | "polinom2"
  | "polinom3"
  | "logaritmik"
  | "ustel";

/** Arayüzde görünen sade adlar. */
export const MODEL_ADLARI: Record<ModelTuru, string> = {
  dogrusal: "İstikrarlı büyüme",
  polinom2: "Doyum noktası",
  polinom3: "Durup yeniden büyüme",
  logaritmik: "Azalan getiri",
  ustel: "Hızlanan büyüme",
};

/** Teknik adlar ve tek cümlelik iş dili açıklaması. */
export const MODEL_TEKNIK: Record<ModelTuru, { ad: string; aciklama: string }> =
  {
    dogrusal: {
      ad: "Doğrusal regresyon",
      aciklama: "Her ek birim hep aynı katkıyı yapar.",
    },
    polinom2: {
      ad: "2. derece polinom",
      aciklama:
        "Bir noktadan sonra yeni birim eskisi kadar katkı yapmaz.",
    },
    polinom3: {
      ad: "3. derece polinom",
      aciklama: "Büyüme bir süre durur, sonra yeniden başlar.",
    },
    logaritmik: {
      ad: "Logaritmik",
      aciklama: "İlk birimler çok, sonrakiler giderek az katkı yapar.",
    },
    ustel: {
      ad: "Üstel",
      aciklama: "Her ek birim bir öncekinden daha çok katkı yapar.",
    },
  };

export type Katsayi = {
  ad: string;
  deger: number;
  stdHata: number;
  t: number;
  p: number;
};

export type Regresyon = {
  tur: ModelTuru;
  n: number;
  katsayilar: Katsayi[];
  r2: number;
  duzeltilmisR2: number;
  f: number;
  fP: number;
  rmse: number;
  denklem: string;
  tahmin: (x: number) => number;
  tahminler: number[];
  artiklar: number[];
  cook: number[];
  /** Model için kullanılamayan nokta sayısı (ör. log için x ≤ 0). */
  dislanan: number;
  /** Modelin kullandığı noktaların asıl dizideki sıraları. */
  kullanilanIndeksler: number[];
  /** Katsayıların kovaryans matrisi (dönüştürülmüş ölçekte). */
  kovaryans: number[][];
  hata?: string;
};

function tersMatris(a: number[][]): number[][] | null {
  const n = a.length;
  const m = a.map((satir, i) => [
    ...satir,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  for (let s = 0; s < n; s++) {
    let pivot = s;
    for (let i = s + 1; i < n; i++)
      if (Math.abs(m[i][s]) > Math.abs(m[pivot][s])) pivot = i;
    if (Math.abs(m[pivot][s]) < 1e-12) return null;
    [m[s], m[pivot]] = [m[pivot], m[s]];
    const d = m[s][s];
    for (let j = 0; j < 2 * n; j++) m[s][j] /= d;
    for (let i = 0; i < n; i++) {
      if (i === s) continue;
      const k = m[i][s];
      if (k === 0) continue;
      for (let j = 0; j < 2 * n; j++) m[i][j] -= k * m[s][j];
    }
  }
  return m.map((satir) => satir.slice(n));
}

export type EkkSonucu = {
  beta: number[];
  xtxTers: number[][];
  tahmin: number[];
  artik: number[];
  sse: number;
};

/** En küçük kareler. X satırları tasarım vektörleridir (sabit terim dahil). */
export function ekk(X: number[][], y: number[]): EkkSonucu | null {
  const p = X[0].length;
  const xtx = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const xty = new Array<number>(p).fill(0);
  for (let i = 0; i < X.length; i++) {
    for (let a = 0; a < p; a++) {
      xty[a] += X[i][a] * y[i];
      for (let b = 0; b < p; b++) xtx[a][b] += X[i][a] * X[i][b];
    }
  }
  const ters = tersMatris(xtx);
  if (!ters) return null;
  const beta = ters.map((satir) =>
    satir.reduce((s, v, j) => s + v * xty[j], 0),
  );
  const tahmin = X.map((satir) =>
    satir.reduce((s, v, j) => s + v * beta[j], 0),
  );
  const artik = y.map((v, i) => v - tahmin[i]);
  const sse = artik.reduce((s, v) => s + v * v, 0);
  return { beta, xtxTers: ters, tahmin, artik, sse };
}

function sayiYaz(v: number): string {
  const a = Math.abs(v);
  const s =
    a !== 0 && (a < 0.001 || a >= 1e6)
      ? v.toExponential(3)
      : Number(v.toPrecision(4)).toString();
  return s.replace(".", ",");
}

function terim(katsayi: number, ek: string, ilk: boolean): string {
  const isaret = katsayi < 0 ? "−" : "+";
  const deger = sayiYaz(Math.abs(katsayi)) + ek;
  if (ilk) return (katsayi < 0 ? "−" : "") + deger;
  return ` ${isaret} ${deger}`;
}

export function regresyon(
  xHam: number[],
  yHam: number[],
  tur: ModelTuru,
): Regresyon {
  // Modelin tanımlı olduğu noktaları seç
  const kullanilan: number[] = [];
  for (let i = 0; i < xHam.length; i++) {
    if (tur === "logaritmik" && !(xHam[i] > 0)) continue;
    if (tur === "ustel" && !(yHam[i] > 0)) continue;
    kullanilan.push(i);
  }
  const x = kullanilan.map((i) => xHam[i]);
  const y = kullanilan.map((i) => yHam[i]);
  const n = x.length;
  const derece = tur === "polinom2" ? 2 : tur === "polinom3" ? 3 : 1;
  const p = derece + 1;

  const bos: Regresyon = {
    tur,
    n,
    katsayilar: [],
    r2: NaN,
    duzeltilmisR2: NaN,
    f: NaN,
    fP: NaN,
    rmse: NaN,
    denklem: "",
    tahmin: () => NaN,
    tahminler: [],
    artiklar: [],
    cook: [],
    dislanan: xHam.length - n,
    kullanilanIndeksler: kullanilan,
    kovaryans: [],
  };
  if (n < p + 2) {
    return {
      ...bos,
      hata: `Bu model için en az ${p + 2} uygun nokta gerekir.`,
    };
  }

  const ozellik = (v: number): number[] => {
    if (tur === "logaritmik") return [1, Math.log(v)];
    if (derece === 1) return [1, v];
    return Array.from({ length: p }, (_, k) => v ** k);
  };
  const X = x.map(ozellik);
  const yDonusmus = tur === "ustel" ? y.map((v) => Math.log(v)) : y;
  const sonuc = ekk(X, yDonusmus);
  if (!sonuc) {
    return {
      ...bos,
      hata: "X değerleri birbirine çok yakın; model hesaplanamadı.",
    };
  }

  const sd = n - p;
  const s2 = sonuc.sse / sd;
  const yOrt = ortalama(yDonusmus);
  const sst = yDonusmus.reduce((s, v) => s + (v - yOrt) ** 2, 0);
  const r2 = sst > 0 ? 1 - sonuc.sse / sst : NaN;
  const duzeltilmisR2 = 1 - ((1 - r2) * (n - 1)) / sd;
  const f = (sst - sonuc.sse) / (p - 1) / s2;
  const fP = fSagKuyrukP(f, p - 1, sd);

  const adlar =
    tur === "logaritmik"
      ? ["a (sabit)", "b · ln(x)"]
      : tur === "ustel"
        ? ["ln(a)", "b"]
        : ["Sabit", "x", "x²", "x³"].slice(0, p);
  const katsayilar: Katsayi[] = sonuc.beta.map((b, j) => {
    const se = Math.sqrt(s2 * sonuc.xtxTers[j][j]);
    const t = b / se;
    return {
      ad: adlar[j],
      deger: b,
      stdHata: se,
      t,
      p: tIkiKuyrukP(Math.abs(t), sd),
    };
  });

  // Kaldıraç (hat) ve Cook mesafesi
  const cook = X.map((satir, i) => {
    let h = 0;
    for (let a = 0; a < p; a++)
      for (let b = 0; b < p; b++)
        h += satir[a] * sonuc.xtxTers[a][b] * satir[b];
    const e = sonuc.artik[i];
    return h < 1 ? ((e * e) / (p * s2)) * (h / (1 - h) ** 2) : Infinity;
  });

  const b = sonuc.beta;
  let tahmin: (v: number) => number;
  let denklem: string;
  if (tur === "logaritmik") {
    tahmin = (v) => (v > 0 ? b[0] + b[1] * Math.log(v) : NaN);
    denklem = `y = ${terim(b[0], "", true)}${terim(b[1], " · ln(x)", false)}`;
  } else if (tur === "ustel") {
    const a = Math.exp(b[0]);
    tahmin = (v) => a * Math.exp(b[1] * v);
    denklem = `y = ${sayiYaz(a)} · e^(${sayiYaz(b[1])} · x)`;
  } else {
    tahmin = (v) => b.reduce((s, k, j) => s + k * v ** j, 0);
    const parcalar = [...b]
      .map((k, j) => ({ k, j }))
      .reverse()
      .map(({ k, j }, sira) =>
        terim(
          k,
          j === 0 ? "" : j === 1 ? "x" : j === 2 ? "x²" : "x³",
          sira === 0,
        ),
      );
    denklem = `y = ${parcalar.join("")}`;
  }

  const tahminler = x.map(tahmin);
  const artiklar = y.map((v, i) => v - tahminler[i]);
  const sseAsil = artiklar.reduce((s, v) => s + v * v, 0);
  const rmse = Math.sqrt(sseAsil / n);
  // Modeller karşılaştırılabilsin diye R² her zaman asıl Y ölçeğinde raporlanır
  let r2Rapor = r2;
  let duzR2Rapor = duzeltilmisR2;
  if (tur === "ustel") {
    const yo = ortalama(y);
    const sstAsil = y.reduce((s, v) => s + (v - yo) ** 2, 0);
    r2Rapor = sstAsil > 0 ? 1 - sseAsil / sstAsil : NaN;
    duzR2Rapor = 1 - ((1 - r2Rapor) * (n - 1)) / sd;
  }

  return {
    tur,
    n,
    katsayilar,
    r2: r2Rapor,
    duzeltilmisR2: duzR2Rapor,
    f,
    fP,
    rmse,
    denklem,
    tahmin,
    tahminler,
    artiklar,
    cook,
    dislanan: xHam.length - n,
    kullanilanIndeksler: kullanilan,
    kovaryans: sonuc.xtxTers.map((satir) => satir.map((v) => v * s2)),
  };
}

// ---------- Bir birim daha: marjinal getiri ----------

export type Aralik = { deger: number; alt: number; ust: number };

export type MarjinalSonuc = {
  /** Düz çizgiye göre 1 birim artışın ortalama etkisi ve %95 aralığı. */
  ortalama: Aralik;
  p: number;
  n: number;
  /** Getiri seviyeye göre değişiyor mu? (ikinci derece terimin anlamlılığına göre) */
  egilim: "azalan" | "artan" | "sabit";
  egrilikP: number;
  /** Küçük, orta, büyük seviyede 1 birim artışın etkisi (ikinci derece modelden). */
  kademeler: (Aralik & { x: number; ad: string })[];
  xMin: number;
  xMax: number;
};

function dogrusalBirlesim(reg: Regresyon, c: number[], guven = 0.95): Aralik {
  const deger = c.reduce((t, ci, j) => t + ci * reg.katsayilar[j].deger, 0);
  let v = 0;
  for (let a = 0; a < c.length; a++)
    for (let b = 0; b < c.length; b++) v += c[a] * reg.kovaryans[a][b] * c[b];
  const yaricap =
    tKritik(1 - guven, reg.n - reg.katsayilar.length) *
    Math.sqrt(Math.max(v, 0));
  return { deger, alt: deger - yaricap, ust: deger + yaricap };
}

/**
 * Girdi 1 birim artınca sonuç ne kadar değişir? Düz çizginin eğimi ortalama etkiyi,
 * ikinci derece eğri de bu etkinin seviyeye göre azalıp azalmadığını verir.
 * Aralıklar katsayı kovaryansından (t dağılımı, %95) hesaplanır.
 */
export function marjinalGetiri(x: number[], y: number[]): MarjinalSonuc | null {
  const d = regresyon(x, y, "dogrusal");
  if (d.hata) return null;
  const ortalamaEtki = dogrusalBirlesim(d, [0, 1]);
  const q = regresyon(x, y, "polinom2");
  const egrilikP = q.hata ? NaN : q.katsayilar[2].p;
  const egilim: MarjinalSonuc["egilim"] =
    q.hata || !(egrilikP < 0.05)
      ? "sabit"
      : q.katsayilar[2].deger < 0
        ? "azalan"
        : "artan";
  const seviyeler: [number, string][] = [
    [yuzdelik(x, 0.25), "Küçük"],
    [yuzdelik(x, 0.5), "Orta"],
    [yuzdelik(x, 0.75), "Büyük"],
  ];
  const kademeler = q.hata
    ? []
    : seviyeler.map(([xv, ad]) => ({
        x: xv,
        ad,
        ...dogrusalBirlesim(q, [0, 1, 2 * xv + 1]),
      }));
  return {
    ortalama: ortalamaEtki,
    p: d.katsayilar[1].p,
    n: d.n,
    egilim,
    egrilikP,
    kademeler,
    xMin: Math.min(...x),
    xMax: Math.max(...x),
  };
}

/**
 * Şu anki seviyeden k birim artışın beklenen etkisi. Getiri seviyeye göre değişiyorsa
 * ikinci derece eğri, değişmiyorsa düz çizgi kullanılır.
 */
export function artisEtkisi(
  x: number[],
  y: number[],
  baslangic: number,
  artis: number,
  egilim: MarjinalSonuc["egilim"],
): Aralik | null {
  if (egilim === "sabit") {
    const d = regresyon(x, y, "dogrusal");
    return d.hata ? null : dogrusalBirlesim(d, [0, artis]);
  }
  const q = regresyon(x, y, "polinom2");
  if (q.hata) return null;
  const son = baslangic + artis;
  return dogrusalBirlesim(q, [0, artis, son * son - baslangic * baslangic]);
}

export type EnKarliSonuc =
  | { tur: "bulundu"; sayi: number; sonEkGetiri: number; sonrakiGetiri: number }
  | { tur: "hepsi"; ust: number }
  | { tur: "hic" }
  | { tur: "belirsiz" };

/**
 * Bir birim daha eklemek, maliyetinden fazla getirdiği sürece kârlıdır.
 * Getiri azalıyorsa (ikinci derece eğri) bu, getirinin maliyetin altına indiği noktadır.
 * Azalma yoksa düz çizginin eğimi aralığıyla maliyet karşılaştırılır; o durumda
 * veri bir en iyi sayı göstermez. Sonuç verideki aralığın dışına çıkmaz.
 */
export function enKarliSayi(
  x: number[],
  y: number[],
  maliyet: number,
): EnKarliSonuc | null {
  const m = marjinalGetiri(x, y);
  if (!m) return null;
  const bas = Math.ceil(m.xMin);
  const son = Math.floor(m.xMax);
  if (m.egilim === "azalan") {
    const q = regresyon(x, y, "polinom2");
    const [, b1, b2] = q.katsayilar.map((k) => k.deger);
    const ek = (n: number) => b1 + b2 * (2 * n + 1); // n'den n+1'e geçişin getirisi
    if (ek(bas) < maliyet) return { tur: "hic" };
    for (let n = bas; n < son; n++) {
      if (ek(n) < maliyet)
        return {
          tur: "bulundu",
          sayi: n,
          sonEkGetiri: ek(n - 1),
          sonrakiGetiri: ek(n),
        };
    }
    return { tur: "hepsi", ust: son };
  }
  if (m.ortalama.alt > maliyet) return { tur: "hepsi", ust: son };
  if (m.ortalama.ust < maliyet) return { tur: "hic" };
  return { tur: "belirsiz" };
}

// ---------- Aykırı değerler ----------

export type AykiriSonuc = {
  /** IQR kuralına göre X veya Y'de aykırı olan noktalar. */
  iqr: Set<number>;
  /** Cook mesafesi 4/n eşiğini aşan, modeli fazla etkileyen noktalar. */
  etkili: Set<number>;
  cookEsik: number;
  xSinir: [number, number];
  ySinir: [number, number];
};

export function aykiriDegerler(
  x: number[],
  y: number[],
  reg: Regresyon,
): AykiriSonuc {
  const sinir = (a: number[]): [number, number] => {
    const q1 = yuzdelik(a, 0.25);
    const q3 = yuzdelik(a, 0.75);
    const iqr = q3 - q1;
    return [q1 - 1.5 * iqr, q3 + 1.5 * iqr];
  };
  const xSinir = sinir(x);
  const ySinir = sinir(y);
  const iqr = new Set<number>();
  x.forEach((v, i) => {
    if (v < xSinir[0] || v > xSinir[1] || y[i] < ySinir[0] || y[i] > ySinir[1])
      iqr.add(i);
  });
  const cookEsik = 4 / Math.max(reg.n, 1);
  const etkili = new Set<number>();
  reg.cook.forEach((d, j) => {
    if (d > cookEsik) etkili.add(reg.kullanilanIndeksler[j]);
  });
  return { iqr, etkili, cookEsik, xSinir, ySinir };
}

// ---------- Frekans ----------

export type FrekansSatiri = {
  etiket: string;
  alt?: number;
  ust?: number;
  sayi: number;
  yuzde: number;
  kumulatifYuzde: number;
};

/** Sayısal veri için Sturges kuralıyla sınıf aralıkları. */
export function sayisalFrekans(
  a: number[],
  sinifSayisi?: number,
): FrekansSatiri[] {
  const n = a.length;
  if (!n) return [];
  const min = Math.min(...a);
  const max = Math.max(...a);
  if (min === max) {
    return [
      {
        etiket: sayiYaz(min),
        alt: min,
        ust: max,
        sayi: n,
        yuzde: 100,
        kumulatifYuzde: 100,
      },
    ];
  }
  const k = sinifSayisi ?? Math.max(3, Math.ceil(Math.log2(n) + 1));
  const genislik = (max - min) / k;
  const sayilar = new Array<number>(k).fill(0);
  for (const v of a) {
    let i = Math.floor((v - min) / genislik);
    if (i >= k) i = k - 1;
    sayilar[i]++;
  }
  let kum = 0;
  return sayilar.map((s, i) => {
    kum += s;
    const alt = min + i * genislik;
    const ust = alt + genislik;
    return {
      etiket: `${sayiYaz(alt)} - ${sayiYaz(ust)}`,
      alt,
      ust,
      sayi: s,
      yuzde: (s / n) * 100,
      kumulatifYuzde: (kum / n) * 100,
    };
  });
}

/** Kategorik veri için frekans tablosu (çoktan aza). */
export function kategorikFrekans(a: string[]): FrekansSatiri[] {
  const sayac = new Map<string, number>();
  for (const v of a) sayac.set(v, (sayac.get(v) ?? 0) + 1);
  const n = a.length;
  let kum = 0;
  return [...sayac.entries()]
    .sort((p, q) => q[1] - p[1])
    .map(([etiket, sayi]) => {
      kum += sayi;
      return {
        etiket,
        sayi,
        yuzde: (sayi / n) * 100,
        kumulatifYuzde: (kum / n) * 100,
      };
    });
}

// ---------- Verimlilik ----------

export type VerimlilikSatiri = {
  indeks: number;
  oran: number;
  /** En verimli birime göre yüzde (tek girdi, tek çıktı CCR/DEA skoru). */
  goreliVerimlilik: number;
  sira: number;
  sinirda: boolean;
  bolge: "Yıldız" | "Küçük ölçek" | "Büyük ölçek" | "Geliştirilmeli";
};

/**
 * X girdi (az olması iyi), Y çıktı (çok olması iyi) kabul edilir.
 * - Oran: Y / X
 * - Göreli verimlilik: oran / en yüksek oran × 100
 * - Sınır (Pareto): daha az girdiyle daha çok çıktı üreten başka birim yoksa sınırdadır.
 * - Bölge: ortalamalara göre dört bölge.
 */
export function verimlilik(
  x: number[],
  y: number[],
): {
  satirlar: VerimlilikSatiri[];
  sinirIndeksleri: number[];
  xOrt: number;
  yOrt: number;
  dislanan: number;
} {
  const gecerli = x.map((_, i) => i).filter((i) => x[i] > 0);
  const oranlar = new Map(gecerli.map((i) => [i, y[i] / x[i]]));
  const maks = Math.max(...oranlar.values());
  const xOrt = ortalama(x);
  const yOrt = ortalama(y);

  // Pareto sınırı: x'e göre artan sırada, y'nin şimdiye kadarki en büyüğünü aşan noktalar
  const sirali = x.map((_, i) => i).sort((a, b) => x[a] - x[b] || y[b] - y[a]);
  const sinirIndeksleri: number[] = [];
  let enIyiY = -Infinity;
  for (const i of sirali) {
    if (y[i] > enIyiY) {
      sinirIndeksleri.push(i);
      enIyiY = y[i];
    }
  }
  const sinirKume = new Set(sinirIndeksleri);

  const satirlar: VerimlilikSatiri[] = gecerli
    .map((i) => {
      const oran = oranlar.get(i)!;
      const azGirdi = x[i] <= xOrt;
      const cokCikti = y[i] >= yOrt;
      const bolge: VerimlilikSatiri["bolge"] =
        azGirdi && cokCikti
          ? "Yıldız"
          : !azGirdi && cokCikti
            ? "Büyük ölçek"
            : azGirdi
              ? "Küçük ölçek"
              : "Geliştirilmeli";
      return {
        indeks: i,
        oran,
        goreliVerimlilik: maks > 0 ? (oran / maks) * 100 : NaN,
        sira: 0,
        sinirda: sinirKume.has(i),
        bolge,
      };
    })
    .sort((a, b) => b.oran - a.oran);
  satirlar.forEach((s, k) => (s.sira = k + 1));

  return {
    satirlar,
    sinirIndeksleri,
    xOrt,
    yOrt,
    dislanan: x.length - gecerli.length,
  };
}

// ---------- Yorum yardımcıları ----------

export function iliskiGucu(r: number): string {
  const a = Math.abs(r);
  if (a < 0.1) return "yok denecek kadar zayıf";
  if (a < 0.3) return "zayıf";
  if (a < 0.5) return "orta";
  if (a < 0.7) return "güçlü";
  return "çok güçlü";
}

/** p-değerini iş diline çevirir. */
export function guvenilirlik(p: number): {
  etiket: string;
  aciklama: string;
  guvenli: boolean;
} {
  if (!isFinite(p))
    return {
      etiket: "Belirsiz",
      aciklama: "Hesaplamak için yeterli veri yok.",
      guvenli: false,
    };
  const yuzde =
    p < 0.001
      ? "binde 1'den az"
      : `yaklaşık %${(p * 100).toFixed(p < 0.1 ? 1 : 0).replace(".", ",")}`;
  if (p < 0.01)
    return {
      etiket: "Çok güvenilir",
      aciklama: `Tesadüf olma ihtimali ${yuzde}.`,
      guvenli: true,
    };
  if (p < 0.05)
    return {
      etiket: "Güvenilir",
      aciklama: `Tesadüf olma ihtimali ${yuzde}.`,
      guvenli: true,
    };
  if (p < 0.1)
    return {
      etiket: "Zayıf işaret",
      aciklama: `Tesadüf olma ihtimali ${yuzde}; daha fazla veriyle doğrulanmalı.`,
      guvenli: false,
    };
  return {
    etiket: "Tesadüf olabilir",
    aciklama: `Tesadüf olma ihtimali ${yuzde}; karar için yeterli değil.`,
    guvenli: false,
  };
}

export function pYaz(p: number): string {
  if (!isFinite(p)) return "-";
  if (p < 0.001) return "< 0,001";
  return p.toFixed(3).replace(".", ",");
}

export function sayiBicim(v: number, basamak = 3): string {
  if (v === undefined || v === null || !isFinite(v)) return "-";
  const a = Math.abs(v);
  if (a !== 0 && (a < 0.001 || a >= 1e9))
    return v.toExponential(2).replace(".", ",");
  return v.toLocaleString("tr-TR", { maximumFractionDigits: basamak });
}
