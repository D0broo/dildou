# Developing NeuroMath

[Overview](../README.md) · [Course guide](guide.md) · [Test suites](../tests)

NeuroMath is a client-side React and TypeScript application built with Vite. The repository contains the course, interactive models, fonts and books. A local checkout needs no backend or database.

## Local development

Use Node.js 24 and npm. Run `npm ci` from the repository root, then `npm run dev`. Vite uses [port 5180](http://localhost:5180/) in strict mode. Free that port first if another process is using it.

| Command | What it checks |
| --- | --- |
| `npm test` | [Content validation](../tests/content.mjs) checks the lesson structure, language pairs, KaTeX expressions, PDF hashes and page references. |
| `npm run build` | Runs the TypeScript checker and builds the static site in `dist/`. |
| `npm run e2e` | Runs Playwright with two workers. Install Google Chrome and keep the development server running in another terminal. |

To run a targeted browser test, use `npm run e2e -- tests/laboratory.spec.ts`. For changes to lessons, also run the [lesson model tests](../tests/labs.spec.ts) and [surface tests](../tests/surfaces.spec.ts).

## Application layout

[model.ts](../src/app/model.ts) derives the current screen from the URL and holds navigation and language state in Zustand. The course index and search live in [Nav.tsx](../src/navigation/Nav.tsx).

| URL | Entry point | How it works |
| --- | --- | --- |
| `/` | [Atlas](../src/brain/Atlas.tsx) | Three brain regions select a subject. The touch view provides three targets and SVG connections on devices without hover or WebGL and when motion is reduced. |
| `/:subject` | [Topics](../src/brain/Topics.tsx) | A puzzle sphere links to the subject’s topics. A [Canvas fallback](../src/brain/globeCanvas.ts) projects the same outlines. |
| `/:subject/:topic` | [Graph](../src/graph/Graph.tsx) | Canvas signals and clickable lesson nodes share the same route as the list view. |
| `/:subject/:topic/:lesson` | [Lesson](../src/lesson/Lesson.tsx) | The neuron opens prerequisites, theory, worked examples and practice. The text and diagram scroll independently. |
| `/map` | [Knowledge](../src/knowledge/Knowledge.tsx) | The optional `?topic=integrals` selects a prerequisite path. [Camera controls](../src/knowledge/camera.ts) handle drag, pinch, keyboard input and zoom. |
| `/lab` | [Laboratory](../src/laboratory/Laboratory.tsx) | Five workspaces share the [drawing stage](../src/laboratory/Stage.tsx). [Experiments](../src/laboratory/experiments.ts) define the presets, model state and calculations. |

### Rendering and interaction

- [Startup](../src/start.ts) tracks font loading, application code and scene readiness. The infinity indicator shows milestones. [Boot styles](../src/styles/boot.css) define the palette and local Minecraft and Ukrainian fallback fonts. KaTeX uses its own math fonts.
- [Cortex](../src/brain/Cortex.tsx) uses a single instanced mesh and shader-driven displacement. [Tracts](../src/brain/Tracts.tsx) builds the branching paths. [Globe](../src/brain/Globe.ts) and [Shell](../src/brain/Shell.ts) form the 40 puzzle pieces. The 3D views share [accelerated picking](../src/brain/picking.ts), coalesce hover events per frame and handle clicks immediately. [Ingress](../src/brain/ingress.ts) and [Fracture](../src/brain/Fracture.ts) animate entry into a subject and topic.
- [MapNeuron](../src/graph/MapNeuron.tsx) moves voxels within 40 local units of the pointer. Branches inherit the phase of their fork, then follow the same path back. [Dive](../src/graph/Dive.ts) animates the approach to the selected neuron.
- [Neuron](../src/graph/Neuron.tsx) uses a spatial grid for local highlights. [The lesson cache](../src/graph/lessonNeuron.ts) keeps up to three models and prepares nearby lessons in small batches. Both renderers use [voxel geometry](../src/graph/voxels.ts) and [cached layers](../src/graph/surface.ts). [Impulse](../src/lesson/Impulse.ts) connects a selected part with its heading. [ChapterFlight](../src/lesson/ChapterFlight.ts) reuses puzzle and mist textures for directional lesson transitions.
- [Atmosphere](../src/app/Atmosphere.tsx), [Drift](../src/app/Drift.tsx), [PixelReveal](../src/app/PixelReveal.tsx) and [Selection](../src/app/Selection.tsx) handle the scenery, spring grid, transitions and text selection. [LiquidKey](../src/app/LiquidKey.tsx) animates buttons while their spring points move. Shared [styles](../src/styles) include responsive layouts and scroll containment.
- Language, atmosphere and saved experiments use the browser storage keys `language`, `neuromath.atmosphere` and `neuromath.lab.v1`. Respect [motion preferences](../src/app/preferences.ts) when adding effects.

## Adding course content

1. Use [the limits topic](../content/analysis/limits/topic.json) as a schema example. Vite discovers `content/<subject>/<topic>/topic.json` at build time. Register the topic in [catalog.json](../content/catalog.json) to set its label and order.
2. Use unique URL-safe topic slugs and lesson IDs. Add the topic’s direct prerequisites and positions for both orientations in [paths.ts](../src/knowledge/paths.ts). Keep the graph acyclic. Check the symbol order and available puzzle pieces in [Topics](../src/brain/Topics.tsx).
3. Write text fields in the order `Russian|Ukrainian`. Keep formula fields as raw TeX. Lines beginning with `$` in `theory` and `proof` are standalone formulas. Include a goal, prerequisites, a common error in `caution` and the expandable explanation’s `detailTitle`.
4. For the main example, each step contains a title, formula and reason. Add two more entries in `examples` with a goal, problem, hint, working pairs and answer. Each practice entry holds a reference or question, a TeX problem, a solution and an explanation. Keep printed exercise numbers distinct from self-checks written for the site.
5. Add the model and book destinations described below. Run the checks, open the lesson in both languages and refresh the course totals in the [overview](../README.md) and localized guides.

### Lesson models

[The lesson registry](../src/lesson/labs/index.ts) maps lesson IDs to fields, presets and scenes. Keep the fields and labels bilingual and register any new subject modules there. The registry covers 49 planar models and five spatial models. Append `#lab` to open one directly.

The sixth spatial model uses a dedicated [quadric surface viewer](../src/lesson/surfaces/SurfaceLab.tsx) and the fragment `#3d`. It uses an orthographic camera and finite parametric patches that expand to include the chosen height. It computes the section curves analytically and stops drawing when idle.

### Books and references

[books.json](../content/books.json) stores chapter titles, one-based destinations and a SHA-256 checksum for each original in [public/sources](../public/sources). Some answer sections share a page with the next heading. Page 76 of `calculus.pdf` is blank in the original.

| Field | Destination |
| --- | --- |
| `refs.lecture`, `refs.review`, `refs.example`, `refs.work` | One-based sheets in the corresponding lecture notes or workbook. A work entry starts a unit. Its tasks and answers point to exercises and keys. |
| `refs.focus`, `refs.supplement` | Subtopic example, tasks and answers, plus optional revision units. Use null tasks and answers when the workbook provides only an example. |
| `refs.extra` | Printed pages of the scanned problem book. Each sheet contains two pages. Printed page 130 is on sheet 66. The answer to exercise 283 is on printed page 402, sheet 202. |
| Functional analysis chapters | The exercise range, first exercise starting on each page and first hint page support search by number. |

[The reader](../src/sources) loads the PDF.js worker and selected book on demand. It renders one sheet at a time and supports selection where a text layer exists. When upgrading PDF.js, refresh [the decoders and their licenses](../public/pdf-codecs) from `node_modules/pdfjs-dist/wasm`. [Library tests](../tests/library.spec.ts) cover the reader.

## Deployment

Publish the contents of `dist/`. Serve real assets directly and fall back to `index.html` for application routes. Verify a direct visit and reload at [a nested lesson](https://dildou.maluta896.workers.dev/analysis/limits/function) and [a 3D model](https://dildou.maluta896.workers.dev/algebra/curves/surfaces#3d). The GitHub repository is connected to Cloudflare Workers Builds on `main`.
