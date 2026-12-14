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
  scale,
  add,
  vec,
  symmetric,
  deg,
} from "./plot";

const matrix = (a: number, b: number, c: number, d: number) =>
  tex`\begin{pmatrix}${a}&${b}\\${c}&${d}\end{pmatrix}`;
const column = (x: number, y: number) => tex`\binom{${x}}{${y}}`;
function grid(g: Plot, u: Point, v: Point) {
  for (let i = -6; i <= 6; i++) {
    g.infinite(scale(v, i), u, teal + "42", 1.2);
    g.infinite(scale(u, i), v, teal + "42", 1.2);
  }
  g.polygon([O, u, add(u, v), v], teal);
}
const m = (symbol: string, initial: number) =>
  f(symbol, "Элемент матрицы|Елемент матриці", initial, -4, 4, 0.25);
const same =
  "Прямые совпадают. Подходит каждая точка прямой.|Прямі збігаються. Підходить кожна точка прямої.";
const none =
  "Прямые параллельны и различны. Общих точек нет.|Прямі паралельні й різні. Спільних точок немає.";
export const algebra: Record<string, Lab> = {
  operations: {
    fields: [
      f("x", "Координата v", 2),
      f("y", "Координата v", -1),
      m("a", 1),
      m("b", 2),
      m("c", 3),
      m("d", 4),
    ],
    presets: [
      ["Поворот|Поворот", 2, -1, 0, -1, 1, 0],
      ["Отражение|Відбиття", 2, -1, 1, 0, 0, -1],
      ["Сдвиг|Зсув", 2, -1, 1, 1, 0, 1],
    ],
    build: ([x, y, a, b, c, d]) => {
      const u: Point = [a, c],
        v: Point = [b, d],
        w = add(scale(u, x), scale(v, y));
      return {
        bounds: symmetric(Math.max(5.4, 1.25 * Math.max(...w.map(Math.abs)))),
        equal: true,
        formula: [tex`Av=${matrix(a, b, c, d)}${column(x, y)}`],
        legend: [
          [blue, "Вектор v"],
          [teal, "Образ сетки|Образ сітки"],
          [amber, "Av"],
        ],
        label: "Результат умножения|Результат множення",
        result: tex`Av=${vec(...w)}`,
        note: "Потяни за v. Первый столбец матрицы умножается на x, второй на y. Сумма этих векторов даёт Av.|Потягни за v. Перший стовпець матриці множиться на x, другий на y. Сума цих векторів дає Av.",
        draw(g) {
          grid(g, u, v);
          g.path([O, scale(u, x), w], ink, 2, true);
          g.arrow(O, [x, y], blue, "v");
          g.arrow(O, w, amber, "Av");
          g.dot([x, y], blue);
        },
        drag: (x, y) => [x, y, a, b, c, d],
      };
    },
  },
  determinant: {
    fields: [m("a", 2), m("b", -1), m("c", 3), m("d", 4)],
    presets: [
      ["Смена знака|Зміна знака", -1, 2, 4, 3],
      ["Одна прямая|Одна пряма", 1, 2, 1, 2],
      ["Единичная|Одинична", 1, 0, 0, 1],
    ],
    build: ([a, b, c, d]) => {
      const u: Point = [a, c],
        v: Point = [b, d],
        w = add(u, v),
        D = a * d - b * c;
      return {
        bounds: symmetric(Math.max(5, Math.max(...w.map(Math.abs)) * 1.15)),
        equal: true,
        formula: [tex`A=${matrix(a, b, c, d)}`, tex`\det A=ad-bc=${n(D, 4)}`],
        legend: [
          [blue, "Столбец 1|Стовпець 1"],
          [teal, "Столбец 2|Стовпець 2"],
          [amber, "Площадь|Площа"],
        ],
        label: "Площадь параллелограмма|Площа паралелограма",
        result: tex`S=|\det A|=${n(Math.abs(D), 4)}`,
        note: !D
          ? "Столбцы линейно зависимы, площадь равна нулю.|Стовпці лінійно залежні, площа дорівнює нулю."
          : "Поменяй столбцы местами. Площадь сохранится, а знак определителя сменится на противоположный.|Поміняй стовпці місцями. Площа збережеться, а знак визначника зміниться на протилежний.",
        draw(g) {
          g.polygon([O, u, w, v], amber);
          g.arrow(O, u, blue, "u");
          g.arrow(O, v, teal, "v");
          g.dot(v, teal);
          g.tag(scale(w, 0.5), "S = " + n(Math.abs(D), 4), amber);
        },
        drag: (x, y) => [a, x, c, y],
      };
    },
  },
  inverse: {
    fields: [m("a", 2), m("b", 1), m("c", 1), m("d", 1)],
    presets: [
      ["Нет обратной|Немає оберненої", 1, 2, 1, 2],
      ["Масштаб", 2, 0, 0, 3],
    ],
    build: ([a, b, c, d]) => {
      const u: Point = [a, c],
        v: Point = [b, d],
        D = a * d - b * c,
        w = add(u, v);
      return {
        bounds: symmetric(Math.max(5, Math.max(...w.map(Math.abs)) * 1.2)),
        equal: true,
        formula: [tex`A=${matrix(a, b, c, d)},\quad\det A=${n(D, 4)}`],
        legend: [
          [blue, "Единичный квадрат|Одиничний квадрат"],
          [teal, "Образ|Образ"],
          [amber, "Обратный путь|Зворотний шлях"],
        ],
        label: "Обратная матрица|Обернена матриця",
        result: D
          ? tex`A^{-1}=\frac{1}{${n(D, 4)}}${matrix(d, -b, -c, a)}`
          : tex`\det A=0\ \Rightarrow\ \nexists A^{-1}`,
        note: D
          ? "Матрица A переводит квадрат в параллелограмм. Обратная матрица возвращает каждую вершину на место.|Матриця A переводить квадрат у паралелограм. Обернена матриця повертає кожну вершину на місце."
          : "Сетка сжалась. Разные точки перешли в одну, поэтому восстановить исходную точку однозначно нельзя.|Сітка стиснулася. Різні точки перейшли в одну, тому відновити початкову точку однозначно неможливо.",
        draw(g) {
          grid(g, u, v);
          g.rect(O, [1, 1], blue, blue + "26", 2.5);
          if (D) {
            g.arrow(u, [1, 0], amber, undefined, 2);
            g.arrow(v, [0, 1], amber, undefined, 2);
            g.arrow(w, [1, 1], amber, undefined, 2);
          }
          g.dot(w, teal, "Av");
          g.dot([1, 1], blue, "v");
        },
        drag: (x, y) => [x, b, y, d],
      };
    },
  },
  rank: {
    fields: [
      f("c", "Последний элемент|Останній елемент", 6, -6, 6, 0.25),
      f("b", "Центр второй строки|Центр другого рядка", 4, -6, 6, 0.25),
      f("a", "Начало второй строки|Початок другого рядка", 2, -4, 4, 0.25),
      f("k", "Множитель строки 1|Множник рядка 1", 1, 0, 2, 0.25),
    ],
    presets: [
      ["Ранг 0", 0, 0, 0, 0],
      ["Ранг 1", 6, 4, 2, 1],
      ["Ранг 2", 1, 4, 2, 1],
    ],
    build: ([c, b, a, k]) => {
      const cols: Point[] = [
          [k, a],
          [2 * k, b],
          [3 * k, c],
        ],
        minors = [k * (b - 2 * a), k * (c - 3 * a), k * (2 * c - 3 * b)],
        r = minors.some(Boolean) ? 2 : k || a || b || c ? 1 : 0;
      return {
        bounds: symmetric(7.4),
        equal: true,
        formula: [
          tex`A=\begin{pmatrix}${k}&${2 * k}&${3 * k}\\${a}&${b}&${c}\end{pmatrix}`,
          tex`M_{12},M_{13},M_{23}\colon\ ${minors.map((v) => n(v, 4)).join(",\\ ")}`,
        ],
        legend: [
          [blue, "v₁"],
          [teal, "v₂"],
          [amber, "v₃"],
        ],
        label:
          "Размерность пространства столбцов|Розмірність простору стовпців",
        result: tex`\operatorname{rank} A=${r}`,
        note: [
          "Все столбцы нулевые. Их линейные комбинации дают только начало координат.|Усі стовпці нульові. Їхні лінійні комбінації дають лише початок координат.",
          "Все столбцы лежат на одной прямой. Измени c, чтобы один из них вышел из неё.|Усі стовпці лежать на одній прямій. Зміни c, щоб один із них вийшов з неї.",
          "Хотя бы один минор второго порядка отличен от нуля. Два столбца порождают всю плоскость.|Принаймні один мінор другого порядку відмінний від нуля. Два стовпці породжують усю площину.",
        ][r],
        draw(g) {
          if (r === 2) {
            const [i, j] = [
              [0, 1],
              [0, 2],
              [1, 2],
            ][minors.findIndex(Boolean)];
            grid(g, cols[i], cols[j]);
          } else if (r === 1)
            g.infinite(
              O,
              cols.find((p) => p.some(Boolean))!,
              violet,
              5,
              true,
            );
          cols.forEach((p, i) => {
            const color = [blue, teal, amber][i];
            g.arrow(O, p, color);
            g.dot(p, color, "v" + (i + 1));
          });
        },
        drag: (_, y) => [y, b, a, k],
      };
    },
  },
  cramer: {
    fields: [
      f("a", "Коэффициент при x|Коефіцієнт при x", 2, -4, 4, 0.25),
      f("b", "Правая часть 1|Права частина 1", 5, -6, 6),
      f("c", "Правая часть 2|Права частина 2", 1, -6, 6),
    ],
    presets: [
      ["Параллельны|Паралельні", -1, 5, 1],
      ["Совпадают|Збігаються", -1, 5, -5],
      ["Пересечение|Перетин", 2, 5, 1],
    ],
    build: ([a, b, c]) => {
      const D = -1 - a,
        Dx = -b - c,
        Dy = c - b * a,
        x = D ? Dx / D : 0,
        y = D ? Dy / D : 0;
      return {
        bounds: symmetric(
          Math.max(6.8, Math.abs(x) * 1.22, Math.abs(y) * 1.22),
        ),
        equal: true,
        formula: [
          tex`\begin{cases}x+y=${b}\\${a}x-y=${c}\end{cases}`,
          tex`\Delta=${D},\ \Delta_x=${n(Dx)},\ \Delta_y=${n(Dy)}`,
        ],
        legend: [
          [blue, "I"],
          [teal, "II"],
          [amber, "Решение|Розв’язок"],
        ],
        label: "Решение системы|Розв’язок системи",
        result: D
          ? tex`(x,y)\approx${vec(x, y)}`
          : Dx
            ? tex`\varnothing`
            : tex`(t,${b}-t),\ t\in\mathbb R`,
        note: !D
          ? Dx
            ? none
            : same
          : "Раздели Δx и Δy на Δ. Координаты пересечения удовлетворяют обоим уравнениям. Потяни за точку, чтобы сдвинуть прямые.|Поділи Δx і Δy на Δ. Координати перетину задовольняють обидва рівняння. Потягни за точку, щоб зсунути прямі.",
        draw(g) {
          g.infinite([0, b], [1, -1]);
          g.infinite([0, -c], [1, a], teal, 3, true);
          if (D) {
            g.guides([x, y]);
            g.dot([x, y], amber, n(x, 2) + ", " + n(y, 2));
          }
        },
        drag: (x, y) => [a, x + y, a * x - y],
      };
    },
  },
  gauss: {
    fields: [
      f("k", "Множитель строки 1|Множник рядка 1", 0, 0, 3, 0.1),
      f("b", "Коэффициент при y|Коефіцієнт при y", 4, -2, 6, 0.25),
      f("c", "Правая часть 2|Права частина 2", 0),
    ],
    presets: [
      ["Свободная y|Вільна y", 2, 4, 0],
      ["Противоречие|Суперечність", 2, 4, 2],
      ["Одна точка", 2, 3, 1],
    ],
    build: ([k, b, c]) => {
      const u = 2 - k,
        v = b - 2 * k,
        y = b === 4 ? 0 : c / (b - 4),
        x = -2 * y;
      return {
        bounds: symmetric(Math.max(5.6, Math.abs(x) * 1.2)),
        equal: true,
        formula: [
          tex`R_2\leftarrow R_2-${k}R_1`,
          tex`\left(\begin{array}{cc|c}1&2&0\\${n(u)}&${n(v)}&${c}\end{array}\right)`,
        ],
        legend: [
          [blue, "I"],
          [violet, "II"],
          [teal, "Новая II|Нова II"],
        ],
        label: "После преобразования|Після перетворення",
        result:
          b !== 4
            ? tex`(x,y)\approx${vec(x, y)}`
            : c
              ? tex`0=${c}\ \Rightarrow\ \varnothing`
              : tex`(x,y)=(-2t,t)`,
        note:
          k !== 2
            ? "Доведи k до 2, чтобы исключить x из второй строки. Решения системы при вычитании строк сохраняются.|Доведи k до 2, щоб вилучити x із другого рядка. Розв’язки системи при відніманні рядків зберігаються."
            : b !== 4
              ? "Из второй строки найди y, затем подставь в первую и вычисли x.|З другого рядка знайди y, потім підстав у перший та обчисли x."
              : c
                ? none
                : same,
        draw(g) {
          g.infinite([c / 2, 0], [b, -2], violet, 6, true);
          g.infinite(O, [2, -1]);
          if (u || v)
            g.infinite(
              Math.abs(u) > Math.abs(v) ? [c / u, 0] : [0, c / v],
              [v, -u],
              teal,
              2.5,
              true,
            );
          else g.tag([0, 3], "0 = " + c, c ? amber : teal);
          if (b !== 4) g.dot([x, y], amber, "P");
        },
      };
    },
  },
  spectrum: {
    fields: [
      f("φ", "Угол вектора, °|Кут вектора, °", 25, -180, 180, 1),
      m("a", 2),
      m("b", 1),
      m("d", 2),
    ],
    presets: [
      ["λ = 3", 45, 2, 1, 2],
      ["λ = 1", -45, 2, 1, 2],
      ["Все направления|Усі напрямки", 15, 2, 0, 2],
    ],
    build: ([angle, a, b, d]) => {
      const u: Point = [Math.cos(angle * deg), Math.sin(angle * deg)],
        w: Point = [a * u[0] + b * u[1], b * u[0] + d * u[1]],
        r = Math.hypot(a - d, 2 * b),
        t = Math.atan2(2 * b, a - d) / 2;
      const eigen = Math.abs(u[0] * w[1] - u[1] * w[0]) < 1e-8;
      return {
        bounds: symmetric(Math.max(3.8, (Math.abs(a + d) + r) * 0.62)),
        equal: true,
        formula: [tex`A=${matrix(a, b, b, d)}`, tex`Av\approx${vec(...w)}`],
        legend: [
          [blue, "v"],
          [amber, "Av"],
          [teal, "Собственные оси|Власні осі"],
        ],
        label: "Собственные числа|Власні числа",
        result: tex`\lambda_1\approx${n((a + d + r) / 2)},\quad\lambda_2\approx${n((a + d - r) / 2)}`,
        note: !r
          ? "Матрица кратна единичной. Любой ненулевой вектор собственный.|Матриця кратна одиничній. Будь-який ненульовий вектор власний."
          : eigen
            ? "Av = λv. Вектор лежит на собственной оси, его длина умножается на модуль λ.|Av = λv. Вектор лежить на власній осі, його довжина множиться на модуль λ."
            : "Поверни v к одной из пунктирных осей. На ней образ Av станет кратным v.|Поверни v до однієї з пунктирних осей. На ній образ Av стане кратним v.",
        draw(g) {
          if (r) {
            g.infinite(O, [Math.cos(t), Math.sin(t)], teal, 2, true);
            g.infinite(O, [-Math.sin(t), Math.cos(t)], violet, 2, true);
          }
          g.param(
            (x) => [Math.cos(x), Math.sin(x)],
            0,
            2 * Math.PI,
            blue,
            1.4,
            true,
          );
          g.arrow(O, w, amber, "Av", 4);
          g.arrow(O, u, blue, "v");
          g.dot(u, blue);
        },
        drag: (x, y) => [Math.atan2(y, x) / deg, a, b, d],
      };
    },
  },
};
