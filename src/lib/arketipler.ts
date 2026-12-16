/*
 * 12 çalışan profili (arketip). Her alanda aynı 12 profil kullanılır.
 *
 * Bir kişinin profili altı ölçüye göre bulunur: sonuca gitme, ilişki, düzen,
 * öğrenme, dayanıklılık ve iş bilgisi. Her profilin bir "imzası" var: hangi
 * ölçülerin öne çıktığı. Kişinin puanları tipik cevaba göre ölçeklenir, kendi
 * ortalamasına göre ortalanır ve imzası en çok benzeyen profil seçilir. Beş çalışma ölçüsü 75 ve üstünde,
 * iş bilgisi de en az %75 ise Tam Paket.
 * Puanlama SP4'ün kendi modelidir; bilimsel bir kişilik testi değildir.
 */

export type ArketipId =
  | "sonuc"
  | "iliski"
  | "duzen"
  | "ogrenme"
  | "dayaniklilik"
  | "uzman"
  | "kaptan"
  | "stratejist"
  | "mimar"
  | "koc"
  | "kriz"
  | "tam";

/** Profil hesabında kullanılan altı ölçü. */
export type Olcu =
  | "sonuc"
  | "iliski"
  | "duzen"
  | "ogrenme"
  | "dayaniklilik"
  | "bilgi";

export type TipDetay = {
  uzun: string;
  simdi: string[];
  gelecek: { ad: string; neden: string }[];
  ekip: string;
  dikkat: string[];
  iyiAnlasir: ArketipId;
};

export type Arketip = {
  id: ArketipId;
  ad: string;
  aciklama: string;
  /** Öne çıkan ölçüler. Tam Paket'in imzası yoktur. */
  imza: Olcu[];
};

export const ARKETIPLER: Arketip[] = [
  {
    id: "sonuc",
    ad: "Bitirici",
    aciklama:
      "İşi sonuna kadar götürürsün. Kendine hedef koyar, ona ulaşmadan durmazsın.",
    imza: ["sonuc"],
  },
  {
    id: "iliski",
    ad: "Köprü Kurucu",
    aciklama:
      "İnsanlarla çabuk güven kurarsın. İşini ilişkilerin üzerinden büyütürsün.",
    imza: ["iliski"],
  },
  {
    id: "duzen",
    ad: "Sistemci",
    aciklama:
      "Planlı çalışırsın. Takvimin ve rakamların her zaman elinin altında.",
    imza: ["duzen"],
  },
  {
    id: "ogrenme",
    ad: "Hep Öğrenen",
    aciklama:
      "Yeni şeyler dener, geri bildirimden beslenirsin. Her yıl bir öncekinden iyisin.",
    imza: ["ogrenme"],
  },
  {
    id: "dayaniklilik",
    ad: "Sarsılmaz",
    aciklama:
      "Baskı altında sakin kalırsın. Kötü bir günden ertesi gün toparlanırsın.",
    imza: ["dayaniklilik"],
  },
  {
    id: "uzman",
    ad: "Uzman",
    aciklama:
      "İşinin inceliklerini bilirsin. Zor bir soru geldiğinde ilk aranan kişi sensin.",
    imza: ["bilgi"],
  },
  {
    id: "kaptan",
    ad: "Kaptan",
    aciklama:
      "İnsanları bir hedefin etrafında toplar, işi birlikte bitirirsin.",
    imza: ["sonuc", "iliski"],
  },
  {
    id: "stratejist",
    ad: "Stratejist",
    aciklama: "Büyük resmi görür, bildiklerini yeni fikirlerle birleştirirsin.",
    imza: ["bilgi", "ogrenme"],
  },
  {
    id: "mimar",
    ad: "Mimar",
    aciklama:
      "Bilgini düzenle birleştirir, sağlam ve tekrar edilebilir işler kurarsın.",
    imza: ["duzen", "bilgi"],
  },
  {
    id: "koc",
    ad: "Koç",
    aciklama:
      "İnsanların gelişmesine yardım eder, onlarla birlikte öğrenirsin.",
    imza: ["iliski", "ogrenme"],
  },
  {
    id: "kriz",
    ad: "Kriz Ustası",
    aciklama: "Baskı arttıkça sakinleşir, zor anlarda işi sen bitirirsin.",
    imza: ["dayaniklilik", "sonuc"],
  },
  {
    id: "tam",
    ad: "Tam Paket",
    aciklama:
      "Ölçülen her alanda güçlüsün. Hem sonuç alıyor hem de bunu sürdürülebilir bir şekilde yapıyorsun.",
    imza: [],
  },
];

