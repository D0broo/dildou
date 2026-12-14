import {
  type Lab,
  type Field,
  type Scene,
  type Point,
  field as f,
  fmt as n,
  tex,
  blue,
  amber,
  teal,
  violet,
  sign,
} from "./plot";

type Integral = {
  left: number;
  right: number;
  fn: (x: number) => number;
  F: (x: number) => number;
  formula: string[];
  note: string;
};
const count = f("N", "Прямоугольники|Прямокутники", 8, 2, 100, 1);
function sums(
  upper: Field,
  parameter: Field,
  presets: Lab["presets"],
  data: (p: number) => Integral,
): Lab {
  return {
    fields: [upper, count, parameter],
    presets,
    build: ([b, N, k]): Scene => {
      const { left: a, right, fn, F, formula, note } = data(k);
      const step = (b - a) / N,
        exact = F(b) - F(a);
      const bars = Array.from({ length: N }, (_, j) => ({
        x: a + j * step,
        y: fn(a + (j + 0.5) * step),
      }));
      const approx = step * bars.reduce((s, p) => s + p.y, 0);
      const points: Point[] = Array.from({ length: 241 }, (_, j) => {
        const x = a + ((b - a) * j) / 240;
        return [x, fn(x)];
      });
      const vals = points.map((p) => p[1]),
        lo = Math.min(0, ...vals),
        hi = Math.max(0, ...vals),
        pad = Math.max(0.22, (hi - lo) * 0.22);
      const end = Math.min(right, Math.max(b + 0.15, (b - a) * 1.15 + a));
      return {
        bounds: [
          a - (end - a) * 0.15,
          end + (end - a) * 0.08,
          lo - pad,
          hi + pad,
        ],
        formula,
        legend: [
          [blue, "f(x)"],
          [teal, "Площадь со знаком|Площа зі знаком"],
          [amber, "Средние прямоугольники|Середні прямокутники"],
        ],
        label: "Интеграл и сумма|Інтеграл і сума",
        result: tex`\begin{aligned}\int_{${a}}^{${b}} f(x)\,dx&\approx ${n(exact, 5)}\\ S_{${N}}&\approx ${n(approx, 5)}\end{aligned}`,
        note,
        draw(g) {
          g.polygon([[a, 0], ...points, [b, 0]], teal, teal + "29", 0);
          for (const { x, y } of bars)
            g.rect(
              [x, 0],
              [x + step, y],
              amber,
              amber + "0e",
              N > 50 ? 0.8 : 1.4,
            );
          g.curve(fn, blue, a, end + (end - a) * 0.08);
          g.line([b, 0], [b, fn(b)], teal, 2.5, true);
          g.dot([b, fn(b)], teal, "b = " + b);
          g.dot([a, 0], blue, "a = " + a);
        },
        drag: (x) => [x, N, k],
      };
    },
  };
}
export const integrals: Record<string, Lab> = {
  primitive: {
    fields: [
      f("C", "Постоянная|Стала", 1, -5, 5, 0.25),
      f("x", "Точка касания|Точка дотику", 1, -2.4, 2.4, 0.05),
    ],
    presets: [
      ["Через начало|Через початок", 0, 0],
      ["Сдвиг вверх|Зсув угору", 4, 1],
    ],
    build: ([C, x]) => {
      const F = (v: number) => v ** 3 - 4 * v,
        fn = (v: number) => 3 * v * v - 4;
      return {
        bounds: [-3, 3, -10, 11],
        formula: [tex`\int(3x^2-4)\,dx=x^3-4x+C`, tex`F(x)=x^3-4x${sign(C)}`],
        legend: [
          [blue, "F(x)"],
          [violet, "C = 0"],
          [teal, "Касательная|Дотична"],
        ],
        label: "Наклон касательной|Нахил дотичної",
        result: tex`F'(${x})=${n(fn(x), 4)}`,
        note: "Меняй C при фиксированном x. График сдвигается по вертикали, а наклон касательной остаётся прежним.|Змінюй C за фіксованого x. Графік зсувається по вертикалі, а нахил дотичної залишається тим самим.",
        draw(g) {
          g.curve(F, violet, g.xmin, g.xmax, true);
          g.curve((v) => F(v) + C);
          g.infinite([x, F(x) + C], [1, fn(x)], teal, 2);
          g.line([x, F(x)], [x, F(x) + C], amber, 3);
          g.dot([x, F(x) + C], teal, "x = " + x);
          g.dot([0, C], blue, "C = " + C);
        },
        drag: (v) => [C, v],
      };
    },
  },
  methods: sums(
    f("b", "Верхний предел|Верхня межа", 1.5, 0.25, 2.5, 0.05),
    f("m", "Метод 1 / 2", 1, 1, 2, 1),
    [
      ["По частям|Частинами", 1.5, 12, 1],
      ["Замена|Заміна", 1.5, 12, 2],
    ],
    (m) =>
      m === 1
        ? {
            left: 0,
            right: 2.5,
            fn: (x) => x * Math.exp(x),
            F: (x) => (x - 1) * Math.exp(x),
            formula: [tex`f(x)=xe^x`, tex`F(x)=(x-1)e^x`],
            note: "По частям. Возьми u = x и dv = eˣ dx. Сравни разность F(b) − F(0) с суммой прямоугольников.|Частинами. Візьми u = x та dv = eˣ dx. Порівняй різницю F(b) − F(0) із сумою прямокутників.",
          }
        : {
            left: 0,
            right: 2.5,
            fn: (x) => x * Math.exp(x * x),
            F: (x) => 0.5 * Math.exp(x * x),
            formula: [
              tex`f(x)=xe^{x^2}`,
              tex`t=x^2,\quad F(x)=\tfrac12 e^{x^2}`,
            ],
            note: "Подстановка t = x² даёт dt = 2x dx. На крутом участке увеличь N и проследи за изменением суммы.|Підстановка t = x² дає dt = 2x dx. На крутій ділянці збільш N і простеж за зміною суми.",
          },
  ),
  rational: sums(
    f("b", "Верхний предел|Верхня межа", 3, 0.6, 6),
    f("k", "Сдвиг множителя|Зсув множника", 1, 0.5, 3, 0.1),
    [
      ["4 полосы|4 смуги", 3, 4, 1],
      ["64 полосы|64 смуги", 3, 64, 1],
    ],
    (k) => ({
      left: 0.5,
      right: 6,
      fn: (x) => 1 / (x * (x + k)),
      F: (x) => Math.log(x / (x + k)) / k,
      formula: [
        k === 1
          ? tex`f=\frac1x-\frac1{x+1}`
          : tex`f=\frac1{${k}}\left(\frac1x-\frac1{x+${k}}\right)`,
        k === 1
          ? tex`F=\ln\frac{x}{x+1}`
          : tex`F=\frac1{${k}}\ln\frac{x}{x+${k}}`,
      ],
      note: "Разложи дробь на два слагаемых. Левый край выбран правее нуля, чтобы отрезок интегрирования не пересекал полюс.|Розклади дріб на два доданки. Лівий край вибрано праворуч від нуля, щоб відрізок інтегрування не перетинав полюс.",
    }),
  ),
  trig: sums(
    f("b", "Верхний предел|Верхня межа", 4, 0.2, 7, 0.05),
    f("k", "Частота|Частота", 1, 1, 5, 1),
    [
      ["Одна волна|Одна хвиля", 3.15, 10, 1],
      ["Три волны|Три хвилі", 3.15, 10, 3],
    ],
    (k) => ({
      left: 0,
      right: 7,
      fn: (x) => Math.sin(k * x) ** 2,
      F: (x) => x / 2 - Math.sin(2 * k * x) / (4 * k),
      formula: [
        tex`f=\sin^2(${k === 1 ? "" : k}x)=\frac{1-\cos(${2 * k}x)}2`,
        tex`F=\frac x2-\frac{\sin(${2 * k}x)}{${4 * k}}`,
      ],
      note: "На полном периоде среднее значение квадрата синуса равно 1/2. При высокой частоте сравни грубое и мелкое разбиения.|На повному періоді середнє значення квадрата синуса дорівнює 1/2. За високої частоти порівняй грубе та дрібне розбиття.",
    }),
  ),
  radicals: sums(
    f("b", "Верхний предел|Верхня межа", 4, 0.2, 9, 0.1),
    f("k", "Добавка к корню|Доданок до кореня", 1, 0.5, 3, 0.1),
    [
      ["У нуля|Біля нуля", 1, 4, 1],
      ["Уточнить|Уточнити", 1, 80, 1],
    ],
    (k) => ({
      left: 0,
      right: 9,
      fn: (x) => 1 / (k + Math.sqrt(x)),
      F: (x) => 2 * Math.sqrt(x) - 2 * k * Math.log(k + Math.sqrt(x)),
      formula: [
        tex`f=\frac1{${k}+\sqrt x},\quad t=\sqrt x`,
        tex`F=2t-${n(2 * k)}\ln(${k}+t)`,
      ],
      note: "Замени x на t². В переменной t интегрируется дробь 2t/(k + t). Сравни результат с площадью под графиком.|Заміни x на t². За змінною t інтегрується дріб 2t/(k + t). Порівняй результат із площею під графіком.",
    }),
  ),
};
