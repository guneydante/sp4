/*
 * İlk bakışta okunacak kısa bulgular ("Öne çıkanlar").
 * Her cümle veriden hesaplanır; zayıf kanıtta cümle yumuşatılır ya da hiç gösterilmez.
 */
import { ortalama, regresyon, tIkiKuyrukP, tKritik, varyans } from "./istatistik";

/**
 * Kanıt gücü (Bank of England ve TCMB raporlarındaki gibi her bulgunun ne kadar sağlam olduğu söylenir):
 * guclu: tesadüf ihtimali %1'in altında ya da fark olağan dalgalanmanın çok dışında.
 * orta: tesadüf ihtimali %5'in altında. isaret: az veri, ilk işaret. olcum: hesap değil, sayım.
 */
export type Kanit = "guclu" | "orta" | "isaret" | "olcum";
export const KANIT_ADI: Record<Kanit, string> = {
  guclu: "Güçlü kanıt",
  orta: "Orta kanıt",
  isaret: "İlk işaret",
  olcum: "Ölçüm",
};

export type Icgoru = {
  tur: "tahmin" | "getiri" | "iyi" | "grup" | "dikkat" | "sira" | "esik";
  kanit?: Kanit;
  baslik: string;
  metin: string;
  /** "Nasıl hesaplandı?" açıklaması, 1-2 sade cümle. */
  nasil: string;
  /** Grafikte vurgulanacak satırlar (satirlar dizisindeki sıra). */
  noktalar?: number[];
};

type Satir = { x: number; y: number; etiket: string; grup: string };

function yaz(v: number, basamak = 1): string {
  return v.toLocaleString("tr-TR", { maximumFractionDigits: basamak });
}

function kucukHarf(s: string): string {
  return s.toLocaleLowerCase("tr");
}

