import { pixelCap, usePrefs } from "../app/preferences";
import * as T from "three";
import { shell } from "./Shell";
import { smooth, clamp } from "../app/motion";

export function createGlobe(
  canvas: HTMLCanvasElement,
  glyphs: string[],
  enabled: boolean[],
  focus: (slot: number) => void,
  pick: (slot: number) => void,
) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const scene = new T.Scene();
  const { group, tiles, clock, dispose } = shell(glyphs, enabled);
  scene.add(group);
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 16);
  camera.position.z = 4.18;
  camera.updateMatrixWorld();
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : null;
  const draw2d = renderer ? null : canvas.getContext("2d");
  let handle = 0;
  function requestDraw() {
    if (!handle) handle = requestAnimationFrame(frame);
  }
  function resize() {
    requestDraw();
    const w = Math.round(
      canvas.clientWidth *
        Math.min(pixelCap[usePrefs.getState().quality], devicePixelRatio),
    );
    if (renderer) renderer.setSize(w, w, false);
    else canvas.width = canvas.height = w;
  }
  const unsub = usePrefs.subscribe((p, b) => {
    if (p.quality !== b.quality) resize();
    if (p.effects !== b.effects) resetMotion();
  });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  ray.firstHitOnly = true;
  const hits: T.Intersection[] = [];
  const original = new T.Matrix4();
  let pendingMove: PointerEvent | null = null;
  const meshes = tiles.map((p) => p.mesh);
  const stage = canvas.closest(".pieces")!;
  let pendingPick = -1,
    target = -1,
    over = -1,
    yaw = 0,
    pitch = 0,
    velocity = 0,
    home = false,
    down = false,
    dragged = false;
  let prevX = 0,
    prevY = 0,
    touchedAt = 0,
    offsetX = 0,
    offsetY = 0;
  const started = performance.now();
  let last = started;
  function resetMotion() {
    requestDraw();
    if (reduce.matches || !usePrefs.getState().effects) {
      velocity = offsetX = offsetY = 0;
      pendingMove = null;
      select(-1);
    }
  }
  reduce.addEventListener("change", resetMotion);
  function select(i: number) {
    requestDraw();
    if (target === i) return;
    target = i;
    const next = tiles[i]?.slot ?? -1;
    if (over === next) return;
    over = next;
    focus(over);
    canvas.style.cursor = over >= 0 && enabled[over] ? "pointer" : "grab";
  }
  function reset() {
    home = true;
    requestDraw();
    velocity = 0;
    offsetX = offsetY = 0;
  }
  function highlight(slot: number) {
    pendingMove = null;
    if (slot >= 0) reset();
    select(slot < 0 ? -1 : tiles.findIndex((t) => t.slot === slot));
  }
  function hit(e: PointerEvent) {
    requestDraw();
    const b = canvas.getBoundingClientRect();
    pointer.set(
      (2 * (e.clientX - b.left)) / b.width - 1,
      1 - (2 * (e.clientY - b.top)) / b.height,
    );
    const still = reduce.matches || !usePrefs.getState().effects;
    offsetX = still ? 0 : pointer.x;
    offsetY = still ? 0 : pointer.y;
    ray.setFromCamera(pointer, camera);
    hits.length = 0;
    const result = ray
      .intersectObjects(meshes, false, hits)
      .find((p) => p.point.z > 0);
    if (!result && target >= 0) {
      const selected = meshes[target];
      const offset = original.copy(selected.matrixWorld);
      selected.matrixWorld.copy(group.matrixWorld);
      const under = ray
        .intersectObject(selected, false)
        .some((p) => p.point.z > 0);
      selected.matrixWorld.copy(offset);
      if (under) return;
    }
    select(
      result ? meshes.indexOf(result.object as (typeof meshes)[number]) : -1,
    );
  }
  function press(e: PointerEvent) {
    if (!e.isPrimary) return;
    pendingPick = -1;
    pendingMove = null;
    canvas.setPointerCapture(e.pointerId);
    hit(e);
    prevX = e.clientX;
    prevY = e.clientY;
    down = true;
    dragged = false;
    home = false;
    velocity = 0;
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return;
    if (!down) {
      pendingMove = e;
      requestDraw();
      return;
    }
    const dx = e.clientX - prevX,
      dy = e.clientY - prevY;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    select(-1);
    canvas.style.cursor = "grabbing";
    velocity = (dx * 3) / canvas.clientWidth;
    yaw += velocity;
    pitch = Math.max(
      -1.1,
      Math.min(1.1, pitch + (dy * 3) / canvas.clientWidth),
    );
    prevX = e.clientX;
    prevY = e.clientY;
    touchedAt = performance.now();
  }
  function finish(e: PointerEvent) {
    if (!down || !e.isPrimary) return;
    down = false;
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
    pendingPick =
      e.type === "pointerup" && !dragged && enabled[over] ? over : -1;
    if (dragged || e.type === "pointercancel") leave();
    if (
      performance.now() - touchedAt > 85 ||
      reduce.matches ||
      !usePrefs.getState().effects
    )
      velocity = 0;
  }
  function activate() {
    const slot = pendingPick;
    pendingPick = -1;
    if (slot >= 0) pick(slot);
  }
  function leave() {
    pendingMove = null;
    if (!down) {
      select(-1);
      offsetX = offsetY = 0;
      canvas.style.cursor = "grab";
    }
  }
  canvas.addEventListener("click", activate);
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", finish);
  canvas.addEventListener("pointercancel", finish);
  canvas.addEventListener("pointerleave", leave);

  function project(p: T.Vector3) {
    const v = p.clone().applyMatrix4(group.matrixWorld).project(camera);
    return { x: (1 + v.x) / 2, y: (1 - v.y) / 2, z: v.z };
  }
  function fallback(c: CanvasRenderingContext2D) {
    const w = canvas.width;
    c.clearRect(0, 0, w, w);
    const faces = tiles.map((tile) => ({
      tile,
      center: project(
        tile.normal
          .clone()
          .applyQuaternion(tile.mesh.quaternion)
          .add(tile.mesh.position),
      ),
    }));
    faces.sort((a, b) => b.center.z - a.center.z);
    for (const { tile, center } of faces) {
      const { mesh, slot, heat, normal } = tile;
      if (normal.clone().applyQuaternion(group.quaternion).z < -0.24) continue;
      const outline = new Path2D();
      const pos = mesh.geometry.getAttribute("position");
      for (
        let i = pos.count - tile.outline.length * 18;
        i < pos.count;
        i += 18
      ) {
        const p = project(
          new T.Vector3()
            .fromBufferAttribute(pos, i)
            .applyQuaternion(mesh.quaternion)
            .add(mesh.position),
        );
        outline.lineTo(p.x * w, p.y * w);
      }
      outline.closePath();
      const gradient = c.createLinearGradient(0, 0, w * 0.55, w);
      gradient.addColorStop(0, enabled[slot] ? "#5798ce" : "#fff");
      gradient.addColorStop(1, enabled[slot] ? "#0a264e" : "#819eba");
      c.fillStyle = gradient;
      c.fill(outline);
      c.lineWidth = heat * 4 + 1.7;
      c.strokeStyle = heat > 0.2 ? "#0ecafc" : "#48648b";
      c.stroke(outline);
      if (slot >= 0) {
        c.save();
        c.clip(outline);
        c.font = "italic " + w * 0.07 + "px Georgia";
        c.fillStyle = enabled[slot] ? "white" : "#183359";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(glyphs[slot], center.x * w, center.y * w);
        c.restore();
      }
    }
  }
  function bounds(slot: number) {
    const box = canvas.getBoundingClientRect();
    const tile = tiles.find((p) => p.slot === slot);
    const p = tile
      ? project(
          tile.normal
            .clone()
            .applyQuaternion(tile.mesh.quaternion)
            .add(tile.mesh.position),
        )
      : { x: 0.5, y: 0.5 };
    const width = box.width * 0.49;
    return new DOMRect(
      box.left + box.width * p.x - width / 2,
      box.top + box.height * p.y - width / 2,
      width,
      width,
    );
  }
  function frame(now: number) {
    handle = 0;
    if (document.hidden || stage.hasAttribute("data-diving")) return;
    const { quality, effects } = usePrefs.getState();
    const still = reduce.matches || !effects;
    if (!still) requestDraw();
    const dt = clamp((now - last) / 1000) * 60;
    if (!still && dt < (quality === "eco" ? 1.85 : 0.78)) return;
    if (pendingMove) {
      hit(pendingMove);
      pendingMove = null;
    }
    last = now;
    const t = still ? 0 : (now - started) / 1000;
    const ready = still ? 1 : smooth(0.02, 1.12, t);
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 3) * 0.125);
    if (home) {
      yaw -= Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
      yaw *= 1 - k;
      pitch *= 1 - k;
      if (Math.abs(yaw) + Math.abs(pitch) < 0.001) home = false;
    } else if (!down && !still) {
      yaw += velocity * Math.min(3, dt);
      velocity *= Math.pow(0.91, dt);
    }
    group.rotation.set(
      pitch + 0.065 + 0.115 * Math.sin(t * 0.79) - offsetY * 0.04,
      yaw -
        0.12 +
        0.22 * Math.sin(t * 0.52) +
        offsetX * 0.04 +
        (1 - ready) * 1.16,
      -0.085 + 0.043 * Math.cos(t * 0.59),
      "YXZ",
    );
    group.scale.setScalar(0.69 + 0.31 * ready + 0.009 * Math.sin(t * 1.57));
    const separationPhase = t * 1.68;
    const step = Math.min(2, dt),
      damping = Math.pow(0.68, step);
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const { mesh, normal } = tile;
      const desired = i === target ? 1 : 0;
      if (
        still ||
        (Math.abs(desired - tile.heat) < 0.0001 &&
          Math.abs(tile.speed) < 0.0001)
      ) {
        tile.heat = desired;
        tile.speed = 0;
      } else {
        tile.speed += (desired - tile.heat) * 0.083 * step;
        tile.speed *= damping;
        tile.heat += tile.speed * step;
      }
      const heat = still ? 0 : clamp(tile.heat);
      mesh.material.uniforms.heat.value = clamp(tile.heat);
      const arrival =
        still || t > 1.14
          ? 1
          : smooth(0.03 + (i % 6) * 0.043, 0.92 + (i % 6) * 0.043, t);
      const separation = still
        ? 0
        : 0.47 * (1 - arrival) + 0.006 * Math.sin(separationPhase + i * 42);
      mesh.rotation.set(
        heat * (-0.235 - offsetY * 0.14),
        heat * (0.18 + offsetX * 0.16),
        heat * 0.055,
      );
      mesh.position
        .copy(normal)
        .applyQuaternion(mesh.quaternion)
        .negate()
        .addScaledVector(
          normal,
          1 + separation + (still ? 0 : tile.heat * 0.21),
        );
      mesh.position.x += heat * (0.056 + 0.034 * offsetX);
      mesh.position.y += heat * (0.077 + 0.035 * offsetY);
    }
    clock.value = still ? -1 : t;
    if (renderer) renderer.render(scene, camera);
    else if (draw2d) {
      group.updateMatrixWorld(true);
      fallback(draw2d);
    }
  }
  document.addEventListener("visibilitychange", requestDraw);
  return {
    reset,
    highlight,
    bounds,
    stop() {
      document.removeEventListener("visibilitychange", requestDraw);
      cancelAnimationFrame(handle);
      unsub();
      reduce.removeEventListener("change", resetMotion);
      observer.disconnect();
      canvas.removeEventListener("click", activate);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", finish);
      canvas.removeEventListener("pointercancel", finish);
      canvas.removeEventListener("pointerleave", leave);
      dispose();
      renderer?.dispose();
    },
  };
}
