import { ALANLAR, coz, type Alan, type Profil } from "./isTesti";

/** /sonuc?p=...&a=... adresindeki paylaşılan sonucu okur. */
export function paylasilanSonuc(
  p: string | string[] | undefined,
  a: string | string[] | undefined,
): { profil: Profil; alan: Alan | null; alanAdi: string } | null {
  const kod = Array.isArray(p) ? p[0] : p;
  const sonuc = coz(kod);
  if (!sonuc) return null;
  const alan = ALANLAR.find((x) => x.id === sonuc.alanId) ?? null;
  const serbest = (Array.isArray(a) ? a[0] : a)?.trim().slice(0, 40);
  const alanAdi = alan ? alan.ad : serbest || "Diğer";
  return { profil: sonuc.profil, alan, alanAdi };
}
