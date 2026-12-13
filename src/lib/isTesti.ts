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

export type SenaryoSecenek = {
  ad: string;
  puan: Partial<Record<Boyut, number>>;
};

export type SenaryoSoru = {
  id: string;
  tur: "senaryo";
  metin: string;
  secenekler: SenaryoSecenek[];
  /** Satış alanı seçildiyse bunlar kullanılır. */
  metinSatis?: string;
  seceneklerSatis?: SenaryoSecenek[];
};

export type Soru = LikertSoru | SecimSoru | SenaryoSoru;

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
    metinSatis:
      "Büyük bir müşteri imzadan bir gün önce ek indirim istiyor. Ne yaparsın?",
    seceneklerSatis: [
      {
        ad: "Müşteriyi kaçırmamak için kabul ederim.",
        puan: { iliski: 75, sonuc: 25 },
      },
      {
        ad: "Nedenini sorar, indirim yerine başka bir değer öneririm.",
        puan: { iliski: 85, sonuc: 85 },
      },
      {
        ad: "Kibarca hayır derim, fiyat bu.",
        puan: { sonuc: 70, dayaniklilik: 75, iliski: 40 },
      },
      {
        ad: "Karar vermeden önce yöneticime danışırım.",
        puan: { duzen: 60, sonuc: 35 },
      },
    ],
  },
  L("d1", "duzen", "Haftamı önceden planlarım."),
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
  L("i2", "iliski", "Karşımdakinin ne istediğini o söylemeden anlarım."),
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
  L("y3", "dayaniklilik", "Kötü geçen bir gün ertesi günümü de etkiler.", true),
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
    metinSatis: "Arka arkaya üç müşteriden “hayır” aldın. Ne yaparsın?",
  },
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

/** Seçilen alana göre senaryo metinleri (satışçıya satış örneği). */
export function soruyuUyarla(s: Soru, satis: boolean): Soru {
  if (s.tur !== "senaryo" || !satis) return s;
  return {
    ...s,
    metin: s.metinSatis ?? s.metin,
    secenekler: s.seceneklerSatis ?? s.secenekler,
  };
}

