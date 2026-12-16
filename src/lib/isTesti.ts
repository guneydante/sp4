/*
 * "İşinde ne kadar iyisin?" testi.
 * Puanlama SP4'ün kendi modelidir; bilimsel bir kişilik testi değildir.
 * Grafikteki referans noktaları temsilidir (gerçek ölçüm değildir). Satış
 * noktalarında hedef tutturma oranları aşağıdaki kaynaklar dikkate alınarak
 * yerleştirildi.
 */

import { ALAN_SORULARI } from "./alanSorulari";
import { ALAN_BILGI, DIGER_BILGI } from "./bilgiSorulari";
import { ALAN_BECERI } from "./alanBecerileri";
import { ALAN_KISISEL, GECMIS_SIRA, LIKERT_SIRA } from "./alanKisisel";
import {
  YETKINLIKLER,
  YETKINLIK_IDLERI,
  YETKINLIK,
  type Yetkinlik,
} from "./yetkinlikler";
import {
  ARKETIP,
  ARKETIPLER,
  TIP_DETAY,
  arketipSirala,
  type ArketipId,
  type Olcu,
} from "./arketipler";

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
      "Baskı arttıkça toparlanıyorsun, bir “hayır” seni uzun süre düşürmüyor.",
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
  { id: "yonetim", ad: "Yöneticilik" },
  { id: "girisimci", ad: "Girişimci, kendi işini kuran" },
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
  id: string;
  tur: "secim";
  metin: string;
  aciklama?: string;
  /** İş geçmişi puanına (birikim) katılır. */
  birikim?: boolean;
  secenekler: { ad: string; puan: number | null }[];
};

export type SenaryoSecenek = {
  ad: string;
  puan: Partial<Record<Boyut, number>>;
  /** Beceri sorularında seçeneğin beceriye verdiği puan */
  yp?: number;
};

export type SenaryoSoru = {
  id: string;
  tur: "senaryo";
  metin: string;
  secenekler: SenaryoSecenek[];
  /** Beceri sorusu ise ölçtüğü beceri (yetkinlikler.ts) */
  yetkinlik?: Yetkinlik;
};

/** Doğru cevabı olan bilgi sorusu. Cevap, seçilen şıkkın sırasıdır; -1 "Emin değilim". */
export type BilgiSoru = {
  id: string;
  tur: "bilgi";
  metin: string;
  secenekler: string[];
  dogru: number;
  aciklama: string;
  /** Alana özel teknik soru mu (t1, t2) */
  alana?: boolean;
};

export type Soru = LikertSoru | SecimSoru | SenaryoSoru | BilgiSoru;

const L = (
  id: string,
  boyut: Boyut,
  metin: string,
  ters = false,
): LikertSoru => ({ id, tur: "likert", boyut, metin, ters });

const T = (i: 0 | 1): BilgiSoru => ({
  id: `t${i + 1}`,
  tur: "bilgi",
  alana: true,
  ...DIGER_BILGI[i],
});

const GECMIS = (
  id: string,
  metin: string,
  secenekler: [string, number][],
): SecimSoru => ({
  id,
  tur: "secim",
  metin,
  birikim: true,
  secenekler: secenekler.map(([ad, puan]) => ({ ad, puan })),
});

