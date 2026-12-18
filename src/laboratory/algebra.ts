import { fmt, terms } from "./expression";
export type Vec = number[];
export type Mat = Vec[];
export const dot = (v: Vec, w: Vec) => v.reduce((s, n, i) => s + n * w[i], 0);
export const add = (v: Vec, w: Vec, t = 1) => v.map((n, i) => n + t * w[i]);
export const scale = (v: Vec, t: number) => v.map((x) => x * t);
export const eye = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => +(i === j)),
  );
export const transpose = (a: Mat) => a[0].map((_, i) => a.map((r) => r[i]));
export const transform = (a: Mat, x: Vec) => a.map((r) => dot(r, x));
export const product = (a: Mat, b: Mat) =>
  a.map((row) => transform(transpose(b), row));
export function determinant(m: Mat): number {
  if (m.length === 1) return m[0][0];
  return m[0].reduce(
    (s, v, j) =>
      s +
      (-1) ** j *
        v *
        determinant(m.slice(1).map((r) => r.filter((_, i) => i !== j))),
    0,
  );
}
export function eliminate(m: Mat) {
  const n = m.length,
    a = m.map((r, i) => [...r, ...eye(n)[i]]);
  const steps: { op: string; m: Mat }[] = [];
  const record = (op: string) =>
    steps.push({ op, m: a.map((row) => row.slice()) });
  record("[A\\mid I]");
  let rank = 0;
  for (let j = 0; j < n; j++) {
    let p = rank;
    for (let i = rank + 1; i < n; i++)
      if (Math.abs(a[i][j]) > Math.abs(a[p][j])) p = i;
    if (Math.abs(a[p][j]) < 1e-10) continue;
    if (p !== rank) {
      [a[rank], a[p]] = [a[p], a[rank]];
      record("R_" + (rank + 1) + "\\leftrightarrow R_" + (p + 1));
    }
    const v = a[rank][j];
    if (v !== 1) {
      a[rank] = scale(a[rank], 1 / v);
      record(
        "R_" + (rank + 1) + "\\gets R_" + (rank + 1) + "/(" + fmt(v) + ")",
      );
    }
    for (let i = 0; i < n; i++) {
      const k = a[i][j];
      if (i === rank || Math.abs(k) < 1e-12) continue;
      a[i] = add(a[i], a[rank], -k);
      record(
        "R_" +
          (i + 1) +
          "\\gets R_" +
          (i + 1) +
          (k < 0 ? "+" : "-") +
          fmt(Math.abs(k)) +
          "R_" +
          (rank + 1),
      );
    }
    rank++;
  }
  return {
    rank,
    steps,
    det: determinant(m),
    inverse: rank === n ? a.map((r) => r.slice(n)) : null,
  };
}
export function realEigen2(a: Mat) {
  const [[p, q], [r, s]] = a,
    d = (p - s) ** 2 + 4 * q * r;
  if (d < 0) return [];
  if (!q && !r && p === s) return eye(2).map((v) => ({ v, l: p }));
  return (d === 0 ? [0] : [1, -1]).map((sign) => {
    const l = (p + s + sign * Math.sqrt(d)) / 2;
    const v =
      Math.hypot(q, l - p) > Math.hypot(l - s, r) ? [q, l - p] : [l - s, r];
    return { v: scale(v, 1 / Math.hypot(...v)), l };
  });
}
type Turn = { i: number; j: number; t: number };
function rotate(m: Mat, { i, j, t }: Turn, f = 1) {
  const c = Math.cos(t * f),
    s = Math.sin(t * f);
  const x = m[i],
    y = m[j];
  m[i] = add(scale(x, c), y, s);
  m[j] = add(scale(y, c), x, -s);
}
export function diagonal(a: Mat, l: Vec = [0, 0, 0]) {
  const q = eye(3),
    turns: Turn[] = [];
  function turn(i: number, j: number, t: number) {
    const v = { i, j, t };
    turns.push(v);
    rotate(q, v);
  }
  const eps = 1e-12 * Math.max(1, ...a.flat().map(Math.abs));
  for (let step = 0; step < 36; step++) {
    const b = product(product(q, a), transpose(q));
    let i = 0,
      j = 1;
    for (const [u, v] of [
      [0, 2],
      [1, 2],
    ])
      if (Math.abs(b[u][v]) > Math.abs(b[i][j])) {
        i = u;
        j = v;
      }
    if (Math.abs(b[i][j]) < eps) break;
    const t = 0.5 * Math.atan2(2 * b[i][j], b[i][i] - b[j][j]);
    turn(
      i,
      j,
      Math.abs(t) > Math.PI / 4 ? t - (Math.sign(t) * Math.PI) / 2 : t,
    );
  }
  const clean = (x: number) => (Math.abs(x) < eps * 10 ? 0 : x);
  const eigen = q.map((r) => clean(dot(r, transform(a, r))));
  const zeros = [0, 1, 2].filter((i) => !eigen[i]);
  for (const i of zeros.slice(1)) {
    const u = zeros[0],
      x = dot(q[u], l),
      y = dot(q[i], l);
    if (Math.abs(y) > eps) turn(u, i, Math.atan2(y, x));
  }
  const axes = (f: number) => {
    if (f === 1) return q;
    const m = eye(3);
    turns.forEach((t) => rotate(m, t, f));
    return m;
  };
  return { q, eigen, linear: transform(q, l).map(clean), axes };
}
export function reduce(c: Vec) {
  const [x, y, z, xy, xz, yz] = c;
  const A = [
      [x, xy / 2, xz / 2],
      [xy / 2, y, yz / 2],
      [xz / 2, yz / 2, z],
    ],
    l = c.slice(6, 9);
  const { q, eigen: d, linear: b, axes } = diagonal(A, l);
  const shift = d.map((v, i) => (v ? -b[i] / (2 * v) : 0));
  let rhs = c[9] - dot(shift, b) / 2;
  if (Math.abs(rhs) < 1e-10) rhs = 0;
  const k = d.findIndex((n, i) => !n && b[i] !== 0);
  if (k !== -1) {
    shift[k] = rhs / b[k];
    rhs = 0;
  }
  const center = transform(transpose(q), shift);
  const idx = [0, 1, 2],
    active = idx.filter((i) => d[i]),
    zero = idx.filter((i) => !d[i]);
  const same = active.every((i) => Math.sign(d[i]) === Math.sign(d[active[0]]));
  const pos = active.filter((i) => d[i] * rhs > 0);
  const rank = active.length;
  let name: string;
  if (k >= 0)
    name =
      rank === 1
        ? "Параболический цилиндр|Параболічний циліндр"
        : same
          ? "Эллиптический параболоид|Еліптичний параболоїд"
          : "Гиперболический параболоид|Гіперболічний параболоїд";
  else if (!rhs)
    name = same
      ? ["", "Плоскость|Площина", "Прямая|Пряма", "Точка"][rank]
      : rank === 3
        ? "Конус"
        : "Пересекающиеся плоскости|Площини, що перетинаються";
  else if (!pos.length) name = "Нет вещественных точек|Немає дійсних точок";
  else if (rank === 1) name = "Параллельные плоскости|Паралельні площини";
  else if (rank === 2)
    name = same
      ? "Эллиптический цилиндр|Еліптичний циліндр"
      : "Гиперболический цилиндр|Гіперболічний циліндр";
  else if (same)
    name = d.every((v) => v === d[0]) ? "Сфера" : "Эллипсоид|Еліпсоїд";
  else
    name =
      pos.length === 2
        ? "Однополостный гиперболоид|Однопорожнинний гіперболоїд"
        : "Двуполостный гиперболоид|Двопорожнинний гіперболоїд";
  const equation =
    terms(
      [...d, ...b.map((v, i) => (k === i ? v : 0))],
      ["u^2", "v^2", "w^2", "u", "v", "w"],
    ) +
    "=" +
    fmt(rhs, 7);
  return {
    A,
    l,
    q,
    d,
    b,
    axes,
    center,
    shift,
    rhs,
    k,
    rank,
    active,
    zero,
    same,
    pos,
    name,
    equation,
  };
}
export type Quadric = ReturnType<typeof reduce>;
type Patch = { points: Vec[][]; closed: boolean };
export function mesh(model: Quadric, scaleFactor = 1) {
  const { d, b, k, rhs: r, rank, active, zero, pos, same } = model;
  const patches: Patch[] = [];
  function patch(f: (u: number, v: number) => Vec, closed = false) {
    const w = Math.round((closed ? 48 : 30) * scaleFactor),
      h = Math.round(32 * scaleFactor);
    const points = Array.from({ length: h + 1 }, (_, i) =>
      Array.from({ length: w + 1 }, (_, j) =>
        f(closed ? (2 * Math.PI * j) / w : (2 * j) / w - 1, (2 * i) / h - 1),
      ),
    );
    patches.push({ points, closed });
  }
  const axes = d.map((n) => (n && r ? Math.sqrt(Math.abs(r / n)) : 1));
  const radius = Math.max(...axes.filter((_, i) => d[i] !== 0));
  const size = 1.48 * radius;
  function v(i: number, x: number, j: number, y: number, k: number, z: number) {
    const p = [0, 0, 0];
    p[i] = x;
    p[j] = y;
    p[k] = z;
    return p;
  }
  if (k >= 0) {
    const [i, j = zero.find((n) => n !== k)!] = active;
    const rx = Math.sqrt(Math.abs(b[k] / d[i]) * 1.9),
      ry = d[j] ? Math.sqrt(Math.abs(b[k] / d[j]) * 1.9) : 2;
    patch(
      (u, t) => {
        const x = rx * (same && rank === 2 ? (Math.cos(u) * (1 + t)) / 2 : u),
          y = ry * (same && rank === 2 ? (Math.sin(u) * (1 + t)) / 2 : t);
        return v(i, x, j, y, k, -(d[i] * x * x + d[j] * y * y) / b[k]);
      },
      same && rank === 2,
    );
  } else if (!r && same) {
    if (rank === 1)
      patch((u, t) => v(active[0], 0, zero[0], u * size, zero[1], t * size));
  } else if (!r && rank === 2) {
    const [i, j] = active;
    for (const sign of [-1, 1])
      patch((u, t) =>
        v(i, u, j, sign * u * Math.sqrt(-d[i] / d[j]), zero[0], t),
      );
  } else if (!r || pos.length) {
    if (rank === 3 && same) {
      patch(
        (u, t) =>
          scale([Math.cos(u), Math.sin(u), 0], Math.cos((t * Math.PI) / 2)).map(
            (x, i) => axes[i] * (i === 2 ? Math.sin((t * Math.PI) / 2) : x),
          ),
        true,
      );
    } else if (rank === 3) {
      const a = d.findIndex((n) => d.filter((m) => m * n > 0).length === 1),
        [i, j] = active.filter((n) => n !== a);
      const two = r * d[a] > 0;
      for (const s of two ? [-1, 1] : [1])
        patch((u, t) => {
          const z = two
            ? s * axes[a] * Math.cosh((t + 1) * 0.6)
            : t * (r ? 1.85 * axes[a] : 1.6);
          const g = Math.abs(r - d[a] * z * z);
          return v(
            i,
            Math.cos(u) * Math.sqrt(g / Math.abs(d[i])),
            j,
            Math.sin(u) * Math.sqrt(g / Math.abs(d[j])),
            a,
            z,
          );
        }, true);
    } else if (rank === 2 && same) {
      const [i, j] = active;
      patch(
        (u, t) =>
          v(
            i,
            axes[i] * Math.cos(u),
            j,
            axes[j] * Math.sin(u),
            zero[0],
            t * size,
          ),
        true,
      );
    } else if (rank === 2) {
      const i = pos[0],
        j = active.find((a) => a !== i)!;
      for (const sign of [-1, 1])
        patch((u, t) =>
          v(
            i,
            sign * axes[i] * Math.cosh(u * 1.3),
            j,
            axes[j] * Math.sinh(u * 1.3),
            zero[0],
            size * t,
          ),
        );
    } else {
      for (const sign of [-1, 1])
        patch((u, t) =>
          v(
            active[0],
            sign * axes[active[0]],
            zero[0],
            u * size,
            zero[1],
            t * size,
          ),
        );
    }
  }
  let span = 0;
  for (const p of patches)
    for (const row of p.points)
      for (const pt of row) span = Math.max(span, Math.hypot(...pt));
  return { patches, span: span || 1.5 };
}