export function profilHesapla(c: Cevaplar, satis = false): Profil {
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
    for (const s0 of SORULAR) {
      if (s0.tur !== "senaryo") continue;
      const s = soruyuUyarla(s0, satis) as SenaryoSoru;
      const i = c[s.id];
      if (i == null) continue;
      const p = s.secenekler[i]?.puan[b];
      if (p != null) puanlar.push(p);
    }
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

export type TipId = Boyut | "tam";
export type Tip = { id: TipId; ad: string; aciklama: string; ikinci: Boyut };

export function tipBul(p: Profil): Tip {
  const sirali = [...BOYUTLAR].sort((a, b) => p.boyut[b] - p.boyut[a]);
  if (BOYUTLAR.every((b) => p.boyut[b] >= 75))
    return {
      id: "tam",
      ad: "Tam Paket",
      aciklama:
        "Beş alanın hepsinde güçlüsün. Hem sonuç alıyor hem de bunu sürdürülebilir bir şekilde yapıyorsun.",
      ikinci: sirali[0],
    };
  const ilk = BOYUT[sirali[0]];
  return {
    id: sirali[0],
    ad: ilk.tip,
    aciklama: ilk.tipAciklama,
    ikinci: sirali[1],
  };
}

export type TipDetay = {
  uzun: string;
  simdi: string[];
  gelecek: { ad: string; neden: string }[];
  ekip: string;
  dikkat: string[];
  iyiAnlasir: TipId;
};

/** Her profil için sonuç ekranının dolu bölümleri. */
export const TIP_DETAY: Record<TipId, TipDetay> = {
  sonuc: {
    uzun: "Senin için iş, bitince iştir. Belirsiz bir hedef seni rahatsız eder; ne istendiğini netleştirir, yolu çizer ve sonuna kadar gidersin. Ekipler zor bir dönemde genellikle sana bakar, çünkü sözünü tuttuğunu bilirler.",
    simdi: [
      "Bu çeyrek için tek bir büyük hedef seç ve her pazartesi ona ne kadar yaklaştığını yaz.",
      "Bitirdiğin işleri ayda bir kez yöneticine rakamla göster. Sonuçların görünür olsun.",
      "Bir sonraki projede planlama kısmını başka birine bırakma, kendin üstlen.",
    ],
    gelecek: [
      {
        ad: "Ekip liderliği",
        neden: "Hedefi netleştirip ekibi oraya taşımak senin doğal işin.",
      },
      {
        ad: "Proje ve operasyon yönetimi",
        neden: "Teslim tarihi olan her işte öne çıkarsın.",
      },
      {
        ad: "Kendi işini kurmak",
        neden: "Sonucu kimsenin sana getirmediği yerde rahat edersin.",
      },
    ],
    ekip: "Ekipte tempo belirleyen kişisin. İnsanlar senin yanında daha hızlı çalışır, ama herkes senin hızında olmayabilir; bazen durup kimin geride kaldığına bakman ekibi daha güçlü yapar.",
    dikkat: [
      "Sonuca odaklanırken yol üzerindeki insanları atlayabilirsin.",
      "Her şeyi kendin bitirmeye çalışmak seni uzun vadede yorar. İş dağıtmayı öğren.",
    ],
    iyiAnlasir: "iliski",
  },
  iliski: {
    uzun: "İnsanları okursun. Bir toplantıya girdiğinde kimin ne düşündüğünü, kimin ikna olmadığını erkenden fark edersin. İşlerin çoğu senin kurduğun güven sayesinde yürür, çoğu zaman bunu fark etmeden yaparsın.",
    simdi: [
      "Ağındaki 5 kişiye bu hafta sadece hal hatır için yaz. Bir iş istemeden.",
      "Ertelediğin bir zor konuşmayı bu hafta yap; senin için sandığından kolay olacak.",
      "Bir müşterinin ya da iş arkadaşının sorununu çözdüğünde bunu kısa bir notla kayda geçir.",
    ],
    gelecek: [
      {
        ad: "Kilit müşteri yönetimi",
        neden: "Uzun ilişkiler senin elinde büyür.",
      },
      {
        ad: "İş geliştirme ve ortaklıklar",
        neden: "Doğru insanları bir araya getirmekte iyisin.",
      },
      {
        ad: "İnsan ve ekip yönetimi",
        neden: "İnsanlar sana açılır, bu iyi yöneticinin en önemli malzemesi.",
      },
    ],
    ekip: "Ekibin yapıştırıcısısın. Gerginlikleri yumuşatır, yeni gelenleri içeri alırsın. En verimli olduğun yer, insanlarla sık temas ettiğin ve kararların konuşarak alındığı ortamlar.",
    dikkat: [
      "Herkesi memnun etmeye çalışırken kendi önceliğini kaybedebilirsin.",
      "Rakam ve takip tarafını ihmal edersen kurduğun ilişkiler sonuca dönmeyebilir.",
    ],
    iyiAnlasir: "duzen",
  },
  duzen: {
    uzun: "Sende her şeyin bir yeri var. Takvimin dolu ama karışık değil, rakamların güncel. Başkalarının unuttuğu küçük işleri sen hatırlarsın ve bu yüzden işler sende aksamaz. Güvenilirlik senin markan.",
    simdi: [
      "Kullandığın takip sistemini bir sayfalık bir rehbere çevir ve ekiple paylaş.",
      "Haftalık rakamlarından bir tanesini seç ve 3 ay boyunca iyileştirmeye odaklan.",
      "Planladığın bir işe bilerek biraz boşluk bırak; beklenmedik fırsatlara yer açılsın.",
    ],
    gelecek: [
      {
        ad: "Operasyon ve süreç yönetimi",
        neden: "Dağınık işleri sisteme bağlamak senin uzmanlığın.",
      },
      {
        ad: "Analiz ve raporlama",
        neden: "Rakamları takip etmek sana zahmet değil, keyif.",
      },
      {
        ad: "Kalite ve uyum",
        neden: "Detayı kaçırmaman bu işlerde altın değerinde.",
      },
    ],
    ekip: "Ekibin hafızasısın. Kim neyi ne zaman söz verdi, sen bilirsin. İnsanlar senin sayende sakin çalışır. Plansız ve sürekli değişen ortamlar ise seni yorabilir.",
    dikkat: [
      "Plana fazla bağlı kalmak hızlı değişen durumlarda seni yavaşlatabilir.",
      "Her detayı mükemmel yapmaya çalışırken önemli olanı geciktirebilirsin.",
    ],
    iyiAnlasir: "sonuc",
  },
  ogrenme: {
    uzun: "Bugün dünden biraz daha iyisin ve bunu bilerek yapıyorsun. Geri bildirim seni kırmaz, besler. Yeni bir yöntemi ilk deneyenlerden birisin ve hatalarından çabuk ders çıkarırsın. Bu, uzun vadede en hızlı büyüyen profil.",
    simdi: [
      "Bu ay öğrenmek istediğin tek bir beceri seç ve her hafta 2 saatini ona ayır.",
      "Öğrendiğin bir şeyi ekibine 15 dakikalık bir sunumla anlat. Öğretmek kalıcı yapar.",
      "Senden iyi yapan birinden düzenli bir geri bildirim görüşmesi iste.",
    ],
    gelecek: [
      {
        ad: "Uzmanlık ve danışmanlık",
        neden: "Bir konuyu derinlemesine öğrenip başkalarına aktarabilirsin.",
      },
      {
        ad: "Ürün ve inovasyon",
        neden: "Yeni şeyleri denemekten çekinmiyorsun.",
      },
      {
        ad: "Eğitim ve koçluk",
        neden: "Gelişimin nasıl çalıştığını kendinden biliyorsun.",
      },
    ],
    ekip: "Ekibe yeni fikirler getirirsin. Toplantılarda 'bunu başka türlü deneyelim mi' diyen genellikle sensin. Rutin ve tekrar eden işlerde ise sıkılabilirsin.",
    dikkat: [
      "Sürekli yeni şeylere geçerken başladığın işleri yarım bırakabilirsin.",
      "Öğrenmek, sonuç almanın yerine geçmesin. Öğrendiğini bir hedefe bağla.",
    ],
    iyiAnlasir: "sonuc",
  },
  dayaniklilik: {
    uzun: "Baskı arttığında sesin değil, odağın yükselir. Bir 'hayır' seni durdurmaz, bir sonraki denemeye geçersin. Kötü günler sende iz bırakmaz; ertesi sabah yeniden başlarsın. Zor işlerin ve zor dönemlerin insanısın.",
    simdi: [
      "En zor müşteriyi, projeyi ya da görevi bu ay bilerek sen üstlen.",
      "Kötü geçen günlerin ardından seni toparlayan şeyleri yaz ve ekiple paylaş.",
      "Dinlenmeyi de planına koy. Dayanıklılık, sürekli zorlanmak demek değil.",
    ],
    gelecek: [
      {
        ad: "Saha ve yeni pazar açma",
        neden: "Reddedilmenin bol olduğu işlerde ayakta kalırsın.",
      },
      {
        ad: "Kriz ve değişim yönetimi",
        neden: "Herkes panik yaparken sakin kalmak senin işin.",
      },
      {
        ad: "Yüksek hedefli satış",
        neden: "Baskı seni yavaşlatmaz, hızlandırır.",
      },
    ],
    ekip: "Ekibin çapasısın. Zor zamanlarda insanlar sana bakıp sakinleşir. Ama herkes senin kadar çabuk toparlanmaz; onlara zaman tanımak ekibi bir arada tutar.",
    dikkat: [
      "Yorulduğunu geç fark edebilirsin. İşaretleri dinle.",
      "Zorluğa alışık olduğun için yardım istemeyi erteleyebilirsin.",
    ],
    iyiAnlasir: "ogrenme",
  },
  tam: {
    uzun: "Beş alanın hepsinde güçlüsün. Hem sonuç alıyor hem de insanlarla, düzenle ve öğrenmeyle bunu sürdürülebilir kılıyorsun. Bu profil az görülür ve genellikle hızla sorumluluk alan kişilerde çıkar.",
    simdi: [
      "Bildiklerini birine öğret, düzenli görüştüğün bir mentorluk ilişkisi kur.",
      "Seni zorlayacak, daha büyük bir hedef ya da rol iste.",
      "Güçlü yanlarından birini bilerek bir başkasının işine kat ve etkisini ölç.",
    ],
    gelecek: [
      {
        ad: "Üst düzey yöneticilik",
        neden: "Hem sonucu hem insanı aynı anda taşıyabilirsin.",
      },
      {
        ad: "Kendi işini kurmak",
        neden: "Bir şirketin ihtiyaç duyduğu her şeyden biraz sende var.",
      },
      {
        ad: "Dönüşüm projeleri",
        neden: "Çok yönlü olmak büyük değişimleri yönetmeyi kolaylaştırır.",
      },
    ],
    ekip: "Ekipte rol model olursun. Dikkat etmen gereken tek şey, herkesin senin kadar çok yönlü olmadığını unutmamak; insanların güçlü yanlarına göre iş dağıtmak.",
    dikkat: [
      "Her şeyi yapabildiğin için her şeyi üstlenme tuzağına düşebilirsin.",
      "Kendini geliştirecek zorluk bulamazsan motivasyonun düşebilir.",
    ],
    iyiAnlasir: "ogrenme",
  },
};

export function tipAdi(id: TipId): string {
  return id === "tam" ? "Tam Paket" : BOYUT[id].tip;
}

/** Paylaşım linki için profil kodu: alan.s-i-d-o-y.hedef.deneyim */
export function kodla(alanId: string, p: Profil): string {
  const r = (v: number) => Math.round(v);
  return [
    alanId,
    BOYUTLAR.map((b) => r(p.boyut[b])).join("-"),
    p.hedef === null ? "x" : r(p.hedef),
    r(p.deneyim),
  ].join(".");
}

export function coz(kod: string | undefined | null): {
  alanId: string;
  profil: Profil;
} | null {
  if (!kod) return null;
  const [alanId, b, h, d] = kod.split(".");
  if (!alanId || !b || !h || !d) return null;
  const sayi = (t: string) => {
    const v = Number(t);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : null;
  };
  const bs = b.split("-").map(sayi);
  if (bs.length !== 5 || bs.some((v) => v === null)) return null;
  const deneyim = sayi(d);
  if (deneyim === null) return null;
  const hedef = h === "x" ? null : sayi(h);
  if (h !== "x" && hedef === null) return null;
  const boyut = {} as Record<Boyut, number>;
  BOYUTLAR.forEach((k, i) => (boyut[k] = bs[i]!));
  return { alanId, profil: { boyut, hedef, deneyim } };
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
