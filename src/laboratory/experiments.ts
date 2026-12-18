import {
  coefficients,
  formula,
  integral,
  quadrature,
  fmt,
  terms,
  texMatrix,
} from "./expression";
import {
  reduce,
  eliminate,
  realEigen2,
  add,
  dot,
  mesh,
  type Mat,
  type Vec,
} from "./algebra";
export const tabs = [
  "Поверхности|Поверхні",
  "Функции|Функції",
  "Матрицы|Матриці",
  "Интегралы|Інтеграли",
  "Векторы|Вектори",
];
export const presets = [
  [
    "3x² + 3y² − 2z² + 2xy = 4",
    "3x² + 3y² + 2z² + 2xy = 8",
    "x² + y² − z² = 0",
    "x² - y² = z",
    "z² - x² - y² = 2",
    "(x-1)² + (y+1)² + z² = 4",
    "x² + y² = 2",
  ],
  [
    "sin(x) + x/3",
    "(x^2-1)/(x-2)",
    "x^3 - 3x",
    "exp(-x^2)",
    "cos(2x)",
    "ln(x)",
    "sqrt(x)",
  ],
  ["2 1 1 3", "0 -1 1 0", "1 1 0 1", "1 2 2 4", "2 1 0 1 3 0 0 0 2"],
  ["x^2", "sin(x)", "sqrt(x)", "exp(-x^2)", "1/(1+x^2)", "x^3-2x"],
  ["2 1 1 -1 2 0", "1 0 0 0 1 0", "2 2 2 1 1 1"],
];
export const presetNames = [
  [
    "Однополостный гиперболоид|Однопорожнинний гіперболоїд",
    "Эллипсоид|Еліпсоїд",
    "Конус",
    "Седло|Сідло",
    "Двуполостный гиперболоид|Двопорожнинний гіперболоїд",
    "Смещённая сфера|Зсунута сфера",
    "Цилиндр|Циліндр",
  ],
  [],
  [
    "Растяжение|Розтягнення",
    "Поворот на 90°",
    "Сдвиг|Зсув",
    "Вырожденная матрица|Вироджена матриця",
    "Пространство 3D|Простір 3D",
  ],
  [],
  [
    "Два вектора|Два вектори",
    "Ортогональные|Ортогональні",
    "Коллинеарные|Колінеарні",
  ],
];
export const layerLabels = [
  ["Сечение|Переріз", "Сетка поверхности|Сітка поверхні"],
  [
    "Производная|Похідна",
    "Вторая производная|Друга похідна",
    "Касательная|Дотична",
    "Асимптоты|Асимптоти",
    "Экстремумы|Екстремуми",
    "Площадь|Площа",
    "Ряд Тейлора",
  ],
  [
    "Единичный квадрат|Одиничний квадрат",
    "Собственные векторы|Власні вектори",
    "Исходная сетка|Початкова сітка",
  ],
  ["Прямоугольники|Прямокутники", "Площадь|Площа"],
  [
    "Сумма|Сума",
    "Векторное произведение|Векторний добуток",
    "Параллелограмм|Паралелограм",
  ],
];
export const colors = [
  "#088698",
  "#8453c7",
  "#e37832",
  "#947356",
  "#ce4362",
  "#0b9890",
  "#ab3e8c",
];
export const methods = ["Левые|Ліві", "Средние|Середні", "Правые|Праві"];
export const initialView = {
  yaw: 0.83,
  pitch: 0.31,
  zoom: 1,
  dx: 0,
  dy: 0,
  grid: true,
  axes: true,
};
export type View = typeof initialView;
export function initial(tab: number, i = 0) {
  const raw = presets[tab][i];
  return {
    tab,
    raw,
    base: raw,
    c:
      tab === 0
        ? coefficients(raw)
        : tab === 2 || tab === 4
          ? raw.split(" ").map(Number)
          : [],
    layers: [
      [true, true],
      [true, false, true, false, true, false, false],
      [true, true, true],
      [true, true],
      [true, true, true],
    ][tab],
    phase: tab === 2 ? 1 : 0,
    cut: 0.16,
    plane: 2,
    x: tab === 1 && i === 1 ? 0 : 1,
    degree: 3,
    a: tab === 1 ? -1 : 0,
    b: tab === 3 && i === 1 ? Math.PI : 2,
    n: 12,
    method: 1,
    view: initialView,
  };
}
export type Experiment = ReturnType<typeof initial>;
export const matrixOf = (c: number[]): Mat =>
  c.length === 4
    ? [c.slice(0, 2), c.slice(2)]
    : [c.slice(0, 3), c.slice(3, 6), c.slice(6)];
export function cross(a: Vec, b: Vec) {
  return a.map(
    (_, i) => a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3],
  );
}
export const vecTex = (v: Vec) =>
  "(" + v.map((n) => fmt(n, 4)).join(",\\ ") + ")";
