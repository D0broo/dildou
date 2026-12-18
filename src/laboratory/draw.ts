import {
  add,
  scale,
  transpose,
  transform,
  product,
  eye,
  dot,
  type Vec,
  type Mat,
} from "./algebra";
import {
  colors,
  transformAt,
  type Geometry,
  type Experiment,
  type Curves,
} from "./experiments";
import { fmt, clamp } from "./expression";

type C = CanvasRenderingContext2D;
function path(
  c: C,
  v: Mat,
  stroke: string,
  width = 1,
  fill = "",
  closed = false,
) {
  if (!v.length) return;
  c.beginPath();
  c.moveTo(v[0][0], v[0][1]);
  for (let i = 1; i < v.length; i++) c.lineTo(v[i][0], v[i][1]);
  if (closed) c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function dotAt(c: C, p: Vec, color: string, r = 5) {
  c.beginPath();
  c.arc(p[0], p[1], r, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = "white";
  c.lineWidth = 1.7;
  c.stroke();
}
function label(
  c: C,
  p: Vec,
  text: string,
  color: string,
  align: CanvasTextAlign = "center",
) {
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(text, p[0], p[1]);
}
function arrow(c: C, a: Vec, b: Vec, color: string, text: string, w = 2) {
  const p = add(b, a, -1),
    len = Math.hypot(p[0], p[1]);
  if (len < 2) return;
  const x = p[0] / len,
    y = p[1] / len;
  path(c, [a, b], color, w);
  path(
    c,
    [
      [b[0] - 8 * x + y * 4, b[1] - 8 * y - x * 4],
      b,
      [b[0] - 8 * x - y * 4, b[1] - 8 * y + x * 4],
    ],
    color,
    1,
    color,
    true,
  );
  label(c, [b[0] + x * 14, b[1] + y * 14], text, color);
}
const ink = (dark: boolean) => (dark ? "#d3edfe" : "#294b64");
export function cutLevel(s: Experiment, g: Geometry) {
  const center = g.q.center;
  const middle = transform(g.q.axes(s.phase), scale(center, 1 - s.phase));
  return middle[s.plane] + s.cut * (g.mesh?.span ?? 1);
}
export function draw3(
  c: C,
  w: number,
  h: number,
  s: Experiment,
  g: Geometry,
  night: boolean,
) {
  const { yaw, pitch, zoom, grid, axes } = s.view;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const { q, mesh } = g;
  const palette = night
    ? ["#72dcff", "#ffb86d", "#c3a6ff"]
    : ["#0167ac", "#d56614", "#7857b0"];
  const frame = [
    [cy, -sy, 0],
    [sy * sp, cy * sp, -cp],
    [sy * cp, cy * cp, sp],
  ];
  const basis = eye(3),
    tr = transformAt(g.matrix, s.phase);
  const span =
    mesh?.span ??
    (s.tab === 4
      ? Math.max(
          0.5,
          ...[
            g.u,
            g.v,
            ...(s.layers[0] ? [g.sum] : []),
            ...(s.layers[1] ? [g.normal] : []),
          ].map((v) => Math.hypot(...v)),
        )
      : Math.max(
          1.7,
          ...transpose(g.matrix).map((v) => Math.hypot(...v)),
          Math.hypot(...transform(g.matrix, [1, 1, 1])),
        ));
  const origin = mesh
    ? transform(q.axes(s.phase), scale(q.center, 1 - s.phase))
    : [0, 0, 0];
  const unit =
    (Math.min(w * 0.43, h * (s.tab === 0 ? 0.48 : 0.435)) * zoom) / span;
  const project = (v: Vec): Vec => {
    const d = add(v, origin, -1);
    return [
      w / 2 + unit * dot(frame[0], d),
      h * 0.51 + unit * dot(frame[1], d),
      dot(frame[2], d),
    ];
  };
  const center = project(origin);
  const tone = ink(night);
  const soft = night ? "#80c9ec41" : "#4b779538";
  const segment = (a: Vec, b: Vec, col = soft, width = 1) =>
    path(c, [project(a), project(b)], col, width);
  c.lineJoin = "round";
  c.lineCap = "round";
  const floor = origin[2] - 0.76 * span;
  if (grid) {
    const sz = span * 1.7,
      dx = span / 7;
    c.save();
    const gradient = c.createRadialGradient(
      center[0],
      h * 0.76,
      10,
      center[0],
      h * 0.76,
      unit * sz,
    );
    gradient.addColorStop(0, night ? "#8bc8ed66" : "#578cbf70");
    gradient.addColorStop(0.65, night ? "#8bc8ed38" : "#6294b541");
    gradient.addColorStop(1, "#789cb300");
    c.strokeStyle = gradient;
    c.lineWidth = 1;
    c.beginPath();
    for (let i = -13; i <= 13; i++) {
      for (const j of [0, 1]) {
        const a = [origin[0], origin[1], floor];
        a[j] += i * dx;
        a[1 - j] -= sz;
        const b = a.slice();
        b[1 - j] += sz * 2;
        const x = project(a),
          y = project(b);
        c.moveTo(x[0], x[1]);
        c.lineTo(y[0], y[1]);
      }
    }
    c.stroke();
    const foot = project([origin[0], origin[1], floor]);
    c.translate(foot[0], foot[1]);
    c.scale(1, 0.12 + Math.abs(sp) * 0.8);
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, span * unit * 0.87);
    shadow.addColorStop(0, night ? "#36c6ff42" : "#27568c4a");
    shadow.addColorStop(1, "#23789800");
    c.fillStyle = shadow;
    c.fillRect(-w, -h, w * 2, h * 2);
    c.restore();
  }
  const labels =
    s.tab !== 0 || s.phase === 0
      ? ["x", "y", "z"]
      : s.phase === 1
        ? ["u", "v", "w"]
        : ["x′", "y′", "z′"];
  c.font = '15px "Minecraft Rus",monospace';
  if (axes) {
    const L = Math.min(
      span * 1.04,
      ((Math.min(w, h) * 0.49 - 18) / unit) * zoom,
    );
    for (let i = 0; i < 3; i++) {
      const axis = basis[i],
        o = [0, 0, 0];
      c.setLineDash([3, 5]);
      segment(o, scale(axis, -L), soft, 1.45);
      c.setLineDash([]);
      const start = project(o),
        end = project(scale(axis, L));
      arrow(c, start, end, tone, labels[i], 1.25);
      const tick =
        10 ** Math.floor(Math.log10(L)) *
        (L / 10 ** Math.floor(Math.log10(L)) < 2 ? 0.5 : 1);
      for (let n = tick; n < 0.95 * L; n += tick) {
        const p = project(scale(axis, n));
        path(
          c,
          [
            [p[0] - 2, p[1] - 2],
            [p[0] + 2, p[1] + 2],
          ],
          tone,
        );
      }
    }
  }
  if (s.tab === 4) {
    const { u, v, normal, sum } = g;
    if (s.layers[2])
      path(
        c,
        [[0, 0, 0], u, sum, v].map(project),
        palette[0],
        1,
        "#20bdda33",
        true,
      );
    if (s.layers[0])
      arrow(c, center, project(sum), night ? "#68ffcf" : "#007e7a", "a+b");
    if (s.layers[1]) arrow(c, center, project(normal), palette[2], "a×b");
    arrow(c, center, project(u), palette[0], "a", 3);
    arrow(c, center, project(v), palette[1], "b", 3);
    dotAt(c, center, tone, 3);
    return;
  }
  if (s.tab === 2) {
    const columns = transpose(tr);
    for (const a of [0, 1, 2]) {
      const b = (a + 1) % 3;
      for (const t of [0, 1]) {
        const u = scale(columns[(a + 2) % 3], t);
        path(
          c,
          [
            u,
            add(u, columns[a]),
            add(add(u, columns[a]), columns[b]),
            add(u, columns[b]),
          ].map(project),
          palette[a],
          1.45,
          palette[a] + "27",
          true,
        );
      }
    }
    columns.forEach((v, i) =>
      arrow(c, center, project(v), palette[i], "e" + (i + 1), 3),
    );
    return;
  }
  if (!mesh) return;
  const rotation = product(q.axes(s.phase), transpose(q.q));
  if (!mesh.patches.length) {
    if (q.rank === 2 && !q.rhs) {
      const u = transpose(rotation)[q.zero[0]];
      segment(add(origin, u, -span), add(origin, u, span), palette[0], 3);
    }
    if (q.rank === 3 && !q.rhs) dotAt(c, center, palette[0], 6);
    return;
  }
  const section = s.layers[0],
    cut = cutLevel(s, g),
    axis = s.plane;
  const pointOnPlane = (x: number, y: number) => {
    const a = origin.slice();
    a[axis] = cut;
    a[(axis + 1) % 3] += x * span;
    a[(axis + 2) % 3] += y * span;
    return a;
  };
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => project(pointOnPlane(x * 0.96, y * 0.96)));
  if (section) {
    path(
      c,
      corners,
      night ? "#f8c08499" : "#c3773590",
      1,
      night ? "#ffba5a17" : "#ffd89e35",
      true,
    );
    for (let i = -6; i <= 6; i++)
      for (const swap of [true, false]) {
        const pt = (x: number) =>
          swap ? pointOnPlane(x, i * 0.14) : pointOnPlane(i * 0.14, x);
        segment(pt(-0.96), pt(0.96), "#d880352e");
      }
  }
  type Tile = { p: Mat; z: number; shade: number; edge: boolean };
  const faces: Tile[] = [],
    contour: Mat[] = [];
  const sun = [-0.42, -0.38, 0.8];
  for (const patch of mesh.patches) {
    const world = patch.points.map((row) =>
      row.map((p) => add(origin, transform(rotation, p))),
    );
    const pts = world.map((row) => row.map(project));
    for (let i = 1; i < pts.length; i++)
      for (let j = 1; j < pts[i].length; j++) {
        const p = [pts[i - 1][j - 1], pts[i - 1][j], pts[i][j], pts[i][j - 1]];
        const v = [
          world[i - 1][j - 1],
          world[i - 1][j],
          world[i][j],
          world[i][j - 1],
        ];
        const a = add(v[2], v[0], -1),
          b = add(v[3], v[1], -1);
        const normal = [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ];
        const mag = Math.hypot(...normal) || 1;
        const dir = dot(frame[2], normal) / mag;
        const intensity =
          0.37 +
          ((0.31 * dot(sun, normal)) / mag) * (dir < 0 ? -1 : 1) +
          0.3 * (1 - Math.abs(dir)) +
          (0.19 * (v[0][2] - origin[2])) / span;
        faces.push({
          p,
          z: (p[0][2] + p[2][2]) / 2,
          shade: clamp(intensity, 0, 1),
          edge: i === 1 || i === pts.length - 1,
        });
        if (section) {
          const hits: Mat = [];
          for (let e = 0; e < 4; e++) {
            const next = (e + 1) % 4,
              x = v[e][axis] - cut,
              y = v[next][axis] - cut;
            if (x < 0 !== y < 0)
              hits.push(add(p[e], add(p[next], p[e], -1), x / (x - y)));
          }
          if (hits.length >= 2) contour.push(hits);
        }
      }
  }
  faces.sort((a, b) => a.z - b.z);
  for (const { p, shade: l, edge, z } of faces) {
    const color =
      "hsla(" +
      (212 - 29 * l) +
      ", " +
      (76 + 16 * l) +
      "%, " +
      (20 + 49 * l + (night ? 5 : 0)) +
      "%, " +
      (z > 0 ? 0.87 : 0.76) +
      ")";
    path(
      c,
      p,
      s.layers[1] ? (edge ? "#cefdffd9" : "#cbf8ff8c") : color,
      s.layers[1] && edge ? 1.18 : 0.73,
      color,
      true,
    );
  }
  if (axes) {
    // A separate orientation key stays legible when the surface hides the axes.
    const R = w > 480 ? 29 : 18;
    const corner = [R + 15, h - R - (w > 480 ? 54 : 30)];
    c.save();
    c.font = (w > 480 ? 13 : 11) + 'px "Minecraft Rus",monospace';
    for (let i = 0; i < 3; i++) {
      const x = frame[0][i],
        y = frame[1][i],
        col = palette[i];
      path(c, [corner, [corner[0] + x * R, corner[1] + y * R]], col, 1.9);
      label(
        c,
        [corner[0] + x * (R + 8), corner[1] + y * (R + 8)],
        labels[i],
        col,
      );
    }
    dotAt(c, corner, tone, 3);
    c.restore();
  }
  if (section) {
    c.setLineDash([4, 5]);
    path(c, corners, night ? "#ffcb898c" : "#c07a3d99", 1, "", true);
    c.setLineDash([]);
    c.beginPath();
    for (const [a, b] of contour) {
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
    }
    c.strokeStyle = "#fff5dc";
    c.lineWidth = 4.5;
    c.stroke();
    c.strokeStyle = "#fc8d2d";
    c.lineWidth = 2.6;
    c.stroke();
    if (contour.length) {
      const list = contour.flat();
      for (const sign of [-1, 1])
        dotAt(
          c,
          list.reduce((a, b) => (sign * a[0] > sign * b[0] ? a : b)),
          "#ff8b21",
          4,
        );
    }
  }
}

