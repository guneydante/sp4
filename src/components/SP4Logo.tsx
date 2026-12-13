/*
 * SP4 logosu. Harfler ve gölgesi ayrı maske görselleri; renkleri temadan gelir:
 * açık temada siyah harf, koyu temada beyaz harf.
 */
export default function SP4Logo({ yukseklik = 20, className = "" }: { yukseklik?: number; className?: string }) {
  const genislik = Math.round((yukseklik * 286) / 167);
  const maske = (url: string): React.CSSProperties => ({
    WebkitMaskImage: `url(${url})`,
    maskImage: `url(${url})`,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  });
  return (
    <span role="img" aria-label="SP4" className={`relative inline-block shrink-0 ${className}`} style={{ width: genislik, height: yukseklik }}>
      <span className="absolute inset-0" style={{ ...maske("/sp4-golge.png"), background: "color-mix(in srgb, var(--metin) 14%, transparent)" }} />
      <span className="absolute inset-0" style={{ ...maske("/sp4-harf.png"), background: "var(--metin)" }} />
    </span>
  );
}
