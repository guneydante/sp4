"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Sayfalar arası yumuşak geçiş: ekran önce lacivert bir perdeyle kararır,
 * yeni sayfa açılınca perde yavaşça kalkar. Perde <html>'e eklenen bir sınıf
 * olduğu için sayfa değişirken kaybolmaz.
 */
const SURE = 450;

export function useYumusakGecis() {
  const router = useRouter();
  return (adres: string) => {
    const kok = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(adres);
      return;
    }
    kok.classList.add("perde");
    // Gidilemezse perde ekranda takılı kalmasın
    setTimeout(() => kok.classList.remove("perde"), 4000);
    setTimeout(() => router.push(adres), SURE);
  };
}

/** Sayfa değişince perdeyi kaldırır; layout'ta bir kez durur. */
export default function PerdeKaldir() {
  const yol = usePathname();
  useEffect(() => {
    const k = requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document.documentElement.classList.remove("perde"),
      ),
    );
    return () => cancelAnimationFrame(k);
  }, [yol]);
  return null;
}
