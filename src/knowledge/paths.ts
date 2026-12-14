export type XY = [number, number];
export type Vertex = {
  id: string;
  url: string;
  name: string;
  symbol: string;
  needs: string[];
  wide: XY;
  tall: XY;
};
function node(
  url: string,
  name: string,
  symbol: string,
  needs: string[],
  wide: XY,
  tall: XY,
): Vertex {
  return { id: url.split("/")[2], url, name, symbol, needs, wide, tall };
}
// Edges are teaching recommendations. Store only direct predecessors.
export const nodes = [
  node(
    "/analysis/intro",
    "Множества и функции|Множини та функції",
    "ƒ",
    [],
    [139, 108],
    [110, 54],
  ),
  node(
    "/analysis/limits",
    "Пределы|Границі",
    "lim",
    ["intro"],
    [488, 81],
    [337, 75],
  ),
  node(
    "/analysis/derivatives",
    "Производная|Похідна",
    "∂",
    ["limits"],
    [803, 137],
    [330, 189],
  ),
  node(
    "/analysis/integrals",
    "Интегралы|Інтеграли",
    "∫",
    ["derivatives"],
    [1141, 89],
    [116, 177],
  ),
  node(
    "/algebra/matrices",
    "Матрицы и ранг|Матриці та ранг",
    "Δ",
    [],
    [139, 609],
    [337, 644],
  ),
  node(
    "/algebra/systems",
    "Системы уравнений|Системи рівнянь",
    "Σ",
    ["matrices"],
    [437, 659],
    [332, 761],
  ),
  node("/algebra/vectors", "Векторы|Вектори", "→", [], [513, 461], [329, 406]),
  node(
    "/algebra/complex",
    "Комплексные числа|Комплексні числа",
    "i",
    ["intro", "vectors"],
    [189, 431],
    [332, 526],
  ),
  node(
    "/algebra/planes",
    "Прямая и плоскость|Пряма і площина",
    "∥",
    ["systems", "vectors"],
    [835, 690],
    [333, 880],
  ),
  node(
    "/algebra/curves",
    "Кривые и поверхности|Криві та поверхні",
    "◯",
    ["planes"],
    [1141, 656],
    [114, 882],
  ),
  node(
    "/algebra/eigen",
    "Собственные числа|Власні числа",
    "λ",
    ["matrices", "vectors"],
    [768, 519],
    [110, 645],
  ),
  node(
    "/functional/metrics",
    "Метрические пространства|Метричні простори",
    "d",
    ["limits"],
    [473, 268],
    [112, 288],
  ),
  node(
    "/functional/mappings",
    "Отображения|Відображення",
    "T",
    ["metrics"],
    [155, 254],
    [332, 289],
  ),
  node(
    "/functional/hilbert",
    "Функционалы|Функціонали",
    "ℋ",
    ["metrics", "vectors"],
    [777, 301],
    [110, 526],
  ),
  node(
    "/functional/operators",
    "Спектр операторов|Спектр операторів",
    "σ",
    ["hilbert", "eigen"],
    [1075, 471],
    [112, 762],
  ),
  node(
    "/functional/measure",
    "Мера и интеграл|Міра й інтеграл",
    "μ",
    ["integrals"],
    [1138, 270],
    [110, 408],
  ),
];
export const byId = new Map(nodes.map((n) => [n.id, n]));
export function pathTo(id: string) {
  const seen = new Set<string>();
  function visit(k: string) {
    const node = byId.get(k);
    if (!node || seen.has(k)) return;
    node.needs.forEach(visit);
    seen.add(k);
  }
  visit(id);
  return [...seen].map((k) => byId.get(k)!);
}
export function link(a: XY, b: XY, offset: number) {
  const [x, y] = a,
    [u, v] = b;
  const d = Math.hypot(u - x, v - y);
  const nx = (y - v) / d,
    ny = (u - x) / d;
  const step = (t: number, k: number) =>
    [x + t * (u - x) + k * nx, y + t * (v - y) + k * ny].join(" ");
  return (
    "M" +
    a.join(" ") +
    " C" +
    step(0.31, offset) +
    " " +
    step(0.65, offset * 0.5) +
    " " +
    b.join(" ")
  );
}
