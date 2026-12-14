import { geometry, occluded, type Model, type Point } from "./quadrics";

type Screen = { x: number; y: number; depth: number; z: number };
type Mesh = ReturnType<typeof geometry>;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const azimuth = 0.86,
  elevation = 0.37;
const pi = Math.PI;

// Orthographic projection keeps a unit the same length on all three axes.
function render(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mesh: Mesh,
  m: Model,
  cut: boolean,
  yaw: number,
  pitch: number,
  zoom: number,
) {
  const { size, center, extent } = mesh;
  const co = Math.cos(yaw),
    si = Math.sin(yaw),
    ct = Math.cos(pitch),
    st = Math.sin(pitch);
  const scale =
    (Math.min((width - 48) * 0.405, (height - 16) * 0.405) * zoom) / size;
  const project = ([x, y, z]: Point): Screen => {
    const d = x * co + y * si;
    return {
      x: width / 2 + scale * (-x * si + y * co),
      y: height / 2 + scale * (st * d - ct * (z - center)),
      depth: scale * (ct * d + st * (z - center)),
      z,
    };
  };
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = "round";
  function line(a: Screen, b: Screen, color: string, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  function label(s: string, p: Screen, color: string) {
    ctx.font = '14px "Minecraft Rus",monospace';
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    p.y = clamp(p.y, 9, height - 9);
    p.x = clamp(p.x, 9, width - 9);
    ctx.strokeStyle = "#f7fcff";
    ctx.lineWidth = 4;
    ctx.strokeText(s, p.x, p.y);
    ctx.fillStyle = color;
    ctx.fillText(s, p.x, p.y);
  }
  const gap = Math.max(1, Math.ceil(size / 7)),
    edge = size * 1.24;
  for (let i = -Math.floor(edge / gap); i <= Math.floor(edge / gap); i++) {
    const x = i * gap;
    line(project([x, -edge, 0]), project([x, edge, 0]), "#5281a332", 0.8);
    line(project([-edge, x, 0]), project([edge, x, 0]), "#5281a332", 0.8);
  }
  const axis = size * 1.13;
  const labels: [string, Screen, string][] = [];
  for (let i = 0; i < 3; i++) {
    const along = (t: number) =>
      project([i === 0 ? t : 0, i === 1 ? t : 0, i === 2 ? t : 0]);
    const offset = i === 2 ? center : 0;
    const a = along(offset - axis),
      b = along(offset + axis),
      color = ["#17658a", "#13766b", "#725e94"][i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 32) continue;
    const dx = (b.x - a.x) / len,
      dy = (b.y - a.y) / len;
    line(a, b, color + "aa", 1.3);
    for (
      let tick = Math.ceil((offset - axis) / gap);
      tick <= Math.floor((offset + axis) / gap);
      tick++
    ) {
      const p = along(tick * gap);
      line(
        { ...p, x: p.x - 3 * dy, y: p.y + 3 * dx },
        { ...p, x: p.x + 3 * dy, y: p.y - 3 * dx },
        color + "b5",
      );
    }
    for (const sign of [-1, 1])
      line(
        b,
        {
          ...b,
          x: b.x - 7 * dx + sign * dy * 3,
          y: b.y - 7 * dy - sign * dx * 3,
        },
        color,
        1.6,
      );
    labels.push([
      "xyz"[i],
      { ...b, x: b.x + dx * 12, y: b.y + dy * 12 },
      color,
    ]);
  }

  const atLevel = (x: number, y: number) => project([x, y, m.h]);
  const e = extent;
  function drawPlane() {
    const corners = [
      atLevel(-e, -e),
      atLevel(e, -e),
      atLevel(e, e),
      atLevel(-e, e),
    ];
    ctx.beginPath();
    for (const p of corners) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = "#ffba5840";
    ctx.strokeStyle = "#c37629b0";
    ctx.lineWidth = 1.3;
    ctx.fill();
    ctx.stroke();
    for (let i = -Math.floor(e / gap); i <= Math.floor(e / gap); i++) {
      line(atLevel(i * gap, -e), atLevel(i * gap, e), "#c17d2f54", 0.8);
      line(atLevel(-e, i * gap), atLevel(e, i * gap), "#c17d2f54", 0.8);
    }
    ctx.fillStyle = "#bf641d";
    for (const p of corners) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  const faces: {
    p: Screen;
    q: Screen;
    r: Screen;
    s: Screen;
    depth: number;
    i: number;
    j: number;
    last: boolean;
    front: boolean;
  }[] = [];
  for (const sheet of mesh.sheets) {
    const rows = sheet.map((row) => row.map(project));
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < rows[j].length - 1; i++) {
        const p = rows[j][i],
          q = rows[j][i + 1],
          r = rows[j + 1][i + 1],
          s = rows[j + 1][i];
        faces.push({
          p,
          q,
          r,
          s,
          i,
          j,
          depth: (p.depth + q.depth + r.depth + s.depth) / 4,
          front: cut && (p.z + q.z + r.z + s.z - 4 * m.h) * st > 0,
          last: j === rows.length - 2,
        });
      }
  }
  // Painter's order handles the two disconnected sheets and the open rims.
  faces.sort((a, b) => Number(a.front) - Number(b.front) || a.depth - b.depth);
  let planePending = cut;
  for (const { p, q, r, s, i, j, last, front } of faces) {
    if (planePending && front) {
      drawPlane();
      planePending = false;
    }
    const ax = r.x - p.x,
      ay = r.y - p.y,
      az = r.depth - p.depth;
    const bx = s.x - q.x,
      by = s.y - q.y,
      bz = s.depth - q.depth;
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    const inv = (z < 0 ? -1 : 1) / (Math.hypot(x, y, z) || 1);
    const light = clamp((-x * 0.61 - y * 0.64 + z * 0.47) * inv, 0, 1);
    const rim = (1 - z * inv) ** 3;
    const shine = light ** 9;
    const c = clamp((height * 0.8 - p.y) / height, 0, 1);
    const lum = light * 0.65 + c * 0.35;
    const col =
      "rgb(" +
      Math.round(10 + 26 * lum + 58 * shine + 83 * rim) +
      "," +
      Math.round(44 + 102 * lum + 54 * shine + 77 * rim) +
      "," +
      Math.round(82 + 126 * lum + 40 * shine + 60 * rim) +
      ")";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.lineTo(r.x, r.y);
    ctx.lineTo(s.x, s.y);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    if (j % 2 === 0) line(p, q, "#c4f6ff9e", 0.9);
    if (i % 3 === 0) line(p, s, "#c4f6ff99", 0.9);
    if (last) line(r, s, "#e3faff", 1.6);
    if (i % 6 === 0 && j % 4 === 0) {
      ctx.fillStyle = "#e7fbff";
      ctx.fillRect(p.x - 1.25, p.y - 1.25, 2.5, 2.5);
    }
  }

  if (planePending) drawPlane();
  const direction: Point = [co * ct, si * ct, st];
  // Draw the exact analytic section independently of the mesh resolution.
  for (const path of mesh.lines) {
    const points = path.map(project);
    if (points.length === 1) {
      const p = points[0];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, 2 * pi);
      ctx.fillStyle = "#ff932f";
      ctx.fill();
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }
    const hidden = path.map((p) => occluded(m, p, direction, mesh.zMax));
    for (const back of [true, false]) {
      ctx.beginPath();
      let pen = false;
      for (let i = 1; i < points.length; i++) {
        if (hidden[i] !== back) {
          pen = false;
          continue;
        }
        if (!pen) ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        pen = true;
      }
      if (back) {
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = "#ffda98e6";
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#6836119e";
        ctx.stroke();
        ctx.strokeStyle = "#ff9d25";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.strokeStyle = "#fff2bd";
        ctx.lineWidth = 1.35;
        ctx.stroke();
      }
    }
    for (let i = 0; i < points.length; i += 12) {
      if (hidden[i]) continue;
      const p = points[i];
      ctx.fillStyle = "#fff";
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
  }
  for (const args of labels) label(...args);
}
export function makePlot(
  canvas: HTMLCanvasElement,
  initial: Model,
  withPlane: boolean,
) {
  const ctx = canvas.getContext("2d")!;
  let m = initial,
    cut = withPlane,
    mesh = geometry(m, cut);
  let yaw = azimuth,
    pitch = elevation,
    zoom = 1,
    spin = false;
  let width = 0,
    height = 0,
    raf = 0,
    last = 0;
  let pointer: number | null = null,
    prevX = 0,
    prevY = 0,
    vx = 0,
    vy = 0,
    lastMove = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function request() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(40, now - last);
    last = now;
    if (!width || !height) return;
    if (pointer === null) {
      if (spin) yaw += dt * 0.00036;
      yaw += vx * dt;
      pitch = clamp(pitch + vy * dt, -pi / 2, pi / 2);
      vx *= Math.exp(-dt / 150);
      vy *= Math.exp(-dt / 150);
    }
    render(ctx, width, height, mesh, m, cut, yaw, pitch, zoom);
    if (pointer === null && (spin || Math.abs(vx) + Math.abs(vy) > 0.000035))
      request();
  }
  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    request();
  });
  resize.observe(canvas);
  const ctl = new AbortController(),
    opt = { signal: ctl.signal };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      prevX = e.clientX;
      prevY = e.clientY;
      lastMove = e.timeStamp;
      vx = vy = 0;
    },
    opt,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (pointer !== e.pointerId) return;
      const dx = (prevX - e.clientX) * 0.009,
        dy = (e.clientY - prevY) * 0.009;
      const dt = Math.max(12, e.timeStamp - lastMove);
      yaw += dx;
      pitch = clamp(pitch + dy, -pi / 2, pi / 2);
      vx = clamp(dx / dt, -0.004, 0.004);
      vy = clamp(dy / dt, -0.004, 0.004);
      prevX = e.clientX;
      prevY = e.clientY;
      lastMove = e.timeStamp;
      request();
    },
    opt,
  );
  canvas.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      if (e.timeStamp - lastMove > 80 || reduce.matches) vx = vy = 0;
      request();
    },
    opt,
  );
  function magnify(by: number) {
    zoom = clamp(zoom * by, 0.55, 2.7);
    request();
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      magnify(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0016));
    },
    { ...opt, passive: false },
  );
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "+" || e.key === "=") magnify(1.15);
      else if (e.key === "-") magnify(1 / 1.15);
      else if (e.key === "ArrowLeft") yaw += 0.15;
      else if (e.key === "ArrowRight") yaw -= 0.15;
      else if (e.key === "ArrowUp") pitch = Math.min(pi / 2, pitch + 0.13);
      else if (e.key === "ArrowDown") pitch = Math.max(-pi / 2, pitch - 0.13);
      else return;
      e.preventDefault();
      vx = vy = 0;
      request();
    },
    opt,
  );
  return {
    update(next: Model, plane: boolean) {
      if (next === m && plane === cut) return;
      m = next;
      cut = plane;
      mesh = geometry(m, cut);
      request();
    },
    magnify,
    reset(top = false) {
      yaw = top ? -pi / 2 : azimuth;
      pitch = top ? pi / 2 : elevation;
      zoom = 1;
      vx = vy = 0;
      request();
    },
    rotate(value: boolean) {
      spin = value;
      request();
    },
    dispose() {
      ctl.abort();
      resize.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}
