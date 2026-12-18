export const fmt = (x: number, d = 5) =>
  !Number.isFinite(x)
    ? "—"
    : Math.abs(x) > 1e6 || (Math.abs(x) > 0 && Math.abs(x) < 10 ** -d)
      ? x.toExponential(3)
      : String(+x.toFixed(d));
export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(v, b));
export function terms(coefs: number[], names: string[]) {
  return (
    coefs
      .map((n, i) =>
        n === 0
          ? ""
          : (n < 0 ? "-" : "+") +
            (Math.abs(n) === 1 && names[i] ? "" : fmt(Math.abs(n), 7)) +
            names[i],
      )
      .join("")
      .replace(/^\+/, "") || "0"
  );
}
export function texMatrix(m: number[][]) {
  return (
    "\\begin{pmatrix}" +
    m.map((row) => row.map((x) => fmt(x, 4)).join("&")).join("\\\\") +
    "\\end{pmatrix}"
  );
}
type Node = { op: string; a?: Node; b?: Node; n?: number };
const fns: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: (x) => (Math.abs(Math.cos(x)) < 1e-14 ? NaN : Math.tan(x)),
  ln: Math.log,
  log: Math.log,
  exp: Math.exp,
  sqrt: Math.sqrt,
  abs: Math.abs,
};
const invalid = () => {
  throw new Error("syntax");
};
function parse(input: string) {
  const raw = input
    .toLowerCase()
    .replaceAll("²", "^2")
    .replaceAll("³", "^3")
    .replace(/[−–]/g, "-")
    .replace(/[·×]/g, "*")
    .replaceAll("π", "pi")
    .replaceAll("√", "sqrt")
    .replaceAll(",", ".")
    .trim();
  if (!raw || raw.length > 160) invalid();
  const tokens =
    raw.match(
      /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|sqrt|sin|cos|tan|tg|abs|exp|log|ln|pi|[^\s]/g,
    ) ?? [];
  let k = 0;
  function expression(min = 0): Node {
    const tok = tokens[k++];
    let a: Node;
    if (tok === "(") {
      a = expression();
      if (tokens[k++] !== ")") invalid();
    } else if (tok === "+" || tok === "-") {
      a = expression(3);
      if (tok === "-") a = { op: "neg", a };
    } else if (tok === "pi" || tok === "e" || Number.isFinite(+tok))
      a = {
        op: "num",
        n: tok === "pi" ? Math.PI : tok === "e" ? Math.E : +tok,
      };
    else if (["x", "y", "z"].includes(tok)) a = { op: tok };
    else if (Object.hasOwn(fns, tok) || tok === "tg") {
      if (tokens[k] !== "(") invalid();
      a = { op: tok === "tg" ? "tan" : tok, a: expression(5) };
    } else return invalid();
    while (k < tokens.length && tokens[k] !== ")") {
      const t = tokens[k],
        implicit = !["+", "-", "*", "/", "^"].includes(t);
      if (implicit && !/^[a-z(]/.test(t)) invalid();
      const op = implicit ? "*" : t;
      const p = op === "+" || op === "-" ? 1 : op === "^" ? 4 : 2;
      if (p < min) break;
      if (!implicit) k++;
      const b = expression(p + (op === "^" ? 0 : 1));
      a = { op, a, b };
    }
    return a;
  }
  const tree = expression();
  if (k !== tokens.length) invalid();
  return tree;
}
function latex(t: Node, prec = 0): string {
  const { op, a, b, n } = t;
  if (!a)
    return n === undefined
      ? op
      : n === Math.PI
        ? "\\pi"
        : n === Math.E
          ? "e"
          : fmt(n, 8);
  if (!b) {
    const x = latex(a);
    if (op === "neg")
      return prec >= 3 ? "(-" + latex(a, 3) + ")" : "-" + latex(a, 3);
    if (op === "sqrt") return "\\sqrt{" + x + "}";
    if (op === "abs") return "\\left|" + x + "\\right|";
    return "\\" + op + "\\left(" + x + "\\right)";
  }
  const p = op === "+" || op === "-" ? 1 : op === "^" ? 4 : 2;
  if (op === "/") return "\\frac{" + latex(a) + "}{" + latex(b) + "}";
  const str =
    op === "^"
      ? "{" + latex(a, 5) + "}^{" + latex(b) + "}"
      : latex(a, p) + (op === "*" ? "\\cdot " : op) + latex(b, p + 1);
  return prec > p ? "\\left(" + str + "\\right)" : str;
}
export const fields = ["x²", "y²", "z²", "xy", "xz", "yz", "x", "y", "z", ""];
export const exprOf = (c: number[]) =>
  terms(c.slice(0, 9), fields) + " = " + fmt(c[9], 7);
export function coefficients(input: string) {
  // The two sides reduce to sparse polynomials. No user code is executed.
  type Poly = Map<string, number>;
  function sum(a: Poly, b: Poly, f = 1): Poly {
    const p = new Map(a);
    for (const [k, v] of b) p.set(k, (p.get(k) ?? 0) + f * v);
    return p;
  }
  function product(a: Poly, b: Poly) {
    const out = new Map<string, number>();
    for (const [i, u] of a)
      for (const [j, v] of b) {
        const key = [...i, ...j].sort().join("");
        if (key.length > 2) invalid();
        out.set(key, (out.get(key) ?? 0) + u * v);
      }
    return out;
  }
  function poly(t: Node): Poly {
    if (!t.a) return new Map([[t.op === "num" ? "" : t.op, t.n ?? 1]]);
    const a = poly(t.a);
    if (t.op === "neg") return sum(new Map(), a, -1);
    if (!t.b) return invalid();
    const b = poly(t.b),
      n = b.size === 1 ? b.get("") : undefined;
    if (t.op === "+") return sum(a, b);
    if (t.op === "-") return sum(a, b, -1);
    if (t.op === "*") return product(a, b);
    if (t.op === "/" && n) return sum(new Map(), a, 1 / n);
    if (t.op === "^" && n === 2) return product(a, a);
    if (t.op === "^" && n === 1) return a;
    return invalid();
  }
  const [l, r = "0", extra] = input.split("=");
  if (extra !== undefined) invalid();
  const p = sum(poly(parse(l)), poly(parse(r)), -1);
  const c = ["xx", "yy", "zz", "xy", "xz", "yz", "x", "y", "z", ""].map(
    (k, i) => +((p.get(k) ?? 0) * (i === 9 ? -1 : 1)).toFixed(9),
  );
  if (
    !c.slice(0, 6).some(Boolean) ||
    c.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e4)
  )
    invalid();
  return c;
}
type Fn = (x: number) => number;
const ops: Record<string, (a: number, b: number) => number> = {
  "+": (a, b) => a + b,
  "-": (a, b) => a - b,
  "*": (a, b) => a * b,
  "/": (a, b) => a / b,
  "^": (a, b) => a ** b,
};
function compile(t: Node): Fn {
  if (t.op === "x") return (x) => x;
  if (t.n !== undefined) return () => t.n!;
  if (!t.a) return invalid();
  const f = compile(t.a);
  if (!t.b) return t.op === "neg" ? (x) => -f(x) : (x) => fns[t.op](f(x));
  const g = compile(t.b),
    op = ops[t.op];
  return (x) => op(f(x), g(x));
}
// Truncated power series at the selected point, indexed by degree.
type Jet = number[];
function jet(t: Node, x: number, size: number): Jet {
  const tab = (f: (i: number) => number) =>
    Array.from({ length: size }, (_, i) => f(i));
  const unit = (a: number) => tab((i) => (i ? 0 : a));
  const sum = (n: number, f: (k: number) => number) => {
    let s = 0;
    for (let k = 1; k <= n; k++) s += f(k);
    return s;
  };
  const mul = (a: Jet, b: Jet) =>
    tab((i) => a[0] * b[i] + sum(i, (k) => a[k] * b[i - k]));
  const recur = (v: number, next: (i: number, out: Jet) => number) => {
    const out = [v];
    for (let i = 1; i < size; i++) out[i] = next(i, out);
    return out;
  };
  const div = (a: Jet, b: Jet) =>
    recur(
      a[0] / b[0],
      (i, r) => (a[i] - sum(i, (k) => b[k] * r[i - k])) / b[0],
    );
  const exp = (a: Jet) =>
    recur(Math.exp(a[0]), (i, r) => sum(i, (k) => k * a[k] * r[i - k]) / i);
  const log = (a: Jet) =>
    recur(
      Math.log(a[0]),
      (i, r) =>
        (i * a[i] - sum(i - 1, (k) => k * r[k] * a[i - k])) / (i * a[0]),
    );
  if (t.op === "x") return tab((i) => (i === 0 ? x : i === 1 ? 1 : 0));
  if (t.n !== undefined) return unit(t.n);
  const a = jet(t.a!, x, size),
    b = t.b ? jet(t.b, x, size) : unit(0.5);
  switch (t.op) {
    case "neg":
      return a.map((n) => -n);
    case "+":
      return a.map((n, i) => n + b[i]);
    case "-":
      return a.map((n, i) => n - b[i]);
    case "*":
      return mul(a, b);
    case "/":
      return div(a, b);
    case "sqrt":
    case "^": {
      if (
        Number.isInteger(b[0]) &&
        Math.abs(b[0]) <= 128 &&
        !b.slice(1).some(Boolean)
      ) {
        let p = unit(1);
        for (let i = 0; i < Math.abs(b[0]); i++) p = mul(p, a);
        return b[0] < 0 ? div(unit(1), p) : p;
      }
      return exp(mul(log(a), b));
    }
    case "abs":
      return a[0] === 0 ? unit(NaN) : a.map((n) => Math.sign(a[0]) * n);
    case "exp":
      return exp(a);
    case "ln":
    case "log":
      return log(a);
    default: {
      const s = [Math.sin(a[0])],
        c = [Math.cos(a[0])];
      for (let i = 1; i < size; i++) {
        s.push(sum(i, (k) => k * a[k] * c[i - k]) / i);
        c.push(-sum(i, (k) => k * a[k] * s[i - k]) / i);
      }
      return t.op === "sin" ? s : t.op === "cos" ? c : div(s, c);
    }
  }
}
export function formula(raw: string) {
  const tree = parse(raw.trim().replace(/^(?:f\(x\)|y)\s*=/i, ""));
  const f = compile(tree);
  const series = (x: number, n = 2) => {
    const y = f(x);
    if (!Number.isFinite(y)) return Array<number>(n + 1).fill(NaN);
    const values = jet(tree, x, n + 1);
    if (!Number.isFinite(values[0])) values.fill(NaN);
    values[0] = y;
    return values;
  };
  return { f, series, tex: latex(tree) };
}
export function quadrature(
  f: Fn,
  a: number,
  b: number,
  n: number,
  offset = 0.5,
) {
  const dx = (b - a) / n;
  let total = 0;
  for (let i = 0; i < n; i++) total += f(a + dx * (i + offset));
  return total * dx;
}
export function integral(f: Fn, a: number, b: number) {
  if (a === b) return 0;
  // Check convergence on each subinterval so opposite sides of a pole cannot cancel.
  let budget = 16384;
  function refine(
    l: number,
    r: number,
    y0: number,
    y1: number,
    y2: number,
    depth: number,
  ): number {
    if (--budget < 0 || ![y0, y1, y2].every(Number.isFinite)) return NaN;
    const m = (l + r) / 2,
      q0 = f((l + m) / 2),
      q1 = f((m + r) / 2);
    const coarse = ((r - l) * (y0 + 4 * y1 + y2)) / 6;
    const fine = ((r - l) * (y0 + 4 * q0 + 2 * y1 + 4 * q1 + y2)) / 12;
    const error = fine - coarse;
    if (!Number.isFinite(error)) return NaN;
    if (
      depth >= 4 &&
      Math.abs(error) <=
        1.5e-8 * (Math.abs(fine) + Math.abs((r - l) / (b - a))) + 1e-13
    )
      return fine + error / 15;
    if (depth >= 30) return NaN;
    const left = refine(l, m, y0, q0, y1, depth + 1);
    return Number.isFinite(left)
      ? left + refine(m, r, y1, q1, y2, depth + 1)
      : NaN;
  }
  return refine(a, b, f(a), f((a + b) / 2), f(b), 0);
}