export const ARKETIP = Object.fromEntries(
  ARKETIPLER.map((a) => [a.id, a]),
) as Record<ArketipId, Arketip>;

/**
 * Tipik cevap (ortalama) ve yayılım (standart sapma), ölçü başına. Soruların
 * puanlarından türetilmiş başlangıç değerleridir, gerçek bir örneklemden
 * gelmez. Testi çözenlerin isimsiz cevapları toplanmaya başlayınca gerçek
 * değerlerle değiştirilecek. Amaç, kolay yüksek çıkan bir ölçünün (örneğin
 * düzen) herkesi aynı profile itmemesi.
 */
export const NORM: Record<Olcu, { ort: number; ss: number }> = {
  sonuc: { ort: 68, ss: 9 },
  iliski: { ort: 64, ss: 9 },
  duzen: { ort: 71, ss: 8 },
  ogrenme: { ort: 68, ss: 11 },
  dayaniklilik: { ort: 65, ss: 14 },
  // bilgi: teknik ustalık becerisi (alan soruları + teknik durum sorusu)
  bilgi: { ort: 50, ss: 11 },
};

/**
 * Puanlara göre profilleri benzerlik sırasına dizer (ilki kişinin profili).
 * Puanlar kişinin kendi ortalamasına göre ortalanır; imzası tek ölçü olan
 * profilin puanı o ölçünün farkı, iki ölçü olanınki iki farkın toplamının
 * kök 2'ye bölümüdür. Böylece iki ölçü birlikte öne çıkıyorsa çift profil,
 * biri tek başına öne çıkıyorsa tek profil kazanır.
 */
export function arketipSirala(
  puan: Record<Olcu, number>,
  /** Tam Paket: her ölçü yüksek mi (hesabı çağıran yapar) */
  tamMi = false,
): { id: ArketipId; skor: number }[] {
  const olculer = Object.keys(puan) as Olcu[];
  // Her ölçü önce tipik cevaba göre ölçeklenir (z), sonra kişinin kendi
  // ortalamasına göre ortalanır: "bu kişide diğerlerine göre ne öne çıkıyor".
  const z = Object.fromEntries(
    olculer.map((o) => [o, (puan[o] - NORM[o].ort) / NORM[o].ss]),
  ) as Record<Olcu, number>;
  const ort = olculer.reduce((t, o) => t + z[o], 0) / olculer.length;
  return ARKETIPLER.map((a) => {
    if (a.id === "tam") return { id: a.id, skor: tamMi ? Infinity : -Infinity };
    const skor =
      a.imza.reduce((t, o) => t + (z[o] - ort), 0) / Math.sqrt(a.imza.length);
    return { id: a.id, skor };
  }).sort((x, y) => y.skor - x.skor);
}

