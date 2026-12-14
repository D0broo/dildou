const symbols = {
  path: [
    "M1 9h3V7h2V5h2v2H7v2H5v2H1zM9 6h2v2h2v2h2v2h-3v-2h-2V8H9zM6 1h5v5H6zM0 9h5v5H0zm11 1h5v5h-5z",
    "M7 2h3v3H7zM1 10h3v3H1zm11 1h3v3h-3z",
  ],
  search: [
    "M3 1h6v1h2v2h1v5h-1v1h1v1h2v1h1v1h1v2h-3v-1h-1v-1h-1v-1H9v-1H4v-1H2V8H1V4h1V2h1zM4 3v1H3v4h1v1h5V8h1V4H9V3z",
    "M5 4h3v1H6v2H5z",
  ],
  list: [
    "M5 2h10v2H5zm0 5h10v2H5zm0 5h10v2H5z",
    "M1 2h2v2H1zm0 5h2v2H1zm0 5h2v2H1z",
  ],
  pause: ["M3 2h4v12H3zm6 0h4v12H9z", "M5 2h2v12H5zm6 0h2v12h-2z"],
  play: [
    "M3 1h2v1h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H9v2H7v1H5v1H3z",
    "M5 4h2v2h2v1h2v2H9v1H7v2H5z",
  ],
  arrow: [
    "M7 1h2v2h2v2h2v2h2v2h-2v2h-2v2H9v2H7v-2h2v-2h2V9H1V7h10V5H9V3H7z",
    "",
  ],
};
export function KeyIcon({ name }: { name: keyof typeof symbols | "back" }) {
  const [shape, light] = symbols[name === "back" ? "arrow" : name];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={"keyIcon " + name}
      fill="currentColor"
      shapeRendering="crispEdges"
    >
      <path d={shape} fillRule="evenodd" />
      {light && <path d={light} fill="var(--accent, var(--brand-accent))" />}
    </svg>
  );
}
