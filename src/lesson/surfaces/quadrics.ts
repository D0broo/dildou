export const shapes = {
  waist: "Однополостный гиперболоид|Однопорожнинний гіперболоїд",
  ellipsoid: "Эллипсоид|Еліпсоїд",
  shells: "Двуполостный гиперболоид|Двопорожнинний гіперболоїд",
  cone: "Конус|Конус",
  bowl: "Эллиптический параболоид|Еліптичний параболоїд",
  saddle: "Гиперболический параболоид|Гіперболічний параболоїд",
  cylinder: "Эллиптический цилиндр|Еліптичний циліндр",
} as const;
export type Shape = keyof typeof shapes;
export type Model = { kind: Shape; a: number; b: number; c: number; h: number };
export type Point = [number, number, number];
export const start: Model = { kind: "waist", a: 1.8, b: 1.5, c: 2.1, h: 0.8 };
export const examples: Model[] = [
  { kind: "ellipsoid", a: 5, b: 5, c: 5, h: 3 },
  { kind: "ellipsoid", a: 4, b: 2, c: 4, h: 2 },
  { kind: "shells", a: 2, b: 2, c: 2, h: 0 },
];
export function title(m: Model) {
  if (m.kind === "ellipsoid" && m.a === m.b && m.b === m.c)
    return "Сфера|Сфера";
  if (m.kind === "cylinder" && m.a === m.b)
    return "Круговой цилиндр|Коловий циліндр";
  return shapes[m.kind];
}
export function equation({ kind, a, b, c }: Model) {
  const square = (x: string, d: number, color: string) =>
    String.raw`\frac{${x}^2}{\color{${color}}{${d}^2}}`;
  const x = square("x", a, "#116fa0"),
    y = square("y", b, "#237e79"),
    z = square("z", c, "#765698");
  switch (kind) {
    case "ellipsoid":
      return x + "+" + y + "+" + z + "=1";
    case "waist":
      return x + "+" + y + "-" + z + "=1";
    case "shells":
      return z + "-" + x + "-" + y + "=1";
    case "cone":
      return x + "+" + y + "=" + z;
    case "cylinder":
      return x + "+" + y + "=1";
    case "bowl":
    case "saddle":
      return (
        x +
        (kind === "saddle" ? "-" : "+") +
        y +
        "=\\frac{z}{\\color{#765698}{" +
        c +
        "}}"
      );
  }
}

// At z=h the equation is x²/a² ± y²/b² = k. Both the diagram and the
// numerical readout use this same value, including the degenerate cases.
export function slice(m: Model) {
  const { kind, a, b, c, h } = m;
  const t = h / c;
  const k = {
    ellipsoid: 1 - t * t,
    waist: 1 + t * t,
    shells: t * t - 1,
    cone: t * t,
    cylinder: 1,
    bowl: t,
    saddle: t,
  }[kind];
  const factor = Math.sqrt(Math.abs(k));
  const shape =
    kind === "saddle"
      ? k === 0
        ? "lines"
        : "hyperbola"
      : k < 0
        ? "empty"
        : k === 0
          ? "point"
          : a === b
            ? "circle"
            : "ellipse";
  return { shape, k, rx: a * factor, ry: b * factor } as const;
}

