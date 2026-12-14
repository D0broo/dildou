export function viewReady() {
  if (document.getElementById("root")?.inert)
    window.dispatchEvent(new Event("scene-ready"));
}
