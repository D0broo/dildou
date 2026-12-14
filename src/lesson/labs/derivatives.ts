import {
  type Lab,
  field as f,
  fmt as n,
  tex,
  blue,
  amber,
  teal,
  violet,
  sign,
} from "./plot";
const displacement = f("h", "Приращение|Приріст", 0.7, -1.5, 1.5, 0.05);
export const derivatives: Record<string, Lab> = {
  derivative: {
    fields: [
      f("a", "Точка касания|Точка дотику", 1, -1, 2, 0.025),
      displacement,
    ],
    presets: [
      ["Касательная|Дотична", 1, 0],
      ["Минимум|Мінімум", 0.375, 0],
      ["Слева|Зліва", 1, -1],
    ],
    build: ([a, h]) => {
      const fn = (x: number) => 4 * x * x - 3 * x + 8,
        k = 8 * a - 3,
        b = fn(a) - k * a,
        s = k + 4 * h;
      return {
        bounds: [
          Math.min(-1.7, a + h - 0.4),
          Math.max(2.6, a + h + 0.4),
          1,
          Math.max(26, fn(a + h) + 3),
        ],
        formula: [
          tex`f(x)=4x^2-3x+8`,
          tex`f'(${a})=${n(k)},\quad y=${n(k)}x${b < 0 ? "" : "+"}${n(b, 5)}`,
        ],
        legend: [
          [blue, "f(x)"],
          [teal, "Касательная|Дотична"],
          [amber, "Секущая|Січна"],
        ],
        label: h
          ? "Наклон секущей|Нахил січної"
          : "Предельный наклон|Граничний нахил",
        result: h ? tex`\frac{f(a+h)-f(a)}{h}=${n(s)}` : tex`f'(a)=${n(k)}`,
        note: "Сдвигай точку A по параболе. Перетащи B к A, чтобы увидеть, как секущая переходит в касательную.|Рухай точку A вздовж параболи. Перетягни B до A, щоб побачити, як січна переходить у дотичну.",
        draw(g) {
          g.curve(fn);
          g.infinite([a, fn(a)], [1, k], teal);
          if (h) {
            g.infinite([a, fn(a)], [1, s], amber, 2.5, true);
            g.dot([a + h, fn(a + h)], amber, "B");
          }
          g.guides([a, fn(a)]);
          g.dot([a, fn(a)], teal, "A");
        },
        drag: (x, _, origin) =>
          origin && Math.abs(origin[0] - a - h) < Math.abs(origin[0] - a)
            ? [a, x - a]
            : [x, h],
      };
    },
  },
  differential: {
    fields: [
      f("a", "Точка отсчёта|Початкова точка", 1, -1.6, 1.6, 0.1),
      displacement,
    ],
    presets: [
      ["Малый шаг|Малий крок", 1, 0.1],
      ["Перегиб|Перегин", 0, 1.2],
    ],
    build: ([a, h]) => {
      const fn = (x: number) => x ** 3 - 4 * x,
        k = 3 * a * a - 4,
        b = a + h,
        dy = k * h,
        change = fn(b) - fn(a),
        r = Math.max(6, Math.abs(fn(b)) + 1, Math.abs(fn(a) + dy) + 1);
      return {
        bounds: [-3.5, 3.5, -r, r],
        formula: [
          tex`f=x^3-4x,\quad dy=${n(dy)}`,
          tex`\Delta y=${n(change, 5)},\quad f''(a)=${n(6 * a)}`,
        ],
        legend: [
          [blue, "f(x)"],
          [teal, "Линейное приближение|Лінійне наближення"],
          [amber, "Остаток|Залишок"],
        ],
        label: "Ошибка приближения|Похибка наближення",
        result: tex`\Delta y-dy=${n(change - dy, 6)}`,
        note: "Сравни точку на касательной с точкой на кривой. Для кубической функции остаток равен 3ah² + h³.|Порівняй точку на дотичній із точкою на кривій. Для кубічної функції залишок дорівнює 3ah² + h³.",
        draw(g) {
          g.curve(fn);
          g.infinite([a, fn(a)], [1, k], teal);
          g.line([a, fn(a)], [b, fn(a)], violet, 1.5, true);
          g.line([b, fn(a) + dy], [b, fn(b)], amber, 4);
          g.dot([a, fn(a)], blue, "A");
          g.dot([b, fn(a) + dy], teal, "dy");
          g.dot([b, fn(b)], amber, "Δy");
        },
        drag: (x) => [a, x - a],
      };
    },
  },
  mean: {
    fields: [
      f("a", "Левый конец|Лівий кінець", 1, -3, 1),
      f("b", "Правый конец|Правий кінець", 3, 1.1, 4),
    ],
    presets: [
      ["Ролль", -2, 2],
      ["Смена знака|Зміна знака", -3, 1.5],
    ],
    build: ([a, b]) => {
      const c = (a + b) / 2;
      return {
        bounds: [-3.7, 4.7, -2, Math.max(a * a, b * b, 5) + 2],
        formula: [
          tex`f(x)=x^2,\quad x\in[${a},${b}]`,
          tex`\frac{f(b)-f(a)}{b-a}=${n(a + b)}`,
        ],
        legend: [
          [blue, "Парабола"],
          [amber, "Секущая|Січна"],
          [teal, "Касательная|Дотична"],
        ],
        label: "Параллельные прямые|Паралельні прямі",
        result: tex`c=${n(c)},\quad f'(c)=${n(2 * c)}`,
        note: "Для квадратичной функции точка c лежит посередине интервала. Проверь, как изменится наклон при равных значениях на концах.|Для квадратичної функції точка c лежить посередині інтервалу. Перевір, як зміниться нахил за однакових значень на кінцях.",
        draw(g) {
          g.curve((x) => x * x);
          g.infinite([a, a * a], [1, a + b], amber);
          g.infinite([c, c * c], [1, a + b], teal);
          g.dot([a, a * a], amber, "A");
          g.dot([b, b * b], amber, "B");
          g.guides([c, c * c]);
          g.dot([c, c * c], teal, "c = " + n(c));
        },
        drag: (x) => (x <= 1 ? [x, b] : [a, x]),
      };
    },
  },
  hospital: {
    fields: [
      f("k", "Показатель kx|Показник kx", 2, 0.5, 4),
      f("x", "Аргумент|Аргумент", 0.25, -0.75, 0.75, 0.01),
    ],
    presets: [
      ["Слева|Зліва", 2, -0.1],
      ["В нуле|У нулі", 2, 0],
    ],
    build: ([k, x]) => {
      const fn = (s: number) => (s === 0 ? k : Math.expm1(k * s) / s),
        d = (s: number) => k * Math.exp(k * s);
      return {
        bounds: [-0.85, 0.85, -0.42 * k, Math.max(2.6 * k, d(x) * 1.1)],
        formula: [
          tex`\frac{e^{${k}x}-1}{x}\quad (0/0)`,
          tex`\lim_{x\to0}\frac{${k}e^{${k}x}}{1}=${k}`,
        ],
        legend: [
          [blue, "Отношение функций|Відношення функцій"],
          [teal, "Отношение производных|Відношення похідних"],
        ],
        label: x
          ? "Расстояние между графиками|Відстань між графіками"
          : "Общий предел|Спільна границя",
        result: x
          ? tex`|\Delta|\approx ${n(Math.abs(d(x) - fn(x)), 5)}`
          : `L=${k}`,
        note: "При x = 0 возникает неопределённость 0/0. Эти дроби имеют общий предел, хотя в соседних точках их значения различаются.|За x = 0 виникає невизначеність 0/0. Ці дроби мають спільну границю, хоча в сусідніх точках їхні значення різні.",
        draw(g) {
          g.curve(fn);
          g.curve(d, teal);
          g.dot([0, k], blue, "L = " + k, true, 7);
          g.line([x, fn(x)], [x, d(x)], amber, 3);
          if (x) g.dot([x, fn(x)], blue);
          g.dot([x, d(x)], teal);
        },
        drag: (v) => [k, v],
      };
    },
  },
  taylor: {
    fields: [
      f("n", "Степень многочлена|Степінь многочлена", 2, 0, 10, 1),
      f("k", "Показатель kx|Показник kx", 2, 0.5, 3, 0.5),
      f("x", "Точка сравнения|Точка порівняння", 1, -1.5, 1.5, 0.05),
    ],
    presets: [
      ["Касательная|Дотична", 1, 2, 1],
      ["До x⁵", 5, 2, 1],
      ["До x¹⁰", 10, 2, 1],
    ],
    build: ([order, k, x]) => {
      const fn = (t: number) => Math.exp(k * t),
        poly = (t: number) => {
          let sum = 1;
          for (let i = order; i > 0; i--) sum = 1 + (sum * k * t) / i;
          return sum;
        };
      const top = Math.max(8, fn(x) * 1.2, poly(x) * 1.2);
      return {
        bounds: [-1.85, 1.85, Math.min(-2, poly(x) - 1), top],
        formula: [
          tex`f(x)=e^{${k}x}`,
          tex`T_{${order}}(x)=\sum_{j=0}^{${order}}\frac{(${k}x)^j}{j!}`,
        ],
        legend: [
          [blue, "Экспонента|Експонента"],
          [teal, "Многочлен|Многочлен"],
          [amber, "Ошибка|Похибка"],
        ],
        label: "Абсолютная ошибка|Абсолютна похибка",
        result: tex`|f-T_{${order}}|\approx ${
          Math.abs(fn(x) - poly(x)) < 1e-6 && x !== 0
            ? Math.abs(fn(x) - poly(x))
                .toExponential(2)
                .replace(/e(-?\d+)/, "\\cdot 10^{$1}")
            : n(Math.abs(fn(x) - poly(x)), 6)
        }`,
        note: "Меняй степень n и сравни совпадение около нуля и вдали от него. При n = 1 получается касательная.|Змінюй степінь n та порівняй збіг поблизу нуля й далеко від нього. За n = 1 маємо дотичну.",
        draw(g) {
          g.curve(fn);
          g.curve(poly, teal, g.xmin, g.xmax, true);
          g.line([x, fn(x)], [x, poly(x)], amber, 4);
          g.dot([x, fn(x)], blue, "f");
          g.dot([x, poly(x)], teal, "T" + order);
          g.dot([0, 1], violet);
        },
        drag: (v) => [order, k, v],
      };
    },
  },
  extrema: {
    fields: [
      f("k", "Коэффициент при −x|Коефіцієнт при −x", 3, -2, 6),
      f("x", "Точка на кривой|Точка на кривій", 0.35, -2.4, 2.4, 0.05),
    ],
    presets: [
      ["Максимум", 3, -1],
      ["Минимум|Мінімум", 3, 1],
      ["Без экстремума|Без екстремуму", 0, 0],
    ],
    build: ([k, x]) => {
      const fn = (s: number) => s ** 3 - k * s,
        d = 3 * x * x - k,
        r = Math.sqrt(Math.max(k, 0) / 3),
        v = Math.max(5, Math.abs(fn(x)) + 1, Math.abs(fn(r)) + 2);
      return {
        bounds: [-2.8, 2.8, -v, v],
        formula: [tex`f(x)=x^3${sign(-k)}x`, tex`f'(${x})=${n(d, 4)}`],
        legend: [
          [teal, "Рост|Зростання"],
          [violet, "Убывание|Спадання"],
          [amber, "Касательная|Дотична"],
        ],
        label:
          k > 0
            ? "Точки экстремума|Точки екстремуму"
            : "Строгое возрастание|Строге зростання",
        result:
          k > 0
            ? tex`x_{\max}\approx -${n(r)},\ x_{\min}\approx ${n(r)}`
            : tex`f'(x)\ge0`,
        note: "При k = 0 производная в нуле равна нулю. Сравни её знак слева и справа, прежде чем делать вывод об экстремуме.|За k = 0 похідна в нулі дорівнює нулю. Порівняй її знак зліва та справа, перш ніж робити висновок про екстремум.",
        draw(g) {
          g.curve(fn, teal, g.xmin, -r);
          g.curve(fn, teal, r, g.xmax);
          if (k > 0) {
            g.curve(fn, violet, -r, r);
            g.dot([-r, fn(-r)], blue, "max");
            g.dot([r, fn(r)], blue, "min");
          }
          g.infinite([x, fn(x)], [1, d], amber, 2, true);
          g.dot([x, fn(x)], amber, "x = " + x);
        },
        drag: (s) => [k, s],
      };
    },
  },
  graph: {
    fields: [
      f("a", "Сдвиг|Зсув", 1, -2, 2),
      f("b", "Остаток|Залишок", 2, -4, 4),
      f("x", "Аргумент|Аргумент", 3, -5, 5),
    ],
    presets: [
      ["Разрыв|Розрив", 1, 0, 1],
      ["Другая ветвь|Інша гілка", 1, -2, -2],
    ],
    build: ([a, b, x]) => {
      const fn = (t: number) => t + a + b / (t - a);
      return {
        bounds: [-6, 6, -8, 8],
        formula: [
          tex`f(x)=x${sign(a)}+\frac{${b}}{x${sign(-a)}}`,
          tex`x\ne ${a},\quad y=x${sign(a)}`,
        ],
        legend: [
          [blue, "График|Графік"],
          [teal, "Наклонная|Похила"],
          [violet, b ? "Вертикальная|Вертикальна" : "Пропуск|Пропуск"],
        ],
        label: b
          ? "Отклонение от наклонной|Відхилення від похилої"
          : "Устранимый разрыв|Усувний розрив",
        result:
          x === a
            ? tex`x\notin D(f)`
            : tex`f(x)-(x${sign(a)})\approx ${n(b / (x - a))}`,
        note: "Положи b = 0. Вертикальная асимптота исчезнет, но исключённая точка останется. При a = 1 и b = 2 получается пример из урока.|Поклади b = 0. Вертикальна асимптота зникне, але виключена точка залишиться. За a = 1 та b = 2 отримаємо приклад з уроку.",
        draw(g) {
          g.infinite([0, a], [1, 1], teal, 2, true);
          g.curve(fn, blue, g.xmin, a - 0.001);
          g.curve(fn, blue, a + 0.001);
          if (b) g.infinite([a, 0], [0, 1], violet, 2, true);
          else g.dot([a, 2 * a], violet, undefined, true);
          if (x !== a) {
            g.line([x, x + a], [x, fn(x)], amber, 2.5);
            g.dot([x, fn(x)], amber, "x = " + x);
          }
        },
        drag: (v) => [a, b, v],
      };
    },
  },
};
