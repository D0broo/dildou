import { pixelCap, usePrefs } from "../app/preferences";
import { useApp } from "../app/model";
import * as T from "three";
import { shell } from "./Shell";
import { globeContext } from "./globeCanvas";
import { veins } from "./Puzzle";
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
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 16);
  camera.position.z = 4.18;
  camera.updateMatrixWorld();
  const context = globeContext();
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : null;
  const draw2d = renderer ? null : canvas.getContext("2d");
  const { group, tiles, clock, dispose } = shell(glyphs, enabled, !!renderer);
  scene.add(group);
  const stage = canvas.closest<HTMLElement>(".pieces")!;
  let handle = 0,
    inView = true,
    paused = false,
    disposed = false;
  let rect: DOMRect | undefined;
  let interactiveUntil = 0;
  function requestDraw() {
    if (!handle && !paused && !disposed) handle = requestAnimationFrame(frame);
  }
  function interact() {
    interactiveUntil = performance.now() + 580;
    requestDraw();
  }
  function invalidateRect() {
    rect = undefined;
  }
  function resize() {
    invalidateRect();
    if (paused) return;
    requestDraw();
    const w = Math.round(
      canvas.clientWidth *
        Math.min(pixelCap[usePrefs.getState().quality], devicePixelRatio),
    );
    if (!w || (canvas.width === w && canvas.height === w)) return;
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
    dragScale = 0,
    offsetX = 0,
    offsetY = 0;
  let last = 0,
    elapsed = 0;
  function syncVisibility() {
    if (disposed) return;
    const next = document.hidden || !inView || !!useApp.getState().panel;
    if (next === paused) return;
    paused = next;
    stage.toggleAttribute("data-paused", paused);
    invalidateRect();
    if (paused) {
      cancelAnimationFrame(handle);
      handle = last = 0;
      down = dragged = false;
      velocity = 0;
      pendingPick = -1;
      leave();
    } else resize();
  }
  const unwatchPanel = useApp.subscribe((s, old) => {
    if (s.panel !== old.panel) syncVisibility();
    if (s.lang !== old.lang) invalidateRect();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncVisibility();
  });
  visibility.observe(canvas);
  syncVisibility();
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
    if (target === i) return;
    requestDraw();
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
    interact();
    if (slot >= 0) reset();
    select(slot < 0 ? -1 : tiles.findIndex((t) => t.slot === slot));
  }
  function hit(e: PointerEvent) {
    const b = (rect ??= canvas.getBoundingClientRect());
    if (!b.width || !b.height) return;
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
    if (!e.isPrimary || paused) return;
    interact();
    pendingPick = -1;
    pendingMove = null;
    canvas.setPointerCapture(e.pointerId);
    rect = canvas.getBoundingClientRect();
    dragScale = 3 / Math.max(1, rect.width);
    hit(e);
    prevX = e.clientX;
    prevY = e.clientY;
    touchedAt = e.timeStamp;
    down = true;
    dragged = false;
    home = false;
    velocity = 0;
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary || paused) return;
    interact();
    if (!down) {
      pendingMove = e;
      return;
    }
    const dx = e.clientX - prevX,
      dy = e.clientY - prevY;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    if (!dragged) {
      dragged = true;
      select(-1);
      canvas.style.cursor = "grabbing";
    }
    const delta = dx * dragScale;
    const ms = Math.max(1, e.timeStamp - touchedAt);
    // Keep release speed independent of the mouse polling rate.
    velocity +=
      ((delta * (1000 / 60)) / ms - velocity) * (1 - Math.exp(-ms / 32));
    yaw += delta;
    pitch = Math.max(-1.1, Math.min(1.1, pitch + dy * dragScale));
    prevX = e.clientX;
    prevY = e.clientY;
    touchedAt = e.timeStamp;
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
      e.type === "pointercancel" ||
      e.timeStamp - touchedAt > 85 ||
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
    invalidateRect();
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
  // Project each border into the same scratch buffer on the Canvas 2D path.
  const faces = draw2d
    ? tiles.map((tile) => ({ tile, center: new T.Vector3() }))
    : [];
  // Bake the fine circuits once for software rendering.
  const circuits = draw2d
    ? glyphs.map((_, i) => {
        const sheet = document.createElement("canvas");
        sheet.width = sheet.height = 300;
        const ink = sheet.getContext("2d")!;
        ink.strokeStyle = "#9be5ff66";
        ink.lineWidth = 1.3;
        ink.fillStyle = "#b8faff";
        for (const { line, fork, node } of veins(i)) {
          ink.stroke(new Path2D(line + fork));
          const [x, y] = node.split(" ").map(Number);
          ink.fillRect(x - 2, y - 2, 4, 4);
        }
        return sheet;
      })
    : [];
  const viewProjection = new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const mvp = new T.Matrix4(),
    scratch = new T.Vector3();
  function fallback(c: CanvasRenderingContext2D) {
    const w = canvas.width;
    c.clearRect(0, 0, w, w);
    for (const { tile, center } of faces)
      center
        .copy(tile.normal)
        .applyMatrix4(tile.mesh.matrixWorld)
        .applyMatrix4(viewProjection);
    faces.sort((a, b) => b.center.z - a.center.z);
    const pale = c.createLinearGradient(0, 0, w * 0.55, w);
    pale.addColorStop(0, "#fff");
    pale.addColorStop(1, "#819eba");
    const blue = c.createRadialGradient(
      w * 0.33,
      w * 0.28,
      0,
      w * 0.33,
      w * 0.28,
      w * 0.64,
    );
    blue.addColorStop(0, "#51c0ff");
    blue.addColorStop(0.22, "#2a66a0");
    blue.addColorStop(1, "#061831");
    for (const { tile, center } of faces) {
      const { mesh, slot, heat, normal } = tile;
      if (scratch.copy(normal).applyQuaternion(group.quaternion).z < -0.24)
        continue;
      mvp.multiplyMatrices(viewProjection, mesh.matrixWorld);
      c.beginPath();
      for (const point of tile.border) {
        scratch.copy(point).applyMatrix4(mvp);
        c.lineTo((1 + scratch.x) * w * 0.5, (1 - scratch.y) * w * 0.5);
      }
      c.closePath();
      c.fillStyle = enabled[slot] ? blue : pale;
      c.fill();
      c.lineWidth = heat * 4 + 1.7;
      c.strokeStyle = heat > 0.2 ? "#0ecafc" : "#48648b";
      c.stroke();
      if (slot >= 0) {
        c.save();
        c.clip();
        const x = (1 + center.x) * w * 0.5,
          y = (1 - center.y) * w * 0.5;
        const size = w * 0.46;
        c.drawImage(circuits[slot], x - size / 2, y - size / 2, size, size);
        c.font = "italic " + w * 0.07 + "px Georgia";
        c.fillStyle = enabled[slot] ? "white" : "#183359";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(glyphs[slot], x, y);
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
    if (paused || stage.hasAttribute("data-diving")) return;
    const { quality, effects } = usePrefs.getState();
    const still = reduce.matches || !effects;
    if (!still) requestDraw();
    const ms = last ? now - last : 1000 / 60;
    const interactive =
      down ||
      pendingMove ||
      home ||
      Math.abs(velocity) > 0.001 ||
      now < interactiveUntil;
    // Only limit idle motion. A 144 Hz screen has just 6.94 ms between inputs.
    if (
      !still &&
      elapsed > 1.2 &&
      !interactive &&
      ms < (quality === "eco" ? 30 : 13)
    )
      return;
    const dt = Math.min(3, ms * 0.06);
    if (pendingMove) {
      hit(pendingMove);
      pendingMove = null;
    }
    last = now;
    elapsed = still ? 1.2 : elapsed + dt / 60;
    const t = still ? 0 : elapsed;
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
      tile.state.y = clamp(tile.heat);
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
  document.addEventListener("visibilitychange", syncVisibility);
  window.addEventListener("scroll", invalidateRect, true);
  window.addEventListener("resize", invalidateRect);
  return {
    reset,
    highlight,
    bounds,
    stop() {
      disposed = paused = true;
      canvas.style.removeProperty("cursor");
      document.removeEventListener("visibilitychange", syncVisibility);
      window.removeEventListener("scroll", invalidateRect, true);
      window.removeEventListener("resize", invalidateRect);
      visibility.disconnect();
      unwatchPanel();
      delete stage.dataset.paused;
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
      renderer?.resetState();
      renderer?.dispose();
    },
  };
}
