import { cameraPass } from "../app/motion";
import { usePrefs } from "../app/preferences";
import gsap from "gsap";
import { layer, smooth } from "../app/motion";

export function ingress(
  root: HTMLElement,
  side: number,
  done: () => void,
  hitX?: number,
  hitY?: number,
) {
  const brain = root.querySelector<HTMLElement>(".brainView")!;
  const rect = brain.getBoundingClientRect();
  const { canvas, c, w, h } = layer("hemispherePulse");
  const ox =
    hitX ?? rect.x + rect.width * (side === 2 ? 0.5 : side ? 0.665 : 0.335);
  const oy = hitY ?? rect.y + rect.height * (side === 2 ? 0.665 : 0.49);
  const dx = ox - rect.left,
    dy = oy - rect.top;
  const clock = { t: 0 };
  const lens = cameraPass(c, w, h);
  const { night, effects } = usePrefs.getState(),
    power = effects / 75;
  function draw() {
    const t = clock.t;
    c.clearRect(0, 0, w, h);
    const focus = smooth(0.06, 0.89, t);
    const x = ox + (w / 2 - ox) * focus,
      y = oy + (h * 0.54 - oy) * focus;
    lens(x, y, t);
    const radius = rect.width * (0.023 + 0.27 * t + 0.6 * t * t * t);
    const glow = c.createRadialGradient(x, y, 0, x, y, radius * 1.4);
    glow.addColorStop(0, "#e5fcff");
    glow.addColorStop(0.28, "#44cbff6b");
    glow.addColorStop(1, "#3c98fc00");
    c.globalAlpha = Math.sin(Math.PI * t);
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 135; j++) {
      const a = j * 2.4 + t * 0.33;
      const r = radius * (0.58 + 0.41 * Math.cos(j * 56));
      const s = ((j % 5) + 1) * (1 + 2 * t);
      c.save();
      c.translate(x + r * Math.cos(a), y + r * Math.sin(a));
      c.rotate(a);
      c.fillStyle = j % 3 === 0 ? "#1567ad" : j % 2 ? "#55e4ff" : "#fff";
      c.fillRect(0, 0, s * (1 + t * t * 3), s);
      c.restore();
    }
    c.strokeStyle = "#c0faff";
    c.lineWidth = 1.7;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = smooth(0.49, 1, t) * 0.84;
    c.fillStyle = night ? "#08182d" : "#e3effb";
    c.fillRect(0, 0, w, h);
  }
  const seq = gsap
    .timeline({ onComplete: done })
    .to(root.querySelector(".atlasUi"), { opacity: 0, y: 15, duration: 0.2 }, 0)
    .to(
      brain,
      {
        transformOrigin: dx + "px " + dy + "px",
        scale: 1.85 + 1.45 * power,
        x: w / 2 - ox,
        y: h * 0.54 - oy,
        rotation: (side ? 10 : -10) * power,
        duration: 0.88,
        ease: "power2.inOut",
      },
      0,
    )
    .to(brain, { opacity: 0, duration: 0.32 }, 0.53)
    .to(clock, { t: 1, duration: 0.88, ease: "none", onUpdate: draw }, 0);
  return () => {
    seq.revert();
    canvas.remove();
  };
}
