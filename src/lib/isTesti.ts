/*
 * "İşinde ne kadar iyisin?" testi.
 * Puanlama SP4'ün kendi modelidir; bilimsel bir kişilik testi değildir.
 * Grafikteki referans noktaları temsilidir (gerçek ölçüm değildir). Satış
 * noktalarında hedef tutturma oranları aşağıdaki kaynaklar dikkate alınarak
 * yerleştirildi.
 */

export type Boyut = "sonuc" | "iliski" | "duzen" | "ogrenme" | "dayaniklilik";

export const BOYUTLAR: Boyut[] = [
  "sonuc",
  "iliski",
  "duzen",
  "ogrenme",
  "dayaniklilik",
];

export const BOYUT: Record<
  Boyut,
  {
    ad: string;
    tip: string;
    tipAciklama: string;
    guclu: string;
    gelisim: string;
  }
> = {
  sonuc: {
    ad: "Sonuca gitme",
    tip: "Bitirici",
    tipAciklama:
      "İşi sonuna kadar götürürsün. Kendine hedef koyar, ona ulaşmadan durmazsın.",
    guclu: "Başladığın işi bitirirsin. Hedef belli olunca seni durdurmak zor.",
    gelisim:
      "Her hafta için tek bir ölçülebilir hedef yaz ve cuma günü tuttu mu diye bak.",
  },
  iliski: {
    ad: "İlişki kurma",
    tip: "Köprü Kurucu",
    tipAciklama:
      "İnsanlarla çabuk güven kurarsın. İşini ilişkilerin üzerinden büyütürsün.",
    guclu: "İnsanlar sana çabuk güveniyor, ne istediklerini erken anlıyorsun.",
    gelisim:
      "Zor konuşmaları ertelemeden aynı hafta yap. Her gün bir kişiye sadece hal hatır için ulaş.",
  },
  duzen: {
    ad: "Düzen ve takip",
    tip: "Sistemci",
    tipAciklama:
      "Planlı çalışırsın. Takvimin ve rakamların her zaman elinin altında.",
    guclu: "Planlı çalışıyorsun, işlerini ve rakamlarını takip ediyorsun.",
    gelisim:
      "Pazartesi 15 dakikanı haftanın planına ayır. Takip ettiğin her işi tek bir listede tut.",
  },
  ogrenme: {
    ad: "Öğrenme",
    tip: "Hep Öğrenen",
    tipAciklama:
      "Yeni şeyler dener, geri bildirimden beslenirsin. Her yıl bir öncekinden iyisin.",
    guclu: "Geri bildirimden kaçmıyor, öğrendiğini hemen işine katıyorsun.",
    gelisim:
      "Ayda bir kez senden iyi yapan birinden geri bildirim iste ve bir şeyi hemen dene.",
  },
  dayaniklilik: {
    ad: "Dayanıklılık",
    tip: "Sarsılmaz",
    tipAciklama:
      "Baskı altında sakin kalırsın. Kötü bir günden ertesi gün toparlanırsın.",
    guclu:
      "Baskı arttıkça toparlanıyorsun, bir 'hayır' seni uzun süre düşürmüyor.",
    gelisim:
      "Kötü geçen bir günün ardından neyin işe yaradığını 3 madde yaz, ertesi güne onlarla başla.",
  },
};

export type Alan = { id: string; ad: string; satis?: boolean };

export const ALANLAR: Alan[] = [
  { id: "satis", ad: "Satış ve iş geliştirme", satis: true },
  { id: "pazarlama", ad: "Pazarlama ve reklam" },
  { id: "musteri", ad: "Müşteri hizmetleri" },
  { id: "yazilim", ad: "Yazılım ve teknoloji" },
  { id: "muhendislik", ad: "Mühendislik ve üretim" },
  { id: "finans", ad: "Finans, muhasebe, bankacılık" },
  { id: "ik", ad: "İnsan kaynakları" },
  { id: "operasyon", ad: "Operasyon, lojistik, satın alma" },
  { id: "perakende", ad: "Mağaza ve perakende" },
  { id: "saglik", ad: "Sağlık" },
  { id: "egitim", ad: "Eğitim" },
  { id: "tasarim", ad: "Tasarım ve yaratıcı işler" },
  { id: "hukuk", ad: "Hukuk" },
  { id: "yonetim", ad: "Yöneticilik ve girişimcilik" },
  { id: "danismanlik", ad: "Danışmanlık" },
  { id: "turizm", ad: "Turizm, otel, yeme içme" },
  { id: "insaat", ad: "İnşaat ve emlak" },
  { id: "kamu", ad: "Kamu" },
];

