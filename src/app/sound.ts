import { usePrefs } from "./preferences";
let ctx: AudioContext | undefined;
let last = 0;
function enable() {
  if (!usePrefs.getState().sound || !window.AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {
    /* Audio is optional in restricted browsers. */
  }
}
export function tone(kind: "hover" | "open" | "step" = "open", index = 0) {
  if (!usePrefs.getState().sound || document.hidden) return;
  const now = performance.now();
  if (kind === "hover" && now - last < 115) return;
  if (kind !== "hover") enable();
  if (!ctx || ctx.state === "closed") return;
  last = now;
  const audio = ctx,
    t = audio.currentTime;
  const frequency = [329.63, 392, 440, 493.88, 587.33][Math.abs(index) % 5];
  const ping = (
    pitch: number,
    delay: number,
    length: number,
    volume: number,
  ) => {
    const start = t + delay;
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch * 1.035, start);
    osc.frequency.exponentialRampToValueAtTime(pitch, start + 0.024);
    gain.gain.setValueAtTime(0.00001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.00001, start + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + length + 0.01);
  };
  if (kind === "hover") ping(frequency * 2, 0, 0.135, 0.017);
  else {
    ping(frequency, 0, 0.33, 0.043);
    ping(frequency * (kind === "open" ? 1.5 : 1.25), 0.066, 0.28, 0.025);
  }
}
const target =
  ".cell,.pin,.zone,.piece,.synapse,.satellite,.mapList button,.touchBrain button";
export function listen() {
  const unlock = () => enable();
  function interact(e: Event) {
    const el = e.target instanceof Element ? e.target.closest(target) : null;
    if (!el || el.closest("[inert],:disabled")) return;
    if (
      e instanceof PointerEvent &&
      e.type === "pointerover" &&
      (e.pointerType === "touch" ||
        (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)))
    )
      return;
    if (e.type === "focusin" && !el.matches(":focus-visible")) return;
    const index = Array.from(el.parentElement!.children).indexOf(el);
    tone(e.type === "click" ? "open" : "hover", index);
  }
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("keydown", unlock, true);
  const events = ["pointerover", "focusin", "click"];
  for (const name of events) document.addEventListener(name, interact, true);
  const unsub = usePrefs.subscribe((p, prev) => {
    if (!p.sound && prev.sound && ctx?.state === "running")
      void ctx.suspend().catch(() => {});
  });
  return () => {
    unsub();
    document.removeEventListener("pointerdown", unlock, true);
    document.removeEventListener("keydown", unlock, true);
    for (const name of events)
      document.removeEventListener(name, interact, true);
  };
}
