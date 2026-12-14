import { create } from "zustand";

export const qualities = ["eco", "balanced", "high"] as const;
type Quality = (typeof qualities)[number];
type Options = {
  night: boolean;
  sound: boolean;
  quality: Quality;
  effects: number;
};
const defaults: Options = {
  night: false,
  sound: false,
  quality: "balanced",
  effects: 75,
};
const key = "neuromath.atmosphere";
function read(): Options {
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      night: p.night === true,
      sound: p.sound === true,
      quality: qualities.includes(p.quality) ? p.quality : defaults.quality,
      effects: Number.isFinite(p.effects)
        ? Math.max(0, Math.min(100, p.effects))
        : defaults.effects,
    };
  } catch {
    return defaults;
  }
}
export const usePrefs = create<Options>(() => read());
export const restorePrefs = () => usePrefs.setState(defaults);
export const detail = { eco: 0.55, balanced: 1, high: 1.45 };
export const pixelCap = { eco: 1, balanced: 1.6, high: 2 };
export function quietMotion() {
  return (
    !usePrefs.getState().effects ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
function apply(p: Options) {
  const root = document.documentElement;
  root.dataset.theme = p.night ? "night" : "day";
  root.dataset.quality = p.quality;
  root.dataset.motion = p.effects ? "on" : "off";
  root.style.setProperty("--intensity", String(p.effects / 100));
  root.style.setProperty("--glow", p.effects * 0.13 + "px");
}
apply(usePrefs.getState());
usePrefs.subscribe((p) => {
  apply(p);
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {}
});
