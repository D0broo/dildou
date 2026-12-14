import type { BufferGeometry, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";
export { acceleratedRaycast } from "three-mesh-bvh";

// Preserve the index order used by the tile outlines and GLTF sampler.
export function indexSurface(geometry: BufferGeometry) {
  const options = { indirect: true, maxLeafTris: 10 };
  geometry.boundsTree ??= new MeshBVH(geometry, options);
  return geometry;
}

// The same oblique plane in model space drives clicks and both shaders.
const slope = 0.47,
  level = 0.2;
export function zoneAt({ x, y, z }: Vector3) {
  return y + slope * x + level < 0 ? 2 : Number(z >= 0);
}
export const zoneGLSL = `float divider(vec3 p) {return p.y+${slope}*p.x+${level};}`;