export function geometry(s: Experiment, detail: number) {
  const q = reduce(s.tab === 0 ? s.c : [1, 1, 1, 0, 0, 0, 0, 0, 0, 1]);
  const matrix = matrixOf(s.tab === 2 ? s.c : [1, 0, 0, 1]);
  const [u, v] =
    s.tab === 4
      ? [s.c.slice(0, 3), s.c.slice(3)]
      : [
          [1, 0, 0],
          [0, 1, 0],
        ];
  const normal = cross(u, v),
    sum = add(u, v),
    cos = dot(u, v) / Math.hypot(...u) / Math.hypot(...v);
  const angle = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  return {
    q,
    matrix,
    normal,
    sum,
    u,
    v,
    angle,
    mesh: s.tab === 0 ? mesh(q, detail) : null,
    gauss: eliminate(matrix),
    eigen: matrix.length === 2 ? realEigen2(matrix) : [],
  };
}
export type Geometry = ReturnType<typeof geometry>;
export function analyze(s: Experiment) {
  const fn = formula(s.tab === 1 || s.tab === 3 ? s.raw : "0");
  const area =
    s.tab === 3 || (s.tab === 1 && s.layers[5]) ? integral(fn.f, s.a, s.b) : 0;
  const unsigned =
    s.tab === 1 && s.layers[5]
      ? Math.abs(integral((x) => Math.abs(fn.f(x)), s.a, s.b))
      : 0;
  return { fn, area, unsigned };
}
export function curves(s: Experiment, { fn, area, unsigned } = analyze(s)) {
  const t = fn.series(s.x, s.degree);
  const total = s.tab === 3 ? quadrature(fn.f, s.a, s.b, s.n, s.method / 2) : 0;
  const poly = terms(
    t.map((x) => (Math.abs(x) < 1e-12 ? 0 : x)),
    t.map((_, i) =>
      i
        ? "(x-" +
          (s.x < 0 ? "(" + s.x + ")" : s.x) +
          ")" +
          (i > 1 ? "^" + i : "")
        : "",
    ),
  );
  return { fn, t, area, total, poly, unsigned };
}
export type Curves = ReturnType<typeof curves>;
export const transformAt = (m: Mat, p: number) =>
  m.map((row, i) => row.map((v, j) => v * p + (i === j ? 1 - p : 0)));
export function study(s: Experiment) {
  const lesson =
    s.tab === 0
      ? ["/algebra/curves/surfaces", "/algebra/eigen/principal-axes"]
      : s.tab === 1
        ? [
            "/analysis/derivatives/graph",
            "/analysis/derivatives/taylor",
            "/analysis/derivatives/extrema",
          ]
        : s.tab === 2
          ? [
              "/algebra/matrices/rank",
              "/algebra/matrices/inverse",
              "/algebra/systems/gauss",
              "/algebra/eigen/spectrum",
            ]
          : s.tab === 3
            ? ["/analysis/integrals/primitive", "/analysis/integrals/methods"]
            : ["/algebra/vectors/dot", "/algebra/vectors/cross"];
  return lesson;
}
export const areaTex = (s: Experiment, f: Curves) =>
  "\\int_{" +
  fmt(s.a) +
  "}^{" +
  fmt(s.b) +
  "}" +
  f.fn.tex +
  "\\,dx" +
  (isFinite(f.area) ? "\\approx " + fmt(f.area, 6) : "\\quad ?");