/**
 * Soru türleri bilerek karışık sırada: iş geçmişi, "ne kadar uyuyor",
 * durum (senaryo) ve bilgi soruları. Bilgi sorularının 2'si seçilen alana özel.
 */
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
  {
    id: "sc1",
    tur: "senaryo",
    metin:
      "Yöneticin teslimden bir gün önce işi büyütmeni istiyor. Ne yaparsın?",
    secenekler: [
      {
        ad: "Bir şey demeden kabul eder, gece de çalışırım.",
        puan: { sonuc: 60, dayaniklilik: 50, duzen: 25 },
      },
      {
        ad: "Neyin öncelikli olduğunu konuşur, neyin yetişeceğini birlikte belirleriz.",
        puan: { iliski: 80, duzen: 80, sonuc: 75 },
      },
      {
        ad: "Bu sürede mümkün olmadığını açıkça söylerim.",
        puan: { dayaniklilik: 70, iliski: 40, sonuc: 40 },
      },
      {
        ad: "Kabul ederim ama ekipten yardım isterim.",
        puan: { iliski: 70, sonuc: 65 },
      },
    ],
  },
  L("d1", "duzen", "Haftamı önceden planlarım."),
  GECMIS("ekip", "Bugüne kadar en fazla kaç kişiye liderlik ettin?", [
    ["Sadece kendi işimden sorumlu oldum", 25],
    ["Bir işte 2 ile 5 kişiyi yönettim", 50],
    ["6 ile 20 kişilik bir ekibi yönettim", 75],
    ["20 kişiden büyük bir ekibi yönettim", 95],
  ]),
  L(
    "o1",
    "ogrenme",
    "Son 6 ayda işimle ilgili yeni bir şey öğrendim ve uyguladım.",
  ),
  L("y1", "dayaniklilik", "Bir “hayır” duyduğumda moralim çabuk düzelir."),
  {
    id: "sc2",
    tur: "senaryo",
    metin:
      "Haftanın bitmesine 2 gün var ve hedefinin %60'ındasın. Ne yaparsın?",
    secenekler: [
      {
        ad: "Kalan işi gün gün bölüp plan yaparım.",
        puan: { duzen: 90, sonuc: 75 },
      },
      {
        ad: "En büyük fırsata yüklenirim.",
        puan: { sonuc: 90, dayaniklilik: 70 },
      },
      {
        ad: "Bu hafta olmadı, haftaya telafi ederim.",
        puan: { sonuc: 20, dayaniklilik: 55 },
      },
      {
        ad: "Önce neden geride kaldığıma bakarım.",
        puan: { ogrenme: 85, sonuc: 45 },
      },
    ],
  },
  L("s2", "sonuc", "Hedefim belli değilse kendime bir hedef koyarım."),
  T(0),
  L("i2", "iliski", "Karşımdakinin ne istediğini o söylemeden anlarım."),
  GECMIS("rol", "Son 3 yılda işindeki rolün nasıl değişti?", [
    ["Aynı kaldı", 30],
    ["Sorumluluklarım arttı", 55],
    ["Terfi aldım", 75],
    ["Birden fazla terfi aldım ya da yeni bir birim kurdum", 95],
  ]),
  {
    id: "sc3",
    tur: "senaryo",
    metin:
      "Bir sunumun kötü geçti, yöneticin herkesin önünde eleştirdi. Ne yaparsın?",
    secenekler: [
      {
        ad: "Sonra yanına gidip neyi yanlış yaptığımı sorar, not alırım.",
        puan: { ogrenme: 95, dayaniklilik: 70 },
      },
      {
        ad: "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        puan: { ogrenme: 30, dayaniklilik: 35 },
      },
      { ad: "Orada kendimi savunurum.", puan: { ogrenme: 40, iliski: 45 } },
      {
        ad: "Moralimi bozmadan işime devam ederim.",
        puan: { dayaniklilik: 85, ogrenme: 50 },
      },
    ],
  },
  L("d3", "duzen", "Takip etmem gereken şeyleri bazen unuturum.", true),
  L("o2", "ogrenme", "Bir şey ters gittiğinde önce kendi payıma bakarım."),
  {
    id: "sc6",
    tur: "senaryo",
    metin:
      "Teslim ettiğin bir işte, kimsenin fark etmediği bir hata buldun. Ne yaparsın?",
    secenekler: [
      {
        ad: "Hemen ilgililere söyler ve düzeltirim.",
        puan: { ogrenme: 80, iliski: 70, sonuc: 65 },
      },
      {
        ad: "Kimseye söylemeden sessizce düzeltirim.",
        puan: { duzen: 55, sonuc: 55, iliski: 35 },
      },
      {
        ad: "Biri sorarsa söylerim.",
        puan: { ogrenme: 25, iliski: 30, duzen: 30 },
      },
      {
        ad: "Söyler, düzeltir ve bir daha olmasın diye bir kontrol adımı eklerim.",
        puan: { duzen: 95, ogrenme: 85, sonuc: 70 },
      },
    ],
  },
  L("y3", "dayaniklilik", "Kötü geçen bir gün ertesi günümü de etkiler.", true),
  GECMIS("is", "Baştan sona senin yürüttüğün en büyük iş hangisiydi?", [
    ["Henüz böyle bir iş olmadı", 20],
    ["Ekibimin içinde küçük bir iş", 45],
    ["Bütün birimi etkileyen bir iş", 70],
    ["Şirketin geneline ya da en büyük müşteriye dokunan bir iş", 92],
  ]),
  L("s3", "sonuc", "Kimse istemeden işin bir sonraki adımını üstlenirim."),
  {
    id: "sc4",
    tur: "senaryo",
    metin:
      "Yeni gelen bir ekip arkadaşın sana sürekli soru soruyor. Ne yaparsın?",
    secenekler: [
      {
        ad: "Ona zaman ayırıp işi baştan anlatırım.",
        puan: { iliski: 85, duzen: 70 },
      },
      {
        ad: "Sık sorulanları yazıya döker, ona veririm.",
        puan: { duzen: 90, ogrenme: 65 },
      },
      {
        ad: "Kendi işime odaklanır, kısa cevaplar veririm.",
        puan: { sonuc: 65, iliski: 35 },
      },
      {
        ad: "Anlatırken ben de onun bakışından bir şey öğrenmeye çalışırım.",
        puan: { ogrenme: 80, iliski: 75 },
      },
    ],
  },
  L(
    "i3",
    "iliski",
    "Fikrimi kabul ettirmem gerektiğinde karşımdakini ikna edebilirim.",
  ),
  T(1),
  {
    id: "sc7",
    tur: "senaryo",
    metin:
      "İki ekip arkadaşın bir konuda anlaşamıyor ve iş durdu. Ne yaparsın?",
    secenekler: [
      {
        ad: "İkisini bir araya getirip ortak noktayı bulmaya çalışırım.",
        puan: { iliski: 90, sonuc: 65 },
      },
      {
        ad: "Yöneticiye haber veririm, o çözsün.",
        puan: { duzen: 50, iliski: 40, sonuc: 35 },
      },
      {
        ad: "Bana düşen kısmı bitirir ve beklerim.",
        puan: { sonuc: 45, dayaniklilik: 55 },
      },
      {
        ad: "Rakamlara bakıp hangi yolun daha iyi olduğunu gösteririm.",
        puan: { duzen: 75, sonuc: 80, ogrenme: 60 },
      },
    ],
  },
  L(
    "d2",
    "duzen",
    "Verdiğim sözleri ve teslim tarihlerini tek bir yerde takip ederim.",
  ),
  GECMIS(
    "egitim",
    "Son bir yılda işinle ilgili ne kadar eğitim aldın ya da kendi başına çalıştın?",
    [
      ["Hiç", 15],
      ["Birkaç saat", 35],
      ["Bir kurs ya da sertifika tamamladım", 65],
      ["Birden fazla kurs, düzenli çalışıyorum", 90],
    ],
  ),
  L(
    "o3",
    "ogrenme",
    "Alanımdaki gelişmeleri ve yeni araçları düzenli takip ederim.",
  ),
  {
    id: "sc5",
    tur: "senaryo",
    metin: "Arka arkaya üç işin ters gitti. Ne yaparsın?",
    secenekler: [
      {
        ad: "Ara verip neyin işe yaramadığına bakarım.",
        puan: { ogrenme: 80, dayaniklilik: 65 },
      },
      {
        ad: "Hemen bir sonrakine geçerim.",
        puan: { dayaniklilik: 90, sonuc: 70 },
      },
      {
        ad: "Günü kapatır, ertesi güne bırakırım.",
        puan: { dayaniklilik: 30 },
      },
      { ad: "Güvendiğim birine danışırım.", puan: { iliski: 70, ogrenme: 65 } },
    ],
  },
  L(
    "y2",
    "dayaniklilik",
    "Belirsiz ve sürekli değişen dönemlerde verimim düşer.",
    true,
  ),
  {
    id: "sc8",
    tur: "senaryo",
    metin:
      "Aynı gün iki acil iş geldi ve ikisine birden yetişemeyeceksin. Ne yaparsın?",
    secenekler: [
      {
        ad: "Etkisi büyük olanı seçer, diğerinin sahibine durumu hemen söylerim.",
        puan: { sonuc: 85, duzen: 75, iliski: 70 },
      },
      {
        ad: "İkisine de biraz biraz bakarım.",
        puan: { sonuc: 35, dayaniklilik: 55 },
      },
      {
        ad: "Kim daha çok baskı yapıyorsa önce onu yaparım.",
        puan: { iliski: 45, sonuc: 45, duzen: 30 },
      },
      {
        ad: "Birini ekipten birine devreder, takibini yaparım.",
        puan: { iliski: 75, duzen: 75, sonuc: 70 },
      },
    ],
  },
  // Alana özel durumlardan sonra 10 beceri sorusu (yetkinlikler.ts).
  ...YETKINLIKLER.map(
    (y, i): SenaryoSoru => ({
      id: `k${i + 1}`,
      tur: "senaryo",
      metin: y.soru,
      yetkinlik: y.id,
      secenekler: y.secenekler,
    }),
  ),
  GECMIS("rakam", "Yaptığın işlerin sonucunu rakamla anlatabilir misin?", [
    ["Pek anlatamam", 20],
    ["Birkaç örnek verebilirim", 50],
    ["İşlerimin çoğunu rakamla anlatabilirim", 75],
    ["Sonuçlarımı düzenli olarak kayıt altında tutuyorum", 95],
  ]),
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

