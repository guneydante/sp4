"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { XIcon } from "@phosphor-icons/react";

/*
 * KVKK aydınlatma metni. Üst çubuktaki "KVKK" bağlantısıyla açılır.
 * Veri sorumlusu bilgileri aşağıya yazılınca metinde görünür; boşken
 * "yakında eklenecek" yazar.
 */
const VERI_SORUMLUSU = "Ahmet Güney";
const ADRES = ""; // ör. "Kadıköy, İstanbul"
const EPOSTA = "guneyreviews@gmail.com";

function Baslik({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mt-5 text-[15px] font-semibold text-metin">{children}</h3>
  );
}

export default function KvkkMetni() {
  const [acik, setAcik] = useState(false);
  const dugme = useRef<HTMLButtonElement>(null);
  const kapat = useRef<HTMLButtonElement>(null);
  const azHareket = useReducedMotion();

  useEffect(() => {
    if (!acik) return;
    const geriOdak = dugme.current;
    const onceki = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    kapat.current?.focus();
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAcik(false);
    };
    document.addEventListener("keydown", tus);
    return () => {
      document.body.style.overflow = onceki;
      document.removeEventListener("keydown", tus);
      geriOdak?.focus();
    };
  }, [acik]);

  const iletisim = EPOSTA ? (
    <a className="text-vurgu underline" href={`mailto:${EPOSTA}`}>
      {EPOSTA}
    </a>
  ) : (
    "iletişim adresimiz (yakında eklenecek)"
  );

  return (
    <>
      <button
        ref={dugme}
        type="button"
        onClick={() => setAcik(true)}
        className="whitespace-nowrap rounded-full px-2.5 py-1 text-[14px] text-metin-2 hover:bg-dolgu-2 hover:text-metin sm:px-3"
      >
        KVKK
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {acik && (
              <motion.div
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 backdrop-blur-sm sm:items-center sm:p-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setAcik(false)}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="kvkk-baslik"
                  onClick={(e) => e.stopPropagation()}
                  initial={azHareket ? { opacity: 0 } : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={azHareket ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-[12px] bg-yuzey p-6 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.35)] sm:rounded-[12px] sm:p-8"
                >
                  <button
                    ref={kapat}
                    type="button"
                    onClick={() => setAcik(false)}
                    aria-label="Kapat"
                    className="absolute right-4 top-4 rounded-full bg-dolgu-2 p-2 text-metin-2 hover:text-metin"
                  >
                    <XIcon size={16} weight="bold" />
                  </button>
                  <h2
                    id="kvkk-baslik"
                    className="pr-10 text-[22px] font-semibold tracking-tight"
                  >
                    Kişisel verilerin korunması hakkında bilgilendirme
                  </h2>
                  <p className="mt-1 text-[13px] text-metin-3">
                    6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) 10.
                    madde kapsamında aydınlatma metni
                  </p>

                  <div className="mt-2 text-[15px] leading-relaxed text-metin-2">
                    <Baslik>Kısaca</Baslik>
                    <p>
                      Yüklediğiniz dosyalar ve elle girdiğiniz rakamlar sadece
                      kendi tarayıcınızda işlenir. Hiçbir sunucuya gönderilmez,
                      bizde saklanmaz. Sayfayı kapattığınızda silinir. Üyelik,
                      çerez, reklam ya da ziyaretçi takip aracı kullanmıyoruz.
                    </p>

                    <Baslik>Veri sorumlusu</Baslik>
                    <p>
                      {VERI_SORUMLUSU
                        ? `${VERI_SORUMLUSU}${ADRES ? `, ${ADRES}` : ""}.`
                        : "Veri sorumlusu bilgileri yakında eklenecek."}
                    </p>

                    <Baslik>Yüklediğiniz veriler</Baslik>
                    <p>
                      Excel veya CSV dosyanız ve girdiğiniz değerler
                      bilgisayarınızın dışına çıkmaz; tüm hesaplar tarayıcınızda
                      yapılır. Bu nedenle dosyanızın içeriği tarafımızca
                      görülmez, kaydedilmez ve kimseyle paylaşılmaz. Dosyanızda
                      başkalarına ait kişisel veriler varsa, bunları kullanma
                      sorumluluğu sizdedir.
                    </p>
                    <p>
                      Dosyanızda tarih sütunu varsa gelecek tahmini kartı, piyasa
                      verisi (kur, enflasyon, faiz, haber başlıkları) için
                      sunucumuza yalnızca verinizin başladığı ayı ve sektör adını
                      (ör. perakende) gönderir. Sunucumuz bu bilgiyle TCMB,
                      Avrupa Merkez Bankası, Dünya Bankası ve Google Haberler gibi açık
                      kaynaklardan veri çeker. Dosyanızın içeriği bu sırada da
                      gönderilmez.
                    </p>

                    <Baslik>Siteye girişte tutulan teknik kayıtlar</Baslik>
                    <p>
                      Site Vercel Inc. altyapısında yayınlanır. Her ziyarette IP
                      adresi, tarayıcı türü ve ziyaret zamanı gibi teknik
                      kayıtlar, sitenin güvenli ve kesintisiz çalışması için
                      barındırma hizmeti tarafından kısa süreliğine tutulabilir.
                      Bu kayıtlar meşru menfaat hukuki sebebine (KVKK m. 5/2-f)
                      dayanır. Hizmet sağlayıcının sunucuları yurt dışında
                      olabileceğinden, bu teknik kayıtlar yurt dışına
                      aktarılabilir (KVKK m. 9).
                    </p>

                    <Baslik>Cihazınızda tutulan bilgi</Baslik>
                    <p>
                      “İşinde ne kadar iyisin?”
                      testindeki son sonucunuz ve cevaplarınız, rapor kapağı için girdiğiniz marka adı ve logosu, indirdiğiniz raporların kısa özeti (toplam, ortalama ve tahmin rakamları; bir sonraki raporda “geçen rapordan bu yana” karşılaştırması için), bir dahaki ziyaretinizde
                      hatırlanması için sadece kendi tarayıcınızda (yerel
                      depolama) saklanır. Bu bilgiler bize gönderilmez. Tarayıcı
                      ayarlarınızdan istediğiniz zaman silebilirsiniz.
                    </p>

                    <Baslik>Haklarınız</Baslik>
                    <p>
                      KVKK 11. madde uyarınca kişisel verinizin işlenip
                      işlenmediğini öğrenme, bilgi isteme, düzeltilmesini veya
                      silinmesini isteme, itiraz etme ve zararın giderilmesini
                      talep etme haklarına sahipsiniz. Taleplerinizi {iletisim}{" "}
                      üzerinden iletebilirsiniz.
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
