import { pixelCap, usePrefs } from "../app/preferences";
import { anatomy, axonY, type Branch, type Voxel } from "./voxels";
import { neuronBase } from "./surface";
const w = 1170,
  h = 428;
export const cellKey = (x: number, y: number) =>
  Math.floor(y / 48) * 64 + Math.floor(x / 48);

function build(index: number, density: number) {
  const branches: Branch[] = [];
  const cubes = anatomy(index, true, branches);
  const buckets: Voxel[][] = [];
  const spatial = new Map<number, Voxel[]>();
  for (const v of cubes) {
    const cell = cellKey(v.x, v.y);
    if (!spatial.has(cell)) spatial.set(cell, []);
    spatial.get(cell)!.push(v);
    if (v.part !== 3 && (v.part !== 2 || Math.abs(v.y - axonY(v.x)) >= 6))
      continue;
    const bin =
      v.part === 3 ? 100 + Math.floor(v.phase / 10) : Math.floor(v.phase * 64);
    (buckets[bin] ??= []).push(v);
  }

  const layer = neuronBase(cubes, w, h, density);
  return { w, h, branches, cubes, buckets, spatial, layer, density };
}

// All subjects use the same geometry for a given lesson number. Bound
// backing-store memory to the current neuron and two immediate neighbours.
const cache = new Map<number, ReturnType<typeof build>>();
export function lessonNeuron(index: number) {
  const density = Math.min(
    pixelCap[usePrefs.getState().quality],
    devicePixelRatio * 1.5,
  );
  const model = cache.get(index);
  cache.delete(index);
  const current = model?.density === density ? model : build(index, density);
  cache.set(index, current);
  if (cache.size > 3) cache.delete(cache.keys().next().value!);
  return current;
}

// Paint small batches between frames. Opening early only finishes the remainder.
export function warmNeurons(indices: number[]) {
  let job = 0,
    frame = 0,
    next = 0;
  if (!indices.length) return;
  function schedule() {
    if (typeof window.requestIdleCallback === "function")
      job = window.requestIdleCallback(work);
    else frame = requestAnimationFrame(() => work());
  }
  function work(deadline?: IdleDeadline) {
    if (!deadline || deadline.timeRemaining() > 1) {
      if (lessonNeuron(indices[next]).layer.bake(600)) next++;
    }
    if (next < indices.length) schedule();
  }
  schedule();
  return () => {
    if (job) window.cancelIdleCallback(job);
    cancelAnimationFrame(frame);
  };
}
