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

function sprite(
  pen: CanvasRenderingContext2D,
  shade: number,
  x: number,
  y: number,
  size: number,
) {
  pen.drawImage(
    spriteSheet(),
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

// The depth-sorted image is independent of pointer state and pulse time.
export function neuronBase(
  cubes: Voxel[],
  w: number,
  h: number,
  density: number,
) {
  const base = document.createElement("canvas");
  base.width = Math.round(w * density);
  base.height = Math.round(h * density);
  const still = base.getContext("2d")!;
  still.scale(density, density);
  let cursor = 0;
  function bake(limit = cubes.length) {
    const stop = Math.min(cursor + limit, cubes.length);
    while (cursor < stop) {
      const v = cubes[cursor++];
      sprite(still, v.shade, v.x, v.y, v.s * 1.29);
    }
    return cursor === cubes.length;
  }
  return { base, bake };
}

export function neuronSurface(
  el: HTMLCanvasElement,
  cubes: Voxel[],
  w: number,
  h: number,
  density: number,
  layer = neuronBase(cubes, w, h, density),
) {
  const c = el.getContext("2d")!,
    light = glowSprite();
  const { base, bake } = layer;
  bake();
  el.width = base.width;
  el.height = base.height;
  c.scale(density, density);
  // Keep the soma, cursor trail and far branch pulses in separate patches.
  // The small map cells can move their actual pixels, so restore them whole.
  const regions =
    w > h
      ? Array.from({ length: 4 }, () => ({
          left: w,
          top: h,
          right: 0,
          bottom: 0,
        }))
      : null;
  function changed(x: number, y: number, r: number) {
    if (!regions) return;
    const patch = regions[Math.max(0, Math.min(3, Math.floor(x / 300)))];
    patch.left = Math.min(patch.left, x - r);
    patch.right = Math.max(patch.right, x + r);
    patch.top = Math.min(patch.top, y - r);
    patch.bottom = Math.max(patch.bottom, y + r);
  }
  function paint(
    pen: CanvasRenderingContext2D,
    v: Voxel,
    shade: number,
    x = v.x,
    y = v.y,
    size = v.s * 1.29,
  ) {
    if (regions) changed(x, y, size / 2);
    sprite(pen, shade, x, y, size);
  }
  let first = true;
  function restore() {
    if (first || !regions) {
      first = false;
      c.clearRect(0, 0, w + 1, h + 1);
      c.drawImage(base, 0, 0, base.width / density, base.height / density);
      return;
    }
    // Work in backing pixels so a fractional DPR cannot blur the cached edges.
    c.save();
    c.resetTransform();
    for (const patch of regions) {
      if (patch.right <= patch.left) continue;
      const x = Math.max(0, Math.floor(patch.left * density) - 1);
      const y = Math.max(0, Math.floor(patch.top * density) - 1);
      const width =
        Math.min(base.width, Math.ceil(patch.right * density) + 1) - x;
      const height =
        Math.min(base.height, Math.ceil(patch.bottom * density) + 1) - y;
      if (width > 0 && height > 0) {
        c.clearRect(x, y, width, height);
        c.drawImage(base, x, y, width, height, x, y, width, height);
      }
      patch.left = w;
      patch.top = h;
      patch.right = patch.bottom = 0;
    }
    c.restore();
  }
  function aura(x: number, y: number, r: number, power: number) {
    changed(x, y, r);
    c.globalAlpha = power;
    c.drawImage(light, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }
  return { c, paint, restore, aura };
}
