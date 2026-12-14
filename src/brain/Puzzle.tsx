const shapes = [
  [0, 1, -1, 0],
  [1, -1, 1, 1],
  [0, -1, 1, -1],
  [-1, 0, 0, 1],
  [1, 0, -1, -1],
  [-1, 1, 0, 1],
  [0, 1, 1, 0],
];

export function outline(index: number) {
  let path = "M 56 48";
  for (const [side, tab] of shapes[index % shapes.length].entries()) {
    function point(u: number, v: number) {
      const x =
        side === 0 ? u : side === 1 ? 252 - v : side === 2 ? 300 - u : 48 + v;
      const y =
        side === 0 ? 48 + v : side === 1 ? u : side === 2 ? 252 - v : 300 - u;
      return x + " " + y + " ";
    }
    const d = tab * (side % 2 ? 36 : 39);
    if (tab)
      path +=
        "L" +
        point(121, 0) +
        "C" +
        point(154, 0) +
        point(103, -d) +
        point(150, -d) +
        "C" +
        point(197, -d) +
        point(146, 0) +
        point(179, 0);
    path += "L" + point(244, 0) + "Q" + point(252, 0) + point(252, 8);
  }
  return path + "Z";
}

export function veins(index: number) {
  const filaments = [];
  for (let k = 0; k < 10; k++) {
    const a = k * 2.4 + index * 0.86;
    const point = (r: number, turn: number) =>
      [150 + Math.cos(a + turn) * r, 150 + Math.sin(a + turn) * r]
        .map((n) => n.toFixed(1))
        .join(" ");
    const bend = 0.34 * Math.sin(k * 98);
    const trunk = "M150 150 Q" + point(27, -0.15) + " " + point(51, bend);
    const line =
      trunk +
      " T" +
      point(90, bend - 0.18) +
      " L" +
      point(111, bend - 0.12) +
      " " +
      point(167, bend + 0.14);
    const fork =
      "M" +
      point(51, bend) +
      " Q" +
      point(70, bend + 0.47) +
      " " +
      point(96, bend + 0.28) +
      " T" +
      point(171, bend + 0.52);
    filaments.push({ line, fork, node: point(51, bend) });
  }
  return filaments;
}

export function Wiring({ index }: { index: number }) {
  return (
    <g fill="none" className="wiring">
      {veins(index).map(({ line, fork, node }, k) => (
        <g
          key={k}
          style={{
            animationDelay: -k * 0.831 + "s",
            animationDuration: 3.2 + (k % 4) * 0.75 + "s",
          }}
        >
          <path d={line} className="trace" />
          <path d={fork} className="trace" opacity=".58" />
          <path
            className="spark"
            pathLength="100"
            d={line}
            style={{ animationDelay: -k * 0.77 + "s" }}
          />
          <path
            className="spark fork"
            pathLength="100"
            d={fork}
            style={{ animationDelay: 0.94 - k * 0.77 + "s" }}
          />
          <rect
            width="3.6"
            height="3.6"
            fill="currentColor"
            transform={"translate(" + node + ")"}
          />
        </g>
      ))}
    </g>
  );
}