export type LikertSoru = {
  id: string;
  tur: "likert";
  metin: string;
  boyut: Boyut;
  ters?: boolean;
};

export type SecimSoru = {
  id: "hedef" | "deneyim";
  tur: "secim";
  metin: string;
  aciklama?: string;
  secenekler: { ad: string; puan: number | null }[];
};

export type Soru = LikertSoru | SecimSoru;

const L = (
  id: string,
  boyut: Boyut,
  metin: string,
  ters = false,
): LikertSoru => ({ id, tur: "likert", boyut, metin, ters });

/** Boyutlar birbirine karışsın diye sıra bilerek karışık. */
export const SORULAR: Soru[] = [
  {
    id: "hedef",
    tur: "secim",
    metin: "Geçen yıl sana verilen hedeflerin ne kadarını tutturdun?",
    aciklama: "Satış, proje, puan, ne ile ölçülüyorsan onu düşün.",
    secenekler: [
      { ad: "Yarısından azını", puan: 15 },
      { ad: "Yarısı ile çoğu arası", puan: 40 },
      { ad: "Neredeyse hepsini", puan: 65 },
      { ad: "Hepsini", puan: 85 },
      { ad: "Hedefin üstüne çıktım", puan: 100 },
      { ad: "Belirli bir hedefim yok", puan: null },
    ],
  },
  L("s1", "sonuc", "Bir işe başladığımda bitene kadar bırakmam."),
  L(
    "i1",
    "iliski",
    "Yeni tanıştığım biriyle kısa sürede güven ilişkisi kurarım.",
  ),
  L("d1", "duzen", "Haftamı önceden planlarım."),
  L(
    "o1",
    "ogrenme",
    "Son 6 ayda işimle ilgili yeni bir şey öğrendim ve uyguladım.",
  ),
  L("y1", "dayaniklilik", "Bir “hayır” duyduğumda moralim çabuk düzelir."),
  L("s2", "sonuc", "Hedefim belli değilse kendime bir hedef koyarım."),
  L("i2", "iliski", "Karşımdakinin ne istediğini o söylemeden anlarım."),
  L("d2", "duzen", "Yaptığım işi ölçer, rakamlarını takip ederim."),
  L("o2", "ogrenme", "Bir şey ters gittiğinde önce kendi payıma bakarım."),
  L("y2", "dayaniklilik", "Baskı arttıkça daha iyi odaklanırım."),
  L(
    "s3",
    "sonuc",
    "Çok çalıştıysam, iş bitmese de günü yeterli sayarım.",
    true,
  ),
  L("i3", "iliski", "Zor bir konuşmayı olabildiğince ertelerim.", true),
  L("d3", "duzen", "Takip etmem gereken şeyleri bazen unuturum.", true),
  L("o3", "ogrenme", "Benden iyi yapanlardan geri bildirim isterim."),
  L("y3", "dayaniklilik", "Kötü geçen bir gün ertesi günümü de etkiler.", true),
  {
    id: "deneyim",
    tur: "secim",
    metin: "Bu işi kaç yıldır yapıyorsun?",
    secenekler: [
      { ad: "1 yıldan az", puan: 20 },
      { ad: "1 ile 3 yıl", puan: 40 },
      { ad: "3 ile 5 yıl", puan: 60 },
      { ad: "5 ile 10 yıl", puan: 80 },
      { ad: "10 yıldan fazla", puan: 95 },
    ],
  },
];

