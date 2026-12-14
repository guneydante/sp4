/**
 * Mesleğe göre durum soruları.
 *
 * Her meslekte 5 durum var ve her durumun 4 seçeneği aynı davranış tipine karşılık gelir
 * (isTesti.ts içindeki sc1..sc5 puanları). Böylece metin mesleğe göre değişir ama
 * puanlama her meslekte aynı kalır ve dünya grafiğindeki karşılaştırma bozulmaz.
 *
 * Seçenek sırası:
 * sc1 Son dakika baskı: [sessizce kabul edip fazla çalış, öncelikleri konuş, açıkça hayır, kabul et ama yardım iste]
 * sc2 Hedefin gerisinde: [gün gün planla, en büyük fırsata yüklen, sonraya bırak, nedenine bak]
 * sc3 Herkesin önünde eleştiri: [sonra sor ve not al, sessiz kal, orada savun, moral bozmadan devam]
 * sc4 Sürekli soru soran yeni kişi: [zaman ayırıp anlat, yazılı rehber hazırla, kısa cevap ver, ondan da öğren]
 * sc5 Arka arkaya ters gidenler: [durup nedenine bak, hemen sonrakine geç, günü kapat, birine danış]
 */

export type AlanDurumu = {
  metin: string;
  secenekler: [string, string, string, string];
};

export type AlanSorulari = {
  /** Hedef sorusunun altındaki açıklama. */
  hedefAciklama: string;
  durumlar: [AlanDurumu, AlanDurumu, AlanDurumu, AlanDurumu, AlanDurumu];
};

const D = (
  metin: string,
  a: string,
  b: string,
  c: string,
  d: string,
): AlanDurumu => ({ metin, secenekler: [a, b, c, d] });

