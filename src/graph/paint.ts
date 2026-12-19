export type Point = { x: number; y: number };
type Pen = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function randomStream() {
  let seed = 7325;
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "#009fff00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function dot(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function curve(a: Point, b: Point, t: number, vertical: boolean) {
  const wave =
    Math.sin(Math.PI * t) *
    (Math.sin(t * 13 + a.x) * 0.044 + Math.sin(t * 23 + a.y) * 0.022);
  const u = t * t * (3 - 2 * t) + wave;
  return {
    x: a.x + (b.x - a.x) * (vertical ? u : t),
    y: a.y + (b.y - a.y) * (vertical ? t : u),
  };
}
export function network(
  c: Pen,
  nodes: Point[],
  w: number,
  h: number,
  vertical: boolean,
) {
  const rand = randomStream();

  c.lineCap = c.lineJoin = "round";
  for (let i = 0; i < (w * h) / 1400; i++) {
    const x = rand() * w,
      y = rand() * h;
    dot(
      c,
      x,
      y,
      rand() ** 3 * 2 + 0.42,
      rand() < 0.6 ? "#ffffffbf" : "#35527a62",
    );
  }
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1],
      b = nodes[i];
    for (let j = -8; j <= 8; j++) {
      const phase = rand() * tau;
      c.beginPath();
      for (let k = 0; k <= 110; k++) {
        const t = k / 110,
          p = curve(a, b, t, vertical);
        const ripple =
          Math.sin(t * Math.PI) *
          j *
          (0.87 + Math.sin(phase + 9 * t) * 1.44 + rand() * 0.11);
        const x = p.x + (vertical ? ripple : 0),
          y = p.y + (vertical ? 0 : ripple);
        c.lineTo(x, y);
        if (j !== 0 && rand() < 0.025) {
          c.fillStyle = rand() < 0.55 ? "#ffffff" : "#3448629e";
          c.fillRect(x, y, 2, 2);
        }
      }
      c.lineWidth = j === 0 ? 3.6 : rand() * 1.2 + 0.38;
      c.strokeStyle =
        j === 0 ? "#295481" : rand() < 0.5 ? "#4a658996" : "#faffffdf";
      c.stroke();
      if (!j) {
        c.lineWidth = 1.32;
        c.strokeStyle = "#ecffff";
        c.stroke();
      }
    }
  }
}
// Each integer on the round-trip clock is a crossing at the centre of a cell.
function positionAt(time: number, last: number) {
  // Negative samples belong to the incoming tail at the start of the loop.
  return last - Math.abs(last - Math.abs(time));
}
export function signalAt(time: number, count: number) {
  const step = Math.floor(time);
  const elapsed = time - step;
  // Mirror the same branch phases on the return trip, easing near the tips.
  const t = Math.max(0, 1 - Math.abs(elapsed - 0.4) / 0.4);
  const progress = t + 0.65 * t * t * (1 - t);
  return {
    position: positionAt(time, count - 1),
    node: positionAt(step, count - 1),
    progress,
  };
}

function onPath(nodes: Point[], position: number, vertical: boolean) {
  const i = Math.min(Math.floor(position), nodes.length - 2);
  return curve(nodes[i], nodes[i + 1], position - i, vertical);
}

// Only the previous head and its short tail need clearing between frames.
export function pulseLayer(c: Pen) {
  let left = 0,
    top = 0,
    right = 0,
    bottom = 0;
  function clear() {
    if (right > left) c.clearRect(left, top, right - left, bottom - top);
    left = top = right = bottom = 0;
  }
  function pulse(nodes: Point[], time: number, vertical: boolean) {
    clear();
    if (nodes.length < 2) return;
    const signal = signalAt(time, nodes.length);
    const head = onPath(nodes, signal.position, vertical);
    left = head.x - 36;
    right = head.x + 36;
    top = head.y - 36;
    bottom = head.y + 36;
    glow(c, head.x, head.y, 34, "#028cffcf");
    for (let j = 0; j <= 32; j++) {
      const past = time - ((32 - j) * 0.21) / 32;
      const q = onPath(nodes, positionAt(past, nodes.length - 1), vertical);
      left = Math.min(left, q.x - 6);
      right = Math.max(right, q.x + 6);
      top = Math.min(top, q.y - 6);
      bottom = Math.max(bottom, q.y + 6);
      dot(c, q.x, q.y, 1.2 + j / 12, "rgba(15,154,247," + j / 40 + ")");
    }
    dot(c, head.x, head.y, 3.8, "white");
    return signal;
  }
  return { pulse, clear };
}
