# SP4 · Saçılım grafiği analizi

Herkese açık, girişsiz bir web sitesi. Kullanıcı veriyi dosya (xlsx/csv/txt) olarak yükler ya da tabloya elle girer; tüm hesaplar tarayıcıda yapılır, veri sunucuya gitmez.

## Proje bilgileri
- Windows klasörü: `C:\Users\user\Desktop\SP4`
- Altyapı: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4
- Repo: github.com/guneydante/sp4 · Yayın: Vercel (push ile otomatik güncellenir).
- Bağımlılıklar: `papaparse` (CSV), `read-excel-file` (xlsx). İstatistik kodu bağımlılıksız, `src/lib/istatistik.ts`.

## Dosyalar
- `src/lib/istatistik.ts`: tanımlayıcı istatistik, t/F dağılımı, Pearson/Spearman (+%95 GA), regresyon (doğrusal, polinom 2-3, logaritmik, üstel), Cook mesafesi, IQR aykırı değer, frekans, verimlilik.
- `src/lib/veri.ts`: dosya okuma, Türkçe sayı biçimi (`3,5`, `1.234,5`), örnek veri.
- `src/components/`: `Uygulama` (sayfa), `VeriGirisi`, `Analiz` (sekmeler), `SacilimGrafigi` (SVG), `Histogram`.

## Kararlar
- Sonuçlar statsmodels/scipy ile karşılaştırılarak doğrulandı (r, p, GA, katsayılar, std. hata, Cook, çarpıklık/basıklık).
- Üstel model ln(Y) üzerinden kurulur; R² asıl Y ölçeğinde raporlanır (modeller karşılaştırılabilsin diye). "En uygun model" düzeltilmiş R²'ye göre seçilir.
- Verimlilik: X girdi (az iyi), Y çıktı (çok iyi). Y/X oranı, göreli verimlilik (= tek girdi-tek çıktı CCR/DEA skoru), Pareto verimlilik sınırı, ortalamalara göre 4 bölge (Yıldız, Büyük ölçek, Küçük ölçek, Geliştirilmeli).
- Aykırı: IQR (1,5×) ve doğrusal modelde Cook > 4/n.
- Grup renkleri: en kalabalık 3 grup renk alır, kalanlar gri "Diğer" (renk körlüğü güvenli palet).

