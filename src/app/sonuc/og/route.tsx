import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  SP4_BOY,
  SP4_CIZGI,
  SP4_GEN,
  SP4_MAVI,
  SP4_NOKTA,
  SP4_YOL,
} from "@/components/SP4Logo";
import { paylasilanSonuc } from "@/lib/paylasim";
import {
  BOYUT,
  BOYUTLAR,
  siraCumlesi,
  kalibre,
  konum,
  referanslar,
  tahminiYuzdelik,
  tipBul,
} from "@/lib/isTesti";

const W = 1200;
const H = 627;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const s = paylasilanSonuc(
    url.searchParams.get("p") ?? undefined,
    url.searchParams.get("a") ?? undefined,
  );
  if (!s) return new Response("Bulunamadı", { status: 404 });
  const [normal, kalin] = await Promise.all([
    readFile(join(process.cwd(), "assets/Inter-Regular.ttf")),
    readFile(join(process.cwd(), "assets/Inter-ExtraBold.ttf")),
  ]);
  const tip = tipBul(s.profil);
  const senP = kalibre(s.profil);
  const sen = konum(senP);
  const refs = referanslar(s.alan, s.alanAdi).map((r) => ({
    ...r,
    k: konum(r.profil),
  }));
  const tumX = [sen.x, ...refs.map((r) => r.k.x)];
  const tumY = [sen.y, ...refs.map((r) => r.k.y)];
  const alt = (d: number[]) =>
    Math.max(0, Math.floor((Math.min(...d) - 6) / 10) * 10);
  const xMin = alt(tumX);
  const yMin = alt(tumY);
  const GW = 520;
  const GH = 360;
  const gx = (v: number) => ((v - xMin) / (100 - xMin)) * GW;
  const gy = (v: number) => GH - ((v - yMin) / (100 - yMin)) * GH;
  const yuzdelik = tahminiYuzdelik(senP, refs);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f5f5f7",
        padding: 36,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          background: "#fff",
          borderRadius: 28,
          padding: "40px 44px",
        }}
      >
        <div
          style={{
            width: 470,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <svg width={132} height={48} viewBox={`0 0 ${SP4_GEN} ${SP4_BOY}`}>
            <path d={SP4_YOL} fill="#1d1d1f" />
            <path d={SP4_CIZGI} stroke={SP4_MAVI} strokeWidth={6} strokeLinecap="round" fill="none" />
            <circle cx={SP4_NOKTA.cx} cy={SP4_NOKTA.cy} r={SP4_NOKTA.r} fill={SP4_MAVI} />
          </svg>
          <div style={{ marginTop: 26, fontSize: 22, color: "#6e6e73" }}>
            {`İşinde ne kadar iyisin? ${s.alanAdi}`}
          </div>
          <div
            style={{
              marginTop: 6,
              fontSize: 62,
              fontWeight: 800,
              color: "#007aff",
              letterSpacing: -1.5,
            }}
          >
            {tip.ad}
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 22,
              color: "#1d1d1f",
              lineHeight: 1.35,
            }}
          >
            {tip.aciklama}
          </div>
          <div
            style={{ marginTop: 26, display: "flex", flexDirection: "column" }}
          >
            {BOYUTLAR.map((b) => (
              <div
                key={b}
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginTop: 9,
                  fontSize: 17,
                  color: "#1d1d1f",
                }}
              >
                <div style={{ width: 150 }}>{BOYUT[b].ad}</div>
                <div
                  style={{
                    display: "flex",
                    width: 250,
                    height: 10,
                    borderRadius: 5,
                    background: "#ececf0",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(4, s.profil.boyut[b])}%`,
                      height: 10,
                      borderRadius: 5,
                      background: "#007aff",
                    }}
                  />
                </div>
                <div style={{ marginLeft: 12, color: "#6e6e73" }}>
                  {String(Math.round(s.profil.boyut[b]))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            marginLeft: 40,
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: "#1d1d1f",
              lineHeight: 1.2,
              flexShrink: 0,
            }}
          >
            Dünyada neredesin?
          </div>
          <div
            style={{
              fontSize: 18,
              color: "#6e6e73",
              marginTop: 8,
              flexShrink: 0,
              lineHeight: 1.2,
            }}
          >
            {siraCumlesi(yuzdelik)}
          </div>
          <div
            style={{
              marginTop: 16,
              position: "relative",
              width: GW,
              height: GH,
              display: "flex",
              borderLeft: "2px solid #e5e5ea",
              borderBottom: "2px solid #e5e5ea",
            }}
          >
            {refs.map((r) => (
              <div
                key={r.ad}
                style={{
                  position: "absolute",
                  left: gx(r.k.x) - 6,
                  top: gy(r.k.y) - 6,
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  background: r.ozel
                    ? "#636366"
                    : r.ust
                      ? "#8e8e93"
                      : "#c7c7cc",
                }}
              />
            ))}
            {refs
              .filter((r) => r.ozel)
              .map((r) => (
                <div
                  key={`e${r.ad}`}
                  style={{
                    position: "absolute",
                    left: gx(r.k.x) + (r.k.x > 80 ? -130 : 12),
                    top: gy(r.k.y) - 12,
                    width: 118,
                    display: "flex",
                    justifyContent: r.k.x > 80 ? "flex-end" : "flex-start",
                    fontSize: 15,
                    color: "#636366",
                  }}
                >
                  {r.kisa}
                </div>
              ))}
            <div
              style={{
                position: "absolute",
                left: gx(sen.x) - 16,
                top: gy(sen.y) - 16,
                width: 32,
                height: 32,
                borderRadius: 16,
                background: "rgba(0,122,255,0.2)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: gx(sen.x) - 10,
                top: gy(sen.y) - 10,
                width: 20,
                height: 20,
                borderRadius: 10,
                background: "#007aff",
                border: "3px solid #fff",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: gx(sen.x) + (sen.x > 85 ? -62 : 18),
                top: gy(sen.y) - 16,
                fontSize: 22,
                fontWeight: 800,
                color: "#007aff",
              }}
            >
              Sen
            </div>
          </div>
          <div
            style={{
              marginTop: 10,
              display: "flex",
              justifyContent: "space-between",
              fontSize: 15,
              color: "#8e8e93",
            }}
          >
            <div>Sonuçlar →</div>
            <div>sp4.live/test</div>
          </div>
        </div>
      </div>
    </div>,
    {
      width: W,
      height: H,
      fonts: [
        { name: "Inter", data: normal, weight: 400, style: "normal" },
        { name: "Inter", data: kalin, weight: 800, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