/** Soru türlerinin ekranda görünen adları. */
export const SORU_TURU: Record<Soru["tur"], string> = {
  likert: "Sana ne kadar uyuyor",
  senaryo: "Durum sorusu",
  bilgi: "Bilgi sorusu",
  secim: "İş geçmişin",
};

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
  /** Bilgi sorularında doğru oranı (0-100). Eski paylaşım linklerinde yok. */
  bilgi: number | null;
  /** İş geçmişi soruları ortalaması (0-100). Eski paylaşım linklerinde yok. */
  birikim: number | null;
  /** 10 beceri puanı (0-100). Eski paylaşım linklerinde yok. */
  yetkinlik: Record<Yetkinlik, number> | null;
};

/** Bilgi puanı; eski linklerde düzen ve öğrenmenin ortalaması kullanılır. */
export function bilgiDegeri(p: Profil): number {
  return p.bilgi ?? (p.boyut.duzen + p.boyut.ogrenme) / 2;
}

/** İş geçmişi puanı; eski linklerde deneyim kullanılır. */
export function birikimDegeri(p: Profil): number {
  return p.birikim ?? p.deneyim;
}

/**
 * Soruyu seçilen mesleğe uyarlar: durum sorularının metni ve seçenekleri, hedef sorusunun
 * açıklaması, alana özel bilgi soruları. Durum sorularında puanlar değişmez,
 * yalnızca metin değişir (alanSorulari.ts).
 */