export function steps(s: Experiment, g: Geometry, f: Curves): string[][] {
  const { q, gauss, matrix } = g;
  const { t, poly } = f;
  switch (s.tab) {
    case 0:
      return [
        [
          "Матрица формы|Матриця форми",
          "A=" + texMatrix(q.A) + ",\\quad b=" + vecTex(q.l),
          "Смешанные коэффициенты делим пополам. Записываем уравнение в виде xᵀAx + bᵀx = c.|Мішані коефіцієнти ділимо навпіл. Записуємо рівняння у вигляді xᵀAx + bᵀx = c.",
        ],
        [
          "Собственные числа|Власні числа",
          "\\det(A-\\lambda I)=0,\\quad \\lambda=" + vecTex(q.d),
          "Знаки собственных чисел определяют тип квадратичной формы.|Знаки власних чисел визначають тип квадратичної форми.",
        ],
        [
          "Поворот осей",
          "Q=" + texMatrix(q.q) + ",\\quad Qb=" + vecTex(q.b),
          "Строки Q — ортонормированные собственные векторы. В координатах Qx смешанные члены исчезают.|Рядки Q — ортонормовані власні вектори. У координатах Qx мішані члени зникають.",
        ],
        [
          "Перенос начала координат|Перенесення початку координат",
          "p=" + vecTex(q.center) + ",\\quad (u,v,w)^T=Q(x-p)",
          "Дополняем квадраты. В направлении с нулевым собственным числом линейный член может сохраниться.|Доповнюємо квадрати. У напрямку з нульовим власним числом лінійний член може зберегтися.",
        ],
        ["Канонический вид|Канонічний вигляд", q.equation, q.name],
      ];
    case 1:
      return [
        [
          "Значение функции|Значення функції",
          "x_0=" + s.x + ",\\quad f(x_0)=" + fmt(t[0]),
        ],
        [
          "Коэффициенты разложения|Коефіцієнти розкладу",
          "c_k=\\frac{f^{(k)}(x_0)}{k!},\\quad c_1=" +
            fmt(t[1]) +
            ",\\ c_2=" +
            fmt(t[2]),
          "Вычисляем коэффициенты для каждой операции в формуле.|Обчислюємо коефіцієнти для кожної операції у формулі.",
        ],
        [
          "Касательная|Дотична",
          isFinite(t[1])
            ? "y=" + terms([t[1], t[0] - s.x * t[1]], ["x", ""])
            : "",
          "Угловой коэффициент равен первой производной, если она существует.|Кутовий коефіцієнт дорівнює першій похідній, якщо вона існує.",
        ],
        [
          "Полином Тейлора|Поліном Тейлора",
          t.every(isFinite) ? "T_" + s.degree + "(x)=" + poly : "",
          "Приближение в окрестности выбранной точки. Прочерк означает, что значение не определено или недоступно.|Наближення в околі вибраної точки. Риска означає, що значення не визначене або недоступне.",
        ],
        ...(s.layers[5]
          ? [
              [
                "Определённый интеграл|Визначений інтеграл",
                areaTex(s, f),
                "Для геометрической площади интегрируем модуль функции от меньшей границы до большей.|Для геометричної площі інтегруємо модуль функції від меншої межі до більшої.",
              ],
            ]
          : []),
      ];
    case 2:
      return [
        [
          "Определитель и ранг|Визначник і ранг",
          "\\det A=" +
            fmt(gauss.det) +
            ",\\quad \\operatorname{rank} A=" +
            gauss.rank,
          "Преобразуем строки расширенной матрицы до приведённого ступенчатого вида.|Перетворюємо рядки розширеної матриці до зведеного східчастого вигляду.",
        ],
        ...gauss.steps.map((r, i) => [
          i ? "Операция " + i + "|Операція " + i : "Метод Гаусса",
          r.op + "\\quad " + texMatrix(r.m),
        ]),
        [
          "Обратная матрица|Обернена матриця",
          gauss.inverse ? "A^{-1}=" + texMatrix(gauss.inverse) : "",
          gauss.inverse
            ? "Справа получили обратную матрицу.|Праворуч отримали обернену матрицю."
            : "Матрица вырождена. Обратной нет.|Матриця вироджена. Оберненої немає.",
        ],
        ...(matrix.length === 2
          ? [
              [
                "Собственные векторы|Власні вектори",
                g.eigen
                  .map((e) => "\\lambda=" + fmt(e.l) + ",\\ v=" + vecTex(e.v))
                  .join("\\quad "),
                g.eigen.length
                  ? "Av = λv"
                  : "Нет вещественных собственных векторов.|Немає дійсних власних векторів.",
              ],
            ]
          : []),
      ];
    case 3:
      return [
        [
          "Разбиение|Розбиття",
          "\\Delta x=\\frac{b-a}{n}=" + fmt((s.b - s.a) / s.n, 7),
        ],
        [
          "Точки выборки|Точки вибірки",
          "x_i=a+(i+" + s.method / 2 + ")\\Delta x,\\quad 0\\le i<n",
          methods[s.method],
        ],
        [
          "Сумма площадей со знаком|Сума площ зі знаком",
          "S_{" +
            s.n +
            "}=\\Delta x\\sum_{i=0}^{n-1} f(x_i)\\approx " +
            fmt(f.total, 7),
        ],
        [
          "Численная проверка|Чисельна перевірка",
          areaTex(s, f),
          isFinite(f.area)
            ? "Проверяем результат методом Симпсона. Если оценки расходятся, делим отрезок пополам и повторяем проверку.|Перевіряємо результат методом Сімпсона. Якщо оцінки відрізняються, ділимо відрізок навпіл і повторюємо перевірку."
            : "Не удалось подтвердить сходимость. Проверь границы и разрывы.|Не вдалося підтвердити збіжність. Перевір межі та розриви.",
        ],
        [
          "Оценка разницы|Оцінка різниці",
          "\\left|S_n-I\\right|\\approx " + fmt(Math.abs(f.area - f.total), 7),
        ],
      ];
    default:
      return [
        ["Сумма|Сума", "a+b=" + vecTex(g.sum)],
        [
          "Скалярное произведение|Скалярний добуток",
          "a\\cdot b=" +
            g.u.map((n, i) => "(" + n + ")(" + g.v[i] + ")").join("+") +
            "=" +
            fmt(dot(g.u, g.v)),
        ],
        [
          "Угол|Кут",
          "\\cos\\varphi=\\frac{a\\cdot b}{\\|a\\|\\|b\\|},\\quad\\varphi\\approx " +
            fmt(g.angle, 2) +
            "^\\circ",
        ],
        [
          "Векторное произведение|Векторний добуток",
          "a\\times b=" + vecTex(g.normal),
        ],
        [
          "Площадь параллелограмма|Площа паралелограма",
          "S=\\|a\\times b\\|=" + fmt(Math.hypot(...g.normal)),
        ],
      ];
  }
}
