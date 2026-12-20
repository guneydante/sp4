import type { NextRequest } from "next/server";
import { KONULAR, dunyaBankasi, evds, gundem, kurlar, type PiyasaYaniti } from "@/lib/piyasaKaynak";

/**
 * Hyzer piyasa servisi: kur, enflasyon, faiz, tüketici güveni ve haber gündemi.
 * ?bas=YYYY-MM (en erken ay, en fazla 15 yıl geri) &konu=perakende|lojistik|...
 * Kullanıcının verisi buraya gelmez; yalnızca tarih ve sektör anahtarı gelir.
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const simdi = new Date();
  const enErken = `${simdi.getUTCFullYear() - 15}-01`;
  let bas = /^\d{4}-\d{2}$/.test(p.get("bas") ?? "") ? p.get("bas")! : `${simdi.getUTCFullYear() - 6}-01`;
  if (bas < enErken) bas = enErken;
  // Önbellek ısabeti için başlangıç yıl başına yuvarlanır.
  const basGun = `${bas.slice(0, 4)}-01-01`;
  const konu = Object.hasOwn(KONULAR, p.get("konu") ?? "") ? p.get("konu")! : "genel";
  const anahtar = process.env.EVDS_API_KEY;

  const bugun = simdi.toISOString().slice(0, 10);
  const [k, e, d, h] = await Promise.all([
    kurlar(basGun, bugun),
    anahtar ? evds(basGun, bugun, anahtar) : Promise.resolve([]),
    dunyaBankasi(),
    gundem(konu),
  ]);
  const notlar: string[] = [];
  if (!anahtar) notlar.push("evds-anahtar-yok");
  else if (!e.length) notlar.push("evds-yanit-yok");
  if (!k.length) notlar.push("kur-yanit-yok");
  if (!h.length) notlar.push("haber-yok");

  const yanit: PiyasaYaniti = { seriler: [...k, ...e], yillik: d, haberler: h, notlar, zaman: simdi.toISOString() };
  return Response.json(yanit, {
    headers: { "Cache-Control": "public, s-maxage=10800, stale-while-revalidate=86400" },
  });
}