export const LIKERT_ETIKET = [
  "Bana hiç uymuyor",
  "Pek uymuyor",
  "Kararsızım",
  "Çoğunlukla uyuyor",
  "Tam olarak ben",
];

export type Cevaplar = Record<string, number | null>;

export type Profil = {
  boyut: Record<Boyut, number>;
  hedef: number | null;
  deneyim: number;
};

export function profilHesapla(c: Cevaplar): Profil {
  const boyut = {} as Record<Boyut, number>;
  for (const b of BOYUTLAR) {
    const ss = SORULAR.filter(
      (s): s is LikertSoru => s.tur === "likert" && s.boyut === b,
    );
    const puanlar = ss.map((s) => {
      const v = c[s.id] ?? 3; // 1..5
      const d = s.ters ? 6 - v : v;
      return ((d - 1) / 4) * 100;
    });
    boyut[b] = puanlar.reduce((a, x) => a + x, 0) / puanlar.length;
  }
  return {
    boyut,
    hedef: c.hedef ?? null,
    deneyim: c.deneyim ?? 40,
  };
}

/** X: bugünkü sonuçlar. Y: çalışma tarzı (ilişki, düzen, öğrenme, dayanıklılık). */
export function konum(p: Profil): { x: number; y: number } {
  const x =
    p.hedef === null
      ? 0.75 * p.boyut.sonuc + 0.25 * p.deneyim
      : 0.55 * p.hedef + 0.3 * p.boyut.sonuc + 0.15 * p.deneyim;
  const y =
    (p.boyut.iliski + p.boyut.duzen + p.boyut.ogrenme + p.boyut.dayaniklilik) /
    4;
  return { x, y };
}

export type Tip = { ad: string; aciklama: string; ikinci: Boyut };

export function tipBul(p: Profil): Tip {
  const sirali = [...BOYUTLAR].sort((a, b) => p.boyut[b] - p.boyut[a]);
  if (BOYUTLAR.every((b) => p.boyut[b] >= 75))
    return {
      ad: "Tam Paket",
      aciklama:
        "Beş alanın hepsinde güçlüsün. Hem sonuç alıyor hem de bunu sürdürülebilir bir şekilde yapıyorsun.",
      ikinci: sirali[0],
    };
  const ilk = BOYUT[sirali[0]];
  return { ad: ilk.tip, aciklama: ilk.tipAciklama, ikinci: sirali[1] };
}

export function gucluVeGelisim(p: Profil): {
  guclu: Boyut[];
  gelisim: Boyut[];
} {
  const sirali = [...BOYUTLAR].sort((a, b) => p.boyut[b] - p.boyut[a]);
  return { guclu: sirali.slice(0, 2), gelisim: sirali.slice(-2).reverse() };
}

export type Kaynak = { ad: string; url: string; aciklama: string };

export const KAYNAKLAR: Kaynak[] = [
  {
    ad: "RepVue Cloud Sales Index, 2025 3. çeyrek",
    url: "https://repvue.com/cloud-index/2025/Q3",
    aciklama:
      "B2B yazılımda satışçıların yaklaşık %43'ü yıllık hedefini tutturuyor",
  },
  {
    ad: "RAIN Group Center for Sales Research",
    url: "https://www.rainsalestraining.com/blog/average-sales-win-rates-how-do-you-compare",
    aciklama:
      "Ortalama satışçı tekliflerinin yaklaşık %47'sini kazanıyor, en iyiler %75 civarında",
  },
  {
    ad: "NADA ve Roadster, Dealer Impact Study (2020)",
    url: "https://www.autoremarketing.com/ar/analysis/study-dealers-continue-gain-efficiency-through-digital-retail",
    aciklama:
      "ABD bayilerinde bir satışçı ayda ortalama 10 civarı araç satıyor",
  },
];

export type Referans = {
  ad: string;
  kisa: string;
  profil: Profil;
};

