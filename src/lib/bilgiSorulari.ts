/**
 * Bilgi soruları: doğru cevabı olan, iş bilgisini ölçen sorular.
 *
 * 6 genel iş bilgisi sorusu her alanda aynıdır. Ardından seçilen alana özel 2
 * teknik soru gelir. "Diğer" seçildiyse onların yerine 2 genel soru daha sorulur.
 * Her sorunun altında, sonuç ekranında gösterilen kısa bir açıklama var.
 * Her şıkta "Emin değilim" de vardır; boş geçmek yanlış sayılır.
 */

export type BilgiIcerik = {
  metin: string;
  secenekler: string[];
  /** Doğru şıkkın sırası (0'dan başlar). */
  dogru: number;
  aciklama: string;
};

const B = (
  metin: string,
  secenekler: string[],
  dogru: number,
  aciklama: string,
): BilgiIcerik => ({ metin, secenekler, dogru, aciklama });

/** Her alanda sorulan genel iş bilgisi soruları (b1..b6). */
export const GENEL_BILGI: BilgiIcerik[] = [
  B(
    "Bir ürünün fiyatı önce %20 arttı, sonra %20 düştü. Son fiyat ilk fiyata göre nerede?",
    [
      "İlk fiyatla aynı",
      "İlk fiyattan %4 düşük",
      "İlk fiyattan %4 yüksek",
      "İlk fiyattan %2 düşük",
    ],
    1,
    "100 TL önce 120 TL olur, sonra 120'nin %20'si olan 24 TL düşer ve 96 TL kalır. Yani %4 düşük.",
  ),
  B(
    "KPI denince ne anlaşılır?",
    [
      "Yıllık izin planı",
      "Şirketin kâr payı dağıtımı",
      "İşin hedefe ne kadar yaklaştığını gösteren temel ölçü",
      "Bir proje yönetim programı",
    ],
    2,
    "KPI, temel performans göstergesi demektir: satış, çözülen talep, teslim süresi gibi işin gidişini gösteren ana rakam.",
  ),
  B(
    "100 bin TL harcadığın bir iş, sana toplam 130 bin TL geri getirdi. Yatırımın getirisi (ROI) yüzde kaç?",
    ["%30", "%130", "%23", "%77"],
    0,
    "Getiri, kazancın harcamaya bölümüdür: (130 - 100) / 100 = %30.",
  ),
  B(
    "Bir ekipteki aylık maaşlar (bin TL): 30, 32, 35, 36 ve 200. Ekipte tipik maaşı en iyi hangisi anlatır?",
    [
      "Ortalama, yani 66,6 bin TL",
      "En yüksek maaş",
      "En düşük maaş",
      "Ortanca, yani 35 bin TL",
    ],
    3,
    "Tek bir çok yüksek değer ortalamayı yukarı çeker. Sıralayınca ortada kalan değer (ortanca) tipik kişiyi daha iyi anlatır.",
  ),
  B(
    "Bir oran %40'tan %45'e çıktı. Hangisi doğru söylenir?",
    ["%5 arttı", "5 puan arttı", "%45 arttı", "Değişmedi sayılır"],
    1,
    "Yüzdeler arasındaki fark puanla söylenir: 5 puan. Oransal artış ise 5 / 40 = %12,5'tir.",
  ),
  B(
    "Ciro ile kâr arasındaki fark nedir?",
    [
      "İkisi aynı şeydir",
      "Kâr, vergiden önceki cirodur",
      "Ciro satışların toplamıdır, kâr giderler çıktıktan sonra kalandır",
      "Ciro yalnızca nakit satışlardır",
    ],
    2,
    "Ciro, satılan her şeyin toplam tutarıdır. Kâr, bu tutardan maliyetler ve giderler çıktıktan sonra kalan paradır.",
  ),
];

/** "Diğer" alanı seçildiğinde alana özel soruların yerine sorulanlar. */
export const DIGER_BILGI: [BilgiIcerik, BilgiIcerik] = [
  B(
    "Bir projede kapsam kayması ne demektir?",
    [
      "Projeye plansız şekilde sürekli yeni iş eklenmesi",
      "Projenin erken bitmesi",
      "Bütçenin artırılması",
      "Ekibin başka bir projeye geçmesi",
    ],
    0,
    "Kapsam kayması, baştaki plan değişmeden işe sürekli yeni istekler eklenmesidir. Süre ve bütçeyi en çok aşan nedenlerden biridir.",
  ),
  B(
    "İş hayatında 80/20 kuralı (Pareto) genelde ne anlatır?",
    [
      "Çalışanların %80'i aynı işi yapar",
      "Sonuçların büyük kısmı az sayıdaki nedenden gelir",
      "Bir işin %20'si planlama olmalıdır",
      "Gelirin %20'si vergiye gider",
    ],
    1,
    "Örneğin satışın büyük kısmı az sayıda müşteriden, şikâyetlerin çoğu birkaç sorundan gelir. Önce o az sayıdaki nedene odaklanmak gerekir.",
  ),
];

