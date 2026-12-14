import {
  type Lab,
  type Point,
  field as f,
  fmt as n,
  tex,
  blue,
  teal,
  amber,
  violet,
  ink,
  O,
  deg,
  symmetric,
  sign,
  vec,
  tau,
} from "./plot";
const terms = f("N", "Число шагов|Кількість кроків", 5, 1, 12, 1);
const xCoord = f("x", "Первая координата|Перша координата", 3);
const yCoord = f("y", "Вторая координата|Друга координата", 2);
const polar = (a: number, r = 1): Point => [r * Math.cos(a), r * Math.sin(a)];
const diagonal = [
  f("a", "Первое значение|Перше значення", -2),
  f("b", "Второе значение|Друге значення", 2),
];
const cut = f("s", "Граница ступеней|Межа сходинок", 2, 0.5, 4.5, 0.5);
const levels = [
  cut,
  f("a", "Первая высота|Перша висота", 3),
  f("b", "Вторая высота|Друга висота", -2),
];

export const functional: Record<string, Lab> = {
  metric: {
    fields: [
      f("p", "Показатель нормы|Показник норми", 2, 1, 12, 0.5),
      xCoord,
      yCoord,
    ],
    presets: [
      ["Ромб|Ромб", 1, 1, 2],
      ["Круг|Круг", 2, 1, 2],
      ["Почти квадрат|Майже квадрат", 12, 2.5, 2.5],
    ],
    build: ([p, x, y]) => {
      const norm = (a: number, b: number) =>
          (Math.abs(a) ** p + Math.abs(b) ** p) ** (1 / p),
        d = norm(x, y);
      return {
        bounds: symmetric(4.6),
        equal: true,
        formula: [tex`\|v\|_p=(|x|^p+|y|^p)^{1/p}`, tex`B=\{v:\|v\|_p<3\}`],
        legend: [
          [blue, "Граница шара|Межа кулі"],
          [teal, "Внутри|Усередині"],
          [amber, "На границе или вне|На межі або поза"],
        ],
        label: "Норма точки|Норма точки",
        result: tex`\|${vec(x, y)}\|_{${p}}\approx ${n(d)}`,
        note: "Перетащи точку и меняй p. Радиус остаётся равным трём, а форма границы меняется.|Перетягни точку та змінюй p. Радіус лишається рівним трьом, а форма межі змінюється.",
        draw(g) {
          g.param(
            (t) => polar(t, 3 / norm(...polar(t))),
            0,
            tau,
            blue,
            2,
            true,
          );
          g.guides([x, y]);
          g.arrow(O, [x, y], ink);
          g.dot([x, y], d < 3 - 1e-9 ? teal : amber, "v");
        },
        drag: (a, b) => [p, a, b],
      };
    },
  },
  complete: {
    fields: [
      terms,
      f("q", "Знаменатель прогрессии|Знаменник прогресії", 0.5, 0.2, 0.9, 0.05),
    ],
    presets: [
      ["Быстро|Швидко", 4, 0.3],
      ["Медленно|Повільно", 9, 0.85],
    ],
    build: ([m, q]) => {
      const s = (k: number) => 1 - q ** k;
      return {
        bounds: [-0.5, 13, -0.12, 1.22],
        axes: ["n", "S"],
        formula: [
          tex`S_n=(1-q)\sum_{k=0}^{n-1}q^k=1-q^n`,
          tex`m>N\Rightarrow |S_m-S_N|<q^N`,
        ],
        legend: [
          [blue, "Частичные суммы|Часткові суми"],
          [teal, "Хвост|Хвіст"],
        ],
        label: "Расстояние до предела|Відстань до границі",
        result: tex`1-S_{${m}}=${q}^{${m}}\approx ${n(q ** m, 6)}`,
        note: "Вся оставшаяся последовательность лежит в полосе. Приблизь q к единице и сравни ширину полосы.|Уся подальша послідовність лежить у смузі. Наблизь q до одиниці та порівняй ширину смуги.",
        draw(g) {
          g.rect([m, s(m)], [13, 1], teal);
          g.line([0, 1], [13, 1], teal, 2, true);
          for (let k = 1; k <= 12; k++)
            g.dot([k, s(k)], k === m ? amber : blue, k === m ? "N" : undefined);
        },
        drag: (x) => [x, q],
      };
    },
  },
  contraction: {
    fields: [
      terms,
      f("q", "Наклон|Нахил", 0.5, -0.9, 0.9, 0.05),
      f("c", "Неподвижная точка|Нерухома точка", 1, -2, 2),
      f("x₀", "Старт|Старт", -2, -3, 3),
    ],
    presets: [
      ["Лестница|Сходи", 6, 0.6, 2, -2],
      ["Спираль|Спіраль", 8, -0.7, 0, 3],
      ["Один шаг|Один крок", 1, 0, 1, -1],
    ],
    build: ([m, q, c, x]) => {
      const T = (v: number) => c + q * (v - c),
        end = c + q ** m * (x - c),
        r = Math.max(3.8, Math.abs(T(x)) + 0.7);
      return {
        bounds: symmetric(r),
        equal: true,
        formula: [
          tex`T(x)=${q}x${sign((1 - q) * c)}`,
          tex`x_{k+1}=T(x_k),\quad x_*=${c}`,
        ],
        legend: [
          [teal, "Диагональ|Діагональ"],
          [blue, "Отображение|Відображення"],
          [amber, "Итерации|Ітерації"],
        ],
        label: "После N шагов|Після N кроків",
        result: tex`x_{${m}}\approx ${n(end)},\quad |x_N-x_*|\approx ${n(Math.abs(end - c), 5)}`,
        note: "Иди от графика к диагонали и обратно. Отрицательный наклон меняет сторону на каждом шаге.|Рухайся від графіка до діагоналі й назад. Від’ємний нахил змінює бік на кожному кроці.",
        draw(g) {
          g.infinite(O, [1, 1], teal, 2, true);
          g.infinite([0, T(0)], [1, q], blue);
          let u = x,
            v = 0;
          for (let k = 0; k < m; k++) {
            const w = T(u);
            g.line([u, v], [u, w], amber);
            g.line([u, w], [w, w], amber);
            u = v = w;
          }
          g.dot([c, c], teal, "x*");
          g.dot([x, 0], amber, "x₀");
        },
        drag: (a) => [m, q, c, a],
      };
    },
  },
  compact: {
    fields: [
      f("N", "Число центров|Кількість центрів", 4, 1, 12, 1),
      f("ε", "Радиус|Радіус", 0.6, 0.1, 2, 0.05),
    ],
    presets: [
      ["Пробелы|Прогалини", 3, 0.5],
      ["Касание|Дотик", 4, 0.5],
      ["Покрытие|Покриття", 5, 0.55],
    ],
    build: ([m, r]) => {
      const h = 4 / m,
        ok = r > h / 2;
      return {
        bounds: [-0.65, 4.65, -0.8, 2.1],
        axes: false,
        formula: [tex`K=[0,4],\quad h=4/${m}`, tex`x_j=(j-\tfrac12)h`],
        legend: [
          [blue, "Открытые шары|Відкриті кулі"],
          [amber, "Пропущенные точки|Пропущені точки"],
        ],
        label: ok
          ? "Отрезок покрыт|Відрізок покрито"
          : "Покрытие неполное|Покриття неповне",
        result: tex`\varepsilon=${n(r)} ${ok ? ">" : String.raw`\le`} h/2=2/${m}`,
        note: "Открытые шары исключают концы. При точном касании между соседними шарами остаётся одна точка.|Відкриті кулі виключають кінці. За точного дотику між сусідніми кулями лишається одна точка.",
        draw(g) {
          g.line(O, [4, 0], ok ? teal : ink, 5);
          g.tag([0, -0.28], "0");
          g.tag([4, -0.28], "4");
          for (let i = 0; i < m; i++) {
            const c = (i + 0.5) * h,
              y = 0.6 + 0.62 * (i % 2);
            g.line([c - r, y], [c + r, y], blue, 4);
            g.dot([c - r, y], blue, "", true, 3);
            g.dot([c + r, y], blue, "", true, 3);
            g.line([c, y], [c, 0], teal, 1, true);
            g.dot([c, 0], teal, "", false, 3);
          }
          if (!ok)
            for (let i = 0; i <= m; i++) g.dot([i * h, 0], amber, "", false, 4);
        },
        drag: (a) => [m, Math.abs(a - h / 2)],
      };
    },
  },
  bounded: {
    fields: [
      f("a", "Коэффициент x|Коефіцієнт x", 3),
      f("b", "Коэффициент y|Коефіцієнт y", -4),
      f("θ", "Угол в градусах|Кут у градусах", 25, -180, 180, 1),
    ],
    presets: [
      ["Максимум|Максимум", 2, 2, 45],
      ["Ядро|Ядро", 2, 2, 135],
      ["Нулевой|Нульовий", 0, 0, 30],
    ],
    build: ([a, b, t]) => {
      const len = Math.hypot(a, b),
        v = polar(t * deg),
        value = a * v[0] + b * v[1];
      return {
        bounds: symmetric(1.5),
        equal: true,
        formula: [tex`f(x,y)=${a}x${sign(b)}y`, tex`v=(\cos\theta,\sin\theta)`],
        legend: [
          [blue, "Единичный вектор|Одиничний вектор"],
          [teal, "Направление максимума|Напрям максимуму"],
          [amber, "Уровень|Рівень"],
        ],
        label: "Значение и норма|Значення й норма",
        result: tex`|f(v)|\approx ${n(Math.abs(value))},\quad\|f\|\approx ${n(len)}`,
        note: "Поверни вектор на окружности. Вдоль вектора коэффициентов модуль значения достигает нормы.|Поверни вектор на колі. Уздовж вектора коефіцієнтів модуль значення досягає норми.",
        draw(g) {
          g.param((t) => polar(t), 0, tau, ink, 1.4);
          if (len) {
            g.arrow(O, [a / len, b / len], teal, "a/‖a‖");
            g.infinite(v, [-b, a], amber, 2, true);
          }
          g.arrow(O, v, blue, "v");
        },
        drag: (x, y) => [a, b, Math.atan2(y, x) / deg],
      };
    },
  },
  fourier: {
    fields: [xCoord, yCoord, f("θ", "Угол базиса|Кут базису", 30, -90, 90, 1)],
    presets: [
      ["Ось x|Вісь x", 3, 4, 0],
      ["Ортогонально|Ортогонально", -2, 2, 45],
      ["Без ошибки|Без похибки", 2, 2, 45],
    ],
    build: ([x, y, t]) => {
      const e = polar(t * deg),
        a = x * e[0] + y * e[1],
        p = polar(t * deg, a),
        d = Math.hypot(x - p[0], y - p[1]);
      return {
        bounds: symmetric(5.2),
        equal: true,
        formula: [
          tex`P_ev=\langle v,e\rangle e`,
          tex`\|v\|^2=\|P_ev\|^2+\|v-P_ev\|^2`,
        ],
        legend: [
          [blue, "Вектор|Вектор"],
          [teal, "Проекция|Проєкція"],
          [amber, "Остаток|Залишок"],
        ],
        label: "Коэффициент и ошибка|Коефіцієнт і похибка",
        result: tex`c_1\approx ${n(a)},\quad\|v-P_ev\|\approx ${n(d)}`,
        note: "Перетащи конец вектора. Остаток всегда перпендикулярен направлению проекции.|Перетягни кінець вектора. Залишок завжди перпендикулярний до напряму проєкції.",
        draw(g) {
          g.infinite(O, e, ink, 1.4, true);
          g.arrow(O, [x, y], blue, "v");
          g.arrow(O, p, teal, "P");
          g.line(p, [x, y], amber, 3, true);
          g.dot([x, y], blue);
        },
        drag: (x, y) => [x, y, t],
      };
    },
  },
  weak: {
    fields: [
      f("n", "Индекс вектора|Індекс вектора", 5, 1, 16, 1),
      f("p", "Степень убывания|Степінь спадання", 1, 0.6, 2, 0.1),
    ],
    presets: [
      ["Первый|Перший", 1, 1],
      ["Медленный спад|Повільний спад", 12, 0.6],
      ["Быстрый спад|Швидкий спад", 12, 2],
    ],
    build: ([m, p]) => ({
      bounds: [-0.3, 17, -0.1, 1.28],
      axes: ["k", ""],
      formula: [
        tex`x=e_{${m}},\quad y_k=k^{-${p}}`,
        tex`\langle e_n,y\rangle=y_n`,
      ],
      legend: [
        [blue, "Вектор eₙ|Вектор eₙ"],
        [teal, "Координаты y|Координати y"],
        [amber, "Отклик|Відгук"],
      ],
      label: "Отклик и норма|Відгук і норма",
      result: tex`y_{${m}}\approx ${n(m ** -p, 5)},\quad\|e_n\|=1`,
      note: "Сдвинь единичный импульс вправо. Для фиксированного y отклик убывает, хотя высота импульса постоянна.|Посунь одиничний імпульс праворуч. Для фіксованого y відгук спадає, хоча висота імпульсу стала.",
      draw(g) {
        g.line([m, 0], [m, 1], blue, 6);
        g.dot([m, 1], blue, "eₙ");
        for (let k = 1; k <= 16; k++)
          g.dot(
            [k, k ** -p],
            k === m ? amber : teal,
            k === m ? "yₙ" : undefined,
          );
      },
      drag: (x) => [x, p],
    }),
  },
  compactop: {
    fields: [terms, f("p", "Степень убывания|Степінь спадання", 1, 0, 2, 0.25)],
    presets: [
      ["Тождественный|Тотожний", 6, 0],
      ["Компактный|Компактний", 6, 1],
      ["Быстрый спад|Швидкий спад", 10, 2],
    ],
    build: ([m, p]) => {
      const tail = (m + 1) ** -p;
      return {
        bounds: [-0.5, 17, -0.1, 1.24],
        axes: ["k", "aₖ"],
        formula: [tex`Te_k=k^{-p}e_k`, tex`\|T-T_N\|=\sup_{k>N}|a_k|`],
        legend: [
          [blue, "Сохранили|Зберегли"],
          [amber, "Отбросили|Відкинули"],
        ],
        label: "Ошибка ранга N|Похибка рангу N",
        result: tex`(${m}+1)^{-${p}}\approx ${n(tail, 5)}`,
        note: "Меняй ранг приближения. При p = 0 хвост имеет норму один при любом N. При p > 0 она стремится к нулю.|Змінюй ранг наближення. За p = 0 хвіст має норму один за будь-якого N. За p > 0 вона прямує до нуля.",
        draw(g) {
          for (let k = 1; k <= 16; k++)
            g.rect([k - 0.33, 0], [k + 0.33, k ** -p], k <= m ? blue : amber);
          g.line([m + 0.5, tail], [17, tail], amber, 2, true);
          g.dot([m + 1, tail], amber, "N+1");
        },
        drag: (x) => [x, p],
      };
    },
  },
  resolvent: {
    fields: [...diagonal, f("λ", "Параметр|Параметр", 1, -5, 5, 0.05)],
    presets: [
      ["Между|Між", -2, 2, 0],
      ["Почти полюс|Майже полюс", 1, 3, 2.95],
      ["На спектре|На спектрі", 1, 3, 3],
    ],
    build: ([a, b, l]) => {
      const distance = (x: number) =>
          Math.min(Math.abs(x - a), Math.abs(x - b)),
        d = distance(l),
        r = d ? 1 / d : 0,
        top = Math.max(r * 1.15, 4);
      return {
        bounds: [-5.5, 5.5, -0.12 * top, top],
        axes: ["λ", "‖R‖"],
        formula: [
          tex`T=\operatorname{diag}(${a},${b})`,
          tex`d=\min(|\lambda-a|,|\lambda-b|)`,
        ],
        legend: [
          [amber, "Спектр|Спектр"],
          [blue, "Норма резольвенты|Норма резольвенти"],
        ],
        label: d
          ? "Норма резольвенты|Норма резольвенти"
          : "Нет обратного оператора|Немає оберненого оператора",
        result: d
          ? tex`\|R_\lambda\|=1/${n(d)}\approx ${n(r)}`
          : tex`${l}\in\sigma(T)`,
        note: "Передвигай λ вдоль оси. При попадании в спектр обратный оператор перестаёт существовать.|Пересувай λ уздовж осі. При потраплянні до спектра обернений оператор перестає існувати.",
        draw(g) {
          const points = [-5.5, ...new Set([a, b].sort((x, y) => x - y)), 5.5];
          for (let i = 1; i < points.length; i++) {
            const x = points[i - 1] + (i > 1 ? 1 / top : 0),
              y = points[i] - (i === points.length - 1 ? 0 : 1 / top);
            if (y > x) g.curve((v) => 1 / distance(v), blue, x, y);
          }
          for (const v of [a, b]) {
            g.line([v, 0], [v, top], amber, 2, true);
            g.dot([v, 0], amber);
          }
          if (d) {
            g.guides([l, r]);
            g.dot([l, r], teal, "λ");
          }
        },
        drag: (x) => [a, b, x],
      };
    },
  },
  fredholm: {
    fields: [
      f("a", "Значение на оси x|Значення на осі x", 1, -1, 2, 0.1),
      f("u", "Первая координата b|Перша координата b", 0, -3, 3, 0.5),
      f("v", "Вторая координата b|Друга координата b", 2, -3, 3, 0.5),
    ],
    presets: [
      ["Нет решений|Немає розв’язків", 1, 2, 1],
      ["Семейство|Родина", 1, 0, 2],
      ["Одно решение|Один розв’язок", 0.5, 2, 1],
    ],
    build: ([a, u, v]) => {
      const singular = a === 1,
        ok = !singular || u === 0;
      return {
        bounds: symmetric(3.8),
        equal: true,
        formula: [
          tex`K=\operatorname{diag}(${a},1/2)`,
          tex`(I-K)x=b=${vec(u, v)}`,
        ],
        legend: [
          [teal, "Образ I−K|Образ I−K"],
          [amber, "Правая часть|Права частина"],
        ],
        label: !ok
          ? "Нет решения|Немає розв’язку"
          : singular
            ? "Семейство решений|Родина розв’язків"
            : "Единственное решение|Єдиний розв’язок",
        result: !ok
          ? tex`b\notin\operatorname{Im}(I-K)`
          : singular
            ? tex`x=(t,${n(2 * v)}),\ t\in\mathbb R`
            : tex`x\approx ${vec(u / (1 - a), 2 * v)}`,
        note: "На графике показано пространство правых частей. При a = 1 образ сужается до вертикальной оси. Перетащи b на неё.|На графіку показано простір правих частин. За a = 1 образ звужується до вертикальної осі. Перетягни b на неї.",
        draw(g) {
          if (singular) {
            g.infinite(O, [0, 1], teal, 6);
            g.line([u, v], [0, v], violet, 2, true);
          } else g.rect([-12, -12], [12, 12], teal);
          g.arrow(O, [u, v], amber);
          g.dot([u, v], amber, "b");
        },
        drag: (x, y) => [a, x, y],
      };
    },
  },
  measure: {
    fields: [
      f("s", "Начало B|Початок B", 2, -2, 6, 0.25),
      f("h", "Длина B|Довжина B", 5, 0.5, 5, 0.25),
    ],
    presets: [
      ["Пересечение|Перетин", 2, 5],
      ["Внутри|Усередині", 1, 2],
      ["Раздельно|Окремо", 5, 3],
    ],
    build: ([s, h]) => {
      const l = Math.max(0, s),
        r = Math.min(4, s + h),
        common = Math.max(0, r - l);
      return {
        bounds: [-2.8, Math.max(7.5, s + h + 1), -0.8, 3.8],
        axes: ["x", ""],
        formula: [
          tex`A=[0,4],\quad B=[${s},${n(s + h)}]`,
          tex`\mu(A\cup B)=4+${h}-${n(common)}`,
        ],
        legend: [
          [blue, "A"],
          [violet, "B"],
          [teal, "Пересечение|Перетин"],
        ],
        label: "Длина объединения|Довжина об’єднання",
        result: tex`\mu(A\cup B)=${n(4 + h - common)}`,
        note: "Перетащи начало B через отрезок A. Общая часть учитывается в сумме только один раз.|Перетягни початок B через відрізок A. Спільну частину враховуємо в сумі лише раз.",
        draw(g) {
          for (const [a, b, y, c] of [
            [0, 4, 3, blue],
            [s, s + h, 2, violet],
            [l, r, 1, teal],
          ] as const) {
            if (a > b) continue;
            g.line([a, y], [b, y], c, 6);
            for (const x of [a, b]) {
              g.line([x, y], [x, 0], c, 1, true);
              g.dot([x, y], c);
            }
          }
          if (l < r) g.rect([l, 0.8], [r, 3.2], teal);
        },
        drag: (x) => [x, h],
      };
    },
  },
  measurable: {
    fields: [...levels, f("c", "Порог|Поріг", 1)],
    presets: [
      ["Обе|Обидві", 2, 2, 3, 1],
      ["Только справа|Лише праворуч", 1, 2, 4, 2],
      ["Пусто|Порожньо", 3, 0, -1, 1],
    ],
    build: ([s, a, b, c]) => ({
      bounds: [-0.6, 5.6, -5, 5],
      formula: [
        tex`f=a\mathbf1_{[0,s)}+b\mathbf1_{[s,5]}`,
        tex`E=\{x\in[0,5]:f(x)>${c}\}`,
      ],
      legend: [
        [blue, "Значения|Значення"],
        [amber, "Порог|Поріг"],
        [teal, "Прообраз|Прообраз"],
      ],
      label: "Мера прообраза|Міра прообразу",
      result: tex`\mu(E)=${n((a > c ? s : 0) + (b > c ? 5 - s : 0))}`,
      note: "Подними порог до высоты ступени. В этот момент её основание полностью исчезает из прообраза.|Підніми поріг до висоти сходинки. У цю мить її основа повністю зникає з прообразу.",
      draw(g) {
        g.line([-0.5, c], [5.5, c], amber, 2, true);
        for (const [l, r, y] of [
          [0, s, a],
          [s, 5, b],
        ]) {
          if (y > c) {
            g.rect([l, -4.5], [r, 4.5], teal);
            g.line([l, 0], [r, 0], teal, 5);
          }
          g.line([l, y], [r, y], blue, 3);
          g.dot([r, y], blue, "", r === s);
          g.dot([l, y], blue);
        }
      },
      drag: (_, y) => [s, a, b, y],
    }),
  },
  convergence: {
    fields: [
      f("n", "Номер функции|Номер функції", 4, 1, 20, 1),
      f("p", "Степень высоты|Степінь висоти", 1, 0, 2, 0.25),
      f("ε", "Порог|Поріг", 0.5, 0.25, 2, 0.25),
    ],
    presets: [
      ["Площадь постоянна|Площа стала", 6, 1, 0.5],
      ["Убывает|Спадає", 6, 0.5, 0.5],
      ["Растёт|Зростає", 6, 1.5, 0.5],
    ],
    build: ([m, p, c]) => {
      const h = m ** p,
        w = 1 / m;
      return {
        bounds: [-0.1, 1.08, -0.12 * Math.max(c, h), 1.22 * Math.max(c, h)],
        formula: [
          tex`f_n=n^{${p}}\mathbf1_{[0,1/n]}`,
          tex`\int f_n=n^{p-1}\approx ${n(w * h)}`,
        ],
        legend: [
          [blue, "Пик|Пік"],
          [teal, "Область превышения|Область перевищення"],
          [amber, "Порог|Поріг"],
        ],
        label: "Мера превышения|Міра перевищення",
        result: tex`\mu\{f_n>\varepsilon\}\approx ${n(h > c ? w : 0)}`,
        note: "Сравни площадь с шириной. Масштаб высоты подстраивается под пик. При p = 1 площадь всегда равна единице.|Порівняй площу із шириною. Масштаб висоти підлаштовується під пік. За p = 1 площа завжди дорівнює одиниці.",
        draw(g) {
          g.rect(O, [w, h], blue, blue + "28", 2.5);
          g.line([0, c], [1, c], amber, 2, true);
          g.line([w, 0], [1, 0], blue, 3);
          if (h > c) g.line(O, [w, 0], teal, 6);
          g.dot([w, h], blue, n(h));
        },
        drag: (x) => [1 / Math.max(0.05, x), p, c],
      };
    },
  },
  lebesgue: {
    fields: levels,
    presets: [
      ["Баланс|Баланс", 2, 3, -2],
      ["Один знак|Один знак", 1, 2, 3],
      ["Смена знака|Зміна знака", 3, -2, 1],
    ],
    build: ([s, a, b]) => ({
      bounds: [-0.5, 5.5, -5, 5],
      formula: [
        tex`f=a\mathbf1_{[0,s)}+b\mathbf1_{[s,5]}`,
        tex`\int f\,d\mu=as+b(5-s)`,
      ],
      legend: [
        [teal, "Положительный вклад|Додатний внесок"],
        [amber, "Отрицательный вклад|Від’ємний внесок"],
      ],
      label: "Интеграл и норма|Інтеграл і норма",
      result: tex`\int f=${n(a * s + b * (5 - s))},\quad\|f\|_1=${n(Math.abs(a * s) + Math.abs(b * (5 - s)))}`,
      note: "Перетащи границу. Интеграл учитывает знак каждой площади, а норма складывает их модули.|Перетягни межу. Інтеграл враховує знак кожної площі, а норма додає їхні модулі.",
      draw(g) {
        for (const [l, r, y] of [
          [0, s, a],
          [s, 5, b],
        ]) {
          const color = y >= 0 ? teal : amber;
          g.rect([l, 0], [r, y], color, color + "35", 2);
          g.line([l, y], [r, y], color, 4);
          g.tag([(l + r) / 2, y / 2], n(y * (r - l)), ink);
        }
        g.line([s, -4.5], [s, 4.5], ink, 1.4, true);
        g.dot([s, 0], blue, "s");
      },
      drag: (x) => [x, a, b],
    }),
  },
};