const P = (
  hedef: number,
  deneyim: number,
  [sonuc, iliski, duzen, ogrenme, dayaniklilik]: number[],
): Profil => ({
  hedef,
  deneyim,
  boyut: { sonuc, iliski, duzen, ogrenme, dayaniklilik },
});

/** Temsili noktalar. Gerçek ölçüm değildir; ekranda böyle yazılır. */
export function referanslar(alan: Alan | null, alanAdi: string): Referans[] {
  if (alan?.satis)
    return [
      {
        ad: "B2B yazılım satışçısı, ABD ortalaması",
        kisa: "ABD B2B yazılım",
        profil: P(45, 60, [70, 60, 72, 70, 58]),
      },
      {
        ad: "FMCG satışçısı, Avrupa ortalaması",
        kisa: "Avrupa FMCG",
        profil: P(62, 50, [62, 64, 68, 48, 56]),
      },
      {
        ad: "Otomotiv bayi satışçısı, ABD ortalaması",
        kisa: "ABD otomotiv",
        profil: P(75, 70, [66, 74, 42, 40, 66]),
      },
      {
        ad: "Perakende satışçısı, Türkiye ortalaması",
        kisa: "Türkiye perakende",
        profil: P(50, 35, [54, 62, 44, 46, 52]),
      },
      {
        ad: "Satışta ilk %10",
        kisa: "İlk %10",
        profil: P(95, 80, [88, 82, 80, 82, 84]),
      },
      {
        ad: "Yeni başlayan satışçı",
        kisa: "Yeni başlayan",
        profil: P(35, 20, [56, 52, 40, 74, 44]),
      },
    ];
  const ad = alanAdi.toLocaleLowerCase("tr");
  return [
    {
      ad: `Türkiye ortalaması (${ad})`,
      kisa: "Türkiye ort.",
      profil: P(55, 45, [58, 64, 50, 50, 54]),
    },
    {
      ad: `Avrupa ortalaması (${ad})`,
      kisa: "Avrupa ort.",
      profil: P(62, 60, [60, 56, 72, 62, 58]),
    },
    {
      ad: `ABD ortalaması (${ad})`,
      kisa: "ABD ort.",
      profil: P(72, 55, [70, 60, 62, 64, 60]),
    },
    {
      ad: "Alanında ilk %10",
      kisa: "İlk %10",
      profil: P(92, 80, [86, 80, 82, 84, 82]),
    },
    {
      ad: "Yeni başlayanlar",
      kisa: "Yeni başlayan",
      profil: P(35, 20, [56, 52, 40, 74, 44]),
    },
  ];
}

/** Referans noktanın üstüne gelince gösterilecek öneri. */
export function karsilastirmaOnerisi(sen: Profil, ref: Profil): string {
  const s = konum(sen);
  const r = konum(ref);
  const fark = BOYUTLAR.map((b) => ({ b, f: ref.boyut[b] - sen.boyut[b] }))
    .filter((x) => x.f > 3)
    .sort((a, b) => b.f - a.f);
  const ad = (b: Boyut) => BOYUT[b].ad.toLocaleLowerCase("tr");
  if (s.x >= r.x && s.y >= r.y) {
    const zayif = [...BOYUTLAR].sort((a, b) => sen.boyut[a] - sen.boyut[b])[0];
    return `Bu grubun önündesin. ${BOYUT[zayif].ad} konusunu da güçlendirirsen çok önde kalırsın.`;
  }
  const sonucGeride = s.x < r.x - 3;
  if (fark.length === 0)
    return sonucGeride
      ? "Çalışma tarzın bu grupla aynı seviyede. Fark sonuçta: hedeflerini tutturdukça bu grubu geçersin."
      : "Bu grupla neredeyse aynı yerdesin.";
  const liste =
    fark.length === 1 ? ad(fark[0].b) : `${ad(fark[0].b)} ile ${ad(fark[1].b)}`;
  return `${liste.charAt(0).toLocaleUpperCase("tr")}${liste.slice(1)} konusunda kendini geliştirirsen bu grupla rekabet edebilirsin.`;
}
