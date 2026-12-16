/**
 * Karnedeki 10 beceri. Her biri için bir karar (durum) sorusu var; doğru
 * cevap yok, seçeneklerin beceriye verdiği puan farklı. Beceri puanı, bu
 * sorunun puanı (%60) ile ilgili diğer soruların puanından (%40) oluşur.
 * Bu sorular ayrıca seçeneklerdeki "puan" ile beş çalışma boyutuna da katılır
 * (profil hesabı). Seçenekler ekranda karışık sırada durur, en iyi cevap hep
 * aynı yerde değildir.
 */

import type { Boyut } from "./isTesti";

export type Yetkinlik =
  | "teknik"
  | "pratik"
  | "analitik"
  | "uygulama"
  | "adaptasyon"
  | "inisiyatif"
  | "stres"
  | "iletisim"
  | "detay"
  | "zaman";

export type YetkinlikSecenek = {
  ad: string;
  /** Bu seçeneğin beceriye verdiği puan (0-100) */
  yp: number;
  /** Beş çalışma boyutuna katkısı */
  puan: Partial<Record<Boyut, number>>;
};

export type YetkinlikTanim = {
  id: Yetkinlik;
  ad: string;
  aciklama: string;
  guclu: string;
  gelisim: string;
  /** Beceri puanına %40 katılan diğer ölçü */
  kaynak: Boyut | "bilgi" | Boyut[];
  soru: string;
  secenekler: YetkinlikSecenek[];
};

const S = (
  ad: string,
  yp: number,
  puan: Partial<Record<Boyut, number>>,
): YetkinlikSecenek => ({ ad, yp, puan });