export function soruyuUyarla(s: Soru, alanId?: string): Soru {
  // "Ne kadar uyuyor" cümleleri ve iş geçmişi soruları: metin mesleğe göre.
  const ak = alanId ? ALAN_KISISEL[alanId] : undefined;
  if (ak && s.tur === "likert") {
    const i = (LIKERT_SIRA as readonly string[]).indexOf(s.id);
    if (ak.L[i]) s = { ...s, metin: ak.L[i] };
  } else if (ak && s.tur === "secim") {
    const i = (GECMIS_SIRA as readonly string[]).indexOf(s.id);
    if (ak.G[i]) s = { ...s, metin: ak.G[i] };
  }
  if (s.tur === "bilgi") {
    const t = s.alana && alanId ? ALAN_BILGI[alanId] : undefined;
    return t ? { ...s, ...t[Number(s.id.slice(1)) - 1] } : s;
  }
  // Beceri soruları (k1..k10) ve ek durumlar (sc6..sc8): metin mesleğe göre.
  if (s.tur === "senaryo" && alanId && ALAN_BECERI[alanId]) {
    const ab = ALAN_BECERI[alanId];
    const n = Number(s.id.replace(/\D/g, ""));
    const m = s.yetkinlik
      ? ab.beceriler[n - 1]
      : n >= 6
        ? ab.ekDurumlar[n - 6]
        : undefined;
    if (m)
      return {
        ...s,
        metin: m.metin,
        secenekler: s.secenekler.map((o, i) => ({
          ...o,
          ad: m.secenekler[i] ?? o.ad,
        })),
      };
  }
  const a = alanId ? ALAN_SORULARI[alanId] : undefined;
  if (!a) return s;
  if (s.tur === "secim" && s.id === "hedef") {
    return { ...s, aciklama: a.hedefAciklama };
  }
  if (s.tur !== "senaryo" || s.yetkinlik) return s;
  const d = a.durumlar[Number(s.id.slice(2)) - 1];
  if (!d) return s;
  return {
    ...s,
    metin: d.metin,
    secenekler: s.secenekler.map((o, i) => ({
      ...o,
      ad: d.secenekler[i] ?? o.ad,
    })),
  };
}

/** Bilgi sorularının cevap anahtarı: her soru, verilen cevap ve doğru mu. */
export function bilgiSonuclari(
  c: Cevaplar,
  alanId?: string,
): { soru: BilgiSoru; cevap: number | null; dogruMu: boolean }[] {
  return SORULAR.filter((s) => s.tur === "bilgi").map((s) => {
    const soru = soruyuUyarla(s, alanId) as BilgiSoru;
    const cevap = c[s.id] ?? null;
    return { soru, cevap, dogruMu: cevap === soru.dogru };
  });
}

