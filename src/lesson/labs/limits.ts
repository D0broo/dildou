import {
  type Lab,
  type Point,
  field as f,
  fmt as n,
  sign,
  tex,
  blue,
  amber,
  teal,
  violet,
  ink,
} from "./plot";

export const limits: Record<string, Lab> = {
  sets: {
    fields: [
      f("a", "Левая граница A|Ліва межа A", -2, -5, 3, 0.5),
      f("b", "Правая граница B|Права межа B", 6, 1.5, 7, 0.5),
      f("x", "Проверяемое число|Число для перевірки", 2, -5, 7, 0.5),
    ],
    presets: [
      ["Касание|Дотик", 2, 2, 2],
      ["Вложение|Вкладення", 0, 3, 1],
      ["Раздельно|Окремо", 3, 2, 2.5],
    ],
    build: ([a, b, x]) => {
      const l = Math.max(a, 1),
        r = Math.min(4, b),
        closedL = a > 1,
        closedR = b < 4;
      const inside = x >= a && x < 4 && x > 1 && x <= b;
      const common =
        l > r
          ? tex`\varnothing`
          : l === r
            ? tex`\{${l}\}`
            : `${closedL ? "[" : "("}${l},${r}${closedR ? "]" : ")"}`;
      return {
        bounds: [-6, 8, -0.85, 4.65],
        formula: [`A=[${a},4),\\quad B=(1,${b}]`, `A\\cap B=${common}`],
        legend: [
          [blue, "Множество A|Множина A"],
          [violet, "Множество B|Множина B"],
          [teal, "Пересечение|Перетин"],
        ],
        label: "Проверка принадлежности|Перевірка належності",
        result: `${x}${inside ? "\\in" : "\\notin"} A\\cap B`,
        note: "Пустой кружок исключает границу. Перенеси x в область, где оба отрезка окрашены.|Порожнє коло виключає межу. Перенеси x в область, де обидва відрізки зафарбовані.",
        draw(g) {
          for (const [y, left, right, color, cl, cr, name] of [
            [3.5, a, 4, blue, true, false, "A"],
            [2.25, 1, b, violet, false, true, "B"],
            [1, l, r, teal, closedL, closedR, "A ∩ B"],
          ] as const) {
            if (left > right) continue;
            g.line([left, y], [right, y], color, 7);
            g.dot([left, y], color, undefined, !cl);
            g.dot([right, y], color, undefined, !cr);
            g.tag([(left + right) / 2, y], name, color);
          }
          g.line([x, 0], [x, 4.4], amber, 1.7, true);
          g.dot([x, 0], amber, "x = " + x);
        },
        drag: (v) => [a, b, v],
      };
    },
  },
  functions: {
    fields: [
      f("a", "Под корнем x + a|Під коренем x + a", 2, 0, 4),
      f("b", "Исключённая точка|Виключена точка", 1, 0.5, 4),
      f("x", "Аргумент|Аргумент", 2, -4, 7),
    ],
    presets: [
      ["У границы|Біля межі", 2, 1, -2],
      ["Разрыв|Розрив", 2, 1, 1],
      ["Вне области|Поза областю", 2, 1, -3],
    ],
    build: ([a, b, x]) => {
      const fn = (t: number) => Math.sqrt(t + a) / (t - b),
        valid = x >= -a && x !== b,
        v = valid ? fn(x) : 0;
      const range = Math.max(5, Math.abs(v) * 1.2);
      return {
        bounds: [-5, 8, -range, range],
        formula: [
          tex`f(x)=\frac{\sqrt{x+${a}}}{x-${b}}`,
          tex`D=[${-a},+\infty)\setminus\{${b}\}`,
        ],
        legend: [
          [blue, "График|Графік"],
          [teal, "Область определения|Область визначення"],
          [amber, "Аргумент|Аргумент"],
        ],
        label: valid
          ? "Значение функции|Значення функції"
          : "Функция не определена|Функцію не визначено",
        result: valid ? `f(${x})\\approx ${n(v)}` : `${x}\\notin D`,
        note: "Сдвигай x. Подкоренное выражение должно быть неотрицательным, а знаменатель — ненулевым.|Рухай x. Підкореневий вираз має бути невід’ємним, а знаменник — ненульовим.",
        draw(g) {
          g.line([-a, 0], [g.xmax, 0], teal, 5);
          g.infinite([b, 0], [0, 1], violet, 1.7, true);
          g.curve(fn, blue, -a, b - 0.001);
          g.curve(fn, blue, b + 0.001);
          g.dot([-a, 0], teal);
          g.dot([b, 0], teal, undefined, true);
          g.guides([x, v], amber);
          g.dot([x, v], amber, valid ? `f = ${n(v)}` : "x ∉ D");
        },
        drag: (t) => [a, b, t],
      };
    },
  },
  function: {
    fields: [
      f("ε", "Допустимая ошибка|Допустима похибка", 1.6, 0.1, 4),
      f("k", "Наклон прямой|Нахил прямої", 4, 1, 6),
      f("x", "Аргумент|Аргумент", 2.3, 0.5, 3.5, 0.05),
    ],
    presets: [
      ["Внутри|Усередині", 1, 4, 2.15],
      ["Граница|Межа", 1, 4, 2.25],
      ["Точнее|Точніше", 0.2, 4, 2],
    ],
    build: ([e, k, x]) => {
      const L = 2 * k + 1,
        d = e / k,
        y = k * x + 1,
        err = Math.abs(y - L);
      return {
        bounds: [
          -0.2,
          4.2,
          L - Math.max(5.8, err + 1),
          L + Math.max(5.8, err + 1),
        ],
        formula: [
          tex`\lim_{x\to 2}(${k}x+1)=${n(L)}`,
          tex`\delta=\frac{\varepsilon}{${k}}\approx ${n(d, 4)}`,
        ],
        label:
          x === 2
            ? "Центр исключён|Центр виключено"
            : err < e - 1e-9
              ? "В пределах допуска|У межах допуску"
              : "Вне допуска|Поза допуском",
        result: tex`|f(x)-L|=${n(err)}${err < e - 1e-9 ? "<" : String.raw`\ge`}\varepsilon`,
        legend: [
          [blue, "f(x)"],
          [teal, "Полоса ε|Смуга ε"],
          [violet, "Интервал δ|Інтервал δ"],
        ],
        note: "Уменьши ε и проследи за шириной фиолетовой полосы. В определении предела рассматривают только x ≠ 2.|Зменш ε та простеж за шириною фіолетової смуги. В означенні границі розглядають лише x ≠ 2.",
        draw(g) {
          g.rect([g.xmin, L - e], [g.xmax, L + e], teal);
          g.rect([2 - d, g.ymin], [2 + d, g.ymax], violet);
          g.infinite([2, L], [1, k]);
          g.dot([2, L], blue, "L = " + n(L), true);
          if (x !== 2) {
            g.guides([x, y], amber);
            g.dot([x, y], amber, "x = " + x);
          }
        },
        drag: (t) => [e, k, t],
      };
    },
  },
  sides: {
    fields: [
      f("a", "Левый предел|Ліва границя", -1),
      f("b", "Правый предел|Права границя", 1),
      f("h", "Расстояние до 1|Відстань до 1", 1, 0.01, 3, 0.01),
    ],
    presets: [
      ["Совпадение|Збіг", 2, 2, 0.3],
      ["Скачок|Стрибок", 3, -2, 0.2],
    ],
    build: ([a, b, h]) => ({
      bounds: [-2.8, 4.8, -5, 5],
      formula: [tex`f(1-0)=${a}`, tex`f(1+0)=${b}`],
      legend: [
        [blue, "Слева|Зліва"],
        [teal, "Справа|Справа"],
      ],
      label:
        a === b
          ? "Общий предел|Спільна границя"
          : "Общего предела нет|Спільної границі немає",
      result: a === b ? tex`\lim_{x\to1}f(x)=${a}` : tex`${a}\ne ${b}`,
      note: "Приближай обе точки к 1, уменьшая h. Совпадение высот даёт двусторонний предел.|Наближай обидві точки до 1, зменшуючи h. Збіг висот дає двобічну границю.",
      draw(g) {
        g.infinite([1, 0], [0, 1], ink, 1, true);
        g.line([g.xmin, a], [1, a], blue, 3);
        g.line([1, b], [g.xmax, b], teal, 3);
        g.dot([1, a], blue, undefined, true);
        g.dot([1, b], teal, undefined, true);
        g.dot([1 - h, a], blue, "1 − h");
        g.dot([1 + h, b], teal, "1 + h");
      },
      drag: (x) => [a, b, Math.abs(x - 1)],
    }),
  },
  uncertainty: {
    fields: [
      f("x", "Аргумент|Аргумент", -1.65, -4, 0.5, 0.01),
      f("a", "Корень числителя|Корінь чисельника", -1, -3, 1, 0.1),
    ],
    presets: [
      ["Слева|Зліва", -2.05, -1],
      ["В точке|У точці", -2, -1],
      ["Справа|Справа", -1.95, -1],
    ],
    build: ([x, a]) => {
      const fn = (s: number) => (s - a) / (2 * s - 3),
        L = fn(-2);
      return {
        bounds: [-4.6, 1, Math.min(-0.95, fn(x) - 0.2), 1.2],
        formula: [
          tex`\frac{(x+2)(x${sign(-a)})}{(x+2)(2x-3)}`,
          tex`=\frac{x${sign(-a)}}{2x-3},\quad x\ne-2,\tfrac32`,
        ],
        legend: [
          [blue, "Дробь|Дріб"],
          [violet, "Выколотая точка|Виколота точка"],
        ],
        label:
          x === -2
            ? "Значение не определено|Значення не визначено"
            : "Значение и предел|Значення і границя",
        result:
          x === -2
            ? tex`L\approx ${n(L, 4)}`
            : tex`f(x)\approx ${n(fn(x), 4)},\quad L\approx ${n(L, 4)}`,
        note: "При x = −2 исходная дробь даёт 0/0. Сокращение общего множителя сохраняет значения во всех соседних точках.|За x = −2 початковий дріб дає 0/0. Скорочення спільного множника зберігає значення в усіх сусідніх точках.",
        draw(g) {
          g.curve(fn, blue, g.xmin, 1.499);
          g.curve(fn, blue, 1.501);
          g.guides([-2, L]);
          g.dot([-2, L], violet, "L", true);
          if (x !== -2) {
            g.guides([x, fn(x)], amber);
            g.dot([x, fn(x)], amber, "x = " + x);
          }
        },
        drag: (t) => [t, a],
      };
    },
  },
  sequences: {
    fields: [
      f("ε", "Точность|Точність", 0.1, 0.001, 0.5, 0.001),
      f("n", "Номер члена|Номер члена", 8, 1, 1200, 1),
    ],
    presets: [
      ["1%", 0.01, 100],
      ["0.1%", 0.001, 1000],
      ["Граница|Межа", 0.1, 9],
    ],
    build: ([e, nth]) => {
      const N = Math.floor(1 / e + 1e-9) - 1,
        last = Math.max(16, Math.ceil(1.4 * N), nth + 2),
        d = Math.max(2.8 * e, 1.2 / (nth + 1));
      return {
        bounds: [-0.065 * last, last, 1 - d, 1 + d * 0.6],
        axes: ["n", "y"],
        formula: [
          tex`x_n=\frac{n}{n+1}`,
          tex`|x_{${nth}}-1|=\frac{1}{${nth + 1}}${nth > N ? "<" : "\\ge"}\varepsilon`,
        ],
        label:
          nth > N
            ? "Член внутри полосы|Член усередині смуги"
            : "На границе или снаружи|На межі або зовні",
        result: tex`N=${N},\quad n\ge ${N + 1}`,
        legend: [
          [blue, "До порога|До порога"],
          [teal, "После порога|Після порога"],
          [amber, "Выбранный член|Вибраний член"],
        ],
        note: "Граница полосы не входит в неё. Первый гарантированно подходящий член имеет номер N + 1.|Межа смуги не входить до неї. Перший гарантовано придатний член має номер N + 1.",
        draw(g) {
          g.rect([0, 1 - e], [g.xmax, 1 + e], teal);
          g.infinite([0, 1], [1, 0], teal, 1.7, true);
          g.infinite([N, 1], [0, 1], violet, 1.5, true);
          g.tag([N, 1], "N = " + N, violet);
          for (let i = 1; i <= last; i++) {
            const y = i / (i + 1);
            if (y < g.ymin) continue;
            const [x1, y1] = g.xy([i, y]);
            g.ctx.fillStyle = i > N ? teal : blue;
            const s = last > 100 ? 3 : 6;
            g.ctx.fillRect(x1 - s / 2, y1 - s / 2, s, s);
          }
          g.dot([nth, nth / (nth + 1)], amber, "n = " + nth);
        },
        drag: (t) => [e, t],
      };
    },
  },
  standard: {
    fields: [
      f("k", "Коэффициент|Коефіцієнт", 5, 1, 8, 1),
      f("x", "Аргумент в радианах|Аргумент у радіанах", 0.4, -3, 3, 0.01),
    ],
    presets: [
      ["sin x / x", 1, 0.1],
      ["У нуля|Біля нуля", 5, -0.03],
    ],
    build: ([k, x]) => {
      const fn = (t: number) => (t === 0 ? k : Math.sin(k * t) / t);
      return {
        bounds: [-3.5, 3.5, -k * 0.42, k * 1.26],
        formula: [tex`f(x)=\frac{\sin(${k}x)}{x}`, tex`\lim_{x\to0} f(x)=${k}`],
        legend: [
          [blue, "Отношение|Відношення"],
          [teal, "Предел|Границя"],
        ],
        label: x
          ? "Приближение к пределу|Наближення до границі"
          : "В нуле дробь не определена|У нулі дріб не визначено",
        result: x ? tex`f(${x})\approx ${n(fn(x), 5)}` : tex`L=${k}`,
        note: "Выдели sin(kx)/(kx). Это отношение стремится к единице, а множитель k остаётся.|Виділи sin(kx)/(kx). Це відношення прямує до одиниці, а множник k залишається.",
        draw(g) {
          g.curve(fn);
          g.infinite([0, k], [1, 0], teal, 2, true);
          g.dot([0, k], teal, "L = " + k, true);
          if (x) {
            g.guides([x, fn(x)], amber);
            g.dot([x, fn(x)], amber, "x = " + x);
          }
        },
        drag: (t) => [k, t],
      };
    },
  },
  equivalents: {
    fields: [
      f("x", "Аргумент|Аргумент", 0.8, -1.8, 1.8, 0.01),
      f("b", "Коэффициент при x²|Коефіцієнт при x²", 2, 1, 1000, 1),
    ],
    presets: [
      ["Из урока|З уроку", 0.7, 1000],
      ["У нуля|Біля нуля", 0.1, 1],
    ],
    build: ([x, b]) => {
      const fn = (s: number) => s * s * (b + s),
        part = (s: number) => s * s * b;
      return {
        bounds: [-2, 2, -Math.max(3, 1.2 * b), Math.max(9, 4.6 * b)],
        formula: [
          tex`\alpha=x^3+${b}x^2`,
          tex`\frac{\alpha}{${b}x^2}=1+\frac{x}{${b}}`,
        ],
        legend: [
          [blue, "Функция|Функція"],
          [teal, "Главная часть|Головна частина"],
        ],
        label: x
          ? "Отношение функций|Відношення функцій"
          : "Предел отношения|Границя відношення",
        result: x
          ? tex`1+\frac{${x}}{${b}}\approx ${n(1 + x / b, 6)}`
          : tex`\lim_{x\to0}\frac{\alpha}{${b}x^2}=1`,
        note: "Вблизи нуля куб исчезает быстрее квадрата. Сравни отношение с единицей для разных b.|Поблизу нуля куб зникає швидше за квадрат. Порівняй відношення з одиницею для різних b.",
        draw(g) {
          g.curve(fn);
          g.curve(part, teal, g.xmin, g.xmax, true);
          g.line([x, fn(x)], [x, part(x)], amber, 3);
          g.dot([x, part(x)], teal);
          g.dot([x, fn(x)], blue, "x = " + x);
        },
        drag: (t) => [t, b],
      };
    },
  },
  continuity: {
    fields: [
      f("c", "Значение в точке|Значення в точці", 1, -2, 8),
      f("a", "Точка разрыва|Точка розриву", 2, 1, 4, 0.5),
    ],
    presets: [
      ["Устранить|Усунути", 4, 2],
      ["Разрыв|Розрив", 6, 2],
    ],
    build: ([c, a]) => ({
      bounds: [-3, 6, -3, 10],
      formula: [
        tex`f(x)=\frac{x^2-${n(a * a)}}{x-${a}},\quad x\ne ${a}`,
        tex`f(${a})=${c},\quad L=${2 * a}`,
      ],
      legend: [
        [blue, "График|Графік"],
        [teal, "Предел|Границя"],
        [amber, "Значение|Значення"],
      ],
      label:
        c === 2 * a
          ? "Функция непрерывна|Функція неперервна"
          : "Устранимый разрыв|Усувний розрив",
      result: tex`f(${a})-L=${n(c - 2 * a)}`,
      note: "Перемести оранжевую точку на пустой кружок. Для непрерывности значение в точке должно совпасть с пределом.|Перемісти помаранчеву точку на порожнє коло. Для неперервності значення в точці має збігтися з границею.",
      draw(g) {
        g.curve((x) => x + a);
        g.line([a, c], [a, 2 * a], amber, 2, true);
        g.dot([a, 2 * a], teal, c !== 2 * a ? "L" : undefined, true, 7);
        g.dot([a, c], amber, "c = " + c);
      },
      drag: (_, y) => [y, a],
    }),
  },
};
