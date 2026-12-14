import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  TextLayer,
  type PDFDocumentProxy,
  type RenderTask,
} from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useText } from "../app/model";
import type { BookId } from "./books";

GlobalWorkerOptions.workerSrc = worker;

export default function Page({
  book,
  page,
  zoom,
}: {
  book: BookId;
  page: number;
  zoom: number;
}) {
  const t = useText();
  const frame = useRef<HTMLDivElement>(null),
    paper = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [width, setWidth] = useState(0),
    [state, status] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let live = true;
    const request = getDocument({
      url: "/sources/" + book + ".pdf",
      useSystemFonts: true,
      wasmUrl: new URL("/pdf-codecs/", location.origin).href,
      useWorkerFetch: true,
    });
    request.promise.then(
      (pdf) => {
        if (live) setDoc(pdf);
      },
      () => {
        if (live) status("failed");
      },
    );
    return () => {
      live = false;
      void request.destroy();
    };
  }, [book]);
  useEffect(() => {
    frame.current?.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    if (!doc || !width) return;
    let live = true,
      paint: RenderTask | undefined,
      layer: TextLayer | undefined;
    const root = paper.current!;
    status("loading");
    async function render(pdf: PDFDocumentProxy) {
      const sheet = await pdf.getPage(page);
      if (!live) return;
      const cssWidth = Math.min(width, book === "problems" ? 1150 : 810) * zoom;
      const viewport = sheet.getViewport({
        scale: cssWidth / sheet.getViewport({ scale: 1 }).width,
      });
      const density = Math.min(
        Math.max(window.devicePixelRatio, 1.6),
        2.5,
        Math.sqrt(6000000 / (cssWidth * viewport.height)),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width * density);
      canvas.height = Math.ceil(viewport.height * density);
      canvas.setAttribute("aria-label", "PDF · " + page);
      paint = sheet.render({
        canvas,
        viewport,
        transform: [density, 0, 0, density, 0, 0],
      });
      await paint.promise;
      if (!live) return;
      root.style.width = cssWidth + "px";
      root.style.height = viewport.height + "px";
      root.style.setProperty("--total-scale-factor", String(viewport.scale));
      root.replaceChildren(canvas);
      root.dataset.page = String(page);
      status("ready");
      if (book !== "problems") {
        const container = document.createElement("div");
        container.className = "pdfText";
        root.appendChild(container);
        layer = new TextLayer({
          textContentSource: sheet.streamTextContent(),
          container,
          viewport,
        });
        // A malformed text layer must never hide the original page image.
        await layer.render().catch(() => container.remove());
      }
    }
    void render(doc).catch(() => {
      if (live) status("failed");
    });
    return () => {
      live = false;
      paint?.cancel();
      layer?.cancel();
    };
  }, [doc, width, page, zoom, book]);
  return (
    <div
      className="pdfFrame"
      ref={frame}
      tabIndex={0}
      role="region"
      aria-label={t("Страница книги|Сторінка книги")}
      aria-busy={state === "loading"}
    >
      <div
        ref={paper}
        className="pdfPaper"
        lang="uk"
        hidden={state === "failed"}
      />
      {state === "loading" && (
        <small className="pdfWait" role="status">
          {t("Загрузка|Завантаження")} · {page}
        </small>
      )}
      {book === "calculus" && page === 76 && state === "ready" && (
        <small className="pdfWait">
          {t("Пустая страница в оригинале|Порожня сторінка в оригіналі")}
        </small>
      )}
      {state === "failed" && (
        <p role="alert">
          {t(
            "Не удалось показать страницу. Открой оригинал PDF по ссылке выше.|Не вдалося показати сторінку. Відкрий оригінал PDF за посиланням вище.",
          )}
        </p>
      )}
    </div>
  );
}