export function profilHesapla(c: Cevaplar, alanId?: string): Profil {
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
    // Senaryo soruları: seçilen cevabın bu boyuta verdiği puan, bir soru gibi sayılır.
    for (const s of SORULAR) {
      if (s.tur !== "senaryo") continue;
      const i = c[s.id];
      if (i == null) continue;
      const p = s.secenekler[i]?.puan[b];
      if (p != null) puanlar.push(p);
    }
    boyut[b] = puanlar.reduce((a, x) => a + x, 0) / puanlar.length;
  }
  const bilgiler = bilgiSonuclari(c, alanId);
  const gecmis = SORULAR.filter(
    (s): s is SecimSoru => s.tur === "secim" && !!s.birikim,
  )
    .map((s) => c[s.id])
    .filter((v): v is number => v != null);
  const bilgi =
    (bilgiler.filter((b) => b.dogruMu).length / Math.max(1, bilgiler.length)) *
    100;
  // Beceri puanı: kendi sorusu %60, ilgili diğer ölçü %40.
  const yetkinlik = {} as Record<Yetkinlik, number>;
  for (const y of YETKINLIKLER) {
    const s = SORULAR.find(
      (q): q is SenaryoSoru => q.tur === "senaryo" && q.yetkinlik === y.id,
    );
    const i = s ? c[s.id] : null;
    const soruPuani = (i != null ? s?.secenekler[i]?.yp : undefined) ?? 50;
    const kaynaklar = Array.isArray(y.kaynak) ? y.kaynak : [y.kaynak];
    const diger =
      kaynaklar
        .map((k) => (k === "bilgi" ? bilgi : boyut[k]))
        .reduce((t, v) => t + v, 0) / kaynaklar.length;
    yetkinlik[y.id] = 0.6 * soruPuani + 0.4 * diger;
  }
  return {
    boyut,
    hedef: c.hedef ?? null,
    deneyim: c.deneyim ?? 40,
    bilgi,
    yetkinlik,
    birikim: gecmis.length
      ? gecmis.reduce((a, x) => a + x, 0) / gecmis.length
      : null,
  };
}

/**
 * X: bugünkü sonuçlar ve birikim (hedef, deneyim, iş geçmişi, iş bilgisi).
 * Y: çalışma tarzı (ilişki, düzen, öğrenme, dayanıklılık).
 */
export function konum(p: Profil): { x: number; y: number } {
  const b = bilgiDegeri(p);
  const g = birikimDegeri(p);
  const x =
    p.hedef === null
      ? 0.45 * p.boyut.sonuc + 0.15 * p.deneyim + 0.2 * g + 0.2 * b
      : 0.4 * p.hedef +
        0.2 * p.boyut.sonuc +
        0.1 * p.deneyim +
        0.15 * g +
        0.15 * b;
  const y =
    (p.boyut.iliski + p.boyut.duzen + p.boyut.ogrenme + p.boyut.dayaniklilik) /
    4;
  return { x, y };
}

export type TipId = ArketipId;
export type Tip = { id: TipId; ad: string; aciklama: string };

/** Profilde kullanılan altı ölçü (arketipler.ts NORM ile ölçeklenir). */
export function olcuPuanlari(p: Profil): Record<Olcu, number> {
  // İş bilgisi yerine, varsa teknik ustalık becerisi (alan soruları + teknik durum sorusu).
  return { ...p.boyut, bilgi: p.yetkinlik?.teknik ?? bilgiDegeri(p) };
}

/** Profilleri benzerlik sırasıyla döndürür (ilki kişinin profili). */
export function profilSirasi(p: Profil): TipId[] {
  const tamMi =
    BOYUTLAR.every((b) => p.boyut[b] >= 75) &&
    (p.yetkinlik?.teknik ?? bilgiDegeri(p)) >= 75;
  return arketipSirala(olcuPuanlari(p), tamMi).map((a) => a.id);
}

export function tipBul(p: Profil): Tip {
  const a = ARKETIP[profilSirasi(p)[0]];
  return { id: a.id, ad: a.ad, aciklama: a.aciklama };
}

export { TIP_DETAY, ARKETIPLER };

export function tipAdi(id: TipId): string {
  return ARKETIP[id].ad;
}

/** Paylaşım linki için profil kodu: alan.s-i-d-o-y.hedef.deneyim.bilgi.birikim */
export function kodla(alanId: string, p: Profil): string {
  const r = (v: number | null) => (v === null ? "x" : Math.round(v));
  return [
    alanId,
    BOYUTLAR.map((b) => r(p.boyut[b])).join("-"),
    r(p.hedef),
    r(p.deneyim),
    r(p.bilgi),
    r(p.birikim),
    ...(p.yetkinlik
      ? [YETKINLIK_IDLERI.map((y) => r(p.yetkinlik![y])).join("-")]
      : []),
  ].join(".");
}

