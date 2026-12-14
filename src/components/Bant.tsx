import SiviMetal from "./SiviMetal";

/** Alt sayfaların üstündeki sıvı metal bant: başlık ve kısa açıklama. */
export default function Bant({
  ust,
  baslik,
  aciklama,
}: {
  ust?: string;
  baslik: string;
  aciklama: string;
}) {
  return (
    <section
      id="vitrin"
      className="relative isolate overflow-hidden bg-[#1c1c28] text-white"
    >
      <SiviMetal />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(28,28,40,0.5),rgba(28,28,40,0)_40%,rgba(28,28,40,0.35))]" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-28 text-center sm:px-6 sm:pb-16 sm:pt-36">
        {ust && (
          <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-white/60">
            {ust}
          </p>
        )}
        <h1 className="mt-3 text-[34px] font-medium leading-tight tracking-[-0.02em] sm:text-[52px]">
          {baslik}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[17px] leading-snug text-white/80">
          {aciklama}
        </p>
      </div>
    </section>
  );
}
