"use client";

import { useEffect, useRef } from "react";

/*
 * "Sıvı metal" arka planı. Figma dosyasındaki Liquid Metal dolgusunun
 * tarifine göre yazıldı: dört rengin birbirine akan, bükülmüş bantları,
 * renkler göze doğal gelen OKLab uzayında karışır, üstünde ince kumlanma var.
 *
 * Performans: ekran çözünürlüğünün yaklaşık yarısında çizilir, saniyede
 * en fazla 30 kare; görünmüyorsa ya da sekme arka plandaysa durur.
 * Hareket azaltma açıksa tek kare çizilir ve durur.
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

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float gurultu(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = h21(i);
  float b = h21(i + vec2(1.0, 0.0));
  float c = h21(i + vec2(0.0, 1.0));
  float d = h21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float t = 0.0;
  float g = 0.5;
  mat2 d = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    t += g * gurultu(p);
    p = d * p * 2.02 + 3.1;
    g *= 0.5;
  }
  return t;
}

vec3 dogrusal(vec3 c) { return pow(c, vec3(2.2)); }
vec3 srgb(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }

vec3 oklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  l = pow(l, 1.0 / 3.0); m = pow(m, 1.0 / 3.0); s = pow(s, 1.0 / 3.0);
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

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uCoz) / uCoz.y * uOlcek;
  float t = uZaman * 0.045;

  // İki kat bükülme: bantlar sıvı gibi akar
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(
    fbm(p + 2.6 * q + vec2(1.7, 9.2) + 0.7 * t),
    fbm(p + 2.6 * q + vec2(8.3, 2.8) - 0.6 * t));
  float f = fbm(p + 2.4 * r);

  // Metal parıltısı: ince, keskin bantlar
  float bant = 0.5 + 0.5 * sin(6.2831 * (f * 2.4 + 0.25 * r.x) + t * 3.0);
  float parilti = pow(bant, 9.0) * smoothstep(0.35, 0.8, f);

  vec3 L0 = oklab(dogrusal(uR0));
  vec3 L1 = oklab(dogrusal(uR1));
  vec3 L2 = oklab(dogrusal(uR2));
  vec3 L3 = oklab(dogrusal(uR3));

  vec3 c = mix(L0, L1, smoothstep(0.15, 0.75, f));
  c = mix(c, L2, smoothstep(0.35, 1.0, length(r) * 0.9) * bant);
  c = mix(c, L3, parilti * 0.85);

  vec3 renk = srgb(oklabTers(c));

  // Kenarlar taban rengine doğru kararır, yazı her yerde okunur kalır
  vec2 uv = gl_FragCoord.xy / uCoz;
  float vinyet = smoothstep(1.25, 0.25, length((uv - vec2(0.5, 0.55)) * vec2(1.1, 1.4)));
  renk = mix(uR0, renk, 0.35 + 0.65 * vinyet);

  // İnce kumlanma
  float k = h21(gl_FragCoord.xy + fract(uZaman) * 97.0) - 0.5;
  renk += k * uKum;

  gl_FragColor = vec4(renk, 1.0);
}
`;

function hex(h: string): [number, number, number] {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const METAL_MAVI = ["#1c1c28", "#2c3558", "#5d72ad", "#d3ddf7"] as const;
export const METAL_GECE = ["#10131f", "#1d2f63", "#3e6ae1", "#c4d3ff"] as const;

export default function SiviMetal({
  renkler = METAL_MAVI,
  olcek = 1.6,
  kum = 0.045,
  className = "",
}: {
  renkler?: readonly [string, string, string, string] | readonly string[];
  olcek?: number;
  kum?: number;
  className?: string;
}) {
  const tuval = useRef<HTMLCanvasElement>(null);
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
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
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
      gl!.uniform1f(uZaman, (zaman - baslangic) / 1000);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }

    function dongu(zaman: number) {
      kare = 0;
      if (!gorunur || document.hidden || azalt.matches) return;
      if (zaman - son >= 1000 / 30) {
        son = zaman;
        ciz(zaman);
      }
      kare = requestAnimationFrame(dongu);
    }

    function baslat() {
      if (azalt.matches) {
        ciz(baslangic + 20000);
        return;
      }
      if (!kare) kare = requestAnimationFrame(dongu);
    }

    const gozcu = new IntersectionObserver(([g]) => {
      gorunur = g.isIntersecting;
      if (gorunur) baslat();
    });
    gozcu.observe(c);
    const boyutGozcu = new ResizeObserver(() => {
      if (azalt.matches || !kare) ciz(azalt.matches ? baslangic + 20000 : performance.now());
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
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [r0, r1, r2, r3, kum, olcek]);

  return (
    <div
      aria-hidden
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 30% 20%, ${r2} 0%, ${r1} 40%, ${r0} 80%)`,
      }}
    >
      <canvas ref={tuval} className="block h-full w-full" />
    </div>
  );
}