/** Alana özel 2 teknik soru. */
export const ALAN_BILGI: Record<string, [BilgiIcerik, BilgiIcerik]> = {
  satis: [
    B(
      "Satışta dönüşüm oranı neyi gösterir?",
      [
        "Müşterinin ödeme yapma süresini",
        "Görüşülen adaylardan kaçının müşteriye dönüştüğünü",
        "Satışçının yıllık prim oranını",
        "İade edilen ürünlerin oranını",
      ],
      1,
      "100 adayla görüşüp 20'sine satış yaptıysan dönüşüm oranın %20'dir.",
    ),
    B(
      "Mevcut bir müşteriye aldığı ürünün daha üst paketini satmaya ne denir?",
      ["Çapraz satış", "Soğuk arama", "Üst satış (upsell)", "Kampanya satışı"],
      2,
      "Üst satış, aynı ihtiyacın daha üst sürümünü satmaktır. Çapraz satış ise yanına farklı bir ürün eklemektir.",
    ),
  ],
  pazarlama: [
    B(
      "Bir reklamın tıklama oranı (CTR) nasıl hesaplanır?",
      [
        "Tıklama sayısı / gösterim sayısı",
        "Harcanan bütçe / tıklama sayısı",
        "Satış sayısı / tıklama sayısı",
        "Gösterim sayısı / takipçi sayısı",
      ],
      0,
      "Reklam 1.000 kez gösterilip 20 kez tıklandıysa tıklama oranı %2'dir.",
    ),
    B(
      "Müşteri edinme maliyeti (CAC) neyi gösterir?",
      [
        "Bir müşterinin yıllık harcamasını",
        "Ürünün üretim maliyetini",
        "Reklam ajansının aylık ücretini",
        "Bir yeni müşteri kazanmak için ortalama ne harcandığını",
      ],
      3,
      "Pazarlama ve satış harcamaları, kazanılan yeni müşteri sayısına bölünür.",
    ),
  ],
  musteri: [
    B(
      "Net Tavsiye Skoru (NPS) nasıl hesaplanır?",
      [
        "Tüm puanların ortalaması alınır",
        "Tavsiye edenlerin yüzdesinden kötüleyenlerin yüzdesi çıkarılır",
        "Şikâyet sayısı toplam müşteriye bölünür",
        "En yüksek puan verenler sayılır",
      ],
      1,
      "0 ile 10 arası puanda 9 ve 10 verenler tavsiye eden, 0 ile 6 verenler kötüleyen sayılır. İki yüzdenin farkı NPS'tir.",
    ),
    B(
      "Müşteri hizmetlerinde SLA ne demektir?",
      [
        "Müşteriye söz verilen hizmet seviyesi, örneğin en geç ne kadar sürede dönüleceği",
        "Satış sonrası indirim listesi",
        "Çağrı merkezinin çalışma saatleri",
        "Müşteri şikâyet formu",
      ],
      0,
      "SLA, hizmet seviyesi sözleşmesidir. Cevap ve çözüm süreleri gibi sözler burada yazılır.",
    ),
  ],
  yazilim: [
    B(
      "Git'te birleştirme çakışması (merge conflict) ne zaman olur?",
      [
        "İki dal farklı dosyaları değiştirdiğinde",
        "Depo internete bağlı olmadığında",
        "İki değişiklik aynı satırları farklı şekilde değiştirdiğinde",
        "Commit mesajı boş bırakıldığında",
      ],
      2,
      "Git hangi değişikliğin kalacağına kendisi karar veremez ve seçimi sana bırakır.",
    ),
    B(
      "Bir algoritmanın O(n²) olması pratikte ne anlatır?",
      [
        "Veri iki katına çıkınca süre de iki katına çıkar",
        "Süre veriden bağımsızdır",
        "Veri iki katına çıkınca süre yarıya iner",
        "Veri iki katına çıkınca süre yaklaşık dört katına çıkar",
      ],
      3,
      "Süre verinin karesiyle büyür: 2 kat veri, yaklaşık 4 kat süre demektir.",
    ),
  ],
  muhendislik: [
    B(
      "Toplam Ekipman Etkinliği (OEE) hangi üç şeyin çarpımıdır?",
      [
        "Kullanılabilirlik, performans ve kalite",
        "Maliyet, süre ve kalite",
        "Enerji, hız ve bakım",
        "Personel, makine ve malzeme",
      ],
      0,
      "Örneğin %90 kullanılabilirlik, %90 performans ve %95 kalite yaklaşık %77 OEE eder.",
    ),
    B(
      "Bir hatanın asıl nedenini bulmak için sık kullanılan basit yöntem hangisidir?",
      ["Gantt şeması", "5 Neden (5 Why)", "SWOT analizi", "Beyin fırtınası"],
      1,
      "Soruna art arda 'neden' diye sorarak yüzeydeki belirtiden asıl nedene inilir.",
    ),
  ],
  finans: [
    B(
      "Bir şirket kâr ediyor görünüyor ama kasada para yok. En olası açıklama nedir?",
      [
        "Kâr yanlış hesaplanmıştır",
        "Vergi oranı yüksektir",
        "Satışlar vadeli yapılmış, alacaklar henüz tahsil edilmemiştir",
        "Şirketin borcu yoktur",
      ],
      2,
      "Kâr satış anında yazılır, para ise tahsil edilince gelir. Bu yüzden nakit akışı ayrıca takip edilir.",
    ),
    B(
      "Bilançoda varlıklar neye eşittir?",
      [
        "Gelir eksi gider",
        "Ciro artı stok",
        "Kâr artı nakit",
        "Borçlar artı öz kaynaklar",
      ],
      3,
      "Temel muhasebe eşitliği: Varlıklar = Borçlar + Öz kaynaklar.",
    ),
  ],
  ik: [
    B(
      "Personel devir hızı nasıl hesaplanır?",
      [
        "Dönemde ayrılan kişi sayısı / ortalama çalışan sayısı",
        "İşe alınan kişi / başvuru sayısı",
        "Toplam maaş / çalışan sayısı",
        "Ortalama kıdem / çalışan sayısı",
      ],
      0,
      "Yılda 12 kişi ayrıldı ve ortalama 100 kişi çalıştıysa devir hızı %12'dir.",
    ),
    B(
      "Mülakatta STAR tekniği adayın neyi anlatmasını ister?",
      [
        "Güçlü ve zayıf yanlarını",
        "Durumu, görevi, yaptığı eylemi ve sonucu",
        "Maaş beklentisini ve başlama tarihini",
        "Okulunu ve sertifikalarını",
      ],
      1,
      "STAR: Situation (durum), Task (görev), Action (eylem), Result (sonuç). Geçmişte gerçekten ne yapıldığını ortaya çıkarır.",
    ),
  ],
  operasyon: [
    B(
      "Stok devir hızı yüksekse bu genelde ne anlama gelir?",
      [
        "Depoda çok stok birikmiştir",
        "Ürünler sık sık bozuluyordur",
        "Stok hızlı satılıyor, depoda az bekliyordur",
        "Tedarikçi geç teslim ediyordur",
      ],
      2,
      "Satılan malın maliyeti ortalama stoka bölünür. Yüksek değer, stokun az beklediğini gösterir.",
    ),
    B(
      "Depoda FIFO ne demektir?",
      [
        "En pahalı ürün önce satılır",
        "Son giren ilk çıkar",
        "Rastgele çıkış yapılır",
        "İlk giren ilk çıkar",
      ],
      3,
      "Önce gelen ürün önce gönderilir. Özellikle tarihli ürünlerde bozulmayı önler.",
    ),
  ],
  perakende: [
    B(
      "Mağazada dönüşüm oranı neyi gösterir?",
      [
        "İçeri girenlerden kaçının alışveriş yaptığını",
        "Kampanyalı ürünlerin oranını",
        "Kasadaki bekleme süresini",
        "Raflardaki ürün çeşidini",
      ],
      0,
      "Günde 500 kişi girip 100 fiş kesildiyse dönüşüm oranı %20'dir.",
    ),
    B(
      "Sepet ortalaması nasıl hesaplanır?",
      [
        "Toplam ürün sayısı / gün sayısı",
        "Toplam satış tutarı / fiş sayısı",
        "Toplam satış / çalışan sayısı",
        "En büyük fiş / en küçük fiş",
      ],
      1,
      "Bir günde 50.000 TL satış ve 200 fiş varsa sepet ortalaması 250 TL'dir.",
    ),
  ],
  saglik: [
    B(
      "Dünya Sağlık Örgütü'nün el hijyeni için '5 an' kuralı neyi anlatır?",
      [
        "Ellerin en az 5 saniye yıkanmasını",
        "Günde 5 kez el yıkanmasını",
        "Hasta bakımında ellerin temizlenmesi gereken beş anı",
        "5 farklı dezenfektan kullanılmasını",
      ],
      2,
      "Örneğin hastaya dokunmadan önce, temiz bir işlemden önce, vücut sıvısına temas riskinden sonra, hastaya dokunduktan sonra ve hastanın çevresine dokunduktan sonra.",
    ),
    B(
      "Bir işlemden önce hastanın kimliği nasıl doğrulanmalıdır?",
      [
        "Oda numarasına bakılarak",
        "Hastaya 'Siz Mehmet Bey misiniz?' diye sorularak",
        "Dosyadaki fotoğrafa bakılarak",
        "En az iki bilgiyle, örneğin ad soyad ve doğum tarihi",
      ],
      3,
      "Oda numarası kimlik değildir. Hastanın kendisinin söylediği en az iki bilgi kullanılır.",
    ),
  ],
  egitim: [
    B(
      "Biçimlendirici (süreç) değerlendirme ne demektir?",
      [
        "Öğrenme sürerken eksikleri görüp öğretimi düzeltmek için yapılan değerlendirme",
        "Dönem sonunda not vermek için yapılan sınav",
        "Okula girişte yapılan seviye sınavı",
        "Velilere gönderilen karne",
      ],
      0,
      "Amaç not vermek değil, öğrencinin nerede zorlandığını erken görüp dersi buna göre ayarlamaktır.",
    ),
    B(
      "Bloom taksonomisinde en üst basamaklardan biri hangisidir?",
      ["Hatırlama", "Anlama", "Uygulama", "Yaratma"],
      3,
      "Güncel sıralama: hatırlama, anlama, uygulama, çözümleme, değerlendirme ve en üstte yaratma.",
    ),
  ],
  tasarim: [
    B(
      "Matbaada basılacak bir işte hangi renk düzeni kullanılır?",
      ["RGB", "CMYK", "HEX", "HSL"],
      1,
      "Ekranlar ışıkla (RGB) çalışır, baskı ise mürekkeple (CMYK). Baskıya RGB gönderilirse renkler kayabilir.",
    ),
    B(
      "Vektör çizimin piksel resimden en önemli farkı nedir?",
      [
        "Daha çok renk içerir",
        "Sadece siyah beyaz olur",
        "Büyütüldüğünde bozulmaz",
        "Dosya hep daha büyüktür",
      ],
      2,
      "Vektör, şekilleri hesapla tarif eder. Bu yüzden logo gibi işler her boyutta keskin kalır.",
    ),
  ],
  hukuk: [
    B(
      "Türk Borçlar Kanunu'na göre, kanunda başka süre yoksa genel zamanaşımı kaç yıldır?",
      ["2 yıl", "5 yıl", "10 yıl", "20 yıl"],
      2,
      "Türk Borçlar Kanunu madde 146: kanunda aksine bir hüküm yoksa her alacak on yıllık zamanaşımına tabidir.",
    ),
    B(
      "KVKK'ya göre bir kişisel veri ihlali Kurul'a en geç ne kadar sürede bildirilmelidir?",
      ["24 saat", "72 saat", "15 gün", "30 gün"],
      1,
      "Kişisel Verileri Koruma Kurulu'nun kararına göre ihlal öğrenildikten sonra gecikmeksizin ve en geç 72 saat içinde bildirilmelidir.",
    ),
  ],
  yonetim: [
    B(
      "Başabaş noktası nedir?",
      [
        "Gelirin toplam giderleri tam karşıladığı satış miktarı",
        "Şirketin en yüksek kâr ettiği ay",
        "Hisselerin eşit dağıldığı durum",
        "Fiyatın rakiple aynı olduğu nokta",
      ],
      0,
      "Bu noktanın altında zarar, üstünde kâr edilir. Sabit giderler, birim başına kalan kâra bölünerek bulunur.",
    ),
    B(
      "Hedef belirlerken (OKR) iyi bir 'anahtar sonuç' nasıl olmalıdır?",
      [
        "Genel ve ilham verici bir cümle",
        "Yapılacak işlerin listesi",
        "Ölçülebilir, ulaşılıp ulaşılmadığı rakamla görülebilen bir sonuç",
        "Sadece yöneticinin bildiği bir hedef",
      ],
      2,
      "Örneğin 'müşteri memnuniyetini artır' değil, 'NPS'i 30'dan 45'e çıkar'.",
    ),
  ],
  danismanlik: [
    B(
      "Bir sorunu parçalara ayırırken MECE ilkesi ne ister?",
      [
        "Parçalar birbiriyle çakışmasın ve birlikte her şeyi kapsasın",
        "En fazla üç parça olsun",
        "Her parça bir kişiye verilsin",
        "Parçalar önem sırasına konsun",
      ],
      0,
      "Hiçbir konu iki kez sayılmaz ve hiçbir konu dışarıda kalmaz.",
    ),
    B(
      "Bir projede paydaş kimdir?",
      [
        "Sadece şirketin ortakları",
        "Sadece proje ekibi",
        "Sadece müşteri",
        "Projeden etkilenen ya da projeyi etkileyebilen herkes",
      ],
      3,
      "Müşteri, çalışanlar, yönetim, tedarikçiler, hatta düzenleyici kurumlar paydaş olabilir.",
    ),
  ],
  turizm: [
    B(
      "Otelcilikte RevPAR nasıl bulunur?",
      [
        "Toplam gelir / misafir sayısı",
        "Oda geliri / toplam oda sayısı",
        "Dolu oda / toplam oda",
        "Ortalama oda fiyatı / gece sayısı",
      ],
      1,
      "Müsait oda başına gelirdir. Ortalama oda fiyatı ile doluluk oranının çarpımına da eşittir.",
    ),
    B(
      "Mutfakta yemek maliyeti oranı (food cost) neyi gösterir?",
      [
        "Yiyecek maliyetinin yiyecek satışına oranını",
        "Aşçıların maaşının ciroya oranını",
        "Menüdeki yemek sayısını",
        "Bir masanın ortalama hesabını",
      ],
      0,
      "100 TL'lik bir tabakta malzeme 30 TL tutuyorsa yemek maliyeti oranı %30'dur.",
    ),
  ],
  insaat: [
    B(
      "İnşaatta hakediş nedir?",
      [
        "Projenin teslim tarihi",
        "İşçilerin fazla mesai ücreti",
        "Belediyeden alınan yapı izni",
        "Yapılan iş miktarına göre yükleniciye ödenecek tutarın belgesi",
      ],
      3,
      "Belirli aralıklarla yapılan iş ölçülür ve buna karşılık gelen ödeme hakediş ile belgelenir.",
    ),
    B(
      "Bir dairenin brüt metrekaresi neden net metrekaresinden büyüktür?",
      [
        "Balkon hiç sayılmadığı için",
        "Duvarlar ve ortak alanlardan düşen pay gibi alanlar da eklendiği için",
        "Brüt rakam her zaman yuvarlandığı için",
        "Tapuda yanlış yazıldığı için",
      ],
      1,
      "Net alan, duvarların içinde kalan kullanılabilir alandır. Brüte duvar kalınlıkları gibi alanlar da eklenir.",
    ),
  ],
  kamu: [
    B(
      "Kamu kurumlarının mal ve hizmet alımlarında esas aldığı kanun hangisidir?",
      [
        "4982 sayılı Bilgi Edinme Hakkı Kanunu",
        "657 sayılı Devlet Memurları Kanunu",
        "4734 sayılı Kamu İhale Kanunu",
        "6698 sayılı KVKK",
      ],
      2,
      "Kamu kaynağı kullanan kurumların alımları 4734 sayılı Kamu İhale Kanunu'na göre yapılır.",
    ),
    B(
      "4982 sayılı kanun hangi hakkı düzenler?",
      [
        "Vatandaşın kamu kurumlarından bilgi isteme hakkını",
        "Memurların izin hakkını",
        "Kamu personelinin sendika hakkını",
        "Vergi itiraz hakkını",
      ],
      0,
      "Bilgi Edinme Hakkı Kanunu'dur. Başvurulara kural olarak 15 iş günü içinde cevap verilir.",
    ),
  ],
};
