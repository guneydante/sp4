/*
 * İlk bakışta okunacak kısa bulgular ("Öne çıkanlar").
 * Her cümle veriden hesaplanır; zayıf kanıtta cümle yumuşatılır ya da hiç gösterilmez.
 */
import { ortalama, regresyon, tIkiKuyrukP, varyans } from "./istatistik";

export type Icgoru = {
  tur: "getiri" | "iyi" | "grup" | "dikkat";
  baslik: string;
  metin: string;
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

  // 1) Bir birim daha ne getirir?
  if (!reg.hata) {
    const egim = reg.katsayilar[1];
    if (egim && egim.p < 0.05) {
      sonuc.push({
        tur: "getiri",
        baslik: `1 ${xTekil} daha`,
        metin: `Ortalama ${yK} ${yaz(Math.abs(egim.deger))}${birim} ${egim.deger > 0 ? "artıyor" : "azalıyor"}.`,
      });
    }
  }

  // 2) ve 4) Beklenenden en çok ayrışan satırlar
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
    const enZayif = [...gecerli].sort((a, b) => a.art - b.art)[0];
    if (enIyi && enIyi.art > 1.5 * ss && enIyi.oran >= 0.1) {
      sonuc.push({
        tur: "iyi",
        baslik: `${enIyi.s.etiket} öne çıkıyor`,
        metin: `Aynı ${xK} olan tipik bir yere göre ${yK} %${yaz(enIyi.oran * 100, 0)} daha yüksek.`,
        noktalar: [enIyi.i],
      });
    }
    if (enZayif && enZayif.art < -1.5 * ss && enZayif.oran <= -0.1) {
      sonuc.push({
        tur: "dikkat",
        baslik: `${enZayif.s.etiket} geride kalıyor`,
        metin: `Aynı ${xK} olan tipik bir yere göre ${yK} %${yaz(Math.abs(enZayif.oran) * 100, 0)} daha düşük. Bakmaya değer.`,
        noktalar: [enZayif.i],
      });
    }
  }

  // 3) Gruplar: 1 birim başına sonuç en yüksek olan grup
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
      const [ad, liste] = uygun[0];
      const diger = uygun.slice(1).flatMap(([, l]) => l);
      const a = ortalama(liste);
      const b = ortalama(diger);
      const fark = (a - b) / b;
      const p = welchP(liste, diger);
      if (fark >= 0.05) {
        sonuc.push({
          tur: "grup",
          baslik: `En verimli ${kucukHarf(grupAdi)}: ${ad}`,
          metin:
            `Her ${xTekil} başına ${yaz(a)}${birim} ${yK}. Diğerlerinin ortalaması ${yaz(b)}${birim}.` +
            (p < 0.05 ? "" : " Fark henüz kesin değil."),
          noktalar: satirlar.flatMap((s, i) => (s.grup === ad ? [i] : [])),
        });
      }
    }
  }

  const sira: Icgoru["tur"][] = ["getiri", "iyi", "grup", "dikkat"];
  return sonuc.sort((a, b) => sira.indexOf(a.tur) - sira.indexOf(b.tur));
}
