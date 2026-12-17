import {
  type Lab,
  type Point,
  field as f,
  fmt as n,
  tex,
  blue,
  amber,
  teal,
  violet,
  ink,
  sign,
  O,
  scale,
  add,
  vec,
  symmetric,
  deg,
} from "./plot";
const polar = (r: number, a: number): Point => [
  r * Math.cos(a),
  r * Math.sin(a),
];
const arg = (x: number, y: number) => Math.atan2(y, x) / deg;
const maxAbs = (...v: number[]) => Math.max(...v.map(Math.abs));
const axes: [string, string] = ["Re", "Im"];
export const geometry: Record<string, Lab> = {
  "conic-reduction": {
    fields: [
      f("φ", "Поворот осей, °|Поворот осей, °", 0, -90, 90, 1),
      f("h", "Сдвиг по x|Зсув уздовж x", 0, -2, 3, 0.25),
      f("k", "Сдвиг по y|Зсув уздовж y", 0, -2, 3, 0.25),
    ],
    presets: [
      ["Исходные оси|Початкові осі", 0, 0, 0],
      ["Поворот", 45, 0, 0],
      ["Поворот и перенос|Поворот і перенесення", 45, 1, 1],
    ],
    build: ([angle, h, k]) => {
      const t = angle * deg;
      const u: Point = [Math.cos(t), Math.sin(t)];
      const v: Point = [-u[1], u[0]];
      const center: Point = [h, k];
      const a = 5 + 3 * Math.sin(2 * t),
        b = 6 * Math.cos(2 * t);
      const dx = 10 * h + 6 * k - 16,
        dy = 6 * h + 10 * k - 16;
      const d = dx * u[0] + dy * u[1],
        e = dx * v[0] + dy * v[1];
      const constant = 5 * (h * h + k * k) + 6 * h * k - 16 * (h + k);
      const term = (c: number, x: string) =>
        Math.abs(c) < 1e-8 ? "" : sign(c) + x;
      const rotated = Math.abs(b) < 1e-8,
        shifted = h === 1 && k === 1;
      const canonical = rotated && shifted;
      const exact = angle % 90 === 0;
      return {
        bounds: symmetric(4.8),
        equal: true,
        formula: [
          "5x^2+6xy+5y^2-16(x+y)=0",
          "O'=" + vec(h, k) + ",\\quad\\varphi=" + n(angle) + "^\\circ",
        ],
        legend: [
          [blue, "Эллипс|Еліпс"],
          [teal, "U"],
          [violet, "V"],
          [amber, "Центр"],
        ],
        label: canonical
          ? "Канонический вид|Канонічний вигляд"
          : "В новых осях|У нових осях",
        result: canonical
          ? "\\frac{U^2}{" +
            n(16 / a) +
            "}+\\frac{V^2}{" +
            n(16 / (10 - a)) +
            "}=1"
          : "\\begin{aligned}&" +
            n(a) +
            "U^2" +
            term(b, "UV") +
            term(10 - a, "V^2") +
            "\\\\&" +
            term(d, "U") +
            term(e, "V") +
            term(constant, "") +
            (exact ? "=" : "\\approx ") +
            "0\\end{aligned}",
        note: canonical
          ? "Начало совпало с центром, оси лежат вдоль полуосей. Остались только два квадрата.|Початок збігся з центром, осі проходять уздовж півосей. Залишилися лише два квадрати."
          : rotated
            ? "Смешанный член исчез. Поставь h = k = 1, чтобы убрать линейные члены.|Змішаний член зник. Встанови h = k = 1, щоб усунути лінійні члени."
            : "Поверни оси на 45°. Коэффициент при UV равен 6 cos(2φ). Сдвиг начала его не меняет.|Поверни осі на 45°. Коефіцієнт при UV дорівнює 6 cos(2φ). Зсув початку його не змінює.",
        draw(g) {
          g.infinite(center, u, teal, 1.7, true);
          g.infinite(center, v, violet, 1.7, true);
          g.param((t) => [
            1 + Math.cos(t) - 2 * Math.sin(t),
            1 + Math.cos(t) + 2 * Math.sin(t),
          ]);
          g.arrow(center, add(center, scale(u, 1.55)), teal, "U");
          g.arrow(center, add(center, scale(v, 1.55)), violet, "V");
          if (!shifted) g.dot(center, ink, "O′");
          g.dot([1, 1], amber, shifted ? "O′ = C" : "C");
        },
      };
    },
  },
  basis: {
    fields: [
      f("x", "Координата v", 5, -6, 6),
      f("y", "Координата v", 3, -6, 6),
      f("a", "Координата x у e₂", 1, -2, 2, 0.25),
      f("b", "Координата y у e₂", 1, -2, 2, 0.25),
    ],
    presets: [
      ["Обычный базис|Звичайний базис", 5, 3, 0, 1],
      ["Зависимость|Залежність", 5, 3, 1, 0],
    ],
    build: ([x, y, a, b]) => {
      const k = b ? y / b : 0,
        h = x - k * a,
        u: Point = [h, 0],
        v: Point = [x, y],
        w: Point = [a, b];
      return {
        bounds: symmetric(Math.max(6.5, 1.2 * maxAbs(x, y, h, k * a))),
        equal: true,
        formula: [
          tex`e_1=(1,0),\quad e_2=${vec(a, b)}`,
          tex`v=${vec(x, y)}` + (b ? tex`=\alpha e_1+\beta e_2` : ""),
        ],
        legend: [
          [blue, "v"],
          [teal, "e₁"],
          [violet, "e₂"],
        ],
        label: "Координаты в базисе|Координати в базисі",
        result: b
          ? tex`(\alpha,\beta)\approx${vec(h, k)}`
          : tex`\det(e_1,e_2)=0`,
        note: b
          ? "Перемести конец v. Стороны параллелограмма показывают вклад каждого базисного вектора.|Перемісти кінець v. Сторони паралелограма показують внесок кожного базисного вектора."
          : "Векторы параллельны или один нулевой. Они не образуют базис плоскости.|Вектори паралельні або один нульовий. Вони не утворюють базис площини.",
        draw(g) {
          if (b) {
            for (let i = -6; i <= 6; i++) {
              g.infinite([i, 0], w, violet + "38", 1);
              g.infinite(scale(w, i), [1, 0], teal + "38", 1);
            }
            g.polygon([O, u, v, scale(w, k)], teal);
            g.line(O, u, teal, 4);
            g.line(u, v, violet, 4);
          }
          g.arrow(O, [1, 0], teal, "e₁");
          g.arrow(O, w, violet, "e₂");
          g.arrow(O, v, blue, "v");
          g.dot(v, blue);
        },
        drag: (x, y) => [x, y, a, b],
      };
    },
  },
  dot: {
    fields: [
      f("x", "Координата a", 1),
      f("y", "Координата a", 1),
      f("φ", "Направление b, °|Напрям b, °", 0, -180, 180, 1),
      f("r", "Длина b|Довжина b", 1, 0.5, 4),
    ],
    presets: [
      ["Прямой угол|Прямий кут", 0, 3, 0, 2],
      ["Тупой угол|Тупий кут", -2, 2, 0, 2],
      ["Вдоль b|Уздовж b", 3, 0, 0, 2],
    ],
    build: ([x, y, t, r]) => {
      const a: Point = [x, y],
        b = polar(r, t * deg),
        dot = x * b[0] + y * b[1],
        p = scale(b, dot / r ** 2),
        ang = Math.atan2(b[0] * y - b[1] * x, dot);
      return {
        bounds: symmetric(Math.max(5, 1.2 * maxAbs(...p))),
        equal: true,
        formula: [
          tex`a=${vec(x, y)},\quad b\approx${vec(...b)}`,
          tex`a\cdot b=\|a\|\|b\|\cos\theta`,
        ],
        legend: [
          [blue, "a"],
          [teal, "b"],
          [amber, "Проекция|Проєкція"],
        ],
        label: "Произведение и угол|Добуток і кут",
        result:
          tex`a\cdot b\approx${n(dot)}` +
          (x || y
            ? tex`,\quad\theta\approx${n(Math.abs(ang) / deg, 1)}^\circ`
            : ""),
        note:
          x || y
            ? "Потяни за a. Если проекция направлена против b, произведение отрицательно. При прямом угле оно равно нулю.|Потягни за a. Якщо проєкція спрямована проти b, добуток від’ємний. За прямого кута він дорівнює нулю."
            : "Угол с нулевым вектором не определён.|Кут з нульовим вектором не визначений.",
        draw(g) {
          g.infinite(O, b, teal, 1, true);
          if (x || y)
            g.param((z) => polar(0.55, z), t * deg, t * deg + ang, violet, 2);
          g.line(a, p, amber, 2, true);
          g.line(O, p, amber, 7);
          g.arrow(O, b, teal, "b");
          g.arrow(O, a, blue, "a");
          g.dot(p, amber, "P");
          g.dot(a, blue);
        },
        drag: (x, y) => [x, y, t, r],
      };
    },
  },
  numbers: {
    fields: [
      f("x", "Re z", 3),
      f("y", "Im z", 1),
      f("a", "Re w", 1, -3, 3, 0.25),
      f("b", "Im w", -1, -3, 3, 0.25),
      f("m", "Операция 1 / 2|Операція 1 / 2", 1, 1, 2, 1),
    ],
    presets: [
      ["Деление|Ділення", 3, 1, 1, -1, 1],
      ["Поворот на 90°", 3, 1, 0, 1, 2],
      ["Умножение|Множення", 3, 1, 1, -1, 2],
    ],
    build: ([x, y, a, b, m]) => {
      const D = a * a + b * b,
        ok = D !== 0 || m === 2,
        u: Point = [x, y],
        w: Point = [a, b],
        res: Point =
          m === 2
            ? [x * a - y * b, x * b + y * a]
            : D
              ? [(x * a + y * b) / D, (y * a - x * b) / D]
              : O,
        op = m === 1 ? tex`\frac zw` : "zw";
      return {
        bounds: symmetric(Math.max(5, 1.22 * maxAbs(...res))),
        axes,
        equal: true,
        formula: [tex`z=${x}${sign(y)}i,\quad w=${a}${sign(b)}i`],
        legend: [
          [blue, "z"],
          [teal, "w"],
          [amber, m === 1 ? "z / w" : "z · w"],
        ],
        label: m === 1 ? "Частное|Частка" : "Произведение|Добуток",
        result: ok ? tex`${op}\approx${n(res[0])}${sign(res[1])}i` : "w=0",
        note: !ok
          ? "На ноль делить нельзя. Измени a или b.|На нуль ділити не можна. Зміни a або b."
          : m === 1
            ? "При делении модули делятся, аргументы ненулевых чисел вычитаются. Перемещай z на плоскости.|Під час ділення модулі діляться, аргументи ненульових чисел віднімаються. Переміщуй z на площині."
            : "При умножении модули перемножаются, аргументы ненулевых чисел складываются.|Під час множення модулі перемножуються, аргументи ненульових чисел додаються.",
        draw(g) {
          g.param(
            (v) => polar(Math.hypot(x, y), v),
            0,
            2 * Math.PI,
            blue,
            1.4,
            true,
          );
          g.arrow(O, w, teal, "w");
          g.arrow(O, u, blue, "z");
          g.dot(u, blue);
          if (ok) {
            g.guides(res, amber);
            g.arrow(O, res, amber, m === 1 ? "z/w" : "zw");
          }
        },
        drag: (x, y) => [x, y, a, b, m],
      };
    },
  },
  polar: {
    fields: [
      f("φ", "Аргумент, °", 45, -180, 180, 1),
      f("r²", "Квадрат модуля|Квадрат модуля", 2, 0.25, 3, 0.05),
      f("n", "Степень|Степінь", 4, 1, 8, 1),
    ],
    presets: [
      ["Единичная окружность|Одиничне коло", 60, 1, 6],
      ["Спираль|Спіраль", 75, 1.5, 6],
    ],
    build: ([angle, r2, k]) => {
      const r = Math.sqrt(r2),
        phi = angle * deg,
        w = polar(r ** k, k * phi);
      return {
        bounds: symmetric(1.28 * Math.max(1, r, r ** k)),
        axes,
        equal: true,
        formula: [
          tex`z=\sqrt{${r2}}\,e^{i\varphi}`,
          tex`z^{${k}}=r^{${k}}e^{${k}i\varphi}`,
        ],
        legend: [
          [blue, "z"],
          [teal, "Степени|Степені"],
          [amber, "zⁿ"],
        ],
        label: "Формула Муавра",
        result: tex`z^{${k}}\approx${n(w[0])}${sign(w[1])}i`,
        note: "Поворот на φ повторяется при каждом умножении на z. Выставь r² = 1, чтобы все степени попали на единичную окружность.|Поворот на φ повторюється за кожного множення на z. Встанови r² = 1, щоб усі степені потрапили на одиничне коло.",
        draw(g) {
          g.param((t) => polar(1, t), 0, Math.PI * 2, ink, 1.5, true);
          g.param((t) => polar(r ** t, phi * t), 0, k, teal, 2, true);
          for (let i = 1; i < k; i++)
            g.dot(polar(r ** i, phi * i), teal, "z^" + i);
          g.arrow(O, polar(r, phi), blue, "z");
          g.arrow(O, w, amber, "z^" + k);
          g.dot(w, amber);
        },
        drag: (x, y) => [arg(x, y), r2, k],
      };
    },
  },
  line: {
    fields: [
      f("a", "Нормаль по x", 3),
      f("b", "Нормаль по y", -1),
      f("x", "Координата M", 1),
      f("y", "Координата M", 2),
    ],
    presets: [
      ["Вертикальная|Вертикальна", 1, 0, 1, 2],
      ["Горизонтальная|Горизонтальна", 0, 1, 1, 2],
    ],
    build: ([a, b, x, y]) => {
      const p: Point = [x, y],
        q: Point = [x + a, y + b],
        c = a * x + b * y;
      return {
        bounds: symmetric(Math.max(5, 1.24 * maxAbs(...q))),
        equal: true,
        formula: [
          tex`M=${vec(x, y)},\quad n=${vec(a, b)}`,
          tex`n\cdot((x,y)-M)=0`,
        ],
        legend: [
          [blue, "Прямая|Пряма"],
          [teal, "Нормаль"],
          [amber, "Точка M"],
        ],
        label: "Уравнение прямой|Рівняння прямої",
        result: a || b ? tex`${a}x${sign(b)}y=${n(c)}` : tex`0=0`,
        note:
          a || b
            ? "Сдвигай M и меняй нормаль. Прямая остаётся перпендикулярной вектору n.|Зсувай M та змінюй нормаль. Пряма залишається перпендикулярною до вектора n."
            : "Нулевая нормаль не задаёт прямую. Сделай a или b ненулевым.|Нульова нормаль не задає пряму. Зроби a або b ненульовим.",
        draw(g) {
          if (a || b) {
            g.infinite(p, [-b, a]);
            g.arrow(p, q, teal, "n");
            const s = 0.38 / Math.hypot(a, b),
              u = scale([a, b], s),
              v = scale([-b, a], s);
            g.path([add(p, u), add(add(p, u), v), add(p, v)], ink, 1.5);
          }
          g.dot(p, amber, "M");
        },
        drag: (x, y) => [a, b, x, y],
      };
    },
  },
  conics: {
    fields: [
      f("t", "Положение точки|Положення точки", 0.7, -3.14, 3.14, 0.01),
      f("a", "Параметр a", 3, 1, 4),
      f("b", "Параметр b", 2, 1, 4),
      f("m", "Тип кривой|Тип кривої", 1, 1, 3, 1),
    ],
    presets: [
      ["Эллипс|Еліпс", 0.7, 3, 2, 1],
      ["Гипербола|Гіпербола", 0.7, 2, 1.5, 2],
      ["Парабола", 1.2, 2, 2, 3],
    ],
    build: ([t, a, b, m]) => {
      const ellipse = m === 1,
        par = m === 3,
        c = Math.sqrt(ellipse ? Math.abs(a * a - b * b) : a * a + b * b),
        p = a / b;
      const curve = (z: number): Point =>
        ellipse
          ? [1 + a * Math.cos(z), b * Math.sin(z)]
          : par
            ? [1 + (z * z) / (2 * p), z]
            : [1 + a * Math.cosh(z / 2), b * Math.sinh(z / 2)];
      const P = curve(t),
        F: Point = par
          ? [1 + p / 2, 0]
          : ellipse && a < b
            ? [1, -c]
            : [1 - c, 0],
        G: Point = par ? [1 - p / 2, t] : [2 - F[0], -F[1]];
      return {
        bounds: symmetric(Math.max(5.7, 1.19 * maxAbs(...F, ...G, ...P))),
        equal: true,
        formula: [
          par
            ? tex`y^2=2p(x-1),\quad p=\frac{${a}}{${b}}`
            : tex`\frac{(x-1)^2}{${n(a * a)}}${ellipse ? "+" : "-"}\frac{y^2}{${n(b * b)}}=1`,
        ],
        legend: [
          [
            blue,
            ellipse ? "Эллипс|Еліпс" : par ? "Парабола" : "Гипербола|Гіпербола",
          ],
          [teal, par ? "Директриса" : "Фокусы|Фокуси"],
          [amber, "Точка P"],
        ],
        label: "Свойство расстояний|Властивість відстаней",
        result: par
          ? tex`PF=PH\approx${n(P[0] - 1 + p / 2)}`
          : ellipse
            ? tex`PF_1+PF_2=${2 * Math.max(a, b)}`
            : tex`|PF_1-PF_2|=${2 * a}`,
        note: par
          ? "Расстояния от P до фокуса и до директрисы равны. Параметр p задаёт ширину параболы.|Відстані від P до фокуса й до директриси рівні. Параметр p задає ширину параболи."
          : ellipse
            ? "Двигай P. Сумма расстояний до фокусов постоянна. При a = b получается окружность.|Рухай P. Сума відстаней до фокусів стала. За a = b утворюється коло."
            : "На любой ветви модуль разности расстояний до фокусов равен 2a. Пунктиром показаны асимптоты.|На будь-якій гілці модуль різниці відстаней до фокусів дорівнює 2a. Пунктиром показано асимптоти.",
        draw(g) {
          if (par) {
            g.infinite(G, [0, 1], teal, 2, true);
            g.param(curve, -12, 12);
          } else if (ellipse) g.param(curve);
          else {
            for (const i of [-1, 1]) {
              g.infinite([1, 0], [a, i * b], teal, 1.5, true);
              g.param(
                (z) => [1 + i * a * Math.cosh(z), b * Math.sinh(z)],
                -5,
                5,
              );
            }
          }
          g.path([F, P, G], amber, 2.5);
          g.dot(F, teal, par ? "F" : "F₁");
          g.dot(G, teal, par ? "H" : "F₂");
          g.dot(P, amber, "P");
        },
        drag: (x, y) => [
          ellipse
            ? Math.atan2(y / b, (x - 1) / a)
            : par
              ? y
              : 2 * Math.asinh(y / b),
          a,
          b,
          m,
        ],
      };
    },
  },
};