const tau = 2 * Math.PI;
export function geometry(m: Model, cut: boolean) {
  const { kind, a, b, c, h } = m;
  const level = cut ? Math.abs(h) : 0;
  const zMax = Math.max(3.2, level + 0.45);
  const sheets: Point[][][] = [];
  const lines: Point[][] = [];
  const center = kind === "bowl" ? zMax / 2 : 0;
  let extent = 0,
    size = Math.max(3.65, Math.abs(center - (cut ? h : 0)) + 0.4);
  function grid(
    rows: number,
    cols: number,
    at: (u: number, v: number) => Point,
  ) {
    const sheet: Point[][] = [];
    for (let j = 0; j <= rows; j++) {
      const row: Point[] = [];
      for (let i = 0; i <= cols; i++) {
        const p = at(i / cols, j / rows);
        extent = Math.max(extent, Math.abs(p[0]), Math.abs(p[1]));
        size = Math.max(size, Math.hypot(p[0], p[1], p[2] - center));
        row.push(p);
      }
      sheet.push(row);
    }
    sheets.push(sheet);
  }
  function ring(u: number, r: number, z: number): Point {
    return [a * r * Math.cos(u * tau), b * r * Math.sin(u * tau), z];
  }
  const span = Math.sqrt(zMax / c);
  switch (kind) {
    case "ellipsoid":
      grid(40, 72, (u, v) =>
        ring(u, Math.sin(v * Math.PI), -c * Math.cos(v * Math.PI)),
      );
      break;
    case "waist":
      grid(40, 72, (u, v) => {
        const z = (2 * v - 1) * zMax;
        return ring(u, Math.hypot(1, z / c), z);
      });
      break;
    case "shells": {
      const max = Math.acosh(Math.max(c + 1.8, zMax) / c);
      for (const sign of [-1, 1])
        grid(22, 72, (u, v) =>
          ring(u, Math.sinh(v * max), sign * c * Math.cosh(v * max)),
        );
      break;
    }
    case "cone":
      for (const sign of [-1, 1])
        grid(20, 72, (u, v) => ring(u, (v * zMax) / c, sign * v * zMax));
      break;
    case "cylinder":
      grid(36, 72, (u, v) => ring(u, 1, (2 * v - 1) * zMax));
      break;
    case "bowl":
      grid(32, 72, (u, v) => ring(u, span * v, zMax * v * v));
      break;
    case "saddle":
      grid(48, 48, (u, v) => {
        const x = (2 * u - 1) * span,
          y = (2 * v - 1) * span;
        return [a * x, b * y, c * (x * x - y * y)];
      });
  }
  const { shape, k, rx, ry } = slice(m);
  if (cut && shape !== "empty") {
    if (shape === "point") lines.push([[0, 0, h]]);
    else if (shape === "lines" || shape === "hyperbola") {
      const end = Math.sqrt(Math.max(0, span * span - Math.abs(k)));
      for (const sign of [-1, 1]) {
        const line: Point[] = [];
        for (let i = 0; i <= 96; i++) {
          const v = end * (i / 48 - 1),
            u = sign * Math.sqrt(v * v + Math.abs(k));
          line.push(
            shape === "lines"
              ? [a * v, sign * b * v, h]
              : k > 0
                ? [a * u, b * v, h]
                : [a * v, b * u, h],
          );
        }
        lines.push(line);
      }
    } else {
      const circle: Point[] = [];
      for (let i = 0; i <= 144; i++) {
        const angle = (tau * i) / 144;
        circle.push([rx * Math.cos(angle), ry * Math.sin(angle), h]);
      }
      lines.push(circle);
    }
  }
  // Add a ring along the exact cutting height, so the translucent plane
  // never snaps from one latitude of the surface to the next.
  if (cut && (shape === "ellipse" || shape === "circle")) {
    for (const sheet of sheets) {
      const j = sheet.findIndex(
        (row, i) => i > 0 && (row[0][2] - h) * (sheet[i - 1][0][2] - h) < 0,
      );
      if (j > 0)
        sheet.splice(
          j,
          0,
          lines[0].filter((_, i) => i % 2 === 0),
        );
    }
  }
  return {
    sheets,
    lines,
    center,
    size,
    extent: Math.max(2.4, extent * 1.08),
    zMax,
  };
}

// The ray P+tD starts on the quadric. One root is t=0, the other is
// -B/A. Reject hits outside the displayed patch of an unbounded surface.
export function occluded(
  m: Model,
  [x, y, z]: Point,
  [u, v, w]: Point,
  zMax: number,
) {
  const { kind, a, b, c } = m;
  const yy = (kind === "saddle" ? -1 : 1) / (b * b);
  const zz =
    (kind === "ellipsoid"
      ? 1
      : ["waist", "shells", "cone"].includes(kind)
        ? -1
        : 0) /
    (c * c);
  const linear = kind === "bowl" || kind === "saddle" ? -1 / c : 0;
  const A = (u * u) / (a * a) + v * v * yy + w * w * zz;
  const B = 2 * ((x * u) / (a * a) + y * v * yy + z * w * zz) + w * linear;
  if (Math.abs(A) < 1e-10) return false;
  const t = -B / A;
  if (t < 1e-6) return false;
  if (kind === "ellipsoid") return true;
  if (kind === "saddle") {
    const span = Math.sqrt(zMax / c);
    return Math.abs(x + t * u) <= a * span && Math.abs(y + t * v) <= b * span;
  }
  return (
    Math.abs(z + t * w) <= (kind === "shells" ? Math.max(zMax, c + 1.8) : zMax)
  );
}
