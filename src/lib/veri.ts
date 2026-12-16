import Papa from "papaparse";

export type Tablo = {
  kolonlar: string[];
  satirlar: string[][];
};

/**
 * Birden fazla dosyayı alt alta birleştirir. Sütunlar adına göre eşleşir (büyük/küçük harf
 * ve boşluk fark etmez); bir dosyada olmayan sütun boş kalır. Başa hangi dosyadan geldiğini
 * gösteren "Dosya" sütunu eklenir, böylece dosyalar grafikte ayrı ayrı görülebilir.
 */
export function tablolariBirlestir(tablolar: Tablo[], adlar: string[]): Tablo {
  const anahtar = (k: string) => k.trim().toLocaleLowerCase("tr");
  const kolonlar: string[] = [];
  const yer = new Map<string, number>();
  for (const t of tablolar)
    for (const k of t.kolonlar) {
      const a = anahtar(k);
      if (!yer.has(a)) {
        yer.set(a, kolonlar.length);
        kolonlar.push(k.trim());
      }
    }
  const ortak = kolonlar.filter((k) =>
    tablolar.every((t) => t.kolonlar.some((x) => anahtar(x) === anahtar(k))),
  );
  if (ortak.length < 2)
    throw new Error(
      "Dosyaların en az iki ortak sütunu olmalı (aynı sütun adları). Dosyaları tek tek yükleyebilirsiniz.",
    );
  const satirlar: string[][] = [];
  tablolar.forEach((t, i) => {
    const sira = t.kolonlar.map((k) => yer.get(anahtar(k))!);
    for (const r of t.satirlar) {
      const yeni = kolonlar.map(() => "");
      r.forEach((h, j) => (yeni[sira[j]] = h));
      satirlar.push([adlar[i] || `Dosya ${i + 1}`, ...yeni]);
    }
  });
  const dosyaAdi = kolonlar.some((k) => anahtar(k) === "dosya")
    ? "Kaynak dosya"
    : "Dosya";
  return { kolonlar: [dosyaAdi, ...kolonlar], satirlar };
}

/**
 * Türkçe ve İngilizce sayı biçimlerini okur:
 * "3,5" → 3.5, "1.234,5" → 1234.5, "1,234.5" → 1234.5, "%12" → 12.
 */
