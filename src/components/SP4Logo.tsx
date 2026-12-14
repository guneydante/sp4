/*
 * SP4 logosu (2026-12-14, "C" seçeneği): Inter Bold harfler, yanında yükselen
 * kısa bir çizgi ve mavi bir veri noktası. Harfler yazı rengini alır.
 * Koordinatlar 212 x 75'lik kutuda.
 */
export const SP4_GEN = 212;
export const SP4_BOY = 75;
export const SP4_YOL =
  "M41.8 21.9C41.5 19 40.3 16.8 38.1 15.2C36 13.6 33.1 12.9 29.4 12.9C26.9 12.9 24.7 13.2 23 13.9C21.3 14.6 20 15.6 19 16.8C18.1 18 17.7 19.4 17.7 21C17.6 22.3 17.9 23.4 18.5 24.4C19.1 25.4 20 26.2 21 26.9C22.1 27.6 23.3 28.2 24.7 28.7C26.1 29.2 27.6 29.7 29.2 30L35.7 31.6C38.9 32.3 41.8 33.2 44.5 34.4C47.1 35.6 49.4 37.1 51.3 38.8C53.3 40.5 54.8 42.5 55.9 44.9C56.9 47.2 57.5 49.9 57.5 52.9C57.5 57.4 56.4 61.3 54.1 64.5C51.9 67.8 48.7 70.3 44.5 72.1C40.3 73.9 35.2 74.8 29.3 74.8C23.4 74.8 18.3 73.9 14 72.1C9.6 70.3 6.2 67.6 3.8 64.1C1.4 60.5 0.1 56.1 0 50.9L14.9 50.9C15 53.3 15.7 55.4 17 57C18.2 58.6 19.9 59.8 22 60.7C24.1 61.5 26.5 61.9 29.1 61.9C31.7 61.9 34 61.5 35.9 60.7C37.8 60 39.3 58.9 40.4 57.6C41.5 56.2 42 54.7 42 52.9C42 51.3 41.5 49.9 40.6 48.8C39.6 47.7 38.2 46.7 36.4 46C34.5 45.2 32.3 44.5 29.7 43.8L21.7 41.8C15.6 40.3 10.8 38 7.2 34.8C3.7 31.7 1.9 27.4 1.9 22C1.9 17.6 3.1 13.8 5.4 10.5C7.8 7.2 11.1 4.6 15.3 2.8C19.4 0.9 24.2 0 29.5 0C34.9 0 39.6 0.9 43.6 2.8C47.7 4.6 50.8 7.2 53.1 10.5C55.3 13.8 56.5 17.6 56.5 21.9L41.8 21.9ZM61.9 73.7L61.9 1L90.6 1C96.1 1 100.8 2 104.7 4.2C108.5 6.2 111.5 9.1 113.5 12.9C115.6 16.5 116.6 20.8 116.6 25.6C116.6 30.5 115.6 34.7 113.5 38.4C111.4 42.1 108.4 45 104.4 47.1C100.5 49.1 95.8 50.1 90.2 50.1L71.9 50.1L71.9 37.8L87.7 37.8C90.6 37.8 93.1 37.3 95 36.3C96.9 35.3 98.4 33.8 99.3 32C100.3 30.1 100.8 28 100.8 25.6C100.8 23.2 100.3 21.1 99.3 19.3C98.4 17.5 96.9 16.1 95 15.1C93.1 14.1 90.6 13.6 87.6 13.6L77.2 13.6L77.2 73.7L61.9 73.7ZM119.1 60.9L119.1 48.8L149.5 1L159.9 1L159.9 17.8L153.7 17.8L134.6 48L134.6 48.6L177.7 48.6L177.7 60.9L119.1 60.9ZM154 73.7L154 57.2L154.3 51.9L154.3 1L168.7 1L168.7 73.7L154 73.7Z";
/** Yükselen çizgi ve uçtaki nokta */
export const SP4_CIZGI = "M184 47L198 16";
export const SP4_NOKTA = { cx: 201, cy: 11, r: 10 };
export const SP4_MAVI = "#3e6ae1";

/** Logoyu bir tuvale çizer (rapor ve paylaşım görselleri için). */
export function logoTuvaleCiz(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  yukseklik: number,
  renk = "#171a20",
) {
  const o = yukseklik / SP4_BOY;
  g.save();
  g.translate(x, y);
  g.scale(o, o);
  g.fillStyle = renk;
  g.fill(new Path2D(SP4_YOL));
  g.strokeStyle = SP4_MAVI;
  g.lineWidth = 6;
  g.lineCap = "round";
  g.stroke(new Path2D(SP4_CIZGI));
  g.fillStyle = SP4_MAVI;
  g.beginPath();
  g.arc(SP4_NOKTA.cx, SP4_NOKTA.cy, SP4_NOKTA.r, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export default function SP4Logo({
  yukseklik = 20,
  className = "",
}: {
  yukseklik?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${SP4_GEN} ${SP4_BOY}`}
      height={yukseklik}
      width={Math.round((yukseklik * SP4_GEN) / SP4_BOY)}
      role="img"
      aria-label="SP4"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <path d={SP4_YOL} fill="var(--metin)" />
      <path
        d={SP4_CIZGI}
        stroke={SP4_MAVI}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <circle {...SP4_NOKTA} fill={SP4_MAVI} />
    </svg>
  );
}