export const TIP_DETAY: Record<ArketipId, TipDetay> = {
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
    ekip: "Ekibe yeni fikirler getirirsin. Toplantılarda “Bunu başka türlü deneyelim mi?” diyen genellikle sensin. Rutin ve tekrar eden işlerde ise sıkılabilirsin.",
    dikkat: [
      "Sürekli yeni şeylere geçerken başladığın işleri yarım bırakabilirsin.",
      "Öğrenmek, sonuç almanın yerine geçmesin. Öğrendiğini bir hedefe bağla.",
    ],
    iyiAnlasir: "sonuc",
  },
  dayaniklilik: {
    uzun: "Baskı arttığında sesin değil, odağın yükselir. Bir “hayır” seni durdurmaz, bir sonraki denemeye geçersin. Kötü günler sende iz bırakmaz; ertesi sabah yeniden başlarsın. Zor işlerin ve zor dönemlerin insanısın.",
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
    uzun: "Ölçülen her alanda güçlüsün. Hem sonuç alıyor hem de insanlarla, düzenle, bilgiyle ve öğrenmeyle bunu sürdürülebilir kılıyorsun. Bu profil az görülür ve genellikle hızla sorumluluk alan kişilerde çıkar.",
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

  uzman: {
    uzun: "Alanının dilini, rakamlarını ve kurallarını iyi biliyorsun. Başkalarının tahminle geçtiği yerde sen nedenini açıklayabilirsin. Bu bilgi, kararların doğru alınmasını sağlar ve ekibin güvenle ilerlemesine yardım eder.",
    simdi: [
      "Bildiğin bir konuyu bir sayfalık bir nota dök ve ekiple paylaş.",
      "Bilgini bir sonuca bağla: bu çeyrek bildiğin sayesinde düzelttiğin bir işi rakamla göster.",
      "Alanında bir sertifika, yazı ya da sunumla uzmanlığını görünür kıl.",
    ],
    gelecek: [
      {
        ad: "Baş uzman ve teknik lider rolleri",
        neden: "Derin bilgi isteyen işlerde ilk sen düşünülürsün.",
      },
      {
        ad: "Eğitmenlik ve içerik üretimi",
        neden: "Bildiğini anlatmak seni daha da güçlü yapar.",
      },
      {
        ad: "Danışmanlık",
        neden: "Başka şirketlerin sorununa bilginle çözüm getirebilirsin.",
      },
    ],
    ekip: "Ekibin başvuru kaynağısın. Zor sorular sana gelir ve bu senin zamanını yiyebilir. Bildiklerini yazılı hale getirmek hem seni hem ekibi rahatlatır.",
    dikkat: [
      "Bilgi tek başına sonuç getirmez. Bildiğini işe dönüştürmeyi ihmal etme.",
      "Herkesin senin kadar ayrıntı bilmediğini unutma, sade anlat.",
    ],
    iyiAnlasir: "kaptan",
  },
  kaptan: {
    uzun: "Hem sonucu hem insanları aynı anda görürsün. Ne yapılacağını netleştirir, kimin neyi en iyi yapacağını bilir ve ekibi oraya taşırsın. İnsanlar senin yanında hem çalışmak hem kazanmak ister.",
    simdi: [
      "Ekibinle her hafta 15 dakikalık kısa bir hedef toplantısı başlat.",
      "Yeni bir projede liderliği gönüllü olarak üstlen.",
      "Ekibindeki birinin başarısını herkesin önünde rakamla söyle.",
    ],
    gelecek: [
      {
        ad: "Ekip ve birim yöneticiliği",
        neden: "İnsanları bir hedefin etrafında toplamak senin doğal işin.",
      },
      {
        ad: "Satış ve iş geliştirme liderliği",
        neden: "Hem ilişki kurar hem sonucu kovalarsın.",
      },
      {
        ad: "Proje liderliği",
        neden: "Farklı insanları aynı teslim tarihine taşıyabilirsin.",
      },
    ],
    ekip: "Doğal liderisin. Ekip senin enerjinle hareket eder. Takip ve kayıt tarafını bir Sistemci ile paylaşırsan daha uzağa gidersin.",
    dikkat: [
      "Hızlı karar verirken ayrıntıları kaçırabilirsin.",
      "Her işi insanlarla çözmeye çalışırken plan ve takip zayıf kalabilir.",
    ],
    iyiAnlasir: "duzen",
  },
  stratejist: {
    uzun: "Bir sorunla karşılaştığında önce neden böyle olduğunu anlamak istersin. Bildiklerini yeni öğrendiklerinle birleştirip başkalarının görmediği yolları görürsün. Uzun vadeli düşünmek senin için doğal.",
    simdi: [
      "Ekibinin en büyük sorununu bir sayfada anlat ve üç çözüm öner.",
      "Her ay alanındaki bir gelişmeyi ekibine kısaca özetle.",
      "Fikirlerinden birini küçük bir denemeyle sına ve sonucunu rakamla göster.",
    ],
    gelecek: [
      {
        ad: "Strateji ve planlama",
        neden: "Büyük resmi görmek ve yolu çizmek senin işin.",
      },
      {
        ad: "Ürün yönetimi",
        neden: "Neyin neden yapılacağına bilgiyle karar verebilirsin.",
      },
      {
        ad: "Analiz ve iş zekâsı",
        neden: "Rakamların arkasındaki hikâyeyi bulmayı seversin.",
      },
    ],
    ekip: "Ekibin yön bulucususun. “Buna başka açıdan bakalım mı?” diyen sensin. Fikirlerini uygulamaya geçirecek bir Bitirici ile çok iyi iş çıkarırsın.",
    dikkat: [
      "Düşünmek, harekete geçmeyi geciktirmesin. Fikirlerine tarih koy.",
      "Herkes senin kadar ileriyi görmeyebilir; adım adım anlat.",
    ],
    iyiAnlasir: "sonuc",
  },
  mimar: {
    uzun: "Bir işin nasıl yapılması gerektiğini bilir ve bunu herkesin izleyebileceği bir düzene çevirirsin. Senin kurduğun düzen sen yokken de çalışır. Hatası az, kalitesi yüksek işler senin elinden çıkar.",
    simdi: [
      "En çok tekrar eden işini bir kontrol listesine çevir.",
      "Bir süreçte zaman kaybettiren adımı bul ve kaç saat kaybettirdiğini ölç.",
      "Kurduğun bir düzeni başka bir ekibe de öner.",
    ],
    gelecek: [
      {
        ad: "Süreç ve kalite yönetimi",
        neden: "Bilgini herkesin uygulayabileceği bir düzene çevirirsin.",
      },
      {
        ad: "Sistem ve çözüm tasarımı",
        neden: "Parçaların nasıl birlikte çalışacağını önceden görürsün.",
      },
      {
        ad: "Operasyon müdürlüğü",
        neden: "Büyük bir işi aksamadan döndürmek sana uygun.",
      },
    ],
    ekip: "Ekibin altyapısını kurarsın. İnsanlar senin hazırladığın düzen sayesinde daha az hata yapar. Hızlı değişen dönemlerde esnek kalmak için bir Hep Öğrenen ile çalışmak işine yarar.",
    dikkat: [
      "Kusursuz düzeni kurmaya çalışırken işi geciktirebilirsin.",
      "Kuralları anlatırken nedenini de söyle; insanlar böyle daha kolay uyar.",
    ],
    iyiAnlasir: "ogrenme",
  },
  koc: {
    uzun: "Bir insanın neyi iyi yaptığını ve neye ihtiyacı olduğunu çabuk görürsün. Öğrendiklerini paylaşmayı seversin ve ekibin seninle birlikte büyür. Yeni gelenler en çok senin yanında gelişir.",
    simdi: [
      "Ekipten birine ayda bir düzenli görüşme teklif et ve ona yol göster.",
      "Öğrendiğin bir şeyi 15 dakikalık kısa bir eğitime çevir.",
      "Kendin için de bir yol gösterici bul; koçun da koçu olur.",
    ],
    gelecek: [
      {
        ad: "İnsan ve yetenek gelişimi",
        neden: "İnsanların büyümesine yardım etmek sana enerji verir.",
      },
      {
        ad: "Eğitim ve koçluk",
        neden: "Hem öğrenmeyi hem insanı iyi tanırsın.",
      },
      {
        ad: "Ekip liderliği",
        neden: "Ekibini geliştiren lider, ekibini tutan liderdir.",
      },
    ],
    ekip: "Ekibin öğretmenisin. İnsanlar sana rahatça soru sorar. Kendi hedeflerini de unutmamak için bir Bitirici ile çalışmak dengeni korur.",
    dikkat: [
      "Başkalarına yardım ederken kendi işin geride kalabilir.",
      "Herkes gelişmeye hazır olmayabilir; enerjini doğru insanlara harca.",
    ],
    iyiAnlasir: "sonuc",
  },
  kriz: {
    uzun: "Herkes panik yaparken sen ne yapılması gerektiğine odaklanırsın. Zor müşteri, kısa süre, ters giden bir proje; bunlar seni durdurmaz, harekete geçirir. Şirketlerin zor dönemlerde aradığı kişi sensin.",
    simdi: [
      "Bu ay en zor işi sen üstlen ve sonucunu kayda geçir.",
      "Bir kriz anında ne yaptığını kısa bir rehbere dök.",
      "Krizi önceden haber veren bir rakam seç ve her hafta takip et.",
    ],
    gelecek: [
      {
        ad: "Kriz ve değişim yönetimi",
        neden: "Baskı altında sakin kalıp sonuç alırsın.",
      },
      {
        ad: "Saha ve yeni pazar açma",
        neden: "Zor koşullar seni yavaşlatmaz.",
      },
      {
        ad: "Yeniden yapılanma projeleri",
        neden: "Kötü giden bir işi toparlamak senin alanın.",
      },
    ],
    ekip: "Ekibin itfaiyecisisin. Zor anlarda herkes sana bakar. Sürekli yangın söndürmek yerine yangını önleyecek düzeni bir Sistemci ile kurmak seni rahatlatır.",
    dikkat: [
      "Sürekli acil işlerle uğraşırken planlı işler ihmal olabilir.",
      "Yorulduğunu geç fark edebilirsin. Dinlenmeyi de plana koy.",
    ],
    iyiAnlasir: "duzen",
  },
};