export function sayiOku(
  ham: string | number | null | undefined,
): number | null {
  if (ham === null || ham === undefined) return null;
  if (typeof ham === "number") return isFinite(ham) ? ham : null;
  let s = ham.trim().replace(/\s|%|₺|\$|€/g, "");
  if (!s) return null;
  const sonNokta = s.lastIndexOf(".");
  const sonVirgul = s.lastIndexOf(",");
  if (sonNokta >= 0 && sonVirgul >= 0) {
    if (sonVirgul > sonNokta) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (sonVirgul >= 0) {
    // Tek virgül ondalık ayracıdır; birden çok virgül binlik ayracıdır
    s = s.match(/,/g)!.length === 1 ? s.replace(",", ".") : s.replace(/,/g, "");
  } else if (sonNokta >= 0 && s.match(/\./g)!.length > 1) {
    s = s.replace(/\./g, "");
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const v = Number(s);
  return isFinite(v) ? v : null;
}

/** Bir kolonun sayısal sayılması için dolu hücrelerin en az %80'i sayı olmalı. */
export function sayisalMi(t: Tablo, kolon: number): boolean {
  let dolu = 0;
  let sayi = 0;
  for (const s of t.satirlar) {
    const h = (s[kolon] ?? "").trim();
    if (!h) continue;
    dolu++;
    if (sayiOku(h) !== null) sayi++;
  }
  return dolu > 0 && sayi / dolu >= 0.8;
}

function temizle(satirlar: string[][]): Tablo {
  const dolu = satirlar.filter((s) =>
    s.some((h) => String(h ?? "").trim() !== ""),
  );
  if (!dolu.length) return { kolonlar: [], satirlar: [] };
  const genislik = Math.max(...dolu.map((s) => s.length));
  const normal = dolu.map((s) =>
    Array.from({ length: genislik }, (_, i) => String(s[i] ?? "").trim()),
  );
  const baslik = normal[0];
  // İlk satır tamamen sayıysa başlık yok kabul et
  const baslikVar = baslik.some((h) => h !== "" && sayiOku(h) === null);
  const kolonlar = baslikVar
    ? baslik.map((h, i) => h || `Sütun ${i + 1}`)
    : baslik.map((_, i) => `Sütun ${i + 1}`);
  // Aynı adlı kolonları ayırt et
  const gorulen = new Map<string, number>();
  const tekil = kolonlar.map((k) => {
    const c = gorulen.get(k) ?? 0;
    gorulen.set(k, c + 1);
    return c ? `${k} (${c + 1})` : k;
  });
  return { kolonlar: tekil, satirlar: baslikVar ? normal.slice(1) : normal };
}

export function metinOku(metin: string): Tablo {
  const sonuc = Papa.parse<string[]>(metin.replace(/^﻿/, ""), {
    skipEmptyLines: "greedy",
    delimitersToGuess: ["\t", ";", ",", "|"],
  });
  return temizle(sonuc.data);
}

export async function dosyaOku(dosya: File): Promise<Tablo> {
  const ad = dosya.name.toLowerCase();
  if (ad.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    const satirlar = await readSheet(dosya);
    return temizle(
      satirlar.map((s) =>
        s.map((h) =>
          h === null
            ? ""
            : h instanceof Date
              ? h.toISOString().slice(0, 10)
              : String(h),
        ),
      ),
    );
  }
  if (ad.endsWith(".xls")) {
    throw new Error(
      "Eski .xls biçimi desteklenmiyor. Dosyayı Excel'de .xlsx veya .csv olarak kaydedin.",
    );
  }
  return metinOku(await dosya.text());
}

export const ORNEK_VERI = `Şube;Personel sayısı;Aylık satış (bin ₺);Bölge;Mağaza alanı (m²);Günlük ziyaretçi;Ortalama sepet (₺);Ortalama kıdem (yıl);Personel devri (%)
Kadıköy;12;410;İstanbul;310;260;229;4,0;18
Beşiktaş;15;455;İstanbul;460;290;219;3,3;35
Üsküdar;9;300;İstanbul;200;170;217;2,0;28
Bakırköy;14;470;İstanbul;340;280;223;3,6;14
Şişli;18;520;İstanbul;530;360;207;3,2;27
Ataşehir;11;395;İstanbul;290;250;225;4,1;23
Çankaya;10;330;Ankara;310;210;221;2,7;23
Keçiören;8;240;Ankara;330;130;220;2,9;31
Yenimahalle;13;350;Ankara;360;260;194;2,3;29
Etimesgut;7;225;Ankara;190;160;206;2,8;29
Mamak;6;160;Ankara;190;110;203;3,5;37
Konak;11;345;İzmir;350;220;219;2,9;21
Karşıyaka;10;365;İzmir;290;220;233;4,0;21
Bornova;12;390;İzmir;350;280;214;4,2;21
Buca;9;250;İzmir;300;170;201;2,6;29
Bayraklı;7;235;İzmir;230;150;222;3,3;19
Nilüfer;13;420;Bursa;350;250;211;3,7;20
Osmangazi;16;430;Bursa;480;290;194;2,9;29
Yıldırım;8;210;Bursa;240;160;180;2,1;35
Gemlik;5;190;Bursa;110;120;207;3,6;30
Muratpaşa;14;600;Antalya;430;330;260;5,2;11
Kepez;17;390;Antalya;480;290;173;1,6;44
Seyhan;12;285;Adana;400;230;174;2,6;37
Çukurova;10;330;Adana;310;200;223;3,6;14`;
