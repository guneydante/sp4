"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Sayfalar arası yumuşak geçiş: lacivert bir panel sağdan kayarak ekranı
 * örter, yeni sayfa açılınca sola kayarak çekilir. Panel <html>'e eklenen
 * sınıflarla çizildiği için sayfa değişirken kaybolmaz. Kullanıcı isteğiyle
 * "hareketi azalt" ayarı açık olsa da çalışır.
 */
const SURE = 550;

export function useYumusakGecis() {
  const router = useRouter();
  return (adres: string) => {
    const kok = document.documentElement;
    kok.classList.remove("perde-cik");
    kok.classList.add("perde");
    // Gidilemezse perde ekranda takılı kalmasın
    setTimeout(() => kok.classList.remove("perde", "perde-cik"), 4000);
    setTimeout(() => router.push(adres), SURE);
  };
}

/** Sayfa değişince perdeyi kaldırır; layout'ta bir kez durur. */
export default function PerdeKaldir() {
  const yol = usePathname();
  useEffect(() => {
    const kok = document.documentElement;
    if (!kok.classList.contains("perde")) return;
    let z = 0;
    const k = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        kok.classList.add("perde-cik");
        z = window.setTimeout(
          () => kok.classList.remove("perde", "perde-cik"),
          SURE + 50,
        );
      }),
    );
    return () => {
      cancelAnimationFrame(k);
      clearTimeout(z);
    };
  }, [yol]);
  return null;
}
