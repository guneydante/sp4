"use client";

import { useEffect, useRef, useState } from "react";

/*
 * "Sıvı metal" arka planı. Figma dosyasındaki Liquid Metal dolgusunun
 * (sürüm 6310) WebGL'e çevrilmiş hali: aynı alan hesabı, aynı dört renkli
 * OKLCH karışımı, aynı kumlanma. Ayarlar Figma'dakiyle aynı
 * (tohum 348, hız 1,6, ölçek 0,53, bant 1,7, kum 0,04, karşıtlık 1,2).
 *
 * Performans: ekran çözünürlüğünün yaklaşık yarısında çizilir, saniyede
 * en fazla 30 kare; görünmüyorsa ya da sekme arka plandaysa durur.
 * Hareket azaltma açıksa da durmaz (Windows'ta bu ayar çoğu bilgisayarda açık),
 * sadece daha yavaş akar.
 * WebGL yoksa aynı renklerle düz bir geçiş görünür.
 */

const KOSE = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const PARCA = `
precision highp float;
uniform vec2 uCoz;
uniform float uZaman;
uniform vec3 uR0;
uniform vec3 uR1;
uniform vec3 uR2;
uniform vec3 uR3;
uniform float uKum;
uniform float uOlcek;
uniform float uTohum;
uniform float uBant;
uniform float uHiz;

float sL(float c) { return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4); }
float Ls(float c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 1.0 / 2.4) - 0.055; }
vec3 dogrusal(vec3 c) { return vec3(sL(c.r), sL(c.g), sL(c.b)); }
vec3 srgb(vec3 c) { return vec3(Ls(c.r), Ls(c.g), Ls(c.b)); }

vec3 oklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  l = pow(max(l, 0.0), 1.0 / 3.0); m = pow(max(m, 0.0), 1.0 / 3.0); s = pow(max(s, 0.0), 1.0 / 3.0);
  return vec3(
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s);
}

vec3 oklabTers(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}

// Renkler OKLCH'de karışır (Figma'daki dolguyla aynı)
vec3 karistir(vec3 a, vec3 b, float t) {
  vec3 A = oklab(a);
  vec3 B = oklab(b);
  float ca = length(A.yz), cb = length(B.yz);
  float ha = atan(A.z, A.y), hb = atan(B.z, B.y);
  float dh = hb - ha;
  if (dh > 3.14159265) dh -= 6.28318530;
  if (dh < -3.14159265) dh += 6.28318530;
  float L = mix(A.x, B.x, t), C = mix(ca, cb, t), h = ha + dh * t;
  return oklabTers(vec3(L, C * cos(h), C * sin(h)));
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / uCoz.x, 1.0 - gl_FragCoord.y / uCoz.y);
  float en = uCoz.x / max(uCoz.y, 1.0);
  float T = uZaman * 0.3 * uHiz;

  vec2 p0 = vec2((uv.x * 2.0 - 1.0) * en, -(uv.y * 2.0 - 1.0));
  float ang = uTohum * 2.3999632;
  float ca = cos(ang), sa = sin(ang);
  vec2 p = vec2(ca * p0.x + sa * p0.y, -sa * p0.x + ca * p0.y) * uOlcek;

  vec3 so = vec3(0.185610, 0.435062, 0.842443);
  vec3 so2 = vec3(0.640671, 0.186654, 0.946699);
  vec2 q = p;
  float a = 0.883862;
  float d = -1.968811;
  for (int j = 2; j < 6; j++) {
    float fj = float(j);
    a = a + cos(fj + d * 1.2 + q.x * 2.0 - T + so2.z);
    d = d + sin(fj * q.y + a + so.z + T + so2.y);
  }

  float L = length(q.yx + vec2(a, d) * 0.2) * uBant + so.x;
  float s1 = 0.5 + 0.5 * sin(L + 1.0);
  float s2 = 0.5 + 0.5 * sin(L + 4.0);
  float s3 = 0.5 + 0.5 * sin(L + 9.0);
  float v = (s1 * 0.5 + s2 + s3 * 0.5) * 0.5;
  v = clamp((v - 0.3) / 0.4, 0.0, 1.0);

  vec2 pix = floor(uv * uCoz);
  float ign = fract(52.9829189 * fract(dot(pix, vec2(0.06711056, 0.00583715))));
  v = clamp(v + (ign - 0.5) * uKum, 0.0, 1.0);

  vec3 l0 = dogrusal(uR0), l1 = dogrusal(uR1), l2 = dogrusal(uR2), l3 = dogrusal(uR3);
  vec3 c;
  if (v < 0.333333) c = karistir(l0, l1, v * 3.0);
  else if (v < 0.666667) c = karistir(l1, l2, (v - 0.333333) * 3.0);
  else c = karistir(l2, l3, (v - 0.666667) * 3.0);

  // Karşıtlık 1,2 (Figma'daki ayar)
  vec3 lab = oklab(max(c, 0.0));
  lab.x = clamp((lab.x - 0.5) * 1.2 + 0.5, 0.0, 1.0);
  c = clamp(oklabTers(lab), 0.0, 1.0);

  gl_FragColor = vec4(srgb(c), 1.0);
}
`;