/** Eski linkler (bilgi ve birikim olmadan, 4 parça) de okunur. */
export function coz(kod: string | undefined | null): {
  alanId: string;
  profil: Profil;
} | null {
  if (!kod) return null;
  const parca = kod.split(".");
  if (![4, 6, 7].includes(parca.length)) return null;
  const [alanId, b, h, d, bi = "x", bk = "x", yk] = parca;
  if (!alanId || !b || !h || !d) return null;
  const sayi = (t: string) => {
    const v = Number(t);
    return t !== "" && Number.isFinite(v)
      ? Math.max(0, Math.min(100, v))
      : null;
  };
  const bosOlabilir = (t: string): number | null | false => {
    if (t === "x") return null;
    const v = sayi(t);
    return v === null ? false : v;
  };
  const bs = b.split("-").map(sayi);
  if (bs.length !== 5 || bs.some((v) => v === null)) return null;
  const deneyim = sayi(d);
  if (deneyim === null) return null;
  const hedef = bosOlabilir(h);
  const bilgi = bosOlabilir(bi);
  const birikim = bosOlabilir(bk);
  if (hedef === false || bilgi === false || birikim === false) return null;
  const boyut = {} as Record<Boyut, number>;
  BOYUTLAR.forEach((k, i) => (boyut[k] = bs[i]!));
  let yetkinlik: Record<Yetkinlik, number> | null = null;
  if (yk) {
    const ys = yk.split("-").map(sayi);
    if (ys.length !== YETKINLIK_IDLERI.length || ys.some((v) => v === null))
      return null;
    yetkinlik = {} as Record<Yetkinlik, number>;
    YETKINLIK_IDLERI.forEach((k, i) => (yetkinlik![k] = ys[i]!));
  }
  return {
    alanId,
    profil: { boyut, hedef, deneyim, bilgi, birikim, yetkinlik },
  };
}

export function gucluVeGelisim(p: Profil): {
  guclu: Boyut[];
  gelisim: Boyut[];
} {
  const sirali = [...BOYUTLAR].sort((a, b) => p.boyut[b] - p.boyut[a]);
  return { guclu: sirali.slice(0, 2), gelisim: sirali.slice(-2).reverse() };
}

/** Becerilerde en güçlü 2 ve en zayıf 2 (eski linklerde boş). */
export function beceriGucluVeGelisim(
  p: Profil,
): { guclu: Yetkinlik[]; gelisim: Yetkinlik[] } | null {
  if (!p.yetkinlik) return null;
  const y = p.yetkinlik;
  const sirali = [...YETKINLIK_IDLERI].sort((a, b) => y[b] - y[a]);
  return { guclu: sirali.slice(0, 2), gelisim: sirali.slice(-2).reverse() };
}

export { YETKINLIK, YETKINLIKLER };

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
  bolge: string;
  profil: Profil;
  /** İlk %10, yeni başlayan gibi her zaman etiketlenen noktalar */
  ozel?: boolean;
  /** Ortalama değil, o grubun en iyileri */
  ust?: boolean;
};

const P = (
  hedef: number,
  deneyim: number,
  [sonuc, iliski, duzen, ogrenme, dayaniklilik]: number[],
): Profil => ({
  hedef,
  deneyim,
  boyut: { sonuc, iliski, duzen, ogrenme, dayaniklilik },
  bilgi: null,
  birikim: null,
  yetkinlik: null,
});

/** Bölgeye göre temsili kayma: [hedef, sonuç, ilişki, düzen, öğrenme, dayanıklılık] */
const BOLGE_KAYMA: Record<string, number[]> = {
  "Kuzey Amerika": [6, 5, 0, 3, 2, 2],
  Avrupa: [2, 0, -2, 6, 2, 0],
  Türkiye: [-3, 2, 6, -6, -1, 2],
  Asya: [3, 2, -3, 5, 3, 4],
  "Orta Doğu": [0, 2, 5, -3, -1, 1],
  "Latin Amerika": [-2, 1, 7, -5, 0, 1],
  Okyanusya: [3, 2, 1, 3, 4, 1],
};

const ULKELER: [string, string][] = [
  ["Türkiye", "Türkiye"],
  ["Almanya", "Avrupa"],
  ["İngiltere", "Avrupa"],
  ["Fransa", "Avrupa"],
  ["Hollanda", "Avrupa"],
  ["İsveç", "Avrupa"],
  ["İspanya", "Avrupa"],
  ["Polonya", "Avrupa"],
  ["ABD", "Kuzey Amerika"],
  ["Kanada", "Kuzey Amerika"],
  ["Japonya", "Asya"],
  ["Güney Kore", "Asya"],
  ["Çin", "Asya"],
  ["Hindistan", "Asya"],
  ["Singapur", "Asya"],
  ["BAE", "Orta Doğu"],
  ["Suudi Arabistan", "Orta Doğu"],
  ["Brezilya", "Latin Amerika"],
  ["Meksika", "Latin Amerika"],
  ["Avustralya", "Okyanusya"],
];

