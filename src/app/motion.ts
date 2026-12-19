import { usePrefs, detail, pixelCap } from "./preferences";
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function smooth(a: number, b: number, time: number) {
  const f = clamp((time - a) / (b - a));
  return f * f * (3 - 2 * f);
}

export function layer(name: string, limitResolution = false) {
  const canvas = document.createElement("canvas");
  canvas.className = name;
  canvas.setAttribute("aria-hidden", "true");
  const { quality } = usePrefs.getState();
  const w = innerWidth,
    h = innerHeight;
  // Flying particles and fog are transient. Keep the full-detail setting
  // and the persistent diagram independent of this fill-rate budget.
  const budget = quality === "eco" ? 1_300_000 : 2_300_000;
  const ratio = Math.min(
    pixelCap[quality],
    devicePixelRatio,
    limitResolution && quality !== "high"
      ? Math.sqrt(budget / (w * h))
      : Infinity,
  );
  canvas.width = Math.ceil(w * ratio);
  canvas.height = Math.ceil(h * ratio);
  canvas.style.cssText =
    "pointer-events:none;position:fixed;inset:0;width:100%;height:100%;z-index:9";
  const c = canvas.getContext("2d")!;
  c.scale(ratio, ratio);
  document.body.append(canvas);
  return { canvas, c, w, h };
}
// Project an accelerating field of ice particles along the camera's optical axis.
export function cameraPass(c: CanvasRenderingContext2D, w: number, h: number) {
  const { quality, effects, night } = usePrefs.getState(),
    power = effects / 100;
  const span = Math.hypot(w, h) * 0.58;
  // Cache the soft edge instead of rasterizing a viewport-sized gradient
  // with a different center for each frame of the camera move.
  const edge = document.createElement("canvas");
  edge.width = edge.height = 512;
  const ink = edge.getContext("2d")!;
  const vignette = ink.createRadialGradient(256, 256, 32, 256, 256, 128);
  vignette.addColorStop(0, "#0f294900");
  vignette.addColorStop(1, night ? "#010612cc" : "#0c3f745c");
  ink.fillStyle = vignette;
  ink.fillRect(0, 0, 512, 512);
  const dust = Array.from(
    { length: Math.round(102 * detail[quality] * power) },
    (_, j) => {
      const a = 2.39996 * j;
      return { u: Math.cos(a), v: Math.sin(a), z: (j * 0.33173) % 1 };
    },
  );
  return (x: number, y: number, t: number) => {
    if (t >= 1 || !power) return;
    c.save();
    const fade = Math.sin(t * Math.PI) * power;
    c.globalAlpha = fade;
    const factor = 128 / span;
    c.drawImage(
      edge,
      256 - x * factor,
      256 - y * factor,
      w * factor,
      h * factor,
      0,
      0,
      w,
      h,
    );
    c.strokeStyle = night ? "#91f4ff" : "#ffffff";
    for (const d of dust) {
      const z = (d.z + t * t * 1.4) % 1;
      const r = (span * 0.035) / Math.max(0.024, 1 - z),
        end = r * (1 + t * t * 0.37);
      c.globalAlpha = fade * z * 0.85;
      c.lineWidth = 0.5 + z * z * 1.75;
      c.beginPath();
      c.moveTo(x + r * d.u, y + r * d.v);
      c.lineTo(x + end * d.u, y + end * d.v);
      c.stroke();
    }
    c.restore();
  };
}
