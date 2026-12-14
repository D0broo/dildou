import { usePrefs } from "./preferences";
import { useEffect } from "react";
export function Selection() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const overlay = document.createElement("div");
    overlay.className = "selectionFx";
    overlay.setAttribute("aria-hidden", "true");
    let frame = 0,
      timer = 0,
      lastUpdate = 0;
    let previous = "";
    function clear() {
      clearTimeout(timer);
      overlay.remove();
      overlay.replaceChildren();
      previous = "";
    }
    function paint(now: number) {
      frame = 0;
      const selection = document.getSelection();
      if (
        !selection ||
        selection.isCollapsed ||
        selection.rangeCount === 0 ||
        reduce.matches ||
        !usePrefs.getState().effects
      ) {
        clear();
        return;
      }
      const range = selection.getRangeAt(0);
      const boxes = Array.from(range.getClientRects()).filter(
        (b) =>
          b.width > 2 && b.height > 3 && b.bottom > 0 && b.top < innerHeight,
      );
      if (!boxes.length) return;
      const final =
        selection.anchorNode === range.startContainer &&
        selection.anchorOffset === range.startOffset
          ? boxes.at(-1)!
          : boxes[0];
      const key = [
        final.left,
        final.right,
        final.top,
        selection.focusOffset,
      ].join("-");
      if (key === previous) return;
      previous = key;
      const host = document.querySelector("dialog[open]") ?? document.body;
      if (overlay.parentElement !== host) host.append(overlay);
      if (now - lastUpdate > 60) {
        lastUpdate = now;
        for (let i = 0; i < 7; i++) {
          const dot = document.createElement("i");
          dot.style.left =
            (final === boxes[0] && boxes.length > 1
              ? final.left
              : final.right) + "px";
          dot.style.top = final.top + final.height * 0.56 + "px";
          dot.style.setProperty(
            "--dx",
            Math.round((Math.random() - 0.5) * 56) + "px",
          );
          dot.style.setProperty(
            "--dy",
            Math.round((Math.random() - 0.57) * 56) + "px",
          );
          overlay.append(dot);
          dot.onanimationend = () => dot.remove();
        }
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        let prevBottom = -10;
        for (const box of boxes.slice(0, 32)) {
          if (box.top < prevBottom - 3) continue;
          prevBottom = box.bottom;
          const beam = document.createElement("span");
          beam.style.cssText =
            "left:" +
            box.left +
            "px;top:" +
            (box.bottom - 2) +
            "px;width:" +
            box.width +
            "px";
          overlay.append(beam);
          beam.onanimationend = () => beam.remove();
        }
        timer = window.setTimeout(clear, 800);
      }, 84);
    }
    function change() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    document.addEventListener("selectionchange", change);
    window.addEventListener("scroll", clear, true);
    return () => {
      cancelAnimationFrame(frame);
      clear();
      document.removeEventListener("selectionchange", change);
      window.removeEventListener("scroll", clear, true);
    };
  }, []);
  return null;
}