const SATIS_SEKTORLERI: [string, Profil][] = [
  ["B2B yazılım", P(45, 60, [70, 60, 72, 70, 58])],
  ["FMCG", P(62, 50, [62, 64, 66, 50, 58])],
  ["Otomotiv", P(70, 65, [66, 72, 44, 42, 64])],
  ["Perakende", P(52, 35, [54, 62, 44, 46, 52])],
  ["İlaç", P(60, 62, [62, 68, 64, 60, 56])],
  ["Sigorta", P(55, 50, [64, 66, 52, 48, 62])],
  ["Emlak", P(50, 45, [66, 70, 40, 46, 60])],
  ["Telekom", P(58, 45, [60, 58, 56, 50, 54])],
  ["Sanayi", P(62, 70, [60, 62, 62, 52, 58])],
];

const SATIS_BOLGELERI: [string, string][] = [
  ["ABD", "Kuzey Amerika"],
  ["Avrupa", "Avrupa"],
  ["Türkiye", "Türkiye"],
  ["Asya", "Asya"],
  ["Orta Doğu", "Orta Doğu"],
];

/** Aynı metin için hep aynı küçük oynama (-1..1), noktalar üst üste binmesin. */
function oyna(metin: string, tohum: number): number {
  let h = 2166136261 ^ tohum;
  for (let k = 0; k < metin.length; k++)
    h = Math.imul(h ^ metin.charCodeAt(k), 16777619);
  return ((h >>> 0) % 2001) / 1000 - 1;
}

const sinirla = (v: number) => Math.max(5, Math.min(98, v));

function kaydir(p: Profil, bolge: string, anahtar: string): Profil {
  const k = BOLGE_KAYMA[bolge] ?? [0, 0, 0, 0, 0, 0];
  const j = (t: number) => oyna(anahtar, t) * 9;
  return {
    hedef: sinirla((p.hedef ?? 55) + k[0] * 1.5 + oyna(anahtar, 1) * 14),
    deneyim: sinirla(p.deneyim + oyna(anahtar, 7) * 15),
    bilgi: null,
    birikim: null,
    yetkinlik: null,
    boyut: {
      sonuc: sinirla(p.boyut.sonuc + k[1] * 1.5 + j(2)),
      iliski: sinirla(p.boyut.iliski + k[2] * 1.5 + j(3)),
      duzen: sinirla(p.boyut.duzen + k[3] * 1.5 + j(4)),
      ogrenme: sinirla(p.boyut.ogrenme + k[4] * 1.5 + j(5)),
      dayaniklilik: sinirla(p.boyut.dayaniklilik + k[5] * 1.5 + j(6)),
    },
  };
}

const OZEL: Referans[] = [
  {
    ad: "Dünyada alanında ilk %25",
    kisa: "İlk %25",
    bolge: "Dünya",
    ozel: true,
    ust: true,
    profil: P(82, 70, [76, 74, 74, 74, 74]),
  },
  {
    ad: "Dünyada alanında ilk %10",
    kisa: "İlk %10",
    bolge: "Dünya",
    ozel: true,
    ust: true,
    profil: P(92, 80, [86, 82, 84, 84, 84]),
  },
  {
    ad: "Dünyada alanında ilk %1",
    kisa: "İlk %1",
    bolge: "Dünya",
    ozel: true,
    ust: true,
    profil: P(99, 92, [96, 93, 94, 95, 95]),
  },
  {
    ad: "Dünyada yeni başlayanlar (0-2 yıl)",
    kisa: "Yeni başlayan",
    bolge: "Dünya",
    ozel: true,
    profil: P(35, 20, [56, 52, 40, 74, 44]),
  },
];

/** Bir grubun en iyi %10'u: ortalamadan belirgin şekilde yukarıda. */
function enIyiler(p: Profil, anahtar: string): Profil {
  const j = (t: number) => oyna(anahtar, t) * 4;
  const yukari = (v: number, t: number) => Math.min(97, v + 17 + j(t));
  return {
    hedef: Math.min(99, Math.max((p.hedef ?? 55) + 28, 88) + j(1)),
    deneyim: Math.min(95, p.deneyim + 15),
    bilgi: null,
    birikim: null,
    yetkinlik: null,
    boyut: {
      sonuc: yukari(p.boyut.sonuc, 2),
      iliski: yukari(p.boyut.iliski, 3),
      duzen: yukari(p.boyut.duzen, 4),
      ogrenme: yukari(p.boyut.ogrenme, 5),
      dayaniklilik: yukari(p.boyut.dayaniklilik, 6),
    },
  };
}