export function plane(
  w: number,
  h: number,
  s: Experiment,
  g: Geometry,
  gfn: (v: number) => number,
) {
  const matrix = s.tab === 2;
  const integral = s.tab === 3;
  const center = integral ? (s.b + s.a) / 2 : 0;
  const limit = matrix
    ? Math.max(3, ...g.matrix.map((r) => Math.abs(r[0]) + Math.abs(r[1]) + 1))
    : integral
      ? Math.max(1, Math.abs(s.b - s.a) * 0.9)
      : 5;
  let hi = matrix ? limit : 3.5,
    lo = -hi;
  if (integral) {
    const samples = Array.from({ length: 41 }, (_, i) =>
      gfn(s.a + ((s.b - s.a) * i) / 40),
    ).filter((x) => isFinite(x) && Math.abs(x) < 1e5);
    hi = Math.max(1, ...samples);
    lo = Math.min(0, ...samples);
  }
  const sx = (s.view.zoom * (matrix ? Math.min(w, h) * 0.5 : w * 0.47)) / limit;
  let sy = integral ? (s.view.zoom * h * 0.61) / (hi - lo) : sx;
  if (s.tab === 1) {
    // Exclude extreme samples close to poles when fitting the two branches.
    const ys = Array.from({ length: 121 }, (_, i) => gfn((i - 60) / 12))
      .filter((v) => Number.isFinite(v) && Math.abs(v) < 1e8)
      .sort((a, b) => a - b);
    if (ys.length) {
      const tail = Math.floor(ys.length * 0.05);
      const lower = Math.min(0, ys[tail]),
        upper = Math.max(0, ys[ys.length - 1 - tail]);
      const fit = (s.view.zoom * h * 0.81) / (upper - lower);
      if (fit < sy) {
        lo = lower;
        hi = upper;
        sy = fit;
      }
    }
  }
  const X = w / 2 - center * sx + s.view.dx,
    Y = h / 2 + ((hi + lo) * sy) / 2 + s.view.dy;
  return {
    X,
    Y,
    sx,
    sy,
    point: (x: number, y: number) => [X + sx * x, Y - sy * y],
    x: (p: number) => (p - X) / sx,
  };
}
function spacing(pixels: number) {
  const t = 42 / pixels;
  const unit = 10 ** Math.floor(Math.log10(t));
  return unit * ([1, 2, 5, 10].find((n) => n * unit >= t) ?? 10);
}
export function draw2(
  c: C,
  w: number,
  h: number,
  s: Experiment,
  g: Geometry,
  f: Curves,
  night: boolean,
) {
  const { X, Y, sx, sy, point: p, x } = plane(w, h, s, g, f.fn.f);
  const { f: fn, series } = f.fn;
  const tint = ink(night);
  const link = night ? "#6bbaff" : "#1857a2",
    cyan = night ? "#68ece4" : "#038189",
    orange = night ? "#ffc07c" : "#d76714";
  const grid = night ? "#7aafd32f" : "#709fc535";
  c.lineCap = "round";
  c.lineJoin = "round";
  c.font = '12px "Minecraft Rus", monospace';
  const matrix = s.tab === 2,
    rect = s.tab === 3;
  const dx = spacing(sx),
    dy = spacing(sy);
  if (!matrix || s.layers[2]) {
    for (let i = Math.ceil(x(0) / dx); i <= x(w) / dx; i++) {
      const u = i * dx,
        xp = X + u * sx;
      if (xp >= w + 1) break;
      if (s.view.grid)
        path(
          c,
          [
            [xp, 0],
            [xp, h],
          ],
          grid,
        );
      if (s.view.axes && i !== 0 && xp < w - 36 && xp > 12)
        label(c, [xp, clamp(Y + 16, 16, h - 16)], fmt(u, 3), tint);
    }
    for (let i = Math.ceil((Y - h) / sy / dy); i <= Y / sy / dy; i++) {
      const v = i * dy,
        r = Y - v * sy;
      if (s.view.grid)
        path(
          c,
          [
            [0, r],
            [w, r],
          ],
          grid,
        );
      if (s.view.axes && i !== 0 && r > 29 && r < h - 8)
        label(c, [clamp(X - 10, 36, w - 14), r], fmt(v, 3), tint, "right");
    }
  }
  if (s.view.axes) {
    arrow(c, [0, Y], [w - 27, Y], tint, "x", 1.1);
    arrow(c, [X, h], [X, 24], tint, "y", 1.1);
  }
  if (matrix) {
    const m = transpose(transformAt(g.matrix, s.phase));
    const map = (v: Vec) => p(v[0], v[1]);
    if (s.view.grid)
      for (let i = -22; i <= 22; i++)
        for (const j of [0, 1]) {
          const a = scale(m[j], i);
          path(
            c,
            [map(add(a, m[1 - j], -22)), map(add(a, m[1 - j], 22))],
            cyan + "51",
            1.2,
          );
        }
    if (s.layers[0]) {
      path(
        c,
        [p(0, 0), p(1, 0), p(1, 1), p(0, 1)],
        tint + "a4",
        1.35,
        tint + "11",
        true,
      );
      path(
        c,
        [p(0, 0), map(m[0]), map(add(m[0], m[1])), map(m[1])],
        cyan,
        2,
        cyan + "30",
        true,
      );
    }
    if (s.layers[1]) {
      c.setLineDash([5, 6]);
      g.eigen.forEach(({ v }, i) =>
        path(
          c,
          [map(scale(v, -100)), map(scale(v, 100))],
          i === 0 ? "#a94cb7" : orange,
          1.65,
        ),
      );
      c.setLineDash([]);
    }
    arrow(c, p(0, 0), map(m[0]), link, "e₁", 3);
    arrow(c, p(0, 0), map(m[1]), orange, "e₂", 3);
    dotAt(c, p(0, 0), tint, 4);
    return;
  }
  const line = (
    func: (x: number) => number,
    color: string,
    width = 2,
    dashed = false,
  ) => {
    if (dashed) c.setLineDash([7, 6]);
    c.beginPath();
    let previous = Infinity;
    for (let i = 0; i <= w; i += 1) {
      const r = Y - sy * func(x(i));
      if (!Number.isFinite(r) || Math.abs(r) > 10 * h) {
        previous = Infinity;
        continue;
      }
      if (Math.abs(r - previous) > h) c.moveTo(i, r);
      else c.lineTo(i, r);
      previous = r;
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
    c.setLineDash([]);
  };
  if (rect ? s.layers[1] : s.layers[5]) {
    const a = Math.min(s.a, s.b),
      b = Math.max(s.a, s.b);
    const fill = c.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, "#36d4e887");
    fill.addColorStop(1, "#409cfa21");
    c.fillStyle = fill;
    for (
      let i = Math.max(0, Math.ceil(X + a * sx));
      i < Math.min(w, X + b * sx);
      i++
    ) {
      const y = fn(x(i));
      if (isFinite(y)) c.fillRect(i, Y, 1, -y * sy);
    }
  }
  if (rect && s.layers[0]) {
    const step = (s.b - s.a) / s.n;
    for (let i = 0; i < s.n; i++) {
      const a = s.a + i * step,
        v = fn(a + s.method * 0.5 * step);
      if (!isFinite(v)) continue;
      const [l, r] = p(a, v);
      c.fillStyle = cyan + "29";
      c.fillRect(l, Y, step * sx, r - Y);
      c.strokeStyle = cyan + "c4";
      c.lineWidth = Math.min(1.5, Math.abs(step * sx) * 0.38);
      c.strokeRect(l, Y, step * sx, r - Y);
      if (s.n < 26) dotAt(c, p(a + s.method * 0.5 * step, v), orange, 3.6);
    }
  }
  if (rect) {
    for (const a of [s.a, s.b]) dotAt(c, p(a, 0), link, 4);
  } else {
    const layers = s.layers;
    if (layers[3]) {
      for (const sign of [-1, 1]) {
        const h1 = sign * 1e5,
          h2 = h1 * 2,
          m = (fn(h2) - fn(h1)) / h1,
          k = fn(h1) - h1 * m;
        if (
          [3.51, 4.32, 7.84].every(
            (n) => Math.abs(fn(n * h1) - m * n * h1 - k) < 0.0004,
          ) &&
          Math.abs(fn(sign * 200) - m * sign * 200 - k) < 0.1
        )
          line((u) => m * u + k, orange, 1.45, true);
      }
      c.setLineDash([4, 6]);
      const amplitude = (x: number) => Math.abs(fn(x)) || 0;
      let previous = -Infinity;
      for (let i = 1; i < w - 1; i++) {
        const v = amplitude(x(i));
        if (
          i - previous < 3 ||
          v < 5 ||
          v < amplitude(x(i - 1)) ||
          v < amplitude(x(i + 1))
        )
          continue;
        let a = x(i - 1),
          b = x(i + 1);
        for (let n = 0; n < 38; n++) {
          const u = a + (b - a) / 3,
            v = b - (b - a) / 3;
          if (amplitude(u) > amplitude(v)) b = v;
          else a = u;
        }
        const candidate = (a + b) / 2;
        if (
          amplitude(candidate) >
          Math.max(1e4, 100 * amplitude(candidate + 0.001))
        ) {
          previous = i;
          path(
            c,
            [p(candidate, Y / sy), p(candidate, (Y - h) / sy)],
            orange,
            1.6,
          );
        }
      }
      c.setLineDash([]);
    }
    if (layers[0])
      line((u) => series(u, 1)[1], night ? "#69e7c7" : colors[0], 2, true);
    if (layers[1])
      line((u) => 2 * series(u)[2], night ? "#be93ff" : colors[1], 2, true);
    if (layers[2] && isFinite(f.t[1]))
      line((u) => f.t[0] + (u - s.x) * f.t[1], orange, 2);
    if (layers[6])
      line(
        (u) => f.t.reduceRight((a, b) => a * (u - s.x) + b, 0),
        night ? "#fe8ceb" : colors[6],
        2,
        true,
      );
    if (layers[4]) {
      let last = -Infinity;
      for (let i = 0; i < w; i += 4) {
        let a = x(i),
          b = x(i + 4),
          da = series(a, 1)[1],
          db = series(b, 1)[1];
        if (!(da * db <= 0) || da === db) continue;
        for (let n = 0; n < 22; n++) {
          const t = (a + b) / 2;
          if (da * series(t, 1)[1] > 0) a = t;
          else b = t;
        }
        const q = p(b, fn(b));
        if (
          !isFinite(q[1]) ||
          q[1] < 0 ||
          q[1] > h ||
          Math.abs(series(b, 1)[1]) > 0.001 ||
          q[0] - last < 44 ||
          series(b - 0.001, 1)[1] * series(b + 0.001, 1)[1] >= 0
        )
          continue;
        last = q[0];
        dotAt(c, q, colors[4], 4.8);
        if (
          w > 480 &&
          q[0] > 48 &&
          q[0] < w - 48 &&
          q[1] > 22 &&
          q[1] < h - 22
        ) {
          const v = q[1] + (q[1] > Y ? 18 : -18);
          const text = "(" + fmt(b, 2) + ", " + fmt(fn(b), 2) + ")";
          c.strokeStyle = night ? "#0d2339" : "#f1f7fc";
          c.lineWidth = 4;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.strokeText(text, q[0], v);
          label(c, [q[0], v], text, tint);
        }
      }
    }
  }
  line(fn, link, 3.2);
  if (!rect && isFinite(f.t[0])) {
    const q = p(s.x, f.t[0]);
    c.setLineDash([4, 4]);
    path(c, [q, p(s.x, 0)], orange, 1.4);
    c.setLineDash([]);
    dotAt(c, q, orange, 6);
  }
}