/** Welch t testi: iki grubun ortalaması gerçekten farklı mı? */
function welchP(a: number[], b: number[]): number {
  if (a.length < 2 || b.length < 2) return 1;
  const va = varyans(a) / a.length;
  const vb = varyans(b) / b.length;
  const se = Math.sqrt(va + vb);
  if (!(se > 0)) return 1;
  const t = (ortalama(a) - ortalama(b)) / se;
  const sd =
    (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  return tIkiKuyrukP(t, sd);
}

export function oneCikanlar(
  satirlar: Satir[],
  xSade: string,
  ySade: string,
  yBirim: string,
  grupAdi: string | null,
  etiketAdi: string | null = null,
): Icgoru[] {
  const n = satirlar.length;
  if (n < 5) return [];
  const xs = satirlar.map((s) => s.x);
  const ys = satirlar.map((s) => s.y);
  const reg = regresyon(xs, ys, "dogrusal");
  const sonuc: Icgoru[] = [];
  const birim = yBirim ? ` ${yBirim}` : "";
  const xK = kucukHarf(xSade);
  const yK = kucukHarf(ySade);
  // "Personel sayısı" -> "personel"; "başına" ifadesi için.
  const xTekil = xK.replace(/\s+(sayısı|adedi|miktarı)$/, "");
  const ad = etiketAdi ? kucukHarf(etiketAdi) : "kayıt";
  const yuzde = (v: number) => `%${yaz(Math.abs(v) * 100, 0)}`;

  // 1) Aksiyon: bir birim daha ne getirir?
  const egim = reg.hata ? null : reg.katsayilar[1];
  if (egim && egim.p < 0.05) {
    const q = tKritik(0.05, n - 2) * egim.stdHata;
    const isaretli = (v: number) => `${v >= 0 ? "+" : "-"}${yaz(Math.abs(v))}`;
    sonuc.push({
      tur: "getiri",
      kanit: egim.p < 0.01 ? "guclu" : "orta",
      baslik: `1 ${xTekil} daha: ${egim.deger > 0 ? "+" : "−"}${yaz(Math.abs(egim.deger))}${birim} ${yK}`,
      metin: `Büyük ihtimalle ${isaretli(egim.deger - q)} ile ${isaretli(egim.deger + q)}${birim} arası. Verideki ${n} ${ad} için ortalama etki.`,
      nasil: `Bütün noktalara en uygun düz çizgi çizildi. Çizginin eğimi, ${xTekil} 1 arttığında ${yK} ortalama ne kadar değiştiğini gösterir.`,
    });
  }

  // 2) Eşik: getiri azalıyor mu?
  if (egim && egim.deger > 0) {
    const q = regresyon(xs, ys, "polinom2");
    if (!q.hata && q.katsayilar[2].deger < 0 && q.katsayilar[2].p < 0.05) {
      const b1 = q.katsayilar[1].deger;
      const b2 = q.katsayilar[2].deger;
      const xMin = Math.min(...xs);
      const xMax = Math.max(...xs);
      const m0 = b1 + b2 * (2 * xMin + 1);
      const xYari = ((0.5 * m0 - b1) / b2 - 1) / 2;
      if (m0 > 0 && xYari > xMin && xYari < xMax) {
        sonuc.push({
          tur: "esik",
          kanit: q.katsayilar[2].p < 0.01 ? "guclu" : "orta",
          baslik: `${yaz(xYari, 0)} ${xTekil} sonrası her ekleme yarı getiriyor`,
          metin: `Küçük yerlerde 1 ${xTekil} ${yaz(m0)}${birim} getiriyor, sonra bu azalıyor.`,
          nasil: `Düz çizgi yerine bükülebilen bir eğri denendi ve bükülme anlamlı çıktı. Eğrinin eğimi ${yaz(xYari, 0)} civarında baştakinin yarısına iniyor.`,
        });
      }
    }
  }

  // 3) Kıyas ve sapma: beklenenden en çok ayrışan satırlar
  if (!reg.hata) {
    const sapma = satirlar.map((s, i) => {
      const bek = reg.tahminler[i];
      return {
        i,
        s,
        bek,
        oran: bek > 0 ? (s.y - bek) / bek : NaN,
        art: reg.artiklar[i],
      };
    });
    const ss = Math.sqrt(
      reg.artiklar.reduce((t, a) => t + a * a, 0) / Math.max(1, n - 2),
    );
    const gecerli = sapma.filter((d) => isFinite(d.oran));
    const enIyi = [...gecerli].sort((a, b) => b.art - a.art)[0];
    // Fark, tipik sapmanın 2 katını aşıyorsa olağan dalgalanmanın dışında sayılır.
    const olagan = (art: number) =>
      Math.abs(art) >= 2 * ss
        ? " Fark olağan dalgalanmanın dışında."
        : " Fark olağan dalgalanmaya yakın. Sonraki dönemde tekrar bakın.";
    const zKanit = (art: number): Kanit => (Math.abs(art) >= 2.5 * ss ? "guclu" : Math.abs(art) >= 2 * ss ? "orta" : "isaret");
    if (enIyi && enIyi.art > 1.5 * ss && enIyi.oran >= 0.1) {
      sonuc.push({
        tur: "iyi",
        kanit: zKanit(enIyi.art),
        baslik: `${enIyi.s.etiket} beklenenin ${yuzde(enIyi.oran)} üstünde`,
        metin: `${yaz(enIyi.s.x, 0)} ${xTekil} ile ${yaz(enIyi.s.y)}${birim}. Beklenen ${yaz(enIyi.bek)}${birim}.${olagan(enIyi.art)}`,
        nasil: `Çizgi, her ${xTekil} sayısında beklenen ${yK} değerini verir. ${enIyi.s.etiket} bu beklentiyi en çok aşan ${ad}.`,
        noktalar: [enIyi.i],
      });
    }
    const geride = gecerli
      .filter((d) => d.oran <= -0.3)
      .sort((a, b) => a.oran - b.oran);
    if (geride.length >= 2) {
      sonuc.push({
        tur: "dikkat",
        kanit: "orta",
        baslik: `${geride.length} ${ad} beklenenin %30'dan fazla altında`,
        metin: geride
          .slice(0, 4)
          .map((d) => `${d.s.etiket} ${yuzde(d.oran)}`)
          .join(", ")
          .concat(geride.length > 4 ? " ve diğerleri." : ".")
          .concat(" Önce bu yerlerin sebebine bakın."),
        nasil: `Her ${ad} için aynı ${xTekil} sayısında beklenen ${yK} hesaplandı. Beklenenin en az %30 altında kalanlar sayıldı.`,
        noktalar: geride.map((d) => d.i),
      });
    } else {
      const enZayif = [...gecerli].sort((a, b) => a.art - b.art)[0];
      if (enZayif && enZayif.art < -1.5 * ss && enZayif.oran <= -0.1) {
        sonuc.push({
          tur: "dikkat",
          kanit: zKanit(enZayif.art),
          baslik: `${enZayif.s.etiket} beklenenin ${yuzde(enZayif.oran)} altında`,
          metin: `${yaz(enZayif.s.x, 0)} ${xTekil} ile ${yaz(enZayif.s.y)}${birim}. Beklenen ${yaz(enZayif.bek)}${birim}.${olagan(enZayif.art)}`,
          nasil: `Çizgi, her ${xTekil} sayısında beklenen ${yK} değerini verir. ${enZayif.s.etiket} bu beklentinin en çok altında kalan ${ad}.`,
          noktalar: [enZayif.i],
        });
      }
    }
  }

  // 4) Sıralama: en yüksek 3 satır toplamın ne kadarını getiriyor?
  const toplam = ys.reduce((t, v) => t + v, 0);
  if (n >= 8 && toplam > 0 && ys.every((v) => v >= 0)) {
    const ust = satirlar
      .map((s, i) => ({ s, i }))
      .sort((a, b) => b.s.y - a.s.y)
      .slice(0, 3);
    const pay = ust.reduce((t, d) => t + d.s.y, 0) / toplam;
    const beklenenPay = 3 / n;
    if (pay >= beklenenPay * 1.3) {
      sonuc.push({
        tur: "sira",
        kanit: "olcum",
        baslik: `En yüksek 3 ${ad}: toplam ${yK} içinde pay ${yuzde(pay)}`,
        metin: `${ust.map((d) => d.s.etiket).join(", ")}. Eşit dağılsaydı pay ${yuzde(beklenenPay)} olurdu.`,
        nasil: `${n} ${ad} ${yK} değerine göre sıralandı. İlk 3'ünün toplamı, hepsinin toplamına bölündü.`,
        noktalar: ust.map((d) => d.i),
      });
    }
  }

  // 5) Gruplar: 1 birim başına sonuç en yüksek olan grup (fark kesinse)
  if (grupAdi && xs.every((x) => x > 0)) {
    const gruplar = new Map<string, number[]>();
    for (const s of satirlar) {
      if (!s.grup || s.grup === "(boş)") continue;
      const l = gruplar.get(s.grup) ?? [];
      l.push(s.y / s.x);
      gruplar.set(s.grup, l);
    }
    const uygun = [...gruplar.entries()].filter(([, l]) => l.length >= 3);
    if (uygun.length >= 2) {
      uygun.sort((a, b) => ortalama(b[1]) - ortalama(a[1]));
      const [grup, liste] = uygun[0];
      const diger = uygun.slice(1).flatMap(([, l]) => l);
      const a = ortalama(liste);
      const b = ortalama(diger);
      const fark = (a - b) / b;
      const p = welchP(liste, diger);
      if (fark >= 0.05 && p < 0.05) {
        sonuc.push({
          tur: "grup",
          kanit: p < 0.01 ? "guclu" : "orta",
          baslik: `${grup}: ${xTekil} başına ${yK} ${yuzde(fark)} daha yüksek`,
          metin: `${grup}: ${yaz(a)}${birim}. Diğerleri: ${yaz(b)}${birim}.`,
          nasil: `Her ${ad} için ${yK} ${xTekil} sayısına bölündü, sonra ${kucukHarf(grupAdi)} bazında ortalaması alındı. Farkın tesadüf olma ihtimali %5'in altında.`,
          noktalar: satirlar.flatMap((s, i) => (s.grup === grup ? [i] : [])),
        });
      }
    }
  }

  // Az veride (15 kayıttan az) kanıt bir kademe düşer.
  if (n < 15)
    for (const o of sonuc)
      if (o.kanit === "guclu") o.kanit = "orta";
      else if (o.kanit === "orta") o.kanit = "isaret";
  const sira: Icgoru["tur"][] = [
    "tahmin",
    "getiri",
    "iyi",
    "grup",
    "sira",
    "esik",
    "dikkat",
  ];
  return sonuc
    .sort((a, b) => sira.indexOf(a.tur) - sira.indexOf(b.tur))
    .slice(0, 5);
}
