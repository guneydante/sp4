"use client";

import { useEffect, useMemo, useState } from "react";
import { DONEM_ADI, type GelecekSonuc } from "@/lib/gelecek";
import { konuBul, piyasaOku, type PiyasaOkuma } from "@/lib/piyasa";
import type { PiyasaYaniti } from "@/lib/piyasaKaynak";

/**
 * "Şu an piyasada": Hyzer açık kaynaklardan (TCMB, Avrupa Merkez Bankası, Dünya Bankası, GDELT)
 * piyasayı okur, kullanıcının verisiyle bağını kurar ve öneri yazar. Kullanıcının verisi sunucuya gitmez;
 * sunucuya yalnızca başlangıç ayı ve sektör anahtarı gider.
 */

type Tamam = Extract<GelecekSonuc, { durum: "tamam" }>;

const yaz = (v: number, b = 0) => v.toLocaleString("tr-TR", { maximumFractionDigits: b, minimumFractionDigits: 0 });
const yuzde = (v: number, b = 0) => `%${yaz(Math.abs(v * 100), b)}`;
const yon = (v: number, art = "arttı", az = "azaldı") => (v >= 0 ? art : az);

function durumCumlesi(d: PiyasaOkuma["durum"][number]): string {
  if (d.kod === "TUFE" && d.yillik !== null)
    return `Yıllık enflasyon (TÜFE) %${yaz(d.yillik * 100, 1)} (${d.sonEtiket})${d.ucDonem !== null ? `; fiyatlar son 3 ayda ${yuzde(d.ucDonem, 1)} arttı` : ""}.`;
  const deger = d.tur === "oran" ? `%${yaz(d.son, 1)}` : d.tur === "fiyat" ? `${yaz(d.son, 2)} ₺` : yaz(d.son, 1);
  const parca: string[] = [];
  const ifade = (v: number) => (d.tur === "oran" ? `${yaz(Math.abs(v), 1)} puan` : yuzde(v, 1));
  const degisim = (ne: string, v: number) =>
    Math.abs(v) < (d.tur === "oran" ? 0.05 : 0.0005) ? `${ne} değişmedi` : `${ne} ${ifade(v)} ${yon(v)}`;
  if (d.ucDonem !== null) parca.push(degisim("son 3 ayda", d.ucDonem));
  if (d.yillik !== null) parca.push(degisim("son bir yılda", d.yillik));
  return `${d.ad} ${deger} (${d.sonEtiket})${parca.length ? `: ${parca.join(", ")}` : ""}.`;
}

const bas = (t: string) => t.charAt(0).toLocaleUpperCase("tr") + t.slice(1);

