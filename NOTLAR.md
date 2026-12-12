# SP4 · Saçılım grafiği analizi

Herkese açık, girişsiz bir web sitesi. Kullanıcı veriyi dosya (xlsx/csv/txt) olarak yükler ya da tabloya elle girer; tüm hesaplar tarayıcıda yapılır, veri sunucuya gitmez.

## Proje bilgileri
- Windows klasörü: `C:\Users\user\Desktop\SP4`
- Altyapı: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4
- Barındırma: Vercel ücretsiz plan önerildi (sunucu/veritabanı gerekmiyor). Alternatif: GitHub Pages.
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
- Şimdilik yalnızca açık tema.
