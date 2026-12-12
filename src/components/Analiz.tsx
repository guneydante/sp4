"use client";

import { useMemo, useRef, useState } from "react";
import {
  aykiriDegerler,
  iliskiGucu,
  kategorikFrekans,
  MODEL_ADLARI,
  pearson,
  pYaz,
  regresyon,
  sayiBicim,
  sayisalFrekans,
  spearman,
  tanimlayici,
  verimlilik,
  type ModelTuru,
} from "@/lib/istatistik";
import { sayiOku, sayisalMi, type Tablo } from "@/lib/veri";
import SacilimGrafigi, { type Nokta } from "./SacilimGrafigi";
import Histogram from "./Histogram";

const SERI = ["#257de0", "#f47230", "#00b894"];
const DIGER = "#9c9c9c";
const MODELLER: ModelTuru[] = ["dogrusal", "polinom2", "polinom3", "logaritmik", "ustel"];

type Sekme = "ozet" | "iliski" | "frekans" | "aykiri" | "verimlilik";
const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: "ozet", ad: "Özet" },
  { id: "iliski", ad: "Korelasyon ve regresyon" },
  { id: "frekans", ad: "Frekans" },
  { id: "aykiri", ad: "Aykırı değerler" },
  { id: "verimlilik", ad: "Verimlilik" },
];

function Kart({ baslik, deger, alt }: { baslik: string; deger: string; alt?: string }) {
  return (
    <div className="rounded-xl bg-yuzey p-4 ring-1 ring-black/5">
      <div className="text-xs text-metin-2">{baslik}</div>
      <div className="sayi mt-1 text-2xl font-semibold tracking-tight">{deger}</div>
      {alt && <div className="mt-0.5 text-xs text-metin-2">{alt}</div>}
    </div>
  );
}

function Secim({
  etiket,
  deger,
  secenekler,
  onChange,
  bosEtiket,
}: {
  etiket: string;
  deger: number;
  secenekler: { deger: number; ad: string }[];
  onChange: (v: number) => void;
  bosEtiket?: string;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-metin-2">
      {etiket}
      <select
        value={deger}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-lg bg-yuzey px-3 py-2 text-sm text-metin ring-1 ring-black/10 outline-none focus:ring-2 focus:ring-vurgu"
      >
        {bosEtiket && <option value={-1}>{bosEtiket}</option>}
        {secenekler.map((s) => (
          <option key={s.deger} value={s.deger}>
            {s.ad}
          </option>
        ))}
      </select>
    </label>
  );
}