export function piyasaMetinleri(o: PiyasaOkuma, g: Tamam, adK: string) {
  const adi = DONEM_ADI[g.donem];
  const durum = o.durum.map(durumCumlesi);
  if (!o.durum.some((d) => d.ad.startsWith("Tüketici fiyat")) && o.yillik.length)
    durum.push(
      `Dünya Bankasına göre Türkiye'de ${o.yillik.map((y) => `${y.ad.replace(" (%)", "").toLocaleLowerCase("tr")} %${yaz(y.deger, 1)} (${y.yil})`).join(", ")}.`,
    );
  const reel = o.reel
    ? o.reel.buyume >= o.reel.enflasyon
      ? bas(`${adK} bir yılda ${yuzde(o.reel.buyume)} büyüdü; enflasyon ${yuzde(o.reel.enflasyon)} (${o.reel.kaynak}). Fiyat artışından arındırınca da büyüme var.`)
      : bas(`${adK} bir yılda ${yuzde(o.reel.buyume)} ${o.reel.buyume >= 0 ? "büyüdü" : "küçüldü"}, ama enflasyon ${yuzde(o.reel.enflasyon)} (${o.reel.kaynak}). Fiyat artışından arındırınca ${adK} gerçekte küçülüyor.`)
    : null;
  const baglar = o.baglar.map((b) => {
    const gec = b.gecikme ? `${b.gecikme} ${adi} gecikmeyle` : "aynı dönemde";
    const neden = b.tur === "oran" ? "1 puan arttığında" : "%10 arttığında";
    return `${bas(adK)}, ${b.ad.toLocaleLowerCase("tr")} ile birlikte hareket ediyor: ${b.ad.toLocaleLowerCase("tr")} ${neden} ${adK} ${gec} ortalama ${yuzde(b.etki, 1)} ${b.etki >= 0 ? "artıyor" : "azalıyor"} (geçmiş ${b.adet} ${adi}). Bu, birlikte değiştiklerini gösterir; tek başına sebep olduğunu kanıtlamaz.`;
  });
  let hafiza: string | null = null;
  if (o.analog) {
    const e = o.analog.eslesmeler[0];
    hafiza = `${o.analog.ad} son 6 ayda en çok ${e.bas} ile ${e.son} arasına benzer bir seyir izledi. O dönemden sonraki 3 ayda ${o.analog.ad.toLocaleLowerCase("tr")} ${yuzde(e.piyasaSonra, 1)} ${yon(e.piyasaSonra)}`;
    if (e.bizimSonra !== null)
      hafiza += o.analog.yillikla && e.bizimOnce !== null
        ? `; ${adK} için yıllık büyüme ${yuzde(e.bizimOnce)} iken ${yuzde(e.bizimSonra)} oldu.`
        : `; ${adK} ${yuzde(e.bizimSonra, 1)} ${yon(e.bizimSonra, "arttı", "azaldı")}.`;
    else hafiza += `. Verin o döneme uzanmadığı için ${adK} tarafında ne olduğu bilinmiyor.`;
  }
  // Öneri: en güçlü bağ ve piyasanın son hareketi.
  const oneri: string[] = [];
  const b = o.baglar[0];
  if (b && Math.abs(b.olasiEtki) >= 0.01) {
    const gec = b.gecikme ? `önümüzdeki ${b.gecikme} ${adi}` : "bu dönemde";
    oneri.push(
      b.olasiEtki < 0
        ? `${b.ad} son dönemde ${b.tur === "oran" ? `${yaz(Math.abs(b.sonDegisim), 1)} puan` : yuzde(b.sonDegisim, 1)} ${yon(b.sonDegisim)}. Geçmişteki bağa göre bu, ${gec} ${adK} için yaklaşık ${yuzde(b.olasiEtki, 1)} aşağı baskı demek. Stok, personel ve harcama planını tahmin aralığının alt ucuna göre yapın.`
        : `${b.ad} son dönemde ${b.tur === "oran" ? `${yaz(Math.abs(b.sonDegisim), 1)} puan` : yuzde(b.sonDegisim, 1)} ${yon(b.sonDegisim)}. Geçmişteki bağa göre bu, ${gec} ${adK} için yaklaşık ${yuzde(b.olasiEtki, 1)} yukarı itiş demek. Tahmin aralığının üst ucuna hazırlıklı olun; stok ve personel eksik kalmasın.`,
    );
  }
  if (o.reel && o.reel.buyume < o.reel.enflasyon)
    oneri.push(
      `Büyüme enflasyonun gerisinde kaldığı için fiyat ve adet ayrı izlenmeli: ${adK} artıyor görünse de gerçek hacim düşüyor olabilir.`,
    );
  if (!oneri.length)
    oneri.push(
      o.baglar.length
        ? `Piyasa son dönemde ${adK} üzerinde belirgin bir baskı yaratmıyor. Planı tahmine göre yapın.`
        : `Piyasa serileriyle belirgin bir bağ bulunmadı: ${adK} daha çok kendi mevsimine ve gidişatına bağlı. Planı tahmine göre yapın, gündemi bağlam olarak izleyin.`,
    );
  return { durum, reel, baglar, hafiza, oneri };
}

