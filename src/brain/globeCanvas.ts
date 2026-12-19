let canvas: HTMLCanvasElement | undefined;
let context: WebGL2RenderingContext | null | undefined;

// Reuse the context tested by the landing page instead of opening another
// WebGL device during the transition to the topic sphere.
export function globeCanvas() {
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "globe";
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = canvas.height = 1;
  }
  return canvas;
}

export function globeContext() {
  // Prefer the rotatable 2D projection when WebGL requires a slow software driver.
  if (context === undefined)
    context = globeCanvas().getContext("webgl2", {
      alpha: true,
      antialias: true,
      failIfMajorPerformanceCaveat: true,
    });
  return context;
}
