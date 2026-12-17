import {
  type Lab,
  type Plot,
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
  symmetric,
} from "./plot";

type V = [number, number, number];
const zero: V = [0, 0, 0];
const sum = ([x, y, z]: V, [a, b, c]: V): V => [x + a, y + b, z + c];
const times = ([x, y, z]: V, k: number): V => [x * k, y * k, z * k];
const triple = (u: V) => "(" + u.map((v) => n(v)).join(",\\,") + ")";
const frame = (g: Plot, r: number) => {
  const { yaw, pitch } = g.camera,
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    h = Math.sin(pitch),
    k = Math.cos(pitch);
  const project = ([x, y, z]: V): Point => [
    y * c - x * s,
    z * k - (x * c + y * s) * h,
  ];
  const depth = ([x, y, z]: V) => z * h + (x * c + y * s) * k;
  const step = Math.max(1, Math.round(r / 6));
  for (let j = -5; j <= 5; j++) {
    const t = j * step,
      R = step * 5;
    for (const i of [0, 1]) {
      const a: V = i ? [t, -R, 0] : [-R, t, 0],
        b: V = i ? [t, R, 0] : [R, t, 0];
      g.line(project(a), project(b), ink + "26", 1);
    }
  }
  for (let i = 0; i < 3; i++) {
    const axis: V = [0, 0, 0];
    axis[i] = r * 0.8;
    g.line(O, project(times(axis, -0.78)), ink + "77", 1.3, true);
    g.arrow(O, project(axis), "#608198", "xyz"[i], 1.5);
  }
  function plane(center: V, u: V, v: V) {
    const at = (a: number, b: number) =>
      project(sum(center, sum(times(u, a), times(v, b))));
    g.polygon([at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)], blue, blue + "33");
    for (let i = -4; i <= 4; i++) {
      const t = i / 5;
      g.line(at(-1, t), at(1, t), blue + "52", 1);
      g.line(at(t, -1), at(t, 1), blue + "52", 1);
    }
  }
  return { project, depth, plane };
};
export const space: Record<string, Lab> = {
  "principal-axes": {
    space: true,
    camera: { yaw: 0.58, pitch: 0.37, zoom: 1.17 },
    fields: [
      f(
        "q",
        "Половина коэффициента при xz|Половина коефіцієнта при xz",
        2,
        -4,
        4,
        0.5,
      ),
      f("h", "Сдвиг вдоль −y|Зсув уздовж −y", 1, -2, 2, 0.25),
      f("s", "Правая часть|Права частина", 5, -6, 6, 0.5),
    ],
    presets: [
      ["Пример § 8.3|Приклад § 8.3", 2, 1, 5],
      ["Конус", 2, 1, 0],
      ["Две полости|Дві порожнини", 2, 1, -5],
    ],
    build: ([q, h, s]) => {
      const a = 6 + q,
        b = 6 - q;
      const center: V = [-1, -h, 1];
      const world = (u: number, v: number, w: number): V =>
        sum(center, [(u + v) * Math.SQRT1_2, w, (u - v) * Math.SQRT1_2]);
      const term = (k: number, symbol: string) => (k ? sign(k) + symbol : "");
      return {
        bounds: symmetric(5.8),
        equal: true,
        axes: false,
        formula: [
          "6x^2-2y^2+6z^2" + term(2 * q, "xz"),
          term(12 - 2 * q, "(x-z)") +
            term(-4 * h, "y") +
            term(12 - 2 * q - 2 * h * h - s, "") +
            "=0",
          "O'=" + triple(center),
        ],
        legend: [
          [teal, "U"],
          [violet, "V"],
          [amber, "W"],
        ],
        label:
          s > 0
            ? "Однополостный гиперболоид|Однопорожнинний гіперболоїд"
            : s < 0
              ? "Двуполостный гиперболоид|Двопорожнинний гіперболоїд"
              : "Конус",
        result: n(a) + "U^2+" + n(b) + "V^2-2W^2=" + n(s),
        note:
          s > 0
            ? "Поверни модель. При W = 0 виден самый узкий эллипс. Меняй q и сравнивай собственные числа 6 + q и 6 − q.|Поверни модель. При W = 0 видно найвужчий еліпс. Змінюй q і порівнюй власні числа 6 + q та 6 − q."
            : s === 0
              ? "В сечении W = 0 осталась точка. В ней сходятся обе части конуса.|У перерізі W = 0 залишилася точка. У ній сходяться обидві частини конуса."
              : "Сечение существует, только если 2W² + s ≥ 0. Между вершинами образуется зазор.|Переріз існує, лише якщо 2W² + s ≥ 0. Між вершинами утворюється проміжок.",
        draw(g) {
          const { project } = frame(g, 5);
          const section = (t: number, w: number): Point => {
            const r = Math.sqrt(Math.max(0, s + 2 * w * w));
            return project(
              world(
                (r * Math.cos(t)) / Math.sqrt(a),
                (r * Math.sin(t)) / Math.sqrt(b),
                w,
              ),
            );
          };
          const min = Math.sqrt(Math.max(0, -s / 2));
          for (const side of [-1, 1]) {
            for (let j = 0; j <= 9; j++) {
              const w = side * (min + ((3 - min) * j) / 9);
              if (!w && side < 0) continue;
              g.param(
                (t) => section(t, w),
                0,
                2 * Math.PI,
                j === 0 ? blue : blue + "99",
                j === 0 ? 3 : 1.2,
                false,
                80,
              );
            }
            for (let j = 0; j < 16; j++)
              g.param(
                (w) => section((j * Math.PI) / 8, side * w),
                min,
                3,
                blue + "91",
                1.25,
                false,
                45,
              );
          }
          const origin = project(center);
          g.arrow(origin, project(world(3.2, 0, 0)), teal, "U");
          g.arrow(origin, project(world(0, 3.2, 0)), violet, "V");
          g.arrow(origin, project(world(0, 0, 3.5)), amber, "W");
          g.dot(origin, ink, "O′");
        },
      };
    },
  },
  cross: {
    camera: { yaw: 0.84, pitch: 0.62, zoom: 1 },
    space: true,
    fields: [
      f("a", "Длина вдоль x|Довжина вздовж x", 2, 0.5, 3, 0.25),
      f("b", "Компонента по y", 3, -3, 3, 0.25),
      f("h", "Высота со знаком|Висота зі знаком", 4, -5, 5, 0.25),
      f("s", "Наклон ребра|Нахил ребра", 1, -3, 3, 0.25),
    ],
    presets: [
      ["В одной плоскости|В одній площині", 2, 3, 0, 2],
      ["Смена знака|Зміна знака", 2, -3, 4, 1],
      ["Куб", 2, 2, 2, 0],
    ],
    build: ([a, b, h, s]) => {
      const u: V = [a, 0, 0],
        v: V = [0, b, 0],
        w: V = [s, 0, h],
        normal: V = [0, 0, a * b],
        r = Math.max(
          5,
          Math.abs(a * b) * 1.11,
          Math.hypot(a + Math.abs(s), b, h) * 1.06,
        );
      return {
        bounds: symmetric(r),
        equal: true,
        axes: false,
        formula: [
          tex`\vec a=${triple(u)},\quad \vec b=${triple(v)}`,
          tex`\vec c=${triple(w)},\quad \vec a\times\vec b=${triple(normal)}`,
        ],
        legend: [
          [blue, "Основание|Основа"],
          [teal, "Вектор c"],
          [amber, "a × b"],
        ],
        label: "Смешанное произведение и объём|Мішаний добуток та об’єм",
        result: tex`[\vec a,\vec b,\vec c]=${n(a * b * h, 6)},\quad V=${n(Math.abs(a * b * h), 6)}`,
        note: "Поверни параллелепипед и измени наклон ребра c. При той же высоте объём сохраняется. При h = 0 он исчезает.|Поверни паралелепіпед та зміни нахил ребра c. За тієї самої висоти об’єм зберігається. За h = 0 він зникає.",
        draw(g) {
          const { project: p } = frame(g, r);
          const base = [zero, u, sum(u, v), v],
            top = base.map((q) => sum(q, w));
          g.polygon(base.map(p), blue, blue + "66");
          base.forEach((q, i) => {
            const j = (i + 1) % 4;
            g.polygon(
              [q, base[j], top[j], top[i]].map(p),
              teal + "9a",
              teal + "13",
              1.5,
            );
          });
          g.polygon(top.map(p), teal, teal + "26");
          g.line(p([s, 0, 0]), p(w), violet, 2, true);
          g.arrow(O, p(u), blue, "a");
          g.arrow(O, p(v), blue, "b");
          g.arrow(O, p(w), teal, "c");
          g.arrow(O, p(normal), amber, "a × b");
        },
      };
    },
  },
  plane: {
    space: true,
    fields: [
      f("x", "Координата P", 1),
      f("y", "Координата P", 2),
      f("z", "Координата P", 3),
      f("d", "Сдвиг плоскости|Зсув площини", 3, -6, 6),
    ],
    presets: [
      ["На плоскости|На площині", 1, 1, 1, 3],
      ["По другую сторону|З іншого боку", 1, 2, -2, 3],
    ],
    build: ([x, y, z, d]) => {
      const P: V = [x, y, z],
        N: V = [2, -1, 2],
        D = 2 * x - y + 2 * z - d,
        H = sum(P, times(N, -D / 9)),
        center = times(N, d / 9);
      return {
        bounds: symmetric(7.6),
        equal: true,
        axes: false,
        formula: [
          tex`2x-y+2z=${d},\quad P=${triple(P)}`,
          tex`H\approx${triple(H)}`,
        ],
        legend: [
          [blue, "Плоскость|Площина"],
          [teal, "Нормаль"],
          [amber, "Перпендикуляр"],
        ],
        label: "Расстояние до плоскости|Відстань до площини",
        result: tex`PH=\frac{|${n(D)}|}{\sqrt{4+1+4}}\approx${n(Math.abs(D) / 3)}`,
        note: "H — проекция P. Отрезок PH параллелен нормали и даёт кратчайшее расстояние до плоскости. Перемести P на неё.|H — проєкція P. Відрізок PH паралельний нормалі й дає найкоротшу відстань до площини. Перемісти P на неї.",
        draw(g) {
          const { project: p, plane } = frame(g, 7.6);
          plane(center, [2, 4, 0], [-8 / 3, 4 / 3, 10 / 3]);
          g.arrow(p(center), p(sum(center, N)), teal, "n");
          g.line(p(P), p(H), amber, 3, true);
          g.dot(p(H), blue, "H");
          g.dot(p(P), amber, "P");
        },
      };
    },
  },
  intersection: {
    camera: { yaw: -0.41, pitch: 0.45, zoom: 1 },
    space: true,
    fields: [
      f("t", "Параметр прямой|Параметр прямої", 1, -4, 5, 0.05),
      f("k", "Направление по z|Напрям за z", 1, -2, 2, 0.25),
      f("h", "Высота плоскости|Висота площини", 4, -4, 5),
    ],
    presets: [
      ["В точке|У точці", 3, 1, 4],
      ["Параллельно|Паралельно", 1, 0, 4],
      ["В плоскости|У площині", 1, 0, 1],
    ],
    build: ([t, k, h]) => {
      const at = (s: number): V => [1 + s, 2 * s, 1 + k * s],
        a = k ? (h - 1) / k : 0,
        P = at(t),
        H = at(a),
        r = Math.max(8.7, Math.hypot(...H) * 1.2, Math.hypot(...P) * 1.18);
      return {
        bounds: symmetric(r),
        equal: true,
        axes: false,
        formula: [tex`r=(1,0,1)+t(1,2,${k})`, tex`z=${h},\quad P=${triple(P)}`],
        legend: [
          [blue, "Плоскость|Площина"],
          [teal, "Прямая|Пряма"],
          [amber, "Точка P"],
        ],
        label: "Пересечение|Перетин",
        result: k
          ? tex`t_*\approx${n(a)},\quad H\approx${triple(H)}`
          : h === 1
            ? tex`t\in\mathbb R`
            : tex`\varnothing`,
        note: k
          ? "Для пересечения нужно 1 + kt = h. Совмести P с точкой H или измени высоту плоскости.|Для перетину потрібно 1 + kt = h. Сумісти P із точкою H або зміни висоту площини."
          : h === 1
            ? "Вся прямая лежит в плоскости.|Уся пряма лежить у площині."
            : "Высота прямой постоянна и отличается от h. Пересечения нет.|Висота прямої стала й відрізняється від h. Перетину немає.",
        draw(g) {
          const { project: p, plane } = frame(g, r);
          plane([0, 0, h], [r * 0.63, 0, 0], [0, r * 0.78, 0]);
          const split = k ? a : 0;
          for (const j of [-1, 1])
            g.line(
              p(at(split)),
              p(at(split + j * 2 * r)),
              teal,
              3,
              k ? j * k < 0 : h > 1,
            );
          if (k) g.dot(p(H), blue, "H");
          g.line(p(P), p([P[0], P[1], h]), amber, 1.8, true);
          g.dot(p(P), amber, "P");
        },
      };
    },
  },
  forms: {
    space: true,
    fields: [
      f("a", "Коэффициент x²|Коефіцієнт x²", 2, -4, 4, 0.25),
      f("b", "Коэффициент 2xy|Коефіцієнт 2xy", 1, -4, 4, 0.25),
      f("c", "Коэффициент y²|Коефіцієнт y²", 3, -4, 4, 0.25),
    ],
    presets: [
      ["Седло|Сідло", 1, 0, -1],
      ["Жёлоб|Жолоб", 1, 1, 1],
      ["Купол", -2, 0, -2],
    ],
    build: ([a, b, c]) => {
      const D = a * c - b * b,
        r = Math.hypot(a - c, 2 * b),
        lambda = (a + c + r) / 2,
        mu = (a + c - r) / 2;
      const note =
        D < 0
          ? "Знакопеременная форма. В разных направлениях значения имеют разные знаки.|Знакозмінна форма. У різних напрямках значення мають різні знаки."
          : D > 0
            ? a > 0
              ? "Положительно определённая форма. В начале координат строгий минимум.|Додатно визначена форма. У початку координат строгий мінімум."
              : "Отрицательно определённая форма. В начале координат строгий максимум.|Від’ємно визначена форма. У початку координат строгий максимум."
            : !a && !b && !c
              ? "Нулевая форма. График совпадает с плоскостью z = 0.|Нульова форма. Графік збігається з площиною z = 0."
              : "Одно собственное число равно нулю. Вдоль целой прямой форма обращается в ноль.|Одне власне число дорівнює нулю. Уздовж цілої прямої форма дорівнює нулю.";
      // The disk is sampled in polar coordinates. Scale the vertical axis by a fixed factor.
      const rings = 23,
        steps = 64;
      const mesh = Array.from({ length: rings + 1 }, (_, i) =>
        Array.from({ length: steps }, (_, j): V => {
          const theta = (2 * Math.PI * j) / steps,
            x = ((2 * i) / rings) * Math.cos(theta),
            y = ((2 * i) / rings) * Math.sin(theta);
          return [x, y, (a * x * x + 2 * b * x * y + c * y * y) / 7];
        }),
      );
      const size = Math.max(
        3.05,
        Math.max(Math.abs(lambda), Math.abs(mu)) * 0.59 + 1.3,
      );
      return {
        bounds: symmetric(size),
        equal: true,
        axes: false,
        formula: [
          tex`z=Q=${a}x^2${sign(2 * b)}xy${sign(c)}y^2`,
          tex`A=\begin{pmatrix}${a}&${b}\\${b}&${c}\end{pmatrix},\quad\det A=${n(D, 4)}`,
        ],
        legend: [
          [blue, "Q > 0"],
          [amber, "Q < 0"],
          [ink, "z · 1/7"],
        ],
        label: "Собственные числа формы|Власні числа форми",
        result: tex`\lambda_1\approx${n(lambda)},\quad\lambda_2\approx${n(mu)}`,
        note,
        draw(g) {
          const { project: p, depth } = frame(g, size);
          const faces: { z: number; d: number; q: Point[] }[] = [];
          for (let i = 0; i < rings; i++)
            for (let j = 0; j < steps; j++) {
              const next = (j + 1) % steps,
                verts = [
                  mesh[i][j],
                  mesh[i + 1][j],
                  mesh[i + 1][next],
                  mesh[i][next],
                ];
              faces.push({
                q: verts.map(p),
                z: verts.reduce((s, u) => s + u[2], 0) / 4,
                d: verts.reduce((s, u) => s + depth(u), 0),
              });
            }
          faces.sort((x, y) => x.d - y.d);
          for (const { q, z, d } of faces) {
            const light = Math.round(
              64 + (8 * d) / (4 * size) - Math.min(18, Math.abs(z) * 9),
            );
            const color = z > 0 ? blue : z < 0 ? amber : ink;
            g.polygon(
              q,
              color + "b3",
              `hsl(${z > 0 ? 200 : z < 0 ? 28 : 175} 72% ${light}%)`,
              0.72,
            );
          }
          g.dot(O, ink, "O");
        },
      };
    },
  },
};