## Tasarım ve dil (2026-12-12)
- Apple İnsan Arayüzü Yönergeleri'ne yakın görünüm: sistem yazı tipi (Apple cihazlarda SF), gruplu kartlar, segmentli kontrol, kapsül düğmeler, yarı saydam üst çubuk.
- Tek tema koyu (2026-12-16'dan beri; ayrıntı aşağıda "Sadece koyu tema"). Renkler `globals.css`'te CSS değişkenleri; grafikler de bu değişkenleri kullanır. PNG indirmede değişkenler o anki renklere çevrilir.
- Seri renkleri (açık: #007aff, #ff9500, #30b0c7; koyu: #0a84ff, #e07b00, #30b0c7) renk körlüğü doğrulayıcısından geçti.
- Dil: istatistik terimleri iş diline çevrildi (ör. korelasyon → ilişki gücü, R² → açıklama gücü, p-değeri → güvenilirlik, aykırı → dikkat çeken kayıt). Teknik değerler "Teknik ayrıntılar" katlanır bölümünde ve ipuçlarında duruyor.
- Model adları: Düz çizgi, Tek/Çift kıvrımlı eğri, Yavaşlayan artış, Katlanan büyüme (`MODEL_ADLARI`, teknik adlar `MODEL_TEKNIK`).
- "Ne olur?" aracı: seçilen eğilime göre bir girdi değeri için beklenen sonucu gösterir.
- Yapay zekâ şablonu izleri temizlendi: uzun tire (— ve –) kullanılmıyor, ara nokta (·) ayırıcı olarak kullanılmıyor, ikon balonlu madde listeleri yok, el çizimi ikon yerine `@phosphor-icons/react`. Başlıklar kısa ve düz ("Karşılaştırma", "Eğilim modelleri", "Tahmin", "Verimlilik sıralaması").

## Hareket (Regards. ile aynı dil)
- Kütüphane: `motion` (motion/react). Ortak parçalar `src/components/Hareket.tsx`: `Belir` (ekrana girince aşağıdan süzülme, 0,9 sn, eğri 0.16/1/0.3/1, öğeler arası 90 ms), `AkisYazi` (kaydırdıkça kelime kelime koyulaşan cümle), `SegmentliKontrol` (seçili zemin kayar), `SekmeGecisi` (sekme içeriği yumuşak değişir).
- Grafik animasyonları CSS ile (`globals.css` sonu): noktalar sırayla belirir (`nokta-gir`), eğilim çizgisi kendini çizer (`cizgi-ciz`, model değişince baştan), dağılım çubukları büyür (`cubuk-buyu`). CSS olduğu için PNG indirmesi etkilenmez.
- Kutucuklar üzerine gelince hafif kalkar (`kalk`), düğmeler basınca küçülür (`bas`).
- Hareket azaltma tercihi açıksa hiçbiri çalışmaz; her şey yerinde görünür.

## Bir birim daha ne getirir? (asıl soru)
- Kullanıcının asıl sorusu korelasyon değil: "bir kişi daha işe alırsak ciroya ne katar?". Bu yüzden analiz ekranında Karşılaştırma'nın hemen altında `EkBirim.tsx` kartı var.
- Ortalama etki: düz çizginin eğimi ve %95 aralığı (t dağılımı). Seviyeye göre etki: ikinci derece eğriden, alt çeyrek / ortanca / üst çeyrekte f(x+1) - f(x) ve aralığı (katsayı kovaryansıyla). Azalan/artan getiri kararı x² teriminin p < 0,05 olmasına bağlı; değilse "tesadüf olabilir" denir ve ortalama etki esas alınır.
- Hesapla: şu anki değer + eklenecek miktar + birim başı maliyet. Aralığın alt ucu maliyeti aşıyorsa "büyük ihtimalle karşılar", üst ucu altındaysa "karşılamaz", arada ise "kesin söylenemez".
- Hesaplar statsmodels (OLS, t_test) ile birebir doğrulandı (örnek veri: +27,09, aralık 19,88 ile 34,30).
- Birim, kolon adındaki parantezden alınır: "Aylık satış (bin ₺)" -> "bin ₺".

## Logo
- SP4 logosu kullanıcının verdiği görselden alındı. `public/sp4-harf.png` (harfler) ve `public/sp4-golge.png` (gölge) saydam maskeler; `SP4Logo.tsx` bunları CSS maskesiyle temanın yazı rengine boyar: açık temada siyah, koyu temada beyaz.
- Sekme simgesi (`favicon.ico`, `icon.png`, `apple-icon.png`) siyah zemin üstünde beyaz SP4, logonun aslı.

## Açıklama baloncukları
- `Baloncuk.tsx`: verinin üzerine fareyle gelince, klavyeyle odaklanınca ya da telefonda dokununca açılan kısa açıklama. Dışarı dokununca, Esc ile ya da kaydırınca kapanır. Tablo kaydırma alanlarında kesilmesin diye sayfanın en üstüne çizilir.
- Özet, İlişki ve tahmin, Dağılım, Dikkat çekenler ve Verimlilik sekmelerindeki sayılarda ve kalın değerlerde var. Açıklaması olan metnin altında noktalı çizgi durur.
- Temel rakamlar tablosundaki küçük açıklama satırları baloncuğa taşındı.

## Sade dil ve son eklemeler (2026-12-13)
- Ekrandaki metinler teknik terimsiz yazıldı: "kolon" yerine "sütun", çizgi adları Düz artış / Bir noktada dönen / İki kez dönen / Giderek yavaşlayan / Giderek hızlanan. Teknik adlar yalnızca "Teknik ayrıntılar" katlanır bölümünde.
- Çizgi seçici grafiğin sağında (telefonda altında); her çizginin yanında "?" baloncuğu (ne varsayar, ne söyler, ne zaman seçilir). Altında "Çizgileri karşılaştırma" ve "Notlar".
- "En kârlı sayıyı bul" (Tahmin kutusu, EkBirim.tsx): getiri azalıyorsa (x² terimi anlamlı ve eksi) ek birimin getirisinin maliyetin altına indiği sayı; azalma yoksa veri bir en iyi sayı göstermez ve bu açıkça yazılır. Verideki aralığın dışına çıkılmaz.
- (Kaldırıldı 2026-12-16) Odak modu anahtarı ve `.tema-gecis` geçişi.
- Logo artık vektör (`SP4Logo.tsx`, potrace ile çizildi); PNG maskeler kaldırıldı. Sekme simgeleri vektörden üretildi.

## 1920x1080 geniş pano (2026-12-13)
- 2xl (1536px ve üstü) ekranda sayfa 1840px genişliğe yayılır: solda Karşılaştırma ve 4 rakam kutusu, ortada grafik ve çizgi seçici, sağda "Bir birim daha ne getirir?". Sekmeler altta tam genişlik.
- Daha küçük ekranlarda (laptop, telefon) eski alt alta düzen aynen duruyor. Telefon optimizasyonu sonra yapılacak.
- Çizgi şekli "?" baloncuklarında personel ve aylık satış örneği ve şekli gösteren minik çizim var.

## Açılır listeler ve Öne çıkanlar (2026-12-13)
- Windows'un kendi açılır listesi yerine AcilirListe.tsx: yumuşak köşeli, animasyonlu, klavyeyle (oklar, Enter, Esc, harfle atlama) kullanılır, odak modunda da uyumlu.
- İlk görünümde "Öne çıkanlar" kartı (lib/icgoru.ts): bir birim daha ne getirir, beklenenden en çok yukarıda ve aşağıda kalan satır (1,5 standart sapma ve %10 eşiği), en verimli grup (en az 3 satırlı gruplar, Welch testi; kesin değilse "Fark henüz kesin değil" yazar).
- 4 rakam kutusu kaldırıldı (bilgileri Özet sekmesinde var). Seviye kutuları ve Notlar katlanır bölüme alındı.

## Grafikte gösterme ve filtre (2026-12-13)
- "Öne çıkanlar"daki bir bulguya tıklayınca ilgili noktalar grafikte büyür, adı yazılır, 3 kez nabız atar, diğerleri solar. Yeniden tıklama, grafikteki "Gösterilen" çipi ya da Esc kapatır. Telefonda grafik ekranda değilse grafiğe kayar.
- Grafiğin üstündeki şehir/bölge adlarına tıklayınca sadece o grup görünür (eksenler ve çizgi aynı kalır, çizgi tüm veriden). Yeniden tıklayınca hepsi döner. 12'den fazla grup varsa eski sabit açıklama gösterilir.

## Kendini ödeme hesabı ve iş dilinde çizgi adları (2026-12-13)
- Tahmin kutusu: girdiler şu anki kişi, eklenecek kişi, kişi başı aylık maliyet (tam tutar, ör. 90.000; veri "bin ₺" ise hesapta 1000'e bölünür). Kâr marjı alanı kullanıcı isteğiyle kaldırıldı; satış artışı doğrudan maliyetle karşılaştırılır.
- Ana çıktı: "N kişiyi ekleyebilmeniz için ekibin aylık satışı en az X olmalı" = şu anki kişi sayısındaki tipik satış (eğri) + ek maliyet. Veriye göre beklenen getiri ve karar küçük yazılır.
- "En kârlı sayıyı bul" her zaman önerilen ek kişi sayısı verir (0 dahil) ve 1 kişi için gereken satış artışını gösterir.
- KVKK veri sorumlusu: Ahmet Güney, başvuru e-postası KvkkMetni.tsx'te.
- SP4 logosu ve Yeni veri başlangıç ekranına döner, sayfa en üste kayar.
- Çizgi adları: İstikrarlı büyüme, Doyum noktası, Durup yeniden büyüme, Azalan getiri, Hızlanan büyüme. "?" içinde "Ne zaman seçilir" iş senaryosuyla anlatılıyor.

## KVKK metni (2026-12-13)
- Üst çubukta "KVKK" bağlantısı, açılır pencere (KvkkMetni.tsx). Veri sorumlusu adı, adresi ve e-postası dosyanın başındaki sabitlere yazılınca metinde görünür; boşken "yakında eklenecek" yazar.
- Metin gerçeğe dayanır: veriler tarayıcıda işlenir, çerez/analiz yok, Odak modu tercihi artık yok, Vercel teknik kayıtları. Yayından önce hukukçu kontrolü önerildi.

## Satışçı testi, /test (2026-12-13)
- "Satışçılar arasında neredesin?" testi: sektör seçimi, 2-3 soru (hedef tutturma, 10 teklifin kaçı satışa dönüşüyor, satış süresi, otomotivde aylık araç), sonuçta her ölçü için çubuk, ortalama ve kaynak.
- Veriler lib/satisKiyas.ts'te, her biri kaynaklı: RepVue 2025 3Ç (%43 hedef tutturuyor), RAIN Group (ortalama kazanma %47, en iyi %7 ~%75), Ebsta/Pavilion 2025 (yeni müşteri 91 gün), NADA/Roadster (ayda ~10 araç). Kaynağı olmayan rakam eklenmez; FMCG/perakende için kaynak yok, genel veriyle karşılaştırıyor.
- Sonuç görseli 1200x627 PNG (LinkedIn), "LinkedIn'de paylaş" metinle paylaşım penceresi açar. Üst çubukta "Satışçı testi" bağlantısı.
- 2. adım (kullanıcı seçti: ikisi birden): cevapları isimsiz toplamak için Vercel'de veritabanı gerekecek, KVKK metni güncellenecek.

## Giriş animasyonu (2026-12-13)
- "Örnek veriyle dene" sonrası sonuçlar ekranın üst kısmındaysa otomatik kaydırma yapılmaz; animasyon kaydırmayla karışmıyordu.
- "Öne çıkanlar" maddeleri sırayla belirir (motion, azaltılmış hareket ayarına uyar).

## "İşinde ne kadar iyisin?" testi (2026-12-13, yeni hali)
- Satışçıya özel değil, her meslek için. Ana sayfada büyük mavi kart ile girilir (üst çubuktaki link kaldırıldı). Adres yine /test.
- Alan seçimi (18 alan + "Diğer", serbest yazı), sonra 17 soru: 2 seçmeli (hedef tutturma, deneyim), 15 "ne kadar uyuyor" sorusu, 5 boyut (sonuca gitme, ilişki, düzen ve takip, öğrenme, dayanıklılık), 3'er soru, bazıları ters puanlı.
- Sonuç: profil tipi (en güçlü boyuta göre: Bitirici, Köprü Kurucu, Sistemci, Hep Öğrenen, Sarsılmaz, hepsi yüksekse Tam Paket), 2 güçlü yan, 2 gelişim alanı ve öneri.
- Saçılım grafiği: X sonuçlar, Y çalışma tarzı. Gri referans noktaları TEMSİLİDİR (ekranda yazıyor); satış seçilince sektör/bölge noktaları, diğer alanlarda Türkiye/Avrupa/ABD ortalaması, ilk %10, yeni başlayan. Üstüne gelince "şunu geliştirirsen rekabet edersin" önerisi.
- Puanlama SP4'ün kendi modeli (lib/isTesti.ts), bilimsel kişilik testi değil. İleride toplanan gerçek cevaplarla temsili noktalar değiştirilecek.
- Eski SatisTesti.tsx ve satisKiyas.ts silindi.

## Test sonucu: paylaşım ve dünya grafiği (2026-12-13)
- Grafikte çok daha fazla temsili nokta: satışta 9 sektör x 5 bölge, diğer alanlarda 20 ülke; "Tüm dünya / bölge" filtre düğmeleri; "X grubun Y tanesinin önündesin" cümlesi. Noktalar deterministik (aynı sonuç hep aynı grafik).
- Sonuç ekranı dolduruldu: uzun profil açıklaması, şimdi yapabileceklerin, gelecekte sana yakışan yollar, başkalarıyla çalışırken, dikkat etmen gerekenler, sana yakın profiller (lib/isTesti.ts TIP_DETAY).
- Paylaşım: her sonucun linki sp4.live/sonuc?p=<kod>(&a=<serbest alan>). Kodda sadece puanlar var. LinkedIn düğmesi bu linki paylaşır; LinkedIn önizlemesinde /sonuc/og görseli (profil + grafik) çıkar. Yazı tipleri assets/Inter-*.ttf (OFL), next.config'te outputFileTracingIncludes ile pakete ekli.
- LinkedIn önizlemeyi önbelleğe alır; görünmezse linkedin.com/post-inspector ile yenilenebilir.

## Öne çıkanlar, keskin cümleler (2026-12-13)
- Türler: aksiyon (1 birim daha ne getirir), kıyas (beklenenin %X üstünde), sıralama (en yüksek 3 kaydın payı), eşik (getirinin yarıya indiği nokta, eğri anlamlıysa), sapma (beklenenin %30'dan fazla altındaki kayıtlar ya da en zayıf tek kayıt), grup (sadece fark istatistiksel olarak kesinse, p<0,05).
- Başlıkta tek bir sayı var, kaçamak kelime yok. Veri desteklemiyorsa cümle hiç çıkmaz. En fazla 5 cümle gösterilir.
- Her cümlenin altında "Nasıl hesaplandı?" açılır, 1-2 cümlelik sade açıklama var (lib/icgoru.ts, nasil alanı).

## Test: gerçekçi dünya sırası (2026-12-13)
- Kullanıcı "45 grubun 45'inin önündesin" görünce inandırıcı bulmadı. Değişiklikler:
  - Her grup için bir de "en iyi %10" noktası (koyu), dünyada ilk %25 / %10 / %1 noktaları.
  - Kendini değerlendirme iyimserliği düzeltmesi: karşılaştırmada boyut puanı 0,85*v+2, hedef puanı *0,9 (lib/isTesti.ts kalibre). Profil çubukları ham puanı gösterir.
  - Başlık artık tahmini yüzdelik: her ortalama grubun etrafında standart sapma 14 puanlık dağılım varsayılır; "Tahmini sıran: ilk %Y" ya da "100 kişiden X kişinin önündesin".
- Ana sayfa sırası: başlık, dosya yükleme, sonra lacivert test kartı.

## Test: durum (senaryo) soruları (2026-12-13)
- 5 Likert soru (s3, i3, o3, d2, y2) çıkarıldı, yerine 5 durum sorusu geldi (sc1..sc5). Toplam yine 17.
- Her seçenek birkaç boyuta puan verir; hesapta bir Likert soru gibi sayılır (profilHesapla).
- Her meslek (18 alan, 2026-12-14'ten beri girişimciyle 19) kendi durum metinlerini ve hedef açıklamasını alır: src/lib/alanSorulari.ts. Seçenek sırası her meslekte aynı davranış tipine karşılık gelir, puanlar isTesti.ts'deki sc1..sc5'ten gelir; böylece dünya grafiği karşılaştırılabilir kalır. "Diğer" genel metinleri görür. Likert sorular ortak.

## Test: son sonuç saklanır, "Tekrar çöz" (2026-12-13)
- Test bitince sonuç tarayıcıda (localStorage "sp4-son-sonuc") saklanır; /test yenilenince sonuç ekranı geri gelir. KVKK metnine eklendi.
- Sonuç kartının sağ üstünde "Tekrar çöz": kaydı siler, test baştan başlar, yeni cevaplar eskinin yerine geçer.
- Test kartı artık veri yüklendikten sonra analiz ekranının altında da görünür (önceden kayboluyordu).

## Birden fazla dosya yükleme (2026-12-13)
- Dosya seçerken ya da sürüklerken birden fazla dosya verilebilir. Sütunlar adına göre eşleşip alt alta birleşir (tablolariBirlestir, veri.ts); başa "Dosya" sütunu eklenir ve grafikte "Renkle ayır" ile dosyalar ayrı renkte görünür.
- En az iki ortak sütun yoksa hata verir, dosyaları tek tek yüklemek önerilir.

## Raporu indir ve Grafiği indir (2026-12-13)
- Analiz ekranındaki eski "Grafik" (PNG) ve "Excel (CSV)" düğmeleri kaldırıldı (kullanıcı: indirilen grafik ve Excel tek başına anlaşılmıyordu).
- "Raporu indir": tarayıcıda jsPDF ile SP4 logolu A4 PDF (src/lib/rapor.ts). Kullanıcı düz yazıyı sıkıcı buldu; artık kartlar ekrandaki görünümleriyle (çubuklar, büyük rakamlar) html-to-image ile resim olarak eklenir, 760px sabit genişlikte, açık temada, açıklamalar açık. Resim alınamazsa eski metin yöntemi devreye girer. Metin yöntemi ekrandaki kartların metninden kurulur (ekranda ne yazıyorsa raporda o): öne çıkanlar ve nasıl hesaplandı, karşılaştırma seçimleri, grafik, çizgiler, notlar, bir birim daha, tahmin, açık sekme. Türkçe harfler için public/fonts/Inter-*.ttf yalnızca tıklanınca indirilir.
- Rapora girmesin istenen öğeye data-rapor-gizle, "etiket: değer" tek satır olsun istenene data-rapor-satir, alt başlığa data-rapor-ara, özel metne data-rapor-metin konur. Resimde yan yana sütunları alt alta açmak için data-rapor-blok.
- "Grafiği indir": başlık, kaynak, efsane, çizgi adı ve açıklama notlu, 3 kat çözünürlükte PNG. Site koyu olsa da rapor ve grafik beyaz zeminli çıkar.
- İndirilen dosya adları Türkçe harfsiz (ör. sp4-rapor-personel-sayisi-aylik-satis.pdf).

## Tesla çizgisinde yeni görünüm (2026-12-14)
- Kullanıcı eski görünümü düz ve "yapay zekâ yapmış gibi" buldu; referans tesla.com. Apple HIG yönü bırakıldı.
- Ana sayfa tam ekran vitrinle açılır (Vitrin.tsx): sıvı metal zemin, ortada büyük başlık, altta iki düz düğme (mavi "Dosya yükle", açık "Örnek veriyle dene"), soluk saçılım noktaları ve kendini çizen eğri. Aşağı kaydırınca yazı yavaşça kayıp solar. Veri yüklenince vitrin 300 px'lik banda iner, başlıkta veri adı yazar.
- Sıvı metal (SiviMetal.tsx): Figma'daki "Liquid Metal" dolgusunun tarifiyle yazılmış WebGL efekti (dört renk, bükülmüş bantlar, OKLab karışım, ince kumlanma). Taban rengi #1c1c28 (kullanıcı verdi). Yarı çözünürlük, en fazla 30 kare/sn, ekranda değilse ya da sekme arka plandaysa durur, hareket azaltma açıksa tek kare. WebGL yoksa aynı renklerde düz geçiş. Shader, Figma dosyasındaki Liquid Metal kaynak kodundan (sürüm 6310) birebir çevrildi; parametreler aynı (tohum 348, ölçek 0.53, bant 1.7, kum 0.04). Figma dosyası da bu görünümle güncellendi (beyaz ve odak modu, ana sayfada giriş hareketi).
- Üst çubuk (UstCubuk.tsx) tüm sayfalarda ortak, sabit. Vitrinin üstündeyken saydam ve beyaz yazılı, aşağı inince buzlu zemine geçer. Ortada "Analiz" ve "İşinde ne kadar iyisin?" bağlantıları; üstüne gelince arkadaki kutu bağlantılar arasında kayar.
- /test ve /sonuc sayfalarının üstünde sıvı metal bant (Bant.tsx). Test kartı da sıvı metal zeminli (daha canlı mavi tonlar, METAL_GECE).
- Renkler: yazı #171a20, vurgu mavisi #3e6ae1, zemin #f4f4f4, kartlar gölgesiz ince çerçeveli. Köşeler küçüldü (kart 12 px, iç kutu 8 px, düğme 4 px). Yazı tipi Inter (next/font).
- Odak modu artık #1c1c28 tabanlı lacivert; vitrinle aynı aileden olduğu için koyuya geçişte sayfa vitrinle bütünleşir. Vitrin her iki modda da koyudur.
- Veri yüklenince grafiğe otomatik kaydırma 1,1 sn bekler (vitrin önce kısalsın diye).

## Logo C, sayfa geçişi, analiz panosu (2026-12-14 akşam)
- Logo: Inter Bold "SP4" + yükselen kısa çizgi ve mavi nokta (SP4Logo.tsx, 212x75). Rapor ve paylaşım görselleri logoTuvaleCiz ile çizer.
- "İşinde ne kadar iyisin?" üst çubuktan kalktı, vitrinde üçüncü düğme. Teste giderken ekran lacivert perdeyle kararıp yeni sayfada açılır (Perde.tsx, html.perde sınıfı).
- Sıvı metal: geri dönüşte (logo) kaybolan WebGL tuvali yenilenir. "Animasyonları azalt" açık olsa da durmaz, yavaş akar; vitrin hareketleri de oynar (kullanıcı isteği).
- Analiz panosu (Pano.tsx): grup payları halkası, x aralıklarına göre beklenenin üstü/altı çubukları, beklenenin üstündekilerin yüzdesi, en iyi %20'nin toplamdaki payı. Saçılım grafiğinin altında, sekmelerin üstünde.

## Raporu indir: slayt sunumu (2026-12-14)
- "Raporu indir" artık A4 rapor değil, 16:9 slayt sunumu (PDF, jsPDF, src/lib/sunum.ts). Eski A4 kodu rapor.ts'te duruyor ama tuş artık sunumIndir'i çağırıyor.
- Slaytlar: kapak (lacivert, #1c1c28), "Kısaca" (bulgu listesi), genel tablo (grafik + 1 birim daha), beklenenin üstünde/altında kalan her kayıt için bir slayt (öne çıkanlardakiler + farkı tipik farkın 1,25 katını aşanlar, en fazla 4), öne çıkanlardaki diğer bulgular, "Nedenler, tüm veride", grup bazında fark, "Nereye bakmalı?".
- Nedenler yalnızca verideki sütunlardan (src/lib/nedenler.ts): her kaydın beklenenden farkı (düz çizgi artığı) diğer sayı sütunlarıyla karşılaştırılır; p < 0,2 olanlardan en fazla (n-2)/6 tanesi (en çok 4) birlikte farka oturtulur, yönü dönen sütun çıkarılır. Kaydın payı = katsayı x (değer - ortalama). Açıklanamayan kalan ayrıca yazılır, "kaydın doğruluğu ve veride olmayan etken kontrol edilmeli" denir. Sektörel/uydurma sebep yazılmaz. Her slaytta "birliktelik, kanıt değil" notu var.
- Renk: satışı artıran etken mavi #3e6ae1, düşüren turuncu #e07b00. "bin ₺" tutarları tam TL'ye çevrilip 100'e yuvarlanır (600 -> 600.000 ₺).
- Örnek veriye 5 açıklayıcı sütun eklendi: Mağaza alanı (m²), Günlük ziyaretçi, Ortalama sepet (₺), Ortalama kıdem (yıl), Personel devri (%). Personel/satış/bölge değerleri aynı kaldı (Muratpaşa %42 üstünde, Kepez %23 altında).
- 2026-12-14 kullanıcı yorumlarıyla: "Raporu indir" önce küçük pencere açar (RaporAyarlari.tsx): marka adı, dönem (Haftalık/Aylık/Çeyreklik/Yıllık), isteğe bağlı marka logosu; tarayıcıda "sp4-marka" anahtarıyla saklanır (KVKK metnine eklendi). Kapak: başlık her kelime büyük harfle (bağlaçlar küçük), altında "<Marka> için Haftalık SP4 Analizi", logo sağ altta (marka logosu varsa beyaz kutuda o, SP4 sol üstte küçük).
- 2. slayt artık sorular ve kısa cevaplar ("Muratpaşa neden beklenenin %42 üstünde?", "gelecekte örnek şube olabilir mi?"). Genel grafik slaytta yeniden çizilir: her noktanın yanında adı baloncukta, renk gruba göre. Altındaki her kayıttan sonra "Nasıl Değiştirebiliriz?" (etken ortalamaya gelirse olası etki, bu konuda en iyi kayıtlar), üstündekilerden sonra "Gelecekte Neler Yapılabilir?" slaytı. "En yüksek 3" slaytında ortak özellikler.
- Figma bileşenleri sunumda doğrudan kullanılamaz (PDF tarayıcıda kodla çiziliyor); tasarım değişikliği Figma'da yapılırsa koda elle aktarılır.

## Test: çalışan karnesi ve 12 profil (2026-12-14)
- "3 dakika" ifadesi her yerden kalktı (vitrin kartı, /test bandı, paylaşım metinleri). Yeni üst etiket "Çalışan karnesi"; cümle "Güçlü yanlarını ve dünyadaki yerini gör."
- Soru sayısı 17'den 38'e çıktı, türler karışık sırada: 15 "ne kadar uyuyor", 8 durum (sc6 hata, sc7 anlaşmazlık, sc8 iki acil iş yeni ve her meslekte ortak metin), 8 bilgi, 7 iş geçmişi (hedef, deneyim, en büyük ekip, son 3 yılda rol, yürüttüğün en büyük iş, son bir yılda eğitim, sonucu rakamla anlatabilme).
- Bilgi soruları (src/lib/bilgiSorulari.ts): 6 genel iş bilgisi (yüzde, KPI, getiri, ortanca, puan/yüzde farkı, ciro/kâr) + seçilen alana özel 2 teknik soru (18 alan, 2026-12-14'ten beri girişimciyle 19). "Diğer" seçilirse 2 genel soru daha. Her şıkta "Emin değilim" var, yanlış sayılır. Doğru oranı = İş bilgisi puanı.
- İş geçmişi soruları (birikim: true) ortalaması = İş geçmişi puanı.
- 12 profil (src/lib/arketipler.ts), her alanda aynı: Bitirici, Köprü Kurucu, Sistemci, Hep Öğrenen, Sarsılmaz, Uzman, Kaptan (sonuç+ilişki), Stratejist (bilgi+öğrenme), Mimar (düzen+bilgi), Koç (ilişki+öğrenme), Kriz Ustası (dayanıklılık+sonuç), Tam Paket (beş ölçü 75+, bilgi %75+). Seçim: puanlar NORM ile ölçeklenir (başlangıç değerleri, gerçek veri değil), kişinin ortalamasına göre ortalanır, imzası en çok benzeyen profil seçilir. Benzetimde 11 profil %3 ile %15 arasında dağılıyor. İsimsiz cevaplar toplanınca NORM gerçek değerlerle güncellenmeli.
- Sonuç ekranı: "Karnen" kutusu (7 satır, 5 üzerinden not: Pekiyi, İyi, Orta, Geçer, Geliştirilmeli, genel not), "Bilgi soruların" (doğru cevap ve kısa açıklama), "12 profilin hepsi" (seninki mavi). Grafikte X ekseni artık iş geçmişi ve iş bilgisini de içeriyor; gruplarda bu ikisi çalışma tarzından tahmin ediliyor.
- Paylaşım kodu: alan.s-i-d-o-y.hedef.deneyim.bilgi.birikim. Eski 4 parçalı linkler çalışmaya devam eder (bilgi ve iş geçmişi satırları görünmez). Tarayıcıda cevaplar da saklanır (bilgi cevap anahtarı yenilemede kalsın diye), KVKK metnine eklendi.

## Test: genel hesap soruları yerine 10 beceri (2026-12-14 gece)
- Kullanıcı genel bilgi sorularını (yüzde, getiri, ortanca vb.) "akıl sorusu, IQ testi değil" diye reddetti; kaldırıldı. Ölçülmesi gereken: karar verebilme ve iş becerileri.
- Yerine 10 beceri için birer karar sorusu (src/lib/yetkinlikler.ts), alana özel durumlardan sonra (k1..k10): Teknik ustalık, Pratiklik ve çözüm odaklılık, Analitik düşünme, Uygulama hızı ve temiz iş, Öğrenme çevikliği, İnisiyatif ve sorumluluk, Stres ve kriz yönetimi, İletişim ve ekip uyumu, Detay ve kalite bilinci, Zaman ve öncelik yönetimi. Doğru cevap yok; seçeneklerin beceri puanı (yp) var, en iyi seçenek her soruda farklı sırada.
- Beceri puanı = %60 kendi sorusu + %40 ilgili ölçü (teknikte alana özel 2 teknik sorunun doğru oranı). Karne artık bu 10 beceri + İş geçmişi; "Çok iyi yaptığın / Geliştirebileceğin" de becerilerden.
- Toplam 42 soru. Paylaşım koduna 7. parça olarak 10 beceri puanı eklendi; eski linkler eski karneyi gösterir.
- Profil seçiminde "bilgi" ölçüsü artık teknik ustalık. NORM değerleri yeni soru setine göre benzetimle ayarlandı (11 profil %5 ile %12 arası).
- Yeni alan: "Girişimci, kendi işini kuran" (id girisimci) kendi durum soruları ve 2 teknik sorusuyla (pist/runway, MVP). "Yöneticilik ve girişimcilik" artık "Yöneticilik".

## Sadece koyu tema (2026-12-16)
- Kullanıcı isteği: beyaz tema ve üst çubuktaki "Odak modu" anahtarı tamamen kaldırıldı. Site her sayfada (ana sayfa, analiz, test, sonuç, KVKK penceresi) #1c1c28 tabanlı lacivert koyu temayla açılır.
- `globals.css` `:root` artık koyu renkleri taşır. `TemaDugmesi.tsx` silindi, `layout.tsx`'teki `sp4-tema` okuyan betik kaldırıldı. Eski ziyaretçilerin tarayıcısında kalan `sp4-tema` kaydı zararsız, okunmuyor.
- İndirilen rapor/sunum ve "Grafiği indir" çıktısı kâğıtta okunur olsun diye beyaz zeminli kalır: `rapor.ts` resim alırken kısa süreliğine `<html data-cikti="acik">` koyar, açık renkler yalnızca bu seçicide (`:root[data-cikti="acik"]`). Sitede beyaz tema değildir.
- KVKK metninden "Odak modu tercihiniz" ifadesi çıkarıldı.

## Test: her meslek için ayrı sorular (2026-12-15)
- Kullanıcı: "her meslek grubu için farklı sorular olmalı". src/lib/alanBecerileri.ts: 19 alanın her biri için 10 beceri sorusu (k1..k10) ve 3 ek durum (sc6..sc8) mesleğin diliyle yazıldı (247 metin, hiçbiri tekrar etmiyor).
- Puanlar değişmedi, yalnızca metin değişir; seçenek sırası her meslekte aynı davranışa karşılık gelir (dosyanın başında liste var). Karne ve 12 profil alanlar arasında karşılaştırılabilir kalır.
- Alan seçilince 42 sorunun 20'si mesleğe özel (5 durum, 3 ek durum, 10 beceri, 2 teknik) ve hedef sorusunun açıklaması da mesleğe göre. Ortak kalanlar: 15 "ne kadar uyuyor" cümlesi ve 7 iş geçmişi sorusu. "Diğer" genel metinleri görür.

## Test: hiçbir soru iki meslekte tekrar etmez (2026-12-16)
- Kullanıcı: "satışçı testindeki soruların hiçbiri girişimcilikte olmasın". src/lib/alanKisisel.ts: 15 "ne kadar uyuyor" cümlesi ve 7 iş geçmişi sorusu her meslek için ayrı yazıldı (ters puanlı d3, y2, y3 yine olumsuz cümle).
- Artık 19 meslekte 42 sorunun 42'si mesleğe özel; hiçbir soru metni iki meslekte (ve "Diğer"de) birden geçmiyor. İş geçmişi sorularında cevap ölçeği (yıl, kişi sayısı vb.) ortak.
- Yeni soru eklerken kontrol: her alan için soruyuUyarla ile metinleri toplayıp tekrar olup olmadığına bakılır.


## Yazım kuralı (2026-12-16)
Tüm metinler TDK Yazım Kılavuzu'na göre yazılır. Yeni metin eklerken de bu kurallar geçerli:
- Başlık, alt başlık, düğme, sekme ve etiketlerde yalnızca ilk kelime büyük harfle başlar (cümle düzeni): "Bir birim daha ne getirir?", "Nasıl değiştirebiliriz?". Özel adlar (şehir, ülke, marka, SP4) her yerde büyük.
- İstisna, eser adı sayılan adlar her kelimesi büyük yazılır (TDK eser adı kuralı, bağlaçlar küçük): sitenin sekme başlığı "SP4 | Personel Verimlilik ve Büyüme Analizi", sunum kapağındaki başlık (baslikHarf) ve "<Marka> için Haftalık SP4 Analizi". 12 profilin adları da özel ad gibi büyük: Köprü Kurucu, Kriz Ustası, Tam Paket.
- Kesme işareti: özel adlara ve rakamlara gelen ekler ayrılır (Excel'de, LinkedIn'de, %25'i, 3'ü, 2'si). Kurum ve kurul adlarına gelen ekler ayrılmaz (Dünya Sağlık Örgütünün, Kişisel Verileri Koruma Kurulunun, Kurula).
- Alıntı ve vurgulanan söz için tırnak “ ” kullanılır; tek tırnak kullanılmaz. Alıntı tam bir cümle ya da soruysa büyük harfle başlar ve kendi noktalamasını alır: “Bunu başka türlü deneyelim mi?” diyen.
- Düzeltme işareti: dâhil, kâr, dükkân, şikâyet, hâkim, zekâ. "Hâlâ" anlamında hâlâ.
- Ayrı yazılanlar: zaman aşımı, başa baş, bir gün, hafta sonu, iş birliği, geri bildirim, öz güven. Bitişik: altyapı, hammadde, birçok, hiçbir.
- "de/da" bağlacı ve "ki" bağlacı ayrı, soru eki "mi" ayrı yazılır.
- Sayılar: ondalık virgülle (4,1), binlik noktayla (90.000), yüzde işareti sayıdan önce ve bitişik (%42).
- Tablo başlıkları için "kolon" değil "sütun" (otomatik ad: "Sütun 1").
- Proje tercihi yine geçerli: uzun tire (— –) ve · ayırıcı yok.
- 2026-12-16 taraması: sitedeki tüm metinler (yaklaşık 5.400 farklı kelime) Türkçe sözlükle ve kurallara göre denetlendi; bulunan hatalar düzeltildi.

## Sıvı metalin alt kenarı (2026-12-16)
- Kullanıcı vitrin ve alt sayfa bantlarının altında keskin bir çizgi görüyordu. Metal tüm siteye yayılmadı (kullanıcı kararı); bunun yerine alt kenar uzun ve yumuşak bir geçişle sayfa zeminine eriyor.
- `globals.css` `.metal-erime`: zemin rengine dokuz duraklı, yavaş başlayıp yavaş biten gradyan. Vitrinde yüksekliğin %55'i (analizdeki kısa vitrinde 176 px), bantlarda %70'i. Vitrin ve bantlardaki alt karartma (#1c1c28) kaldırıldı, çünkü zeminle aynı renk olmadığı için ince bir şerit bırakıyordu.
- Ek WebGL tuvali yok, sadece CSS gradyanı; cihazı yormaz.

## Sıvı cam düğmeler (2026-12-16)
- Vitrindeki üç düğme (Dosya yükle, Örnek veriyle dene, İşinde ne kadar iyisin?) `CamDugme.tsx` ile çizilir. Kaynak: kullanıcının seçtiği Figma Community "Liquid Glass Button" dosyası, koyu sürüm (node 1:290). 282 px'lik düğme ~0,18 oranında küçültüldü: arkayı bulanıklaştıran cam, kenara doğru artan bulanıklık (mercek halkaları), sol üstte hafif parlama, içe gölgeler. Stiller `globals.css` sonunda `.cam*`.
- Figma'daki düz değerler (gri #999 halka, %50 süt beyazı iç parıltı) koyu zeminde düğmeyi griye boğduğu için bu ikisinin opaklığı düşürüldü.
- Üstüne gelince cam biraz aydınlanır ve 1 px kalkar; basınca bir tık içeri iner (0,97) ve basılan yerden camın üstüne yumuşak bir ışık dalgası yayılır (0,9 sn). "Animasyonları azalt" açık olsa da çalışır.
- Önceki ilk tercih (Glassy Button Component) kullanıcı tarafından "dandik" bulunup bırakıldı.

- 2026-12-16: Cam ikonlar (CamIkon) ve tum dugmelerin yeni sivi cami kullanici begenmedigi icin geri alindi. Sivi metal cizgi duzeltmesi kaldi: gecis vitrinin %75'ine (kisa vitrin %85), bantlarin %90'ina yayiliyor, bant alti bosluk buyuk, bolum zemini bg-zemin.

- 2026-12-16: Cam ikonlar ve tum dugmelerin canli cami geri alindi, sivi metal cizgi duzeltmesi kaldi. Vitrindeki uc dugme deneme olarak Figma 'Glassboopism' dugmesi (BoopDugme.tsx/.css): yuvarlak koseli cok seffaf cam (dolgu %6, ustunde %18), ince beyaz kenar, sagda ok, basinca isik dalgasi.

## Her Excel bir kart, karosel ve dosyalar arası bağlar (2026-12-17)
- Yüklenen her dosya karoselde ayrı bir grafik kartıdır (kullanıcı kararı: 2, 3, 4, 5... kaç dosya olursa). Dosyalar artık alt alta BİRLEŞTİRİLMEZ (tablolariBirlestir veri.ts'te duruyor ama kullanılmıyor). Okuma: dosyalariOku (en az 3 satır ve 2 sayı sütunu yoksa hata).
- Analiz artık dosyalar listesi alır; her kartın sütun seçimleri (x, y, renk, nokta adı, dağılım) ayrı saklanır. Analiz ekranında karoselin sonundaki "Başka bir Excel ekle" kartı ya da noktaların yanındaki "Excel ekle" ile sonradan dosya eklenir, yeni dosyanın kartı öne gelir.
- "Örnek veriyle dene" iki dosya açar: şube satışları ve müşteri ve kampanya (ORNEK_VERI_2, aynı şubeler, 22'si ortak, 2 yeni şube).
- Karosel (KartYigini.tsx), Figma "Simple Image Carousel" (Mly5oYuruhN2vfJcGZnzv5, node 1:297): ortadaki kart tam boy, önceki ve sonraki kart %86 küçülmüş ve karartılmış halde iki yandan taşar. Taşan karta tıklayınca hepsi aynı anda kayar (0,3 sn, ease-out). Ayrı geçiş tuşu YOK (kullanıcı kararı, iPhone karoseli gibi); altta her dosya için bir nokta. Yandaki kartlar tam haliyle çizilir (kartCiz), kayarken ortaya gelen kart son haliyle aynı görünür. Veri tıklandığı an değişir: öne çıkanlar ve yandaki bilgiler kayma ile aynı anda yenilenir.
- Alttaki bölümler yerinde değişir (kısa soluklaşma; aşağıdan yeniden süzülme YOK, kullanıcı "dandik" buldu; GirisSessiz bağlamı Belir girişini kapatır).
- Dosyalar arası bağlar (DosyaBaglantilari.tsx, lib/baglanti.ts): her dosya çifti için kayıtları eşleştiren metin sütunu aranır (değerlerinin en az %30'u örtüşen, satırların çoğunda farklı olan sütun, ör. Şube). Eşleşen kayıtlarda bir dosyanın her sayı sütunu öbürününkiyle karşılaştırılır (Pearson), p < 0,1 olan en güçlü 5 bağ sade cümleyle ("X arttıkça Y de artıyor") ve güç çubuğuyla gösterilir; r ve p "Nasıl hesaplandı?" içinde. Eşleşen sütun yoksa bu söylenir. "Birlikte değişmek kanıt değildir" notu var.
- Denenip reddedilenler: aynı dosyadan ikinci sütun çifti kartı, üst üste yığın ve aşağı kayıp solma (Figma "Modern Card Animation"), sağ kenarda yuvarlak tuş, başlıkta "Diğer grafik" tuşu.

## Analist gözü: gelecek tahmini, kanıt gücü ve yeni rapor slaytları (2026-12-17)
- Kullanıcı isteği: TCMB Enflasyon Raporu, Bank of England Para Politikası Raporu, NRF perakende tahmini, Deloitte sezon tahmini ve Gartner harcama tahmini gibi raporları yazanların bakış açısı hem sitede hem "Raporu indir"de kullanılsın. Ayrıca "analist-gozu" skill'i olarak yazıldı.
- Gelecek tahmini (`lib/gelecek.ts`, `components/GelecekTahmini.tsx`): tabloda ay/tarih sütunu varsa (2026-03-01, 03.2026, "Mart 2026", "Mar 2026" okunur) seçili "Ne alıyorsunuz?" sütununun önümüzdeki dönemleri tahmin edilir. Aynı döneme düşen satırlar toplanır (yüzde/puan/ortalama/fiyat gibi sütunlarda ortalaması alınır). Model: log ölçekte eğilim + mevsim (ancak 2 tam döngü varsa, ayda 24 ay). %80 ve %95 tahmin aralığı t dağılımıyla. Son k dönem saklanıp geriye dönük deneme yapılır ve "geçen yılın aynı dönemi"/"son dönemin aynısı" basit tahminiyle yarıştırılır; model basit tahminden %10'dan fazla kötüyse basit tahmin gösterilir ve bu yazılır. Ufuk: ay 6, hafta 8, gün 14, çeyrek 4, en fazla veri uzunluğunun yarısı. 6 dönemden azsa tahmin yok, neden yazılır. numpy ile doğrulandı (Ara 2026 = 9.946,2).
- Kart: önce tek cümle sonuç ve aralık, üç rakam (gelecek dönem, önümüzdeki dönemlerin toplamı kötümser/iyimser, geçen tahmin tuttu mu), aralık bantlı grafik, gidişat, "Ne kadar güvenebiliriz?", katlanır "Bu tahmin neyi bilemez?" ve "Nasıl hesaplandı?". Öne çıkanların başına tahmin cümlesi eklenir. Mevsimli zaman verisinde "beklenenin üstünde/altında" kayıt bulguları ve kayıt slaytları çıkarılır (çoğu mevsimdir).
- Kanıt gücü: öne çıkanlarda ve dosyalar arası bağlarda "Güçlü kanıt / Orta kanıt / İlk işaret / Ölçüm" etiketi (p<0,01 / p<0,05 / az veri ya da olağan dalgalanmaya yakın / sayım). 15 kayıttan azsa bir kademe düşer. "1 birim daha" bulgusunda %95 aralık yazılır; kayıt bulgularında farkın olağan dalgalanmanın (2 tipik sapma) dışında olup olmadığı söylenir.
- Sunum yeni slaytlar: 2. "Kısaca" (sonuç cümlesi, üç rakam, en fazla 3 "Ne yapmalı?"), "Gelecek tahmini", "Geçen rapordan bu yana" (tarayıcıda `sp4-rapor-gecmis` anahtarında rapor özeti saklanır; aynı dosya adı ve aynı iki sütun; 20 saatten yeni rapor yerine bir önceki günkü kullanılır; KVKK metnine eklendi), "Kalem kalem" (grup tablosu: kayıt, toplam, pay, birim başına, beklenene göre), son slayt "Kapsam" (neyi kapsıyor, neyi kapsamıyor, kanıt dereceleri). Tahmin tutarları 3 anlamlı basamak ya da "9,95 milyon ₺".
- Düşük olması iyi sütunlarda (iade, maliyet, devir, şikâyet...) "geride kalanlar beklenene gelse" potansiyeli gösterilmez.
- "Örnek veriyle dene" artık üç dosya açar: üçüncüsü "Örnek: aylık satışlar" (ORNEK_VERI_3, Ocak 2024 ile Kasım 2026, 35 ay). Dosyalar arası bağlarda ortak kaydı olmayan dosya çiftleri ayrı kutu yerine tek satırda anılır.

## Hyzer: SP4 analisti (2026-12-18)
- Kullanıcı kararı: "Analist gözü"nün adı **Hyzer**, ana ürün. Sitedeki tüm yorumları (öne çıkanlar, gelecek tahmini, dosyalar arası bağlar, bulgular, indirilen sunum) Hyzer yazar; en iyi yanı çok basit, çok açık dil. Her yerde olacak.
- Kod: `src/components/Hyzer.tsx` (HyzerGoz işareti: göz, mavi bebek #3e6ae1; HyzerImza: "Hyzer yazdı" rozeti, üzerine gelince açıklama). Rozet: Öne çıkanlar, Gelecek tahmini, Dosyalar arası bağlar, Bulgular (Bolum'e `hyzer` özelliği). Vitrinde alt metnin altında "Yorumları Hyzer yazar: çok basit, çok açık dille." PDF kapakta "Hyzer hazırladı", alt bilgide "Yorumlar: Hyzer, SP4 analisti".
- Ek almayan kullanım tercih edildi ("Hyzer yazdı", "Hyzer hazırladı"): okunuşu belirsiz olduğu için "Hyzer'in/ın" gibi ekler yazılmadı.
- Örnek Excel'ler (/mnt/project-files/sp4/ornek-excel/): 01-10 aynı rakamlarla; sütun sırası ad, grup, X, Y, diğerleri; her dosyada 1 etkisiz + 2 gerçek "neden" sütunu ve "Açıklama" sayfası. 01b-10b aylık dosyalar (35 ay, mevsimli; SaaS 18 ay, bilerek "2 tam yıl yok" durumu). Zip yenilendi.
- 2026-12-18 kullanıcı isteği: dosyalar arası bağlarda kayda değer (p<0,05) her bağın altında Hyzer "Ne yapmalı?" kutusu. Sonuç sütunu (memnuniyet, satış, iade...) en kötü olan ve değiştirilecek sütunu da kötü tarafta olan en fazla 3 yeri adıyla yazar; "bu yerlerde X yükseltilmeli/düşürülmeli" der; X ile birlikte değişen diğer sütunları ("X genellikle Y yüksek olan yerlerde daha yüksek") ve tanıdığı sütunlarda somut bir örnek ekler (kıdem, devir, bütçe...). İki taraf da sonuç değilse öneri yok. Kod: lib/baglanti.ts oneriKur, DosyaBaglantilari.tsx OneriSatiri.

## Hyzer tahmini: dış etkenler, öğrenen model, yöntem yarışı (2026-12-18)
- Kullanıcı isteği (sesli görüşme): "forecast'i daha ileri taşı"; iki yol önerildi, "ikisini de yap" dedi.
- Dış etkenler (`lib/gelecek.ts`): Türkiye takviminden resmî tatil ve bayram günü sayısı ile iş günü sayısı (`lib/takvim.ts`, Ramazan/Kurban tarihleri 2014-2030 elle girildi; aralık dışında takvim etkeni kullanılmaz). Excel sütunları: seçili "ne veriyorsunuz" sütunu ve adı kampanya, indirim, reklam, bütçe, hava, sıcaklık, yağış, fiyat, etkinlik gibi olanlar; "Var/Yok", "Evet/Hayır" sütunları 1/0 okunur. Her etken tek tek eklenir, kayan geriye dönük denemede hatayı en az %5 azaltırsa tutulur (en fazla 3).
- Gelecek için etken değeri: Excel'de tarihi ileride, hedef hücresi boş "plan satırı" varsa o; yoksa kampanya/hava gibi yıla bağlı etkenlerde geçen yılın aynı dönemi, diğerlerinde son değer. Plan satırı olan sütunda geriye dönük denemede gerçekleşen değer "o günkü plan" sayılır; plan yoksa deneme aynı varsayımla dürüst yapılır.
- Öğrenen model (`lib/agac.ts`): LightGBM tarzı gradyan artırmalı karar ağaçları, tarayıcıda (120 ağaç, derinlik 2, oran 0,1, L2 ceza). Hedef geçen yılın aynı dönemine (mevsim yoksa önceki döneme) göre log değişim; özellikler son iki değişim, yıl içindeki yer, zaman, etkenler. Aralık kendi geriye dönük hatalarından. En az 16 dönem ister.
- Geriye dönük deneme artık zamana göre kayan pencere: son R (en çok 6) dönemin her biri başlangıç, ufuk kadar ileri (ayda 21 deneme). Basit tahmin, eğilim/mevsim, dış etkenli model ve öğrenen model aynı denemede yarışır; karmaşık yöntem ancak %5 daha az yanılıyorsa seçilir, model basit tahminden %10 kötüyse basit tahmin.
- Kart: "Neler etkiliyor?" (etki yüzdesi, kesinlik notu, gelecekte ne varsayıldı, plan satırı ipucu, denenip elenen etkenler) ve "Hangi yöntem daha az yanıldı?" çubukları. Sunumda tahmin slaytına ilk iki etken cümlesi eklendi.
- Örnek veride (01b-11) etkenler çoğunlukla elenir (sentetik veri dış etki içermiyor); yeni örnek `12-kampanya-bayram-aylik.xlsx` kampanya ve bayram etkisi ile plan satırları içerir: kampanya %14,8 (gerçek %14), dış etkenli model %2,2 hata, basit %13,8.

## Hyzer: hafıza (analog tahmin) ve "Şu an piyasada" (2026-12-18)
- Kullanıcı vizyonu: Hyzer'in yorum gücü %30 hafıza (geçmiş, analog), %60 şu anki piyasayı görüp anlama, %10 temiz yorumlama. Kart sırası buna göre: tahmin, gidişat/güven, "Şu an piyasada", "Geçmişte buna benzeyen dönemler", "Neler etkiliyor?", yöntem yarışı.
- Analog tahmin (`lib/gelecek.ts` analogBul, analogT): son 3-6 dönemin şekline (mevsimliyse yıllık büyümenin) en çok benzeyen 3 geçmiş pencere; sonrasında olanın ağırlıklı ortalaması ileriye uygulanır. 5. yöntem olarak ("Benzer dönemler") aynı kayan geriye dönük denemede yarışır. Kartta en benzer dönem ve sonrası yazılır.
- Piyasa servisi `app/api/piyasa/route.ts` + `lib/piyasaKaynak.ts` (sunucu, "use cache" + cacheLife; hata fırlatan kaynak önbelleğe girmez): Frankfurter (dolar ve euro kuru, anahtarsız, api.frankfurter.dev/v1), TCMB EVDS (TÜFE TP.FG.J0, fonlama faizi TP.APIFON4, tüketici güveni TP.TG2.Y01; Vercel ortam değişkeni `EVDS_API_KEY`, adres evds3.tcmb.gov.tr/igmevdsms-dis, anahtar "key" başlığında), Dünya Bankası (yıllık enflasyon, büyüme, işsizlik), GDELT (son 7 gün Türkçe haber, sektöre göre). İstemci yalnızca `bas=YYYY-MM` ve beyaz listeden `konu` gönderir; Excel verisi gitmez (KVKK metnine eklendi).
- Tarayıcıda okuma (`lib/piyasa.ts`, `components/PiyasaGundemi.tsx`): göstergeler (son değer, 3 ay, 1 yıl), reel büyüme (kullanıcının yıllık büyümesi ile TÜFE), bağ (kullanıcının değişimi ile piyasanın değişimi, 0-3 ay gecikme, en az 15 nokta, p < 0,05 / gecikme sayısı), piyasa hafızası (kurun son 6 ayına benzeyen dönemler ve sonrasında kullanıcının verisi), kural tabanlı Hyzer önerisi, gündem başlıkları (tahmine girmez). Yalnızca aylık ve çeyreklik veride görünür.
- Bu oturumun ağı dış kaynaklara erişemediği için canlı yanıt denenemedi; arayüz örnek yanıtla denendi. Kaynak yanıt vermezse kart "Piyasa verisine şu an ulaşılamadı" der. Canlıda ilk kontrol: www.sp4.live/api/piyasa?bas=2024-01&konu=perakende
- Sıradaki fikir: şehir sütunu varsa Open-Meteo ile hava; bağ bulunan piyasa serisini gecikmeli etken olarak tahmine denemek.

- 2026-12-20 canlı kontrol (www.sp4.live/api/piyasa): kurlar, EVDS (faiz, tüketici güveni) ve Dünya Bankası geldi; TÜFE Ocak 2026'da duruyordu (TÜİK 2025=100 bazına geçti, eski kod TP.FG.J0 arşivlendi), haber gelmedi. Düzeltme: TÜFE artık TP.TUKFIY2025.GENEL ile eski seri ortak ayda oranlanıp birleştiriliyor (kod "TUFE"); haberler önce Google Haberler RSS, yedek GDELT.

## Sade dil ve açık eylem (2026-12-20)
Kullanıcı "Dosyalar arası bağlar"ı örnek anlattı; kurallar bütün yorum metinlerine uygulanır.
- İlk cümle doğrudan iş söyler ("Yıldırım, Kepez ve Buca'da müşteri memnuniyeti düşük. Bu yerlerde ortalama kıdem yükseltilmeli. Kıdemli çalışanlar bu yerlere kaydırılabilir."). "Ne yapmalı?" gibi soru başlığı yok, "Örneğin" ile başlatma yok.
- Neden ve ayrıntı ilk görünümde yok: her bar/bulgunun en sağında küçük soru işareti (QuestionIcon + Baloncuk), üstüne gelince uzun açıklama: neden, ne olur, nereden başlanır, örnek, en sonda soluk güven notu.
- Sayım cümlesi yerine kısa oran: "“Şube” sütununa göre %92 örtüşüyor (ikisinde de 24 kayıt)." Tekrar eden satır gösterilmez.
- Özel ada bulunma eki kesmeyle ve uyumla (Buca'da, Kepez'de, Konak'ta, Şube 3'te): DosyaBaglantilari.tsx bulunma().
- Noktalı virgül yerine nokta; kısa cümle. Kararlarda önce eylem: "Ekleyin.", "Eklemeyin.", "Yeni kişi almayın.", "3 kişi daha alın."; sunumda "Ne yapmalı?" başlığı "Yapılacaklar" oldu.
- Tam liste proje dosyalarında: sp4/sade-dil/sade-dil-kurallari.md.
- Analiz 2xl düzeni 2026-12-20 akşamı yeniden değişti, bkz. "Analiz ekranı geniş ekran düzeni" bölümü.

## Analiz ekranı geniş ekran düzeni (2026-12-20, kullanıcının Figma iskeleti)
- Kural: kutuların yerini ve boyutunu kullanıcı Figma'da belirler; kutunun İÇİNİ biz o boyuta göre düzenleriz. Hiçbir kutuda boş alan kalmaz, her şey ortak ızgaraya oturur. Figma dosyasında auto layout kullanılmaz (kullanıcı serbest taşır); ızgara sadece kodda.
- Izgara (2xl, 1920): üç eşit sütun, her yerde aynı boşluk (gap-5).
  1. Öne çıkanlar: tam genişlik, dört madde yan yana. Maddeler kısa hâlde durur (metin iki satır, "Nasıl hesaplandı?" gizli); "Grafikte göster"e basınca açılır, tekrar basınca eski hâline döner.
  2. Solda Dosyalar arası bağlar (1/3), sağda grafik + Karşılaştırma (2/3). Sol kutu sağ sütunun boyunu doldurur, fazlası kutunun içinde kayar. Karşılaştırma tek satır bar: başlık solda, dört seçim yan yana.
  3. Solda Bir birim daha ne getirir? (1/3), sağda dört pano kartı 2x2 (her biri 1/3, ızgara çizgisine oturur). Kart sayısı tekse sonuncusu iki sütuna yayılır.
- Daha dar ekranlarda her şey alt alta.