export const YETKINLIKLER: YetkinlikTanim[] = [
  {
    id: "teknik",
    ad: "Teknik ustalık",
    aciklama:
      "İşi bilme düzeyi, mesleki araç ve programlara hâkimiyet, bilgiyi pratiğe dökebilme.",
    guclu: "İşinin araçlarına hâkimsin, bildiğini işe dökebiliyorsun.",
    gelisim:
      "İşinde en çok kullandığın programın bilmediğin üç özelliğini bu ay öğren ve dene.",
    kaynak: "bilgi",
    soru: "İşinde yeni bir program ya da araç kullanılmaya başlandı ve ilk hafta bir sorun çıktı. Ne yaparsın?",
    secenekler: [
      S("Bilen birine sorarım, o halleder.", 40, { iliski: 60 }),
      S(
        "Kılavuza ve örneklere bakıp sorunu kendim çözerim, sonra ekibe nasıl yaptığımı gösteririm.",
        95,
        { ogrenme: 80, duzen: 70 },
      ),
      S("Eski yöntemle devam ederim.", 20, { dayaniklilik: 45 }),
      S(
        "Destek ekibine yazarım, beklerken işin diğer kısımlarına geçerim.",
        65,
        { duzen: 70, sonuc: 60 },
      ),
    ],
  },
  {
    id: "pratik",
    ad: "Pratiklik ve çözüm odaklılık",
    aciklama:
      "Sorunlar karşısında vakit kaybetmeden uygulanabilir ve hızlı çözümler üretebilme.",
    guclu: "Sorun çıkınca vakit kaybetmeden işe yarar bir çözüm buluyorsun.",
    gelisim:
      "Bir sorunla karşılaşınca önce “Bugün işi ne yürütür?” diye sor, kalıcı çözümü sonra planla.",
    kaynak: "sonuc",
    soru: "Bir sorun bildirildi ve kesin çözüm bir hafta sürecek. Ne yaparsın?",
    secenekler: [
      S("Kalıcı çözüm hazır olana kadar beklenmesini söylerim.", 35, {
        duzen: 50,
      }),
      S("Her ihtimali inceleyen ayrıntılı bir rapor hazırlarım.", 50, {
        duzen: 70,
        ogrenme: 55,
      }),
      S(
        "Bugün işi yürütecek geçici bir çözüm bulur, kalıcı çözümü de planlarım.",
        95,
        { sonuc: 85, duzen: 70 },
      ),
      S("Hızlıca bir şey denerim, tutmazsa başka bir şey denerim.", 65, {
        sonuc: 70,
        dayaniklilik: 65,
      }),
    ],
  },
  {
    id: "analitik",
    ad: "Analitik düşünme",
    aciklama:
      "Karmaşık durumları parçalara ayırıp sebep sonuç ilişkisi kurarak doğru karar verebilme.",
    guclu: "Karışık bir durumu parçalarına ayırıp asıl nedeni bulabiliyorsun.",
    gelisim:
      "Bir karar vermeden önce “Bunu hangi rakam gösterir?” diye sor ve o rakama bak.",
    kaynak: ["ogrenme", "duzen"],
    soru: "Son üç ayda işindeki önemli bir rakam (satış, şikâyet, teslim süresi gibi) belirgin şekilde kötüleşti. İlk ne yaparsın?",
    secenekler: [
      S("Ekipten tahmin toplarım.", 45, { iliski: 65 }),
      S("Hemen yeni bir yöntem ya da kampanya başlatırım.", 35, {
        sonuc: 65,
      }),
      S("Geçen yılın aynı dönemine bakarım, belki mevsimseldir.", 70, {
        duzen: 65,
        ogrenme: 60,
      }),
      S(
        "Rakamı parçalara ayırırım: hangi müşteri, hangi ürün, hangi hafta. Değişimin nereden geldiğini bulurum.",
        95,
        { ogrenme: 75, duzen: 80 },
      ),
    ],
  },
  {
    id: "uygulama",
    ad: "Uygulama hızı ve temiz iş",
    aciklama:
      "İşi temiz, hatasız ve zamanında teslim etme. Teknik, saha ve zanaat işlerinde özellikle önemli.",
    guclu: "İşini hem zamanında hem temiz teslim ediyorsun.",
    gelisim:
      "Sık yaptığın bir iş için kısa bir son kontrol listesi hazırla; hız kaybetmeden hatayı azaltır.",
    kaynak: "sonuc",
    soru: "Bir işi bugün teslim etmen gerekiyor ama son kontrole vaktin az. Ne yaparsın?",
    secenekler: [
      S(
        "En kritik yerleri hızlıca kontrol eder, zamanında teslim ederim.",
        92,
        { sonuc: 80, duzen: 70 },
      ),
      S("Kontrol etmeden teslim ederim, sonra düzeltirim.", 25, {
        sonuc: 55,
      }),
      S("Her şeyi kontrol edene kadar teslimi geciktiririm.", 50, {
        duzen: 75,
      }),
      S("Teslim ederim ve kontrol edemediğim kısmı açıkça not düşerim.", 75, {
        iliski: 65,
        duzen: 65,
      }),
    ],
  },
  {
    id: "adaptasyon",
    ad: "Öğrenme çevikliği",
    aciklama:
      "Yeni sistemlere, değişen teknolojilere ve farklı iş yapış biçimlerine hızla uyum sağlama.",
    guclu:
      "Değişime çabuk uyuyor, yeni sistemleri ilk öğrenenlerden oluyorsun.",
    gelisim:
      "Bir sonraki değişiklikte ilk deneyen gönüllü ol; erken başlamak uyumu kolaylaştırır.",
    kaynak: "ogrenme",
    soru: "Şirket, alıştığın çalışma şeklini tamamen değiştiriyor: yeni sistem, yeni ekip. Ne yaparsın?",
    secenekler: [
      S("Zorunlu olana kadar eski yöntemle devam ederim.", 25, {
        ogrenme: 25,
      }),
      S("Değişikliğin nedenini sorar, anlayınca uyum sağlarım.", 70, {
        ogrenme: 65,
        iliski: 60,
      }),
      S(
        "Değişikliğe karşı çıkar, eski yöntemin daha iyi olduğunu anlatırım.",
        30,
        { dayaniklilik: 50 },
      ),
      S("Erkenden öğrenir, ilk deneyenlerden olurum.", 95, {
        ogrenme: 90,
        dayaniklilik: 70,
      }),
    ],
  },
  {
    id: "inisiyatif",
    ad: "İnisiyatif ve sorumluluk",
    aciklama:
      "Sürekli yönlendirme beklemeden kendi işini sahiplenme ve gerektiğinde risk alabilme.",
    guclu: "Yönlendirme beklemeden işi sahipleniyorsun.",
    gelisim:
      "Bu ay kimsenin sahiplenmediği küçük bir işi üstlen ve sonucunu yöneticine anlat.",
    kaynak: "sonuc",
    soru: "Kimsenin sahiplenmediği ama yapılmazsa herkesi etkileyecek bir iş fark ettin. Ne yaparsın?",
    secenekler: [
      S("Yöneticime söylerim, o birini görevlendirir.", 55, { duzen: 60 }),
      S("Üstlenirim, yöneticime de haber veririm.", 95, {
        sonuc: 85,
        iliski: 65,
      }),
      S("Bir arkadaşla birlikte üstlenmeyi teklif ederim.", 80, {
        iliski: 75,
        sonuc: 70,
      }),
      S("Benim işim değil, karışmam.", 15, { sonuc: 30 }),
    ],
  },
  {
    id: "stres",
    ad: "Stres ve kriz yönetimi",
    aciklama:
      "Yoğun tempo, sıkı teslim tarihleri ve beklenmedik aksaklıklar altında soğukkanlı kalabilme.",
    guclu: "İşler sarpa sardığında soğukkanlı kalıyorsun.",
    gelisim:
      "Kriz anında ilk 5 dakikada ne yapacağını önceden yaz: kime haber verilir, ne kurtarılır.",
    kaynak: "dayaniklilik",
    soru: "Teslimden iki saat önce önemli bir dosya bozuldu ya da sistem çöktü. Ne yaparsın?",
    secenekler: [
      S("Panikler, herkese haber veririm.", 30, { dayaniklilik: 30 }),
      S("Kimseye söylemeden sessizce baştan yapmaya başlarım.", 50, {
        sonuc: 65,
        iliski: 30,
      }),
      S(
        "Sakinleşip neyin kurtarılabileceğine bakar, ilgilileri hemen bilgilendiririm.",
        95,
        { dayaniklilik: 90, iliski: 65 },
      ),
      S("Teslimin ertelenmesini isterim.", 45, { duzen: 55 }),
    ],
  },
  {
    id: "iletisim",
    ad: "İletişim ve ekip uyumu",
    aciklama:
      "İş arkadaşlarıyla net iletişim kurabilme, bilgi paylaşma ve ortak hedefe uyumlu çalışma.",
    guclu:
      "Net konuşuyor, bildiğini paylaşıyorsun; ekip seninle rahat çalışıyor.",
    gelisim:
      "Önemli bir gelişmeyi öğrendiğinde aynı gün, üç cümlelik bir mesajla ekibe yaz.",
    kaynak: "iliski",
    soru: "Ekipte herkesin bilmesi gereken önemli bir değişiklik öğrendin. Ne yaparsın?",
    secenekler: [
      S("Sorana anlatırım.", 35, { iliski: 40 }),
      S("Yakın olduğum birkaç kişiye söylerim.", 40, { iliski: 55 }),
      S("Kısa ve net bir mesajla herkese yazar, soruları cevaplarım.", 95, {
        iliski: 85,
        duzen: 70,
      }),
      S("Bir sonraki toplantıda söylerim.", 55, { duzen: 55 }),
    ],
  },
  {
    id: "detay",
    ad: "Detay ve kalite bilinci",
    aciklama:
      "Yapılan işte hata payını en aza indirme ve kalite standartlarını koruma titizliği.",
    guclu: "Ayrıntıyı kaçırmıyor, işin kalitesini koruyorsun.",
    gelisim:
      "Teslimden önce işine 5 dakika ara verip taze gözle bir kez daha bak.",
    kaynak: "duzen",
    soru: "Senden önce hazırlanmış bir raporda küçük ama tekrar eden hatalar gördün. Ne yaparsın?",
    secenekler: [
      S("Sadece düzeltirim.", 60, { duzen: 65 }),
      S(
        "Hataları düzeltir, nereden kaynaklandığını bulup hazırlayana söylerim.",
        95,
        { duzen: 90, iliski: 60 },
      ),
      S("Yöneticiye bildiririm.", 50, { duzen: 55 }),
      S("Rapor büyük oranda doğru, olduğu gibi devam ederim.", 20, {
        sonuc: 45,
      }),
    ],
  },
  {
    id: "zaman",
    ad: "Zaman ve öncelik yönetimi",
    aciklama:
      "Birden fazla görevi önem sırasına koyup planlı bir şekilde tamamlayabilme.",
    guclu: "İşlerini önem sırasına koyuyor, planladığını bitiriyorsun.",
    gelisim:
      "Her sabah listenden sadece üç işi “bugün mutlaka” diye işaretle ve önce onları bitir.",
    kaynak: "duzen",
    soru: "Pazartesi sabahı listende 12 iş var. Nasıl başlarsın?",
    secenekler: [
      S("Gelen sırayla yaparım.", 35, { duzen: 45 }),
      S("Kimin işi daha acil diye sorar, ona göre yaparım.", 65, {
        iliski: 65,
      }),
      S("En kolaylardan başlayıp listeyi hızla kısaltırım.", 50, {
        sonuc: 60,
      }),
      S("Önem ve aciliyete göre sıralar, en önemli üçünü sabaha koyarım.", 95, {
        duzen: 90,
        sonuc: 75,
      }),
    ],
  },
];

export const YETKINLIK_IDLERI = YETKINLIKLER.map((y) => y.id);

export const YETKINLIK = Object.fromEntries(
  YETKINLIKLER.map((y) => [y.id, y]),
) as Record<Yetkinlik, YetkinlikTanim>;