function hex(h: string): [number, number, number] {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Figma'daki renk sırası: 1 koyu, 2 açık, 3 orta, 4 açık
export const METAL_MAVI = ["#1c1c28", "#8e9ccc", "#3a4470", "#7d8bbd"] as const;
export const METAL_GECE = ["#10131f", "#7f9cf0", "#24358a", "#5f80e6"] as const;

export default function SiviMetal({
  renkler = METAL_MAVI,
  olcek = 0.53,
  kum = 0.04,
  tohum = 348,
  bant = 1.7,
  hiz = 1.6,
  className = "",
}: {
  renkler?: readonly [string, string, string, string] | readonly string[];
  olcek?: number;
  kum?: number;
  tohum?: number;
  bant?: number;
  hiz?: number;
  className?: string;
}) {
  const tuval = useRef<HTMLCanvasElement>(null);
  // Sayfa gizlenip geri gelince (ör. logoya basınca) eski tuval kaybolmuş olabilir;
  // o zaman tuvali yenisiyle değiştiririz.
  const [nesil, setNesil] = useState(0);
  const [r0, r1, r2, r3] = renkler;

  useEffect(() => {
    const c = tuval.current;
    if (!c) return;
    const gl = c.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;
    if (gl.isContextLost()) {
      const t = setTimeout(() => setNesil((n) => n + 1), 0);
      return () => clearTimeout(t);
    }
    const kayip = (e: Event) => {
      e.preventDefault();
      setNesil((n) => n + 1);
    };
    c.addEventListener("webglcontextlost", kayip);

    function derle(tur: number, kaynak: string) {
      const s = gl!.createShader(tur)!;
      gl!.shaderSource(s, kaynak);
      gl!.compileShader(s);
      return s;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, derle(gl.VERTEX_SHADER, KOSE));
    gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, PARCA));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      return () => c.removeEventListener("webglcontextlost", kayip);
    gl.useProgram(prog);
    c.dataset.hazir = "1";

    const tampon = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

    const yer = (ad: string) => gl.getUniformLocation(prog, ad);
    const uCoz = yer("uCoz");
    const uZaman = yer("uZaman");
    gl.uniform3fv(yer("uR0"), hex(r0));
    gl.uniform3fv(yer("uR1"), hex(r1));
    gl.uniform3fv(yer("uR2"), hex(r2));
    gl.uniform3fv(yer("uR3"), hex(r3));
    gl.uniform1f(yer("uKum"), kum);
    gl.uniform1f(yer("uOlcek"), olcek);
    gl.uniform1f(yer("uTohum"), tohum);
    gl.uniform1f(yer("uBant"), bant);
    gl.uniform1f(yer("uHiz"), hiz);

    const azalt = window.matchMedia("(prefers-reduced-motion: reduce)");
    let gorunur = true;
    let kare = 0;
    let son = 0;
    // Her sayfa açılışında aynı yerden başlamasın
    const baslangic = performance.now() - Math.random() * 60000;

    function boyutla() {
      const kutu = c!.getBoundingClientRect();
      // Yaklaşık yarı çözünürlük yeterli; bantlar yumuşak, kumlanma ince kalır
      const oran = Math.min(window.devicePixelRatio || 1, 2) * 0.55;
      const g = Math.max(1, Math.min(1400, Math.round(kutu.width * oran)));
      const y = Math.max(1, Math.round((g * kutu.height) / Math.max(kutu.width, 1)));
      if (c!.width !== g || c!.height !== y) {
        c!.width = g;
        c!.height = y;
        gl!.viewport(0, 0, g, y);
      }
      gl!.uniform2f(uCoz, g, y);
    }

    function ciz(zaman: number) {
      boyutla();
      gl!.uniform1f(
        uZaman,
        ((zaman - baslangic) / 1000) * (azalt.matches ? 0.4 : 1),
      );
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }

    function dongu(zaman: number) {
      kare = 0;
      if (!gorunur || document.hidden) return;
      if (zaman - son >= 1000 / 30) {
        son = zaman;
        ciz(zaman);
      }
      kare = requestAnimationFrame(dongu);
    }

    function baslat() {
      if (!kare) kare = requestAnimationFrame(dongu);
    }

    const gozcu = new IntersectionObserver(([g]) => {
      gorunur = g.isIntersecting;
      if (gorunur) baslat();
    });
    gozcu.observe(c);
    const boyutGozcu = new ResizeObserver(() => {
      if (!kare) ciz(performance.now());
    });
    boyutGozcu.observe(c);
    const sekme = () => !document.hidden && baslat();
    document.addEventListener("visibilitychange", sekme);
    azalt.addEventListener("change", baslat);
    ciz(performance.now());
    baslat();

    return () => {
      cancelAnimationFrame(kare);
      gozcu.disconnect();
      boyutGozcu.disconnect();
      document.removeEventListener("visibilitychange", sekme);
      azalt.removeEventListener("change", baslat);
      c.removeEventListener("webglcontextlost", kayip);
      gl.deleteBuffer(tampon);
      gl.deleteProgram(prog);
    };
  }, [r0, r1, r2, r3, kum, olcek, tohum, bant, hiz, nesil]);

  return (
    <div
      aria-hidden
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 30% 20%, ${r2} 0%, ${r1} 40%, ${r0} 80%)`,
      }}
    >
      <canvas key={nesil} ref={tuval} className="block h-full w-full" />
    </div>
  );
}