function indir(ad: string, icerik: Blob) {
  const url = URL.createObjectURL(icerik);
  const a = document.createElement("a");
  a.href = url;
  a.download = ad;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvHucre(v: string | number): string {
  const s = typeof v === "number" ? (isFinite(v) ? String(v).replace(".", ",") : "") : v;
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function Analiz({ tablo, kaynak, onYeni }: { tablo: Tablo; kaynak: string; onYeni: () => void }) {
  const sayisalKolonlar = useMemo(
    () => tablo.kolonlar.map((_, i) => i).filter((i) => sayisalMi(tablo, i)),
    [tablo],
  );
  const metinKolonlar = useMemo(
    () => tablo.kolonlar.map((_, i) => i).filter((i) => !sayisalKolonlar.includes(i)),
    [tablo, sayisalKolonlar],
  );

  const [xK, setXK] = useState(sayisalKolonlar[0] ?? 0);
  const [yK, setYK] = useState(sayisalKolonlar[1] ?? sayisalKolonlar[0] ?? 0);
  const [grupK, setGrupK] = useState(() => {
    // Az sayıda farklı değeri olan ilk metin kolonunu grup olarak öner
    const aday = metinKolonlar.find((k) => {
      const farkli = new Set(tablo.satirlar.map((s) => s[k])).size;
      // Her satırda farklı olan kolon (ör. isim) grup değil, etikettir
      return farkli >= 2 && farkli <= Math.min(10, tablo.satirlar.length / 2);
    });
    return aday ?? -1;
  });
  const [etiketK, setEtiketK] = useState(() => metinKolonlar.find((k) => k !== grupK) ?? metinKolonlar[0] ?? -1);
  const [model, setModel] = useState<ModelTuru>("dogrusal");
  const [sekme, setSekme] = useState<Sekme>("ozet");
  const [frekansK, setFrekansK] = useState(sayisalKolonlar[1] ?? sayisalKolonlar[0] ?? 0);
  const svgRef = useRef<SVGSVGElement>(null);

  const kolonSecenek = (liste: number[]) => liste.map((i) => ({ deger: i, ad: tablo.kolonlar[i] }));

  // Hem X hem Y'si sayı olan satırlar
  const veri = useMemo(() => {
    const satirlar: { x: number; y: number; etiket: string; grup: string; sira: number }[] = [];
    tablo.satirlar.forEach((s, i) => {
      const x = sayiOku(s[xK]);
      const y = sayiOku(s[yK]);
      if (x === null || y === null) return;
      satirlar.push({
        x,
        y,
        etiket: etiketK >= 0 && s[etiketK] ? s[etiketK] : `Satır ${i + 1}`,
        grup: grupK >= 0 ? s[grupK] || "(boş)" : "",
        sira: i,
      });
    });
    return satirlar;
  }, [tablo, xK, yK, grupK, etiketK]);

  const xs = useMemo(() => veri.map((v) => v.x), [veri]);
  const ys = useMemo(() => veri.map((v) => v.y), [veri]);
  const xAdi = tablo.kolonlar[xK];
  const yAdi = tablo.kolonlar[yK];
  const yeterli = veri.length >= 3;

  const sonuc = useMemo(() => {
    if (!yeterli) return null;
    const p = pearson(xs, ys);
    const s = spearman(xs, ys);
    const regler = Object.fromEntries(MODELLER.map((m) => [m, regresyon(xs, ys, m)])) as Record<ModelTuru, ReturnType<typeof regresyon>>;
    const ay = aykiriDegerler(xs, ys, regler.dogrusal);
    const ver = verimlilik(xs, ys);
    return { p, s, regler, ay, ver, tx: tanimlayici(xs), ty: tanimlayici(ys) };
  }, [xs, ys, yeterli]);

  // Grup renkleri: en kalabalık 3 grup renk alır, kalanlar "Diğer"
  const grupRenk = useMemo(() => {
    const harita = new Map<string, string>();
    if (grupK < 0) return harita;
    const sayac = kategorikFrekans(veri.map((v) => v.grup));
    sayac.forEach((g, i) => harita.set(g.etiket, i < 3 ? SERI[i] : DIGER));
    return harita;
  }, [veri, grupK]);
  const efsane = useMemo(() => {
    if (grupK < 0) return [];
    const sayac = kategorikFrekans(veri.map((v) => v.grup));
    const ilk = sayac.slice(0, 3).map((g, i) => ({ ad: g.etiket, renk: SERI[i] }));
    return sayac.length > 3 ? [...ilk, { ad: `Diğer (${sayac.length - 3} grup)`, renk: DIGER }] : ilk;
  }, [veri, grupK]);

  if (sayisalKolonlar.length < 2) {
    return (
      <div className="rounded-2xl bg-yuzey p-6 ring-1 ring-black/5">
        <p className="font-medium">Bu veride en az iki sayısal kolon bulunamadı.</p>
        <p className="mt-1 text-sm text-metin-2">
          Saçılım grafiği için iki sayısal kolon gerekir. Kolonlar: {tablo.kolonlar.join(", ")}
        </p>
        <button onClick={onYeni} className="mt-4 rounded-lg px-3 py-2 text-sm ring-1 ring-black/10 hover:bg-black/5">
          Başka veri yükle
        </button>
      </div>
    );
  }

  const reg = sonuc?.regler[model];
  const enIyiModel = sonuc
    ? MODELLER.filter((m) => !sonuc.regler[m].hata).sort(
        (a, b) => sonuc.regler[b].duzeltilmisR2 - sonuc.regler[a].duzeltilmisR2,
      )[0]
    : undefined;
  const verimlilikGorunumu = sekme === "verimlilik";
  const aykiriKume = sonuc ? new Set([...sonuc.ay.iqr, ...sonuc.ay.etkili]) : new Set<number>();
  const verHarita = new Map(sonuc?.ver.satirlar.map((s) => [s.indeks, s]) ?? []);

  const noktalar: Nokta[] = veri.map((v, i) => {
    const vs = verHarita.get(i);
    const ek: string[] = [];
    if (verimlilikGorunumu && vs) ek.push(`Verimlilik: %${vs.goreliVerimlilik.toFixed(1).replace(".", ",")} · ${vs.bolge}`);
    if (sekme === "aykiri" && aykiriKume.has(i)) ek.push("Aykırı / etkili nokta");
    return {
      id: i,
      x: v.x,
      y: v.y,
      etiket: v.etiket,
      grup: grupK >= 0 ? v.grup : undefined,
      renk: grupK >= 0 ? grupRenk.get(v.grup) ?? DIGER : SERI[0],
      isaretli: sekme === "aykiri" && aykiriKume.has(i),
      ekBilgi: ek,
    };
  });

  function pngIndir() {
    const svg = svgRef.current;
    if (!svg) return;
    const w = svg.width.baseVal.value;
    const h = svg.height.baseVal.value;
    const metin = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w * 2;
      c.height = h * 2;
      const ctx = c.getContext("2d")!;
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      c.toBlob((b) => b && indir(`sacilim-${xAdi}-${yAdi}.png`, b));
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(metin);
  }

  function csvIndir() {
    if (!sonuc) return;
    const r = sonuc.regler[model];
    const tahminHarita = new Map(r.kullanilanIndeksler.map((idx, j) => [idx, j]));
    const baslik = ["Etiket", ...(grupK >= 0 ? [tablo.kolonlar[grupK]] : []), xAdi, yAdi, "Tahmin", "Artık", "Cook mesafesi", "Aykırı", "Y/X oranı", "Göreli verimlilik %", "Verimlilik sırası", "Bölge", "Verimlilik sınırında"];
    const satirlar = veri.map((v, i) => {
      const j = tahminHarita.get(i);
      const vs = verHarita.get(i);
      return [
        v.etiket,
        ...(grupK >= 0 ? [v.grup] : []),
        v.x,
        v.y,
        j !== undefined ? r.tahminler[j] : NaN,
        j !== undefined ? r.artiklar[j] : NaN,
        j !== undefined ? r.cook[j] : NaN,
        aykiriKume.has(i) ? "Evet" : "Hayır",
        vs?.oran ?? NaN,
        vs?.goreliVerimlilik ?? NaN,
        vs?.sira ?? NaN,
        vs?.bolge ?? "",
        vs?.sinirda ? "Evet" : "Hayır",
      ];
    });
    const metin = "﻿" + [baslik, ...satirlar].map((s) => s.map(csvHucre).join(";")).join("\r\n");
    indir("sp4-analiz-sonuclari.csv", new Blob([metin], { type: "text/csv;charset=utf-8" }));
  }

  const sekmeSinif = (s: Sekme) =>
    `whitespace-nowrap px-3 py-2 text-sm font-medium border-b-2 transition ${
      sekme === s ? "border-metin text-metin" : "border-transparent text-metin-2 hover:text-metin"
    }`;

  return (
    <div className="flex flex-col gap-5">
      {/* Değişken seçimi */}
      <div className="rounded-2xl bg-yuzey p-4 ring-1 ring-black/5 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-metin-2">
            <b className="text-metin">{kaynak}</b> · {tablo.satirlar.length} satır, {tablo.kolonlar.length} kolon
            {veri.length < tablo.satirlar.length && ` · ${tablo.satirlar.length - veri.length} satır eksik/sayı olmadığı için dışarıda`}
          </span>
          <button onClick={onYeni} className="ml-auto rounded-lg px-3 py-1.5 text-sm ring-1 ring-black/10 hover:bg-black/5">
            Başka veri yükle
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Secim etiket="X ekseni (girdi)" deger={xK} secenekler={kolonSecenek(sayisalKolonlar)} onChange={setXK} />
          <Secim etiket="Y ekseni (çıktı)" deger={yK} secenekler={kolonSecenek(sayisalKolonlar)} onChange={setYK} />
          <Secim etiket="Renk / grup" deger={grupK} secenekler={kolonSecenek(metinKolonlar)} onChange={setGrupK} bosEtiket="Yok" />
          <Secim etiket="Nokta adı" deger={etiketK} secenekler={kolonSecenek(metinKolonlar)} onChange={setEtiketK} bosEtiket="Satır numarası" />
          <label className="col-span-2 flex flex-col gap-1 text-xs text-metin-2 lg:col-span-1">
            Regresyon modeli
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as ModelTuru)}
              className="w-full rounded-lg bg-yuzey px-3 py-2 text-sm text-metin ring-1 ring-black/10 outline-none focus:ring-2 focus:ring-vurgu"
            >
              {MODELLER.map((m) => (
                <option key={m} value={m}>
                  {MODEL_ADLARI[m]}
                  {m === enIyiModel ? " ★ en uygun" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {!yeterli || !sonuc || !reg ? (
        <div className="rounded-2xl bg-yuzey p-6 ring-1 ring-black/5">
          Seçilen kolonlarda en az 3 eksiksiz satır gerekiyor. Şu an {veri.length} satır var.
        </div>
      ) : (
        <>
          {/* Özet kartları */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kart baslik="Nokta sayısı" deger={String(veri.length)} alt={xK === yK ? "X ve Y aynı kolon" : undefined} />
            <Kart
              baslik="Korelasyon (Pearson r)"
              deger={sayiBicim(sonuc.p.r, 2)}
              alt={`${iliskiGucu(sonuc.p.r)} ${sonuc.p.r >= 0 ? "pozitif" : "negatif"} · p ${pYaz(sonuc.p.p)}`}
            />
            <Kart
              baslik={`R² (${MODEL_ADLARI[model].toLowerCase()})`}
              deger={reg.hata ? "—" : sayiBicim(reg.r2, 3)}
              alt={reg.hata ?? `Y'deki değişimin %${(reg.r2 * 100).toFixed(0)}'i açıklanıyor`}
            />
            <Kart
              baslik="Aykırı / etkili nokta"
              deger={String(aykiriKume.size)}
              alt={aykiriKume.size ? "Ayrıntı: Aykırı değerler sekmesi" : "Belirgin aykırı değer yok"}
            />
          </div>

          {/* Grafik */}
          <div className="rounded-2xl bg-yuzey p-4 ring-1 ring-black/5 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <h2 className="text-base font-semibold">
                {yAdi} <span className="font-normal text-metin-2">ile</span> {xAdi}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-metin-2">
                {efsane.map((e) => (
                  <span key={e.ad} className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: e.renk }} />
                    {e.ad}
                  </span>
                ))}
                {!reg.hata && !verimlilikGorunumu && (
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 bg-metin" />
                    {MODEL_ADLARI[model]} model
                  </span>
                )}
                {verimlilikGorunumu && (
                  <>
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block w-4 border-t-2 border-dashed" style={{ borderColor: "#00b894" }} />
                      Verimlilik sınırı
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block w-4 border-t border-dotted border-metin-2" />
                      Ortalamalar
                    </span>
                  </>
                )}
                {sekme === "aykiri" && (
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-full border-2" style={{ borderColor: "#dc3c3d" }} />
                    Aykırı / etkili
                  </span>
                )}
              </div>
              <div className="ml-auto flex gap-2">
                <button onClick={pngIndir} className="rounded-lg px-3 py-1.5 text-xs ring-1 ring-black/10 hover:bg-black/5">
                  Grafiği indir (PNG)
                </button>
                <button onClick={csvIndir} className="rounded-lg px-3 py-1.5 text-xs ring-1 ring-black/10 hover:bg-black/5">
                  Sonuçları indir (CSV)
                </button>
              </div>
            </div>
            <SacilimGrafigi
              ref={svgRef}
              noktalar={noktalar}
              xAdi={xAdi}
              yAdi={yAdi}
              egri={!reg.hata && !verimlilikGorunumu ? reg.tahmin : undefined}
              sinir={verimlilikGorunumu ? sonuc.ver.sinirIndeksleri.map((i) => ({ x: xs[i], y: ys[i] })) : undefined}
              ortalamaCizgileri={verimlilikGorunumu ? { x: sonuc.ver.xOrt, y: sonuc.ver.yOrt } : undefined}
            />
            {!reg.hata && !verimlilikGorunumu && (
              <p className="sayi mt-2 text-center text-sm text-metin-2">{reg.denklem}</p>
            )}
          </div>

          {/* Sekmeler */}
          <div className="rounded-2xl bg-yuzey ring-1 ring-black/5">
            <div className="flex overflow-x-auto border-b border-black/10 px-3" role="tablist">
              {SEKMELER.map((s) => (
                <button key={s.id} role="tab" aria-selected={sekme === s.id} className={sekmeSinif(s.id)} onClick={() => setSekme(s.id)}>
                  {s.ad}
                </button>
              ))}
            </div>
            <div className="p-4 sm:p-5">
              {sekme === "ozet" && <OzetSekmesi sonuc={sonuc} xAdi={xAdi} yAdi={yAdi} model={model} enIyiModel={enIyiModel} aykiriSayisi={aykiriKume.size} enVerimli={sonuc.ver.satirlar[0] ? veri[sonuc.ver.satirlar[0].indeks].etiket : undefined} />}
              {sekme === "iliski" && <IliskiSekmesi sonuc={sonuc} model={model} setModel={setModel} enIyiModel={enIyiModel} tablo={tablo} sayisalKolonlar={sayisalKolonlar} />}
              {sekme === "frekans" && (
                <FrekansSekmesi tablo={tablo} kolon={frekansK} setKolon={setFrekansK} sayisalKolonlar={sayisalKolonlar} />
              )}
              {sekme === "aykiri" && <AykiriSekmesi sonuc={sonuc} veri={veri} xAdi={xAdi} yAdi={yAdi} />}
              {sekme === "verimlilik" && <VerimlilikSekmesi sonuc={sonuc} veri={veri} xAdi={xAdi} yAdi={yAdi} grupVar={grupK >= 0} />}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

type Sonuc = {
  p: ReturnType<typeof pearson>;
  s: ReturnType<typeof spearman>;
  regler: Record<ModelTuru, ReturnType<typeof regresyon>>;
  ay: ReturnType<typeof aykiriDegerler>;
  ver: ReturnType<typeof verimlilik>;
  tx: ReturnType<typeof tanimlayici>;
  ty: ReturnType<typeof tanimlayici>;
};
type VeriSatiri = { x: number; y: number; etiket: string; grup: string; sira: number };

const thSinif = "px-3 py-2 text-left text-xs font-medium text-metin-2 border-b border-black/10";
const tdSinif = "sayi px-3 py-2 border-b border-black/5";

function Not({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-xs leading-relaxed text-metin-2">{children}</p>;
}

function OzetSekmesi({ sonuc, xAdi, yAdi, model, enIyiModel, aykiriSayisi, enVerimli }: { sonuc: Sonuc; xAdi: string; yAdi: string; model: ModelTuru; enIyiModel?: ModelTuru; aykiriSayisi: number; enVerimli?: string }) {
  const { p, tx, ty } = sonuc;
  const reg = sonuc.regler[model];
  const anlamli = p.p < 0.05;
  const lin = sonuc.regler.dogrusal;
  const egim = lin.katsayilar[1]?.deger;
  const satirlar: [string, keyof typeof tx, number?][] = [
    ["Gözlem sayısı (n)", "n", 0],
    ["Ortalama", "ortalama"],
    ["Medyan", "medyan"],
    ["Standart sapma", "stdSapma"],
    ["Değişkenlik katsayısı (%)", "degiskenlikKatsayisi", 1],
    ["En küçük", "min"],
    ["1. çeyrek (Q1)", "q1"],
    ["3. çeyrek (Q3)", "q3"],
    ["En büyük", "max"],
    ["Çarpıklık", "carpiklik"],
    ["Basıklık (fazla)", "basiklik"],
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h3 className="mb-2 font-semibold">Kısaca ne söylüyor?</h3>
        <ul className="space-y-2 text-sm leading-relaxed">
          <li>
            • {xAdi} ile {yAdi} arasında <b>{iliskiGucu(p.r)} {p.r >= 0 ? "pozitif" : "negatif"}</b> bir ilişki var
            (r = {sayiBicim(p.r, 2)}).{" "}
            {anlamli
              ? "Bu ilişki istatistiksel olarak anlamlı (p < 0,05); tesadüf olma ihtimali düşük."
              : "Bu ilişki istatistiksel olarak anlamlı değil (p ≥ 0,05); tesadüf olabilir."}
          </li>
          {egim !== undefined && isFinite(egim) && (
            <li>
              • Doğrusal modele göre {xAdi} 1 birim arttığında {yAdi} ortalama{" "}
              <b>{sayiBicim(Math.abs(egim))}</b> birim {egim >= 0 ? "artıyor" : "azalıyor"}.
            </li>
          )}
          {!reg.hata && (
            <li>
              • Seçili model ({MODEL_ADLARI[model].toLowerCase()}) {yAdi} değişiminin <b>%{(reg.r2 * 100).toFixed(0)}</b>&apos;ini açıklıyor.
              {enIyiModel && enIyiModel !== model && (
                <> Düzeltilmiş R²&apos;ye göre en uygun model: <b>{MODEL_ADLARI[enIyiModel]}</b>.</>
              )}
            </li>
          )}
          <li>• {aykiriSayisi ? `${aykiriSayisi} nokta aykırı ya da sonucu fazla etkiliyor; kontrol etmeniz önerilir.` : "Belirgin bir aykırı değer görünmüyor."}</li>
          {enVerimli && (
            <li>
              • Girdi başına en çok çıktı: <b>{enVerimli}</b>.
            </li>
          )}
          <li className="text-metin-2">
            • Korelasyon nedensellik göstermez: iki değişken birlikte değişiyor olabilir ama biri diğerinin sebebi olmayabilir.
          </li>
        </ul>
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Tanımlayıcı istatistikler</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={thSinif}>İstatistik</th>
                <th className={`${thSinif} text-right`}>{xAdi}</th>
                <th className={`${thSinif} text-right`}>{yAdi}</th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map(([ad, anahtar, b]) => (
                <tr key={anahtar}>
                  <td className={`${tdSinif} text-metin-2`}>{ad}</td>
                  <td className={`${tdSinif} text-right`}>{sayiBicim(tx[anahtar], b ?? 3)}</td>
                  <td className={`${tdSinif} text-right`}>{sayiBicim(ty[anahtar], b ?? 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Not>Çarpıklık 0&apos;a yakınsa dağılım simetriktir; ±1&apos;in dışı belirgin çarpıklık demektir. Standart sapma örneklem (n−1) formülüyle hesaplanır.</Not>
      </div>
    </div>
  );
}

function IliskiSekmesi({ sonuc, model, setModel, enIyiModel, tablo, sayisalKolonlar }: { sonuc: Sonuc; model: ModelTuru; setModel: (m: ModelTuru) => void; enIyiModel?: ModelTuru; tablo: Tablo; sayisalKolonlar: number[] }) {
  const reg = sonuc.regler[model];
  const artikNoktalar: Nokta[] = reg.hata
    ? []
    : reg.tahminler.map((t, j) => ({ id: j, x: t, y: reg.artiklar[j], renk: "#257de0", etiket: `Nokta ${reg.kullanilanIndeksler[j] + 1}` }));

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h3 className="mb-2 font-semibold">Korelasyon</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={thSinif}>Yöntem</th>
                <th className={`${thSinif} text-right`}>Katsayı</th>
                <th className={`${thSinif} text-right`}>%95 güven aralığı</th>
                <th className={`${thSinif} text-right`}>p-değeri</th>
                <th className={thSinif}>Yorum</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Pearson r", sonuc.p, "Doğrusal ilişki"],
                ["Spearman ρ", sonuc.s, "Sıralı (monoton) ilişki, aykırı değerlere dayanıklı"],
              ].map(([ad, k, aciklama]) => {
                const kk = k as Sonuc["p"];
                return (
                  <tr key={ad as string}>
                    <td className={tdSinif}>
                      <div className="font-medium">{ad as string}</div>
                      <div className="text-xs text-metin-2">{aciklama as string}</div>
                    </td>
                    <td className={`${tdSinif} text-right font-semibold`}>{sayiBicim(kk.r, 3)}</td>
                    <td className={`${tdSinif} text-right`}>
                      {sayiBicim(kk.gaAlt, 3)} ile {sayiBicim(kk.gaUst, 3)}
                    </td>
                    <td className={`${tdSinif} text-right`}>{pYaz(kk.p)}</td>
                    <td className={tdSinif}>
                      {iliskiGucu(kk.r)} {kk.r >= 0 ? "pozitif" : "negatif"}, {kk.p < 0.05 ? "anlamlı" : "anlamlı değil"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Not>
          Pearson ve Spearman birbirinden çok farklıysa ilişki doğrusal değildir ya da aykırı değerler sonucu etkiliyordur. Güven aralığı
          Fisher z dönüşümüyle hesaplanır.
        </Not>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Model karşılaştırması</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={thSinif}>Model</th>
                <th className={thSinif}>Denklem</th>
                <th className={`${thSinif} text-right`}>R²</th>
                <th className={`${thSinif} text-right`}>Düzeltilmiş R²</th>
                <th className={`${thSinif} text-right`}>Model p-değeri</th>
                <th className={`${thSinif} text-right`}>Hata (RMSE)</th>
              </tr>
            </thead>
            <tbody>
              {MODELLER.map((m) => {
                const r = sonuc.regler[m];
                return (
                  <tr
                    key={m}
                    onClick={() => !r.hata && setModel(m)}
                    className={`${r.hata ? "" : "cursor-pointer hover:bg-black/[0.03]"} ${m === model ? "bg-blue-50" : ""}`}
                  >
                    <td className={tdSinif}>
                      <span className="font-medium">{MODEL_ADLARI[m]}</span>
                      {m === enIyiModel && <span className="ml-2 rounded bg-black/5 px-1.5 py-0.5 text-xs">★ en uygun</span>}
                    </td>
                    {r.hata ? (
                      <td className={`${tdSinif} text-metin-2`} colSpan={5}>
                        {r.hata}
                      </td>
                    ) : (
                      <>
                        <td className={`${tdSinif} text-xs`}>{r.denklem}</td>
                        <td className={`${tdSinif} text-right`}>{sayiBicim(r.r2, 3)}</td>
                        <td className={`${tdSinif} text-right`}>{sayiBicim(r.duzeltilmisR2, 3)}</td>
                        <td className={`${tdSinif} text-right`}>{pYaz(r.fP)}</td>
                        <td className={`${tdSinif} text-right`}>{sayiBicim(r.rmse, 3)}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Not>
          Satıra tıklayınca model grafiğe çizilir. Daha karmaşık model R²&apos;yi hep biraz artırır; bu yüzden karşılaştırmada düzeltilmiş R²
          kullanılır. Logaritmik model yalnızca X &gt; 0, üstel model yalnızca Y &gt; 0 olan noktaları kullanır; üstel model ln(Y) üzerinden kurulur; R²
          asıl Y ölçeğinde, p-değerleri ln(Y) ölçeğinde verilir.
        </Not>
      </section>

      {!reg.hata && (
        <section className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 font-semibold">Katsayılar: {MODEL_ADLARI[model]}</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={thSinif}>Terim</th>
                    <th className={`${thSinif} text-right`}>Katsayı</th>
                    <th className={`${thSinif} text-right`}>Std. hata</th>
                    <th className={`${thSinif} text-right`}>t</th>
                    <th className={`${thSinif} text-right`}>p</th>
                  </tr>
                </thead>
                <tbody>
                  {reg.katsayilar.map((k) => (
                    <tr key={k.ad}>
                      <td className={tdSinif}>{k.ad}</td>
                      <td className={`${tdSinif} text-right font-semibold`}>{sayiBicim(k.deger, 4)}</td>
                      <td className={`${tdSinif} text-right`}>{sayiBicim(k.stdHata, 4)}</td>
                      <td className={`${tdSinif} text-right`}>{sayiBicim(k.t, 2)}</td>
                      <td className={`${tdSinif} text-right`}>{pYaz(k.p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Not>
              n = {reg.n}
              {reg.dislanan ? ` (${reg.dislanan} nokta bu model için uygun olmadığından dışarıda)` : ""}. F = {sayiBicim(reg.f, 2)}, p{" "}
              {reg.fP < 0.001 ? "< 0,001" : `= ${pYaz(reg.fP)}`}. p &lt; 0,05 olan terimler anlamlı kabul edilir.
            </Not>
          </div>
          <div>
            <h3 className="mb-2 font-semibold">Artık grafiği</h3>
            <SacilimGrafigi noktalar={artikNoktalar} xAdi="Tahmin edilen değer" yAdi="Artık (gerçek − tahmin)" sifirCizgisi yukseklik={260} />
            <Not>Noktalar sıfır çizgisi etrafında rastgele dağılmalı. Huni ya da eğri şekli varsa model veriye tam uymuyor demektir.</Not>
          </div>
        </section>
      )}

      {sayisalKolonlar.length > 2 && <KorelasyonMatrisi tablo={tablo} kolonlar={sayisalKolonlar} />}
    </div>
  );
}

/** Mavi (pozitif) – gri (0) – kırmızı (negatif) ıraksak ölçek. */
function iraksakRenk(r: number): string {
  if (!isFinite(r)) return "#ffffff";
  const t = Math.min(1, Math.abs(r));
  const uc = r >= 0 ? [0x25, 0x7d, 0xe0] : [0xec, 0x46, 0x47];
  const orta = [0xef, 0xef, 0xef];
  const c = orta.map((o, i) => Math.round(o + (uc[i] - o) * t));
  return `rgb(${c.join(",")})`;
}

function KorelasyonMatrisi({ tablo, kolonlar }: { tablo: Tablo; kolonlar: number[] }) {
  const matris = useMemo(
    () =>
      kolonlar.map((a) =>
        kolonlar.map((b) => {
          const xs: number[] = [];
          const ys: number[] = [];
          for (const s of tablo.satirlar) {
            const x = sayiOku(s[a]);
            const y = sayiOku(s[b]);
            if (x !== null && y !== null) {
              xs.push(x);
              ys.push(y);
            }
          }
          return xs.length >= 3 ? pearson(xs, ys) : null;
        }),
      ),
    [tablo, kolonlar],
  );
  return (
    <section>
      <h3 className="mb-2 font-semibold">Tüm sayısal kolonlar: korelasyon matrisi</h3>
      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead>
            <tr>
              <th />
              {kolonlar.map((k) => (
                <th key={k} className="max-w-28 px-2 py-1 text-xs font-medium text-metin-2">
                  {tablo.kolonlar[k]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kolonlar.map((a, i) => (
              <tr key={a}>
                <th className="px-2 py-1 text-right text-xs font-medium text-metin-2">{tablo.kolonlar[a]}</th>
                {kolonlar.map((b, j) => {
                  const k = matris[i][j];
                  const r = k?.r ?? NaN;
                  return (
                    <td
                      key={b}
                      title={k ? `r = ${sayiBicim(r, 3)}, p ${pYaz(k.p)}` : ""}
                      className="sayi h-12 min-w-16 border-2 border-white text-center"
                      style={{ background: iraksakRenk(r), color: Math.abs(r) > 0.6 ? "#ffffff" : "#191919" }}
                    >
                      {sayiBicim(r, 2)}
                      {k && i !== j && k.p < 0.05 ? "*" : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Not>Pearson r. Mavi pozitif, kırmızı negatif ilişki; renk koyulaştıkça ilişki güçlenir. * işareti p &lt; 0,05.</Not>
    </section>
  );
}

function FrekansSekmesi({ tablo, kolon, setKolon, sayisalKolonlar }: { tablo: Tablo; kolon: number; setKolon: (k: number) => void; sayisalKolonlar: number[] }) {
  const [sinif, setSinif] = useState<number | null>(null);
  const sayisal = sayisalKolonlar.includes(kolon);
  const satirlar = useMemo(() => {
    if (sayisal) {
      const v = tablo.satirlar.map((s) => sayiOku(s[kolon])).filter((x): x is number => x !== null);
      return sayisalFrekans(v, sinif ?? undefined);
    }
    return kategorikFrekans(tablo.satirlar.map((s) => s[kolon] || "(boş)"));
  }, [tablo, kolon, sayisal, sinif]);
  const toplamN = satirlar.reduce((s, r) => s + r.sayi, 0);
  const varsayilanSinif = Math.max(3, Math.ceil(Math.log2(Math.max(toplamN, 1)) + 1));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <Secim
            etiket="Kolon"
            deger={kolon}
            secenekler={tablo.kolonlar.map((k, i) => ({ deger: i, ad: k }))}
            onChange={(k) => {
              setKolon(k);
              setSinif(null);
            }}
          />
          {sayisal && (
            <label className="flex flex-col gap-1 text-xs text-metin-2">
              Sınıf sayısı: {sinif ?? varsayilanSinif}
              <input
                type="range"
                min={3}
                max={25}
                value={sinif ?? varsayilanSinif}
                onChange={(e) => setSinif(Number(e.target.value))}
                className="w-40 accent-[#257de0]"
              />
            </label>
          )}
        </div>
        <Histogram satirlar={satirlar.slice(0, 30)} />
        <Not>
          {sayisal
            ? "Sayısal kolon eşit genişlikte sınıflara ayrıldı (varsayılan sınıf sayısı Sturges kuralıyla). Her sınıf alt sınırı içerir, üst sınırı içermez; son sınıf en büyük değeri de içerir."
            : `Metin kolonu: her farklı değer bir kategori. ${satirlar.length > 30 ? "Grafikte en sık 30 kategori gösteriliyor." : ""}`}
        </Not>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={thSinif}>{sayisal ? "Sınıf aralığı" : "Kategori"}</th>
              <th className={`${thSinif} text-right`}>Frekans</th>
              <th className={`${thSinif} text-right`}>Oran (%)</th>
              <th className={`${thSinif} text-right`}>Kümülatif (%)</th>
            </tr>
          </thead>
          <tbody>
            {satirlar.map((r) => (
              <tr key={r.etiket}>
                <td className={tdSinif}>{r.etiket}</td>
                <td className={`${tdSinif} text-right`}>{r.sayi}</td>
                <td className={`${tdSinif} text-right`}>{r.yuzde.toFixed(1).replace(".", ",")}</td>
                <td className={`${tdSinif} text-right`}>{r.kumulatifYuzde.toFixed(1).replace(".", ",")}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="px-3 py-2">Toplam</td>
              <td className="sayi px-3 py-2 text-right">{toplamN}</td>
              <td className="sayi px-3 py-2 text-right">100</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AykiriSekmesi({ sonuc, veri, xAdi, yAdi }: { sonuc: Sonuc; veri: VeriSatiri[]; xAdi: string; yAdi: string }) {
  const { ay } = sonuc;
  const lin = sonuc.regler.dogrusal;
  const cookHarita = new Map(lin.kullanilanIndeksler.map((idx, j) => [idx, lin.cook[j]]));
  const liste = [...new Set([...ay.iqr, ...ay.etkili])].sort((a, b) => (cookHarita.get(b) ?? 0) - (cookHarita.get(a) ?? 0));
  return (
    <div>
      {liste.length === 0 ? (
        <p className="text-sm">Hiçbir nokta aykırı değer ya da etkili nokta ölçütüne takılmadı.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={thSinif}>Nokta</th>
                <th className={`${thSinif} text-right`}>{xAdi}</th>
                <th className={`${thSinif} text-right`}>{yAdi}</th>
                <th className={`${thSinif} text-right`}>Cook mesafesi</th>
                <th className={thSinif}>Neden işaretlendi</th>
              </tr>
            </thead>
            <tbody>
              {liste.map((i) => {
                const nedenler: string[] = [];
                const v = veri[i];
                if (v.x < ay.xSinir[0] || v.x > ay.xSinir[1]) nedenler.push(`${xAdi} değeri olağan aralığın dışında`);
                if (v.y < ay.ySinir[0] || v.y > ay.ySinir[1]) nedenler.push(`${yAdi} değeri olağan aralığın dışında`);
                if (ay.etkili.has(i)) nedenler.push("Regresyon çizgisini fazla etkiliyor");
                return (
                  <tr key={i}>
                    <td className={`${tdSinif} font-medium`}>{v.etiket}</td>
                    <td className={`${tdSinif} text-right`}>{sayiBicim(v.x)}</td>
                    <td className={`${tdSinif} text-right`}>{sayiBicim(v.y)}</td>
                    <td className={`${tdSinif} text-right`}>{sayiBicim(cookHarita.get(i) ?? NaN, 3)}</td>
                    <td className={tdSinif}>{nedenler.join("; ")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Not>
        Olağan aralık IQR kuralıyla belirlenir: Q1 − 1,5×IQR ile Q3 + 1,5×IQR arası ({xAdi}: {sayiBicim(ay.xSinir[0])} – {sayiBicim(ay.xSinir[1])};{" "}
        {yAdi}: {sayiBicim(ay.ySinir[0])} – {sayiBicim(ay.ySinir[1])}). Etkili nokta: doğrusal modelde Cook mesafesi 4/n ={" "}
        {sayiBicim(ay.cookEsik, 3)} eşiğini aşan nokta. Aykırı değer her zaman hata değildir; veri girişi kontrol edilmeli, gerçekse
        ayrıca incelenmelidir.
      </Not>
    </div>
  );
}

function VerimlilikSekmesi({ sonuc, veri, xAdi, yAdi, grupVar }: { sonuc: Sonuc; veri: VeriSatiri[]; xAdi: string; yAdi: string; grupVar: boolean }) {
  const { ver } = sonuc;
  const bolgeSayilari = kategorikFrekans(ver.satirlar.map((s) => s.bolge));
  const bolgeAciklama: Record<string, string> = {
    Yıldız: `az ${xAdi}, çok ${yAdi}`,
    "Büyük ölçek": `çok ${xAdi}, çok ${yAdi}`,
    "Küçük ölçek": `az ${xAdi}, az ${yAdi}`,
    Geliştirilmeli: `çok ${xAdi}, az ${yAdi}`,
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        <b>{xAdi}</b> girdi (az olması iyi), <b>{yAdi}</b> çıktı (çok olması iyi) kabul edildi. Grafikteki yeşil kesikli çizgi{" "}
        <b>verimlilik sınırıdır</b>: sınırdaki birimlerden daha az girdiyle daha çok çıktı üreten başka birim yok.
        {ver.dislanan > 0 && ` ${xAdi} değeri 0 veya negatif olan ${ver.dislanan} nokta oran hesabına katılmadı.`}
      </p>
      <div className="flex flex-wrap gap-2 text-xs">
        {bolgeSayilari.map((b) => (
          <span key={b.etiket} className="rounded-full bg-black/5 px-3 py-1">
            <b>{b.etiket}</b> ({bolgeAciklama[b.etiket]}): {b.sayi}
          </span>
        ))}
      </div>
      <div className="max-h-[28rem] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-yuzey">
            <tr>
              <th className={thSinif}>Sıra</th>
              <th className={thSinif}>Birim</th>
              {grupVar && <th className={thSinif}>Grup</th>}
              <th className={`${thSinif} text-right`}>{yAdi} / {xAdi}</th>
              <th className={`${thSinif} text-right`}>Göreli verimlilik</th>
              <th className={thSinif}>Bölge</th>
              <th className={thSinif}>Sınırda</th>
            </tr>
          </thead>
          <tbody>
            {ver.satirlar.map((s) => (
              <tr key={s.indeks}>
                <td className={tdSinif}>{s.sira}</td>
                <td className={`${tdSinif} font-medium`}>{veri[s.indeks].etiket}</td>
                {grupVar && <td className={tdSinif}>{veri[s.indeks].grup}</td>}
                <td className={`${tdSinif} text-right`}>{sayiBicim(s.oran, 3)}</td>
                <td className={`${tdSinif} text-right`}>
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-black/5">
                      <div className="h-full rounded-full bg-vurgu" style={{ width: `${s.goreliVerimlilik}%` }} />
                    </div>
                    %{s.goreliVerimlilik.toFixed(1).replace(".", ",")}
                  </div>
                </td>
                <td className={tdSinif}>{s.bolge}</td>
                <td className={tdSinif}>{s.sinirda ? "✓ Evet" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Not>
        Göreli verimlilik, her birimin {yAdi}/{xAdi} oranının en yüksek orana bölünmesiyle bulunur (tek girdili, tek çıktılı veri zarflama
        analizinin ölçeğe göre sabit getiri, CCR, skoruna eşittir). Bölgeler, {xAdi} ve {yAdi} ortalamalarına göre belirlenir (grafikteki
        noktalı çizgiler).
      </Not>
    </div>
  );
}