export const ALAN_SORULARI: Record<string, AlanSorulari> = {
  satis: {
    hedefAciklama: "Satış hedefin, kota ya da yeni müşteri sayısı.",
    durumlar: [
      D(
        "Büyük bir müşteri imzadan bir gün önce ek indirim istiyor. Ne yaparsın?",
        "Müşteriyi kaçırmamak için hemen kabul ederim.",
        "Nedenini sorar, indirim yerine başka bir değer öneririm.",
        "Kibarca hayır derim, fiyat bu.",
        "Kabul etmeye yakınım ama önce yöneticimden destek isterim.",
      ),
      D(
        "Ayın bitmesine 2 gün var ve kotanın %60'ındasın. Ne yaparsın?",
        "Kalan müşterileri gün gün bölüp arama planı yaparım.",
        "En büyük teklife yüklenir, onu kapatmaya çalışırım.",
        "Bu ay olmadı, gelecek ay telafi ederim.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "Satış toplantısında yöneticin kaybettiğin bir müşteriyi herkesin önünde eleştirdi. Ne yaparsın?",
        "Sonra yanına gidip neyi farklı yapmam gerektiğini sorarım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada kendimi savunurum.",
        "Moralimi bozmadan sıradaki müşteriye geçerim.",
      ),
      D(
        "Yeni gelen bir satışçı her görüşmeden önce sana soru soruyor. Ne yaparsın?",
        "Birkaç görüşmeye onu da yanımda götürürüm.",
        "Sık çıkan itirazları ve cevaplarını yazıp ona veririm.",
        "Kendi hedefime odaklanır, kısa cevaplar veririm.",
        "Onun yaklaşımından ben de bir şey kapmaya çalışırım.",
      ),
      D(
        "Arka arkaya üç müşteriden “hayır” aldın. Ne yaparsın?",
        "Ara verip konuşmalarımda neyin işe yaramadığına bakarım.",
        "Hemen dördüncü müşteriyi ararım.",
        "Günü kapatır, ertesi güne bırakırım.",
        "Güvendiğim bir satışçıya danışırım.",
      ),
    ],
  },
  pazarlama: {
    hedefAciklama: "Kampanya sonuçları, gelen müşteri adayı, bütçe hedefi.",
    durumlar: [
      D(
        "Kampanya yayına girmeden bir gün önce yönetim tüm mesajın değişmesini istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup baştan yaparım.",
        "Neyin değişmesi şart, neyin sonraya kalabileceğini birlikte belirleriz.",
        "Bu sürede kaliteli olmayacağını açıkça söylerim.",
        "Kabul ederim ama tasarım ekibinden destek isterim.",
      ),
      D(
        "Çeyreğin bitmesine bir hafta var, müşteri adayı hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan bütçeyi ve işleri gün gün planlarım.",
        "En iyi çalışan kanala tüm gücümle yüklenirim.",
        "Bu çeyrek olmadı, sonrakinde telafi ederim.",
        "Önce hangi kanalın neden tutmadığına bakarım.",
      ),
      D(
        "Hazırladığın kampanya toplantıda herkesin önünde eleştirildi. Ne yaparsın?",
        "Sonra neyin eksik kaldığını sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada fikrimi savunurum.",
        "Moralimi bozmadan sıradaki işe geçerim.",
      ),
      D(
        "Ekibe yeni katılan biri marka diliyle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Oturup örneklerle markayı anlatırım.",
        "Marka dili için kısa bir rehber yazıp veririm.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun taze bakışından ben de fikir almaya çalışırım.",
      ),
      D(
        "Arka arkaya üç kampanya beklenenin altında kaldı. Ne yaparsın?",
        "Durup rakamlara bakar, neyin tutmadığını bulurum.",
        "Hemen yeni bir deneme başlatırım.",
        "Bir süre yeni bir şey denemem.",
        "Deneyimli birine danışırım.",
      ),
    ],
  },
  musteri: {
    hedefAciklama: "Çözülen talep sayısı, memnuniyet puanı, bekleme süresi.",
    durumlar: [
      D(
        "Mesai bitmek üzereyken sinirli bir müşteri uzun bir sorunla arıyor. Ne yaparsın?",
        "Bir şey demeden kalır, sonuna kadar uğraşırım.",
        "Bugün neyi çözebileceğimizi, gerisini ne zaman tamamlayacağımı söylerim.",
        "Mesaimin bittiğini söyler, yarın aramasını isterim.",
        "İlgilenirim ama bir arkadaşımdan destek isterim.",
      ),
      D(
        "Haftanın bitmesine 2 gün var, çözülen talep hedefinin %60'ındasın. Ne yaparsın?",
        "Bekleyen talepleri sıraya koyup gün gün planlarım.",
        "En çok kişiyi etkileyen soruna yüklenirim.",
        "Bu hafta olmadı, haftaya telafi ederim.",
        "Önce neden yavaş kaldığıma bakarım.",
      ),
      D(
        "Bir müşteri şikâyeti yüzünden yöneticin seni ekibin önünde eleştirdi. Ne yaparsın?",
        "Sonra neyi farklı yapmam gerektiğini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada ne olduğunu anlatıp kendimi savunurum.",
        "Moralimi bozmadan sıradaki çağrıya geçerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın her çağrıda sana soru soruyor. Ne yaparsın?",
        "Birkaç çağrıyı birlikte dinler, anlatırım.",
        "Sık gelen sorular ve cevapları için bir liste hazırlarım.",
        "Kendi çağrılarıma odaklanır, kısa cevaplar veririm.",
        "Onun sorularından ben de eksiklerimi görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç müşteri sana bağırdı. Ne yaparsın?",
        "Kısa bir ara verip ne olduğuna bakarım.",
        "Hemen sıradaki çağrıyı alırım.",
        "Günü erken kapatmak isterim.",
        "Bir arkadaşımla konuşup içimi dökerim, fikrini alırım.",
      ),
    ],
  },
  yazilim: {
    hedefAciklama: "Teslim ettiğin işler, sprint hedefleri, hata sayısı.",
    durumlar: [
      D(
        "Sürüm çıkmadan bir gün önce ürün sorumlusu yeni bir özellik daha istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup yazarım.",
        "Neyin şart olduğunu konuşup kapsamı birlikte daraltırız.",
        "Bu sürede güvenli olmayacağını açıkça söylerim.",
        "Kabul ederim ama ekipten birinden destek isterim.",
      ),
      D(
        "Sprint bitmesine 2 gün var, işlerin %60'ı bitti. Ne yaparsın?",
        "Kalan işleri gün gün bölüp plan yaparım.",
        "En önemli işe yüklenir, onu bitiririm.",
        "Kalanları sonraki sprinte taşırım.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Kod incelemesinde yazdığın kod ekibin önünde sert eleştirildi. Ne yaparsın?",
        "Yorumları tek tek okur, anlamadığımı sorarım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Neden öyle yazdığımı savunurum.",
        "Moralimi bozmadan düzeltip devam ederim.",
      ),
      D(
        "Yeni gelen bir geliştirici kod tabanıyla ilgili sürekli soru soruyor. Ne yaparsın?",
        "Oturup sistemi baştan birlikte gezeriz.",
        "Kurulum ve yapıyı anlatan bir belge yazarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından sistemdeki karışık yerleri görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç kez canlıya çıkan kodunda hata çıktı. Ne yaparsın?",
        "Durup hataların ortak nedenini ararım.",
        "Hemen düzeltip sıradaki işe geçerim.",
        "Günü kapatır, yarın bakarım.",
        "Deneyimli bir arkadaşa danışırım.",
      ),
    ],
  },
  muhendislik: {
    hedefAciklama: "Üretim miktarı, proje teslimleri, kalite ve fire oranı.",
    durumlar: [
      D(
        "Sevkiyattan bir gün önce müşteri ölçülerde değişiklik istiyor. Ne yaparsın?",
        "Bir şey demeden fazla mesaiyle yetiştiririm.",
        "Neyin değişebileceğini, teslim tarihini birlikte konuşuruz.",
        "Bu sürede kaliteli olmayacağını açıkça söylerim.",
        "Kabul ederim ama başka vardiyadan destek isterim.",
      ),
      D(
        "Ayın bitmesine 2 gün var, üretim hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan işi vardiya vardiya bölüp plan yaparım.",
        "En çok çıktı veren hatta yüklenirim.",
        "Bu ay olmadı, gelecek ay telafi ederiz.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Bir kalite sorunu yüzünden toplantıda herkesin önünde eleştirildin. Ne yaparsın?",
        "Sonra nedenini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada ne olduğunu anlatıp kendimi savunurum.",
        "Moralimi bozmadan işime dönerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın makinelerle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Başında durup birlikte çalıştırırız.",
        "Adım adım bir kullanım talimatı yazarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından süreçteki aksaklıkları görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç partide hata çıktı. Ne yaparsın?",
        "Üretimi durdurup kök nedeni ararım.",
        "Ayarı düzeltip hemen devam ederim.",
        "Vardiyayı kapatır, yarına bırakırım.",
        "Deneyimli bir ustaya danışırım.",
      ),
    ],
  },
  finans: {
    hedefAciklama: "Kapanış tarihleri, raporlar, portföy ya da satış hedefi.",
    durumlar: [
      D(
        "Ay sonu kapanışından bir gün önce yönetim ek bir rapor istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup hazırlarım.",
        "Hangisinin öncelikli olduğunu konuşur, teslim sırasını belirleriz.",
        "Bu sürede doğru olmayacağını açıkça söylerim.",
        "Kabul ederim ama ekipten birinden destek isterim.",
      ),
      D(
        "Çeyrek bitmesine bir hafta var, hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan işi gün gün bölüp plan yaparım.",
        "En büyük kalemin üstüne giderim.",
        "Bu çeyrek olmadı, sonrakinde telafi ederim.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "Raporundaki bir hata toplantıda herkesin önünde dile getirildi. Ne yaparsın?",
        "Sonra hatanın nereden çıktığını sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada hatanın sebebini anlatıp kendimi savunurum.",
        "Moralimi bozmadan düzeltip devam ederim.",
      ),
      D(
        "Yeni gelen bir arkadaşın kayıt kurallarıyla ilgili sürekli soru soruyor. Ne yaparsın?",
        "Oturup örnek işlemlerle anlatırım.",
        "Sık yapılan işlemler için bir kontrol listesi hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından ben de süreçleri yeniden düşünürüm.",
      ),
      D(
        "Arka arkaya üç raporun düzeltmeye geri döndü. Ne yaparsın?",
        "Durup hataların ortak noktasını ararım.",
        "Hemen düzeltip sıradakine geçerim.",
        "Günü kapatır, yarın bakarım.",
        "Deneyimli bir arkadaşa danışırım.",
      ),
    ],
  },
  ik: {
    hedefAciklama:
      "Doldurulan pozisyonlar, işe alım süresi, çalışan bağlılığı.",
    durumlar: [
      D(
        "Bir yönetici, iki gün içinde üç kişinin işe alınmasını istiyor. Ne yaparsın?",
        "Bir şey demeden gece gündüz aday ararım.",
        "Hangi pozisyonun acil olduğunu konuşup sırayı birlikte belirleriz.",
        "Bu sürede doğru kişiyi bulmanın mümkün olmadığını söylerim.",
        "Kabul ederim ama ekipten destek isterim.",
      ),
      D(
        "Çeyrek bitmesine bir hafta var, doldurulan pozisyon hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan adayları gün gün bölüp görüşme planı yaparım.",
        "En yakın olduğum pozisyonu kapatmaya yüklenirim.",
        "Bu çeyrek olmadı, sonrakinde telafi ederim.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "İşe aldığın biri erken ayrıldı ve toplantıda bu konuda eleştirildin. Ne yaparsın?",
        "Sonra neyi gözden kaçırdığımı sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada süreci anlatıp kendimi savunurum.",
        "Moralimi bozmadan sıradaki işe geçerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın şirket kurallarıyla ilgili sürekli soru soruyor. Ne yaparsın?",
        "Oturup tek tek anlatırım.",
        "Sık sorulanlar için bir rehber hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından süreçteki eksikleri görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç aday teklifini reddetti. Ne yaparsın?",
        "Durup tekliflerde neyin eksik kaldığına bakarım.",
        "Hemen yeni adaylarla görüşmeye başlarım.",
        "Bir süre ara verir, sonra dönerim.",
        "Deneyimli bir arkadaşa danışırım.",
      ),
    ],
  },
  operasyon: {
    hedefAciklama:
      "Zamanında teslim oranı, maliyet, stok ya da tedarik hedefi.",
    durumlar: [
      D(
        "Bir müşteri siparişinin bir gün erken teslim edilmesini istiyor. Ne yaparsın?",
        "Bir şey demeden fazla mesaiyle yetiştiririm.",
        "Neyin erken gidebileceğini, gerisinin ne zaman geleceğini konuşuruz.",
        "Bunun mümkün olmadığını açıkça söylerim.",
        "Kabul ederim ama başka ekipten destek isterim.",
      ),
      D(
        "Ayın bitmesine 2 gün var, zamanında teslim hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan sevkiyatları gün gün planlarım.",
        "En büyük siparişlere yüklenirim.",
        "Bu ay olmadı, gelecek ay telafi ederiz.",
        "Önce gecikmelerin nedenine bakarım.",
      ),
      D(
        "Geciken bir sevkiyat yüzünden toplantıda herkesin önünde eleştirildin. Ne yaparsın?",
        "Sonra neyi farklı yapabileceğimi sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada gecikmenin sebebini anlatıp kendimi savunurum.",
        "Moralimi bozmadan sıradaki işe geçerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın sistemle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Birlikte birkaç siparişi baştan sona takip ederiz.",
        "Adım adım bir iş akışı belgesi yazarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından süreçteki aksaklıkları görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç tedarikçi teslimi geciktirdi. Ne yaparsın?",
        "Durup ortak nedeni ararım.",
        "Hemen yeni tedarikçiyle çalışmaya başlarım.",
        "Bir süre beklerim, belki düzelir.",
        "Deneyimli bir arkadaşa danışırım.",
      ),
    ],
  },
  perakende: {
    hedefAciklama: "Mağaza cirosu, sepet tutarı, kişi başı satış.",
    durumlar: [
      D(
        "Kapanışa bir saat kala bölge müdürü tüm vitrinin değişmesini istiyor. Ne yaparsın?",
        "Bir şey demeden kalır, gece bitiririm.",
        "Neyin bugün, neyin yarın sabah yapılacağını birlikte belirleriz.",
        "Bu saatte mümkün olmadığını açıkça söylerim.",
        "Kabul ederim ama ekipten birini yardıma çağırırım.",
      ),
      D(
        "Haftanın bitmesine 2 gün var, satış hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan günleri ve vardiyaları gün gün planlarım.",
        "En çok satan ürünlere ve yoğun saatlere yüklenirim.",
        "Bu hafta olmadı, haftaya telafi ederiz.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Bir müşteri şikâyeti yüzünden müdürün seni ekibin önünde eleştirdi. Ne yaparsın?",
        "Sonra neyi farklı yapmam gerektiğini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada ne olduğunu anlatıp kendimi savunurum.",
        "Moralimi bozmadan sıradaki müşteriye geçerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın kasa ve ürünlerle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Birkaç saat yanımda tutup gösteririm.",
        "Sık sorulanlar için kısa bir not hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun bakışından müşteriyi nasıl gördüğünü anlamaya çalışırım.",
      ),
      D(
        "Arka arkaya üç müşteri bir şey almadan çıktı. Ne yaparsın?",
        "Durup yaklaşımımda neyin işe yaramadığına bakarım.",
        "Hemen sıradaki müşteriye giderim.",
        "Bugün böyle bir gün deyip bırakırım.",
        "Deneyimli bir arkadaşa danışırım.",
      ),
    ],
  },
  saglik: {
    hedefAciklama: "Bakılan hasta sayısı, bekleme süresi, hasta memnuniyeti.",
    durumlar: [
      D(
        "Nöbet bitmek üzereyken yeni hastalar geldi ve senden kalman isteniyor. Ne yaparsın?",
        "Bir şey demeden kalır, sonuna kadar bakarım.",
        "Kimin acil olduğunu birlikte belirler, devri planlarız.",
        "Yorgun olduğum için güvenli olmayacağını açıkça söylerim.",
        "Kalırım ama bir arkadaşımdan destek isterim.",
      ),
      D(
        "Gün bitmek üzere ve bekleyen hastaların %40'ına daha bakılmadı. Ne yaparsın?",
        "Kalanları önceliğe göre sıraya koyup plan yaparım.",
        "En acil durumlara yüklenirim.",
        "Kalanları ertesi güne bırakırım.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Bir uygulaman ekibin önünde eleştirildi. Ne yaparsın?",
        "Sonra neyi farklı yapmam gerektiğini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada neden öyle yaptığımı savunurum.",
        "Moralimi bozmadan hastalarıma dönerim.",
      ),
      D(
        "Yeni gelen bir meslektaşın işleyişle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Birkaç vakayı birlikte görürüz.",
        "Sık yapılan işlemler için bir kontrol listesi hazırlarım.",
        "Kendi hastalarıma odaklanır, kısa cevaplar veririm.",
        "Onun öğrendiği yeni yöntemlerden ben de faydalanmaya çalışırım.",
      ),
      D(
        "Arka arkaya üç hasta yakını sana kızdı. Ne yaparsın?",
        "Kısa bir ara verip ne olduğuna bakarım.",
        "Hemen sıradaki hastaya geçerim.",
        "Günü bitirmek için sabırsızlanırım.",
        "Bir meslektaşımla konuşup fikrini alırım.",
      ),
    ],
  },
  egitim: {
    hedefAciklama:
      "Öğrenci başarısı, müfredatın tamamlanması, veli memnuniyeti.",
    durumlar: [
      D(
        "Sınavdan bir gün önce müdür ek bir etkinlik hazırlamanı istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup hazırlarım.",
        "Hangisinin öncelikli olduğunu konuşur, birini erteleriz.",
        "Bu sürede yetişmeyeceğini açıkça söylerim.",
        "Kabul ederim ama bir meslektaşımdan destek isterim.",
      ),
      D(
        "Dönemin bitmesine iki hafta var, konuların %60'ını işledin. Ne yaparsın?",
        "Kalan konuları gün gün bölüp plan yaparım.",
        "En önemli konulara yüklenirim.",
        "Kalanları gelecek döneme bırakırım.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "Bir veli toplantısında yöntemlerin herkesin önünde eleştirildi. Ne yaparsın?",
        "Sonra veliyle konuşup neyi önemsediğini sorarım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada neden böyle yaptığımı savunurum.",
        "Moralimi bozmadan dersime devam ederim.",
      ),
      D(
        "Yeni gelen bir öğretmen sana sürekli soru soruyor. Ne yaparsın?",
        "Derslerime girmesini, birlikte plan yapmayı öneririm.",
        "Kullandığım planları ve materyalleri ona veririm.",
        "Kendi derslerime odaklanır, kısa cevaplar veririm.",
        "Onun yeni yöntemlerinden ben de bir şey almaya çalışırım.",
      ),
      D(
        "Arka arkaya üç dersin istediğin gibi geçmedi. Ne yaparsın?",
        "Durup neyin işe yaramadığına bakarım.",
        "Hemen sonraki derse başka bir şey denerim.",
        "Bir süre üstünde durmam.",
        "Deneyimli bir meslektaşa danışırım.",
      ),
    ],
  },
  tasarim: {
    hedefAciklama: "Teslim edilen işler, müşteri onayı, revizyon sayısı.",
    durumlar: [
      D(
        "Teslimden bir gün önce müşteri tasarımın tamamen değişmesini istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup baştan yaparım.",
        "Neyi beğenmediğini sorar, neyin değişeceğini birlikte belirleriz.",
        "Bu sürede iyi bir iş çıkmayacağını açıkça söylerim.",
        "Kabul ederim ama başka bir tasarımcıdan destek isterim.",
      ),
      D(
        "Haftanın bitmesine 2 gün var, teslim etmen gerekenlerin %60'ı hazır. Ne yaparsın?",
        "Kalan işleri gün gün bölüp plan yaparım.",
        "En önemli işe yüklenir, onu bitiririm.",
        "Kalanları haftaya bırakırım.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "Bir sunumda tasarımın herkesin önünde sert eleştirildi. Ne yaparsın?",
        "Sonra neyin işe yaramadığını sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada tasarımımı savunurum.",
        "Moralimi bozmadan sıradaki işe geçerim.",
      ),
      D(
        "Yeni gelen bir tasarımcı sana sürekli soru soruyor. Ne yaparsın?",
        "Oturup birlikte bir iş üzerinden geçeriz.",
        "Dosya düzeni ve kurallar için bir rehber yazarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun tarzından ben de bir şey almaya çalışırım.",
      ),
      D(
        "Arka arkaya üç tasarımın müşteriden geri döndü. Ne yaparsın?",
        "Durup müşterinin ne istediğini yeniden anlamaya çalışırım.",
        "Hemen yeni bir taslak çizerim.",
        "Bir süre o işten uzaklaşırım.",
        "Güvendiğim bir tasarımcıya danışırım.",
      ),
    ],
  },
  hukuk: {
    hedefAciklama:
      "Kazanılan dosyalar, süresinde teslim, müvekkil memnuniyeti.",
    durumlar: [
      D(
        "Süre bitmeden bir gün önce müvekkil dilekçeye yeni konular eklenmesini istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup eklerim.",
        "Hangisinin dosya için önemli olduğunu konuşup birlikte seçeriz.",
        "Bu sürede sağlıklı olmayacağını açıkça söylerim.",
        "Kabul ederim ama bir meslektaşımdan destek isterim.",
      ),
      D(
        "Ay bitmek üzere, yetiştirmen gereken işlerin %60'ı hazır. Ne yaparsın?",
        "Kalan işleri süre sırasına göre gün gün planlarım.",
        "En önemli dosyaya yüklenirim.",
        "Süresi esnek olanları sonraya bırakırım.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "Hazırladığın bir metin toplantıda herkesin önünde eleştirildi. Ne yaparsın?",
        "Sonra eksikleri sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada neden öyle yazdığımı savunurum.",
        "Moralimi bozmadan düzeltip devam ederim.",
      ),
      D(
        "Yeni gelen bir stajyer sana sürekli soru soruyor. Ne yaparsın?",
        "Bir dosyayı birlikte baştan sona çalışırız.",
        "Sık kullanılan örnek metinleri ve kontrol listesini veririm.",
        "Kendi dosyalarıma odaklanır, kısa cevaplar veririm.",
        "Onun sorularıyla ben de konuları tazelerim.",
      ),
      D(
        "Arka arkaya üç dosyada istediğin sonuç çıkmadı. Ne yaparsın?",
        "Durup kararları inceler, ortak noktayı ararım.",
        "Hemen sıradaki dosyaya yüklenirim.",
        "Bir süre kafamı dağıtırım.",
        "Deneyimli bir meslektaşa danışırım.",
      ),
    ],
  },
  yonetim: {
    hedefAciklama: "Ciro, kâr, büyüme ya da ekibinin hedefleri.",
    durumlar: [
      D(
        "Önemli bir müşteri yarın sabaha kadar yeni bir teklif istiyor ve ekibin zaten dolu. Ne yaparsın?",
        "Kimseye yüklemeden kendim gece oturup hazırlarım.",
        "Ekiple neyin ertelenebileceğini konuşup işi bölüşürüz.",
        "Müşteriye bu sürede olmayacağını açıkça söylerim.",
        "Kabul ederim ama ekipten birinden destek isterim.",
      ),
      D(
        "Çeyrek bitmesine bir hafta var, ekibin hedefin %60'ında. Ne yaparsın?",
        "Kalan işi kişi kişi, gün gün planlarız.",
        "En büyük fırsata tüm ekiple yükleniriz.",
        "Bu çeyrek olmadı, sonrakinde telafi ederiz.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Bir kararın yönetim kurulunda ya da ortaklarının önünde eleştirildi. Ne yaparsın?",
        "Sonra neyi gözden kaçırdığımı sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada kararımı savunurum.",
        "Moralimi bozmadan işe devam ederim.",
      ),
      D(
        "Yeni aldığın bir çalışan her konuda sana soru soruyor. Ne yaparsın?",
        "İlk haftalarda ona düzenli zaman ayırırım.",
        "Görevler ve kurallar için yazılı bir başlangıç rehberi hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun taze bakışından şirketin eksiklerini görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç önemli iş fırsatı kaçtı. Ne yaparsın?",
        "Durup ortak nedeni ararım.",
        "Hemen yeni fırsatların peşine düşerim.",
        "Bir süre yeni bir şeye girişmem.",
        "Güvendiğim bir danışmana ya da yöneticiye danışırım.",
      ),
    ],
  },
  girisimci: {
    hedefAciklama: "Ciro, kâr, müşteri sayısı ya da yatırım hedefin.",
    durumlar: [
      D(
        "En büyük müşterin, anlaştığınız işe son anda yeni istekler ekledi ve teslim yarın. Ne yaparsın?",
        "Bir şey demeden kabul eder, gece kendim yetiştiririm.",
        "Neyin yarın, neyin sonra teslim edileceğini müşteriyle birlikte belirlerim.",
        "Anlaşmanın dışında kaldığını açıkça söylerim.",
        "Kabul ederim ama bir çalışana ya da serbest çalışana destek için yazarım.",
      ),
      D(
        "Ayın bitmesine bir hafta var ve kasaya girmesi gereken paranın %60'ındasın. Ne yaparsın?",
        "Kalan tahsilatları ve satışları gün gün planlarım.",
        "En büyük fırsata ya da müşteriye tüm gücümle yüklenirim.",
        "Bu ay olmadı, gelecek ay telafi ederim.",
        "Önce neden geride kaldığıma bakarım.",
      ),
      D(
        "Bir yatırımcı ya da ortağın, iş planını herkesin önünde sert biçimde eleştirdi. Ne yaparsın?",
        "Sonra yanına gidip neyi zayıf bulduğunu sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada planımı savunurum.",
        "Moralimi bozmadan bir sonraki görüşmeye hazırlanırım.",
      ),
      D(
        "İşe aldığın ilk çalışanın her konuda sana soru soruyor. Ne yaparsın?",
        "İlk haftalarda ona düzenli zaman ayırırım.",
        "İşlerin nasıl yapıldığını yazıya döküp ona veririm.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun taze bakışından işimin eksiklerini görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç müşteri ya da yatırımcıdan “hayır” aldın. Ne yaparsın?",
        "Durup sunumumda ya da teklifimde neyin işe yaramadığına bakarım.",
        "Hemen bir sonrakiyle görüşürüm.",
        "Bir süre yeni görüşme ayarlamam.",
        "Daha önce bu yoldan geçmiş bir girişimciye danışırım.",
      ),
    ],
  },
  danismanlik: {
    hedefAciklama: "Faturalanan saat, proje teslimleri, müşteri memnuniyeti.",
    durumlar: [
      D(
        "Sunumdan bir gün önce müşteri analizi farklı bir açıdan istiyor. Ne yaparsın?",
        "Bir şey demeden gece oturup baştan yaparım.",
        "Neyin şart olduğunu konuşup kapsamı birlikte belirleriz.",
        "Bu sürede sağlıklı olmayacağını açıkça söylerim.",
        "Kabul ederim ama ekipten birinden destek isterim.",
      ),
      D(
        "Proje teslimine bir hafta var, işlerin %60'ı bitti. Ne yaparsın?",
        "Kalan işleri gün gün bölüp plan yaparım.",
        "Müşteri için en önemli kısma yüklenirim.",
        "Teslim tarihini ertelemeyi isterim.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Müşteri sunumunda önerin herkesin önünde eleştirildi. Ne yaparsın?",
        "Sonra neyin ikna etmediğini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada önerimi savunurum.",
        "Moralimi bozmadan işe devam ederim.",
      ),
      D(
        "Projeye yeni katılan biri sürekli soru soruyor. Ne yaparsın?",
        "Oturup projeyi baştan anlatırım.",
        "Projenin özetini ve kaynakları yazılı olarak veririm.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularıyla varsayımlarımı yeniden düşünürüm.",
      ),
      D(
        "Arka arkaya üç teklifin kabul edilmedi. Ne yaparsın?",
        "Durup tekliflerde neyin eksik kaldığına bakarım.",
        "Hemen yeni bir teklif hazırlarım.",
        "Bir süre ara veririm.",
        "Deneyimli bir danışmana fikrini sorarım.",
      ),
    ],
  },
  turizm: {
    hedefAciklama: "Doluluk, misafir puanı, kişi başı harcama, servis hızı.",
    durumlar: [
      D(
        "Akşam servisinden bir saat önce 20 kişilik habersiz bir grup geliyor. Ne yaparsın?",
        "Bir şey demeden fazla mesaiyle yetiştiririm.",
        "Ekiple neyin yapılabileceğini, grubun ne zaman oturacağını planlarız.",
        "Bu kadar kısa sürede kabul edemeyeceğimizi söylerim.",
        "Kabul ederim ama başka bölümden destek isterim.",
      ),
      D(
        "Sezonun bitmesine bir ay var, doluluk hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan haftaları kampanyalarla gün gün planlarım.",
        "En çok getiren kanala ve gruplara yüklenirim.",
        "Bu sezon olmadı, gelecek sezon telafi ederiz.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Kötü bir misafir yorumu yüzünden ekibin önünde eleştirildin. Ne yaparsın?",
        "Sonra neyi farklı yapmam gerektiğini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada ne olduğunu anlatıp kendimi savunurum.",
        "Moralimi bozmadan sıradaki misafire dönerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın servisle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Birkaç servisi yanımda yapmasını sağlarım.",
        "Kurallar ve sık sorulanlar için kısa bir not hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun bakışından misafiri nasıl gördüğünü anlamaya çalışırım.",
      ),
      D(
        "Arka arkaya üç misafir şikâyet etti. Ne yaparsın?",
        "Durup şikâyetlerin ortak noktasını ararım.",
        "Hemen sıradaki misafirle ilgilenirim.",
        "Bugün böyle bir gün deyip geçerim.",
        "Deneyimli bir arkadaşa danışırım.",
      ),
    ],
  },
  insaat: {
    hedefAciklama: "Proje takvimi, bütçe, satılan ya da kiralanan birim.",
    durumlar: [
      D(
        "Teslimden bir hafta önce mal sahibi planda değişiklik istiyor. Ne yaparsın?",
        "Bir şey demeden fazla mesaiyle yetiştiririz.",
        "Neyin değişebileceğini, maliyetini ve süresini birlikte konuşuruz.",
        "Bu sürede mümkün olmadığını açıkça söylerim.",
        "Kabul ederim ama başka bir ekipten destek isterim.",
      ),
      D(
        "Ayın bitmesine bir hafta var, iş planının ya da satış hedefinin %60'ındasın. Ne yaparsın?",
        "Kalan işi gün gün, ekip ekip planlarım.",
        "En büyük kaleme yüklenirim.",
        "Bu ay olmadı, gelecek ay telafi ederiz.",
        "Önce neden geride kaldığımıza bakarım.",
      ),
      D(
        "Şantiyede ya da ofiste bir hatan herkesin önünde eleştirildi. Ne yaparsın?",
        "Sonra nedenini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada ne olduğunu anlatıp kendimi savunurum.",
        "Moralimi bozmadan işime dönerim.",
      ),
      D(
        "Yeni gelen bir arkadaşın işleyişle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Birkaç gün yanımda gezdiririm.",
        "Adım adım bir kontrol listesi hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından işteki aksaklıkları görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç iş ya da satış görüşmesi beklediğin gibi gitmedi. Ne yaparsın?",
        "Durup ortak nedeni ararım.",
        "Hemen bir sonrakine yüklenirim.",
        "Bir süre ara veririm.",
        "Deneyimli bir ustaya ya da arkadaşa danışırım.",
      ),
    ],
  },
  kamu: {
    hedefAciklama: "Sonuçlanan dosyalar, işlem süresi, vatandaş memnuniyeti.",
    durumlar: [
      D(
        "Mesai bitmeden amirin yarına yetişmesi gereken bir yazı istiyor. Ne yaparsın?",
        "Bir şey demeden kalıp bitiririm.",
        "Elimdeki işlerden hangisinin bekleyebileceğini birlikte konuşuruz.",
        "Bu sürede doğru olmayacağını açıkça söylerim.",
        "Kabul ederim ama bir arkadaşımdan destek isterim.",
      ),
      D(
        "Ay bitmek üzere ve bekleyen dosyaların %40'ı hâlâ duruyor. Ne yaparsın?",
        "Kalan dosyaları gün gün bölüp plan yaparım.",
        "En acil ya da en büyük dosyaya yüklenirim.",
        "Kalanları gelecek aya bırakırım.",
        "Önce neden biriktiğine bakarım.",
      ),
      D(
        "Bir işlemin yüzünden toplantıda herkesin önünde eleştirildin. Ne yaparsın?",
        "Sonra neyi farklı yapmam gerektiğini sorar, not alırım.",
        "Haksızlık olduğunu düşünürüm ama sesimi çıkarmam.",
        "Orada mevzuatı anlatıp kendimi savunurum.",
        "Moralimi bozmadan işime devam ederim.",
      ),
      D(
        "Yeni gelen bir arkadaşın işlemlerle ilgili sürekli soru soruyor. Ne yaparsın?",
        "Birkaç dosyayı birlikte yaparız.",
        "Sık yapılan işlemler için adım adım bir not hazırlarım.",
        "Kendi işime odaklanır, kısa cevaplar veririm.",
        "Onun sorularından süreçteki gereksiz adımları görmeye çalışırım.",
      ),
      D(
        "Arka arkaya üç vatandaş sana kızdı. Ne yaparsın?",
        "Kısa bir ara verip neyin ters gittiğine bakarım.",
        "Hemen sıradakiyle ilgilenirim.",
        "Günü bitirmek için sabırsızlanırım.",
        "Bir arkadaşımla konuşup fikrini alırım.",
      ),
    ],
  },
};
