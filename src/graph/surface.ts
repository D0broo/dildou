import { spriteSheet, type Voxel } from "./voxels";

// A single soft sprite is reused by all illuminated branch tips.
let glow: HTMLCanvasElement | undefined;
function glowSprite() {
  if (glow) return glow;
  glow = document.createElement("canvas");
  glow.width = glow.height = 128;
  const pen = glow.getContext("2d")!;
  const g = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.18, "#d5ffff");
  g.addColorStop(0.39, "#40deffbf");
  g.addColorStop(1, "#007dff00");
  pen.fillStyle = g;
  pen.fillRect(0, 0, 128, 128);
  return glow;
}

export function neuronSurface(
  el: HTMLCanvasElement,
  cubes: Voxel[],
  w: number,
  h: number,
  density: number,
) {
  const c = el.getContext("2d")!;
  const sheet = spriteSheet(),
    light = glowSprite();
  const base = document.createElement("canvas");
  base.width = el.width = Math.round(w * density);
  base.height = el.height = Math.round(h * density);
  const still = base.getContext("2d")!;
  still.scale(density, density);
  c.scale(density, density);
  function paint(
    pen: CanvasRenderingContext2D,
    v: Voxel,
    shade: number,
    x = v.x,
    y = v.y,
    size = v.s * 1.29,
  ) {
    pen.drawImage(
      sheet,
      shade * 32,
      0,
      32,
      32,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
  }
  for (const v of cubes) paint(still, v, v.shade);
  function restore() {
    c.clearRect(0, 0, w + 1, h + 1);
    c.drawImage(base, 0, 0, base.width / density, base.height / density);
  }
  function aura(x: number, y: number, r: number, power: number) {
    c.globalAlpha = power;
    c.drawImage(light, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }
  return { c, paint, restore, aura };
}