export function usePiyasa(g: Tamam | null) {
  const [yanit, setYanit] = useState<PiyasaYaniti | null>(null);
  const [hata, setHata] = useState(false);
  const bas = g ? (() => {
    const no = g.donem === "ay" ? g.seri[0].no - 12 : g.donem === "ceyrek" ? g.seri[0].no * 3 - 12 : null;
    if (no === null) return `${new Date().getFullYear() - 6}-01`;
    return `${Math.floor(no / 12)}-${String((no % 12) + 1).padStart(2, "0")}`;
  })() : null;
  const konu = g ? konuBul(g.kolonAdi) : "genel";
  useEffect(() => {
    if (!bas) return;
    let iptal = false;
    fetch(`/api/piyasa?bas=${bas}&konu=${konu}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: PiyasaYaniti) => {
        if (iptal) return;
        // Hiçbir kaynak yanıt vermediyse boş bölümler yerine tek bir not gösterilir.
        if (!j.seriler.length && !j.haberler.length && !j.yillik.length) setHata(true);
        else {
          setYanit(j);
          setHata(false);
        }
      })
      .catch(() => !iptal && setHata(true));
    return () => {
      iptal = true;
    };
  }, [bas, konu]);
  const okuma = useMemo(
    () => (yanit && g ? piyasaOku(yanit, g.seri, g.donem, g.mevsimli) : null),
    [yanit, g],
  );
  return { okuma, hata, yukleniyor: !!bas && !yanit && !hata };
}

export default function PiyasaGundemi({ g, adK }: { g: Tamam; adK: string }) {
  const { okuma, hata, yukleniyor } = usePiyasa(g);
  const m = useMemo(() => (okuma ? piyasaMetinleri(okuma, g, adK) : null), [okuma, g, adK]);
  return (
    <div className="mt-5 rounded-[10px] bg-dolgu-2 px-4 py-4 sm:px-5" data-rapor-blok>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[17px] font-semibold tracking-tight">Şu an piyasada</h3>
        <span className="text-[12px] text-metin-3">Açık kaynaklar: TCMB, Avrupa Merkez Bankası, Dünya Bankası, haber kaynakları</span>
      </div>
      {yukleniyor && <p className="mt-2 text-[15px] text-metin-2">Hyzer piyasayı okuyor…</p>}
      {hata && (
        <p className="mt-2 text-[15px] text-metin-2">
          Piyasa verisine şu an ulaşılamadı. Tahmin yalnızca senin verinle yapıldı; biraz sonra yeniden denenebilir.
        </p>
      )}
      {m && okuma && (
        <div className="mt-3 grid gap-4 text-[15px] leading-snug lg:grid-cols-2">
          <div className="grid content-start gap-3">
            <div>
              <h4 className="font-semibold">Hyzer önerisi</h4>
              {m.oneri.map((c) => (
                <p key={c} className="mt-1 text-metin">
                  {c}
                </p>
              ))}
            </div>
            {m.durum.length > 0 && (
              <div>
                <h4 className="font-semibold">Göstergeler</h4>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-metin-2">
                  {m.durum.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                  {m.reel && <li>{m.reel}</li>}
                </ul>
              </div>
            )}
            <div>
              <h4 className="font-semibold">Senin verinle bağı</h4>
              {m.baglar.length ? (
                <ul className="mt-1 list-disc space-y-1 pl-5 text-metin-2">
                  {m.baglar.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-metin-2">
                  {g.donem === "ay" || g.donem === "ceyrek"
                    ? `Kur, enflasyon ve faizdeki değişimlerle ${adK} arasında geçmişte tutarlı bir bağ görülmedi.`
                    : "Bağ aramak için aylık ya da çeyreklik veri gerekiyor."}
                </p>
              )}
            </div>
            {m.hafiza && (
              <div>
                <h4 className="font-semibold">Piyasanın hafızası</h4>
                <p className="mt-1 text-metin-2">{m.hafiza}</p>
              </div>
            )}
          </div>
          <div>
            <h4 className="font-semibold">Gündemde</h4>
            {okuma.haberler.length ? (
              <ul className="mt-1 space-y-2">
                {okuma.haberler.slice(0, 6).map((h) => (
                  <li key={h.url} className="text-[14px]">
                    <a href={h.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      {h.baslik}
                    </a>
                    <div className="text-[12px] text-metin-3">
                      {h.kaynak}, {h.tarih.split("-").reverse().join(".")}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-metin-2">Şu an haber başlıkları alınamadı.</p>
            )}
            <p className="mt-2 text-[12px] text-metin-3">
              Başlıklar bağlam içindir, tahmin rakamını değiştirmez. Rakamı değiştiren her şey önce geçmiş aylarda
              denenir.
            </p>
          </div>
        </div>
      )}
      {okuma?.notlar.includes("evds-anahtar-yok") && (
        <p className="mt-3 text-[12px] text-metin-3">Enflasyon, faiz ve tüketici güveni için TCMB verisi henüz bağlı değil.</p>
      )}
    </div>
  );
}
