import { create } from "zustand";
import { useMedia } from "./useMedia";

export const qualities = ["eco", "balanced", "high"] as const;
type Quality = (typeof qualities)[number];
type Options = {
  night: boolean;
  sound: boolean;
  quality: Quality;
  effects: number;
  lastEffects: number;
};
const defaults: Options = {
  night: false,
  sound: false,
  quality: "balanced",
  effects: 75,
  lastEffects: 75,
};
const key = "neuromath.atmosphere";
function read(): Options {
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      night: p.night === true,
      sound: p.sound === true,
      quality: qualities.includes(p.quality) ? p.quality : defaults.quality,
      lastEffects:
        p.lastEffects > 0 &&
        p.lastEffects <= 100 &&
        Number.isFinite(p.lastEffects)
          ? p.lastEffects
          : defaults.effects,
      effects: Number.isFinite(p.effects)
        ? Math.max(0, Math.min(100, p.effects))
        : defaults.effects,
    };
  } catch {
    return defaults;
  }
}
export const usePrefs = create<Options>(() => read());
export function setEffects(effects: number) {
  usePrefs.setState((p) => ({
    effects,
    lastEffects: effects || p.effects || p.lastEffects,
  }));
}
export const restorePrefs = () => usePrefs.setState(defaults);
export const detail = { eco: 0.55, balanced: 1, high: 1.45 };
export const pixelCap = { eco: 1, balanced: 1.6, high: 2 };
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
export function quietMotion() {
  return !usePrefs.getState().effects || reduce.matches;
}
export function useQuietMotion() {
  const disabled = usePrefs((p) => !p.effects);
  return useMedia(reduce.media) || disabled;
}
function apply(p: Options) {
  const root = document.documentElement;
  root.dataset.theme = p.night ? "night" : "day";
  root.dataset.quality = p.quality;
  root.dataset.motion = p.effects && !reduce.matches ? "on" : "off";
  root.style.setProperty("--intensity", String(p.effects / 100));
  root.style.setProperty("--glow", p.effects * 0.13 + "px");
}
apply(usePrefs.getState());
reduce.addEventListener("change", () => apply(usePrefs.getState()));
usePrefs.subscribe((p) => {
  apply(p);
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {}
});