/**
 * İnsanlar kendini değerlendirirken iyimser olur. Karşılaştırmada cevaplar
 * aşağı doğru düzeltilir: "çoğunlukla uyuyor" (75) yaklaşık 66 sayılır.
 */
export function kalibre(p: Profil): Profil {
  const k = (v: number) => 0.85 * v + 2;
  return {
    hedef: p.hedef === null ? null : p.hedef * 0.9,
    deneyim: p.deneyim,
    bilgi: p.bilgi === null ? null : k(p.bilgi),
    birikim: p.birikim === null ? null : k(p.birikim),
    yetkinlik: p.yetkinlik,
    boyut: {
      sonuc: k(p.boyut.sonuc),
      iliski: k(p.boyut.iliski),
      duzen: k(p.boyut.duzen),
      ogrenme: k(p.boyut.ogrenme),
      dayaniklilik: k(p.boyut.dayaniklilik),
    },
  };
}

function normalBirikimli(z: number): number {
  // Abramowitz-Stegun yaklaşımı
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/**
 * Tahmini yüzdelik: her ortalama grubun etrafında insanlar dağılır (standart
 * sapma 14 puan varsayımı). Kullanıcının bütün bu insanların yüzde kaçının
 * önünde olduğu hesaplanır.
 */
export function tahminiYuzdelik(senKalibre: Profil, refs: Referans[]): number {
  const ort = refs.filter((r) => !r.ozel && !r.ust);
  if (!ort.length) return 50;
  const puan = (p: Profil) => {
    const k = konum(p);
    return (k.x + k.y) / 2;
  };
  const s = puan(senKalibre);
  const oran =
    ort.reduce((t, r) => t + normalBirikimli((s - puan(r.profil)) / 14), 0) /
    ort.length;
  return Math.max(0.5, Math.min(99.5, oran * 100));
}

/** Ekranda ve paylaşım görselinde gösterilen sıra cümlesi. */
export function siraCumlesi(yuzdelik: number): string {
  const kisi = Math.round(yuzdelik);
  return yuzdelik >= 50
    ? `Tahmini sıran: ilk %${ilkYuzde(yuzdelik)}`
    : `Tahmini sıran: 100 kişiden ${kisi} kişinin önündesin`;
}

/** "İlk %Y" biçiminde gösterim. */
export function ilkYuzde(yuzdelik: number): number {
  const y = 100 - yuzdelik;
  if (y < 1) return 1;
  if (y < 10) return Math.ceil(y);
  return Math.ceil(y / 5) * 5;
}

/** Temsili noktalar. Gerçek ölçüm değildir; ekranda böyle yazılır. */
export function referanslar(alan: Alan | null, alanAdi: string): Referans[] {
  if (alan?.satis) {
    const liste: Referans[] = [];
    for (const [sektor, temel] of SATIS_SEKTORLERI)
      for (const [yer, bolge] of SATIS_BOLGELERI) {
        const anahtar = `${sektor}-${yer}`;
        const ortalama = kaydir(temel, bolge, anahtar);
        liste.push({
          ad: `${sektor} satışçısı, ${yer} ortalaması`,
          kisa: `${yer} ${sektor}`,
          bolge,
          profil: ortalama,
        });
        liste.push({
          ad: `${sektor} satışçısı, ${yer}: en iyi %10`,
          kisa: `${yer} ${sektor} ilk %10`,
          bolge,
          ust: true,
          profil: enIyiler(ortalama, `${anahtar}-ust`),
        });
      }
    return [...liste, ...OZEL];
  }
  const ad = alanAdi.toLocaleLowerCase("tr");
  const temel = P(58, 52, [60, 60, 58, 56, 56]);
  return [
    ...ULKELER.flatMap(([ulke, bolge]): Referans[] => {
      const ortalama = kaydir(temel, bolge, `${ulke}-${alan?.id ?? ad}`);
      return [
        {
          ad: `${ulke} ortalaması (${ad})`,
          kisa: ulke,
          bolge,
          profil: ortalama,
        },
        {
          ad: `${ulke}: alanındaki en iyi %10 (${ad})`,
          kisa: `${ulke} ilk %10`,
          bolge,
          ust: true,
          profil: enIyiler(ortalama, `${ulke}-${alan?.id ?? ad}-ust`),
        },
      ];
    }),
    ...OZEL,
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
