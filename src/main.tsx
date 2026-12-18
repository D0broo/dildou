import { LiquidKey } from "./app/LiquidKey";
import { useEffect, lazy, Suspense } from "react";
import { viewReady } from "./app/ready";
import { Selection } from "./app/Selection";
import { Drift } from "./app/Drift";
import { Atmosphere } from "./app/Atmosphere";
import { createRoot } from "react-dom/client";
import { Header, Drawer } from "./navigation/Nav";
import { Graph } from "./graph/Graph";
import { Atlas } from "./brain/Atlas";
import { go, useApp, useText } from "./app/model";
import "katex/dist/katex.min.css";
import "./styles/site.css";
import "./styles/polar.css";
import "./navigation/nav.css";
import "./styles/controls.css";
import "./styles/keys.css";
import "./styles/scroll.css";
import "./styles/atmosphere.css";
import "./styles/responsive.css";
import { listen } from "./app/sound";
const Laboratory = lazy(() => import("./laboratory/Laboratory"));
const Knowledge = lazy(() => import("./knowledge/Knowledge"));
function App() {
  useEffect(listen, []);
  const { state, url } = useApp(),
    t = useText();
  useEffect(() => {
    if (state === "NEURAL_GRAPH" || !state) viewReady();
  }, [state]);
  return (
    <>
      <Atmosphere />
      <Drift />
      <Selection />
      <Header />
      <main data-state={state}>
        {!state ? (
          <LiquidKey className="primary m-10" onClick={() => go("/")}>
            {t(
              "Страница не найдена. На главную|Сторінку не знайдено. На головну",
            )}
          </LiquidKey>
        ) : state === "LABORATORY" ? (
          <Suspense fallback={null}>
            <Laboratory />
          </Suspense>
        ) : state === "KNOWLEDGE_MAP" ? (
          <Suspense fallback={null}>
            <Knowledge />
          </Suspense>
        ) : state === "LESSON_OVERLAY" || state === "NEURAL_GRAPH" ? (
          <Graph key={url} />
        ) : (
          <Atlas />
        )}
      </main>
      <Drawer />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
