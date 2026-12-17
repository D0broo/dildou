# NeuroMath · Ice atlas

Local bilingual mathematics course with 3 sections, 16 topics, 55 interactive lessons, 165 worked examples, 279 practice problems and six complete Ukrainian source books. Node 24 and Chrome were used for verification.

```powershell
npm ci
npm run dev
```

Open http://localhost:5180/ to rotate the brain or use /analysis/limits and /analysis/limits/function for direct access. Keep the server running for the browser suite. From a second terminal run `npm test`, `npm run build` and `npm run e2e`. Deploy dist with a history fallback to index.html for all non-file URLs.

## Layout

- src/start.ts and styles/boot.css — one infinity trace per document load. The trace follows entry, local fonts, application code and first scene readiness. Its percentage represents milestones. Reduced motion renders only milestones. The interactive brain can fall back to the touch view while WebGL warms up.
- public/Minecraft.woff2 and Minecraft.woff — supplied Minecraft Rus web fonts. NeuroMath-UA.woff adds the missing Ukrainian letters and a few signs on the same 128-unit pixel grid. KaTeX retains its mathematical fonts.

- src/app/model.ts — URL-derived Zustand states, topic discovery and language preferences.
- src/brain/Atlas.tsx and Cortex.tsx — three selectable regions, indexed raycasting, 4,000 surface samples and a single instanced tile mesh. The tile shader animates displacement and dispersal. Tracts.tsx builds branching paths inside the hemispheres with a shared spatial displacement field for the branches, pointer attraction and travelling impulses. ingress.ts zooms into the chosen region. Both 3D views use a local bounding volume hierarchy and coalesce hover events per frame. Clicks are resolved immediately. A baked surface with animated SVG connections and three hit areas replaces WebGL on touch screens, when WebGL 2 is missing and when reduced motion is requested.
- src/brain/Topics.tsx, Globe.ts and Shell.ts — a rotating sphere of 40 interlocking pieces. Each topic occupies a curved tile with a recessed edge, raised rim, mathematical symbol and moving traces. Hover a symbol or its caption to lift it. Drag to rotate and use the reset button to return to the starting angle. A 2D renderer projects the same mesh contours on devices without WebGL. Fracture.ts separates the selected topic into smaller puzzle pieces on the way to the graph.
- src/app/Atmosphere.tsx, PixelReveal.tsx — layered mountains and mist, drifting contours, airborne crystals and mosaic transitions. The white lesson background uses the same motion with a lighter palette. Selection.tsx adds a short pixel trail to native text selections.
- src/graph/MapNeuron.tsx — the pointer separates voxels within 40 local units. Each displaced voxel eases back as the pointer moves away. Only moving cells request extra frames. Each dendrite inherits the phase of its fork and reaches its tip at the turnaround. The shared map clock drives the same voxels in reverse on the way back. After the last lesson, the main signal also reverses direction.
- src/graph/Neuron.tsx — the full lesson diagram uses a spatial grid to tint nearby voxels for up to 185 ms. The impulse divides at each axon fork according to the distance travelled along each branch. Both renderers use voxels.ts for geometry and surface.ts for the cached canvas and sprites. Dive.ts renders the approach to the chosen cell.
- src/app/Drift.tsx — spring grid. Move the pointer, click, or hold on empty space to displace the grid and send waves.
- src/graph/Graph.tsx, paint.ts and graph.css — layered Canvas network, DOM links, GSAP signal and reading overlay. The graph and lessons share a white background built from CSS gradients. Open the topic to use the graph or its list view. Escape returns from the reader. Narrow screens use a vertical layout. The map and lesson material have independent native scroll areas with overscroll containment. Phones and narrow tablets keep the four lesson tabs above the scrollable text. styles/scroll.css defines the shared scrollbar design. Reduced motion disables animations.
- src/navigation/Nav.tsx — section and topic navigation, searchable course index with arrow keys and Enter, language switch and a single parent link.
- src/lesson/Lesson.tsx — clickable neuron anatomy, KaTeX, interactive diagram, worked examples and practice. Impulse.ts animates the diagram and carries a signal from the selected site to the section heading. ChapterFlight.ts sends puzzle pieces across the screen and dissolves them into a mist when the lesson changes. Higher lesson numbers travel right and lower ones travel left. Escape expands the diagram first, then returns to the graph. Switching parts keeps the current answer reveal stage.
- src/app/LiquidKey.tsx — stepped key tops with two elastic liquid layers below. The active surfaces and highlighted lesson rows share the logo palette from boot.css. Each SVG runs only while its spring points are moving. Pointer and keyboard input share the same surface. Reduced motion keeps the resting shape.
- src/styles/site.css, polar.css, controls.css and keys.css — Tailwind, layout, background, tokens and shared controls.
- content/catalog.json — course outline, all three subjects and their topic order.
- content/<section>/<topic>/topic.json — bilingual lessons. Add a topic.json under an existing section to register another topic automatically. Use unique URL-safe slugs. Text fields use Russian followed by a vertical bar and Ukrainian. Theory and proof lines starting with a dollar sign are standalone TeX. Formula fields are raw TeX strings, never translated. Each lesson has a caution about a common mistake and a detailTitle for the expandable proof or explanation.
- The main example has steps with a title, formula and reason. The examples array holds two further problems with a goal, hint, working (pairs of step title and TeX), and answer. Practice entries contain a reference or question, TeX problem, solution and explanation. Numbered references refer to the printed exercises. Unnumbered examples and self-checks are written for the site.
- tests/content.mjs and tests/*.spec.ts — content and browser checks.

## Knowledge map and atmosphere

Open [the network](http://localhost:5180/map) from the header or choose **Все темы / Усі теми** on a lesson map. [The integral route](http://localhost:5180/map?topic=integrals) demonstrates the progression through functions, limits and differentiation. [The curves route](http://localhost:5180/map?topic=curves) combines matrix methods, systems, vectors and geometry.

- Choose a topic to see the recommended order, then choose it again to bring its numbered lessons into focus. Select a numbered node to open a lesson, or use **К урокам / До уроків** for the whole topic. Topic links retain the selection. All lessons remain accessible in any order.
- Drag to pan. Use the wheel, two fingers or the plus and minus controls to zoom between 54% and 550%. Focus the network to pan with the arrow keys and zoom with + and −. Home fits the network to the window. Escape clears the route, then returns to the previous view.
- The slider icon beside search opens **Атмосфера**. On phones, open the menu beside search to access navigation, materials, settings and language. Day mode, muted audio, balanced graphics and 75% intensity are the defaults. Sound is synthesized locally on demand. The browser saves preferences in `neuromath.atmosphere`. Zero intensity suppresses automatic flights and ambient motion. The animation switch restores the previous nonzero intensity. Pausing the graph removes the travelling signal and waves until playback resumes. The operating system's reduced motion setting takes priority.
- `src/knowledge/paths.ts` lists the direct prerequisites and positions for both orientations. `src/knowledge/camera.ts` controls pointer capture, pinch zoom, keyboard and camera travel. `src/knowledge/Knowledge.tsx` draws the topics and derives individual lesson nodes from the course data. Keep topic slugs unique and prerequisite links acyclic when extending this graph.
- Quality controls the density of snow and the interactive background grid, the resolution of neuronal sprites and the rendering budget for the brain and puzzle sphere. The effect slider controls glow, snow displacement and camera travel independently. The night palette covers lessons and visualizations while scanned pages retain their original appearance.

## Lesson visualizations

Each of the 55 lessons has a visualization beside its title. Use [a tangent and secant](http://localhost:5180/analysis/derivatives/derivative#lab), [matrix rank](http://localhost:5180/algebra/matrices/rank#lab), [midpoint sums](http://localhost:5180/analysis/integrals/trig#lab), [quadratic forms](http://localhost:5180/algebra/eigen/forms#lab), [rotating and shifting axes](http://localhost:5180/algebra/curves/conic-reduction#lab) or [principal axes of a quadric](http://localhost:5180/algebra/eigen/principal-axes#lab) as starting points. A link opens the experiment with its initial values. Closing the dialog keeps the current lesson step.

- Drag on the plot to move points or rotate a spatial model. For the derivative, A moves the tangency point and B changes the increment. Sliders, number inputs and scenarios change the math, drawing and explanation together.
- Play sweeps a parameter on a plane or rotates the 3D camera. Focus the canvas for the arrow keys, +, - and Home. Use the frame button to restore the view and the reset button to restore all parameters. Language changes preserve both.
- The 34 planar experiments cover intervals, graphs, limits, derivatives, integration, linear transformations, systems, vectors, complex numbers, lines, conics and eigenvectors. Four spatial experiments cover vector products, a plane and point, line-plane intersection and quadratic forms. The separate surfaces lesson below completes the five 3D lessons.
- The integral experiments compare the midpoint sum on a finite interval with the difference of antiderivative values. In quadratic forms, blue and orange indicate positive and negative values. The finite mesh covers the disk of radius 2 and displays heights at 1/7 scale. Computed results use the original coefficients.
- The lazy module in `src/lesson/labs` maps each unique lesson ID to fields, presets and a scene. When adding lessons, register their models in the appropriate subject module and include new groups in `index.ts`. Use bilingual labels and raw TeX. `tests/labs.spec.ts` checks coverage, presets, slider bounds, singular cases, rendering and controls.

## Interactive surfaces

Open [Поверхности второго порядка](http://localhost:5180/algebra/curves/surfaces#3d) or use the 3D button beside the lesson title. The examples open the model with the same parameters as the worked problem. Closing the model returns to the current step.

Drag to orbit or focus the canvas and use the arrow keys. Zoom with the wheel or the plus and minus buttons. The view controls also provide automatic rotation, a top view and camera reset. Choose a surface by name or diagram. Use the sliders or numeric fields to change the parameters in steps of 0.1. The cylinder does not need c. The horizontal plane z = h shows the section, its dimensions and a short observation in the selected language.

The lazy-loaded module in src/lesson/surfaces uses a finite parametric mesh, an orthographic camera and analytically computed section curves. Unbounded surfaces show a finite patch that expands to include the selected height. Hidden parts of the section use a dashed line. Rendering stops when the plot is idle. tests/surfaces.spec.ts checks the equations, examples, camera controls, language switch and phone layout.

## Functional analysis

The lower region opens [Functional analysis](http://localhost:5180/functional). Five topics cover chapters 1–14 of the workbook in their original order. Each chapter has its own lesson, an experiment, three worked examples and five self-checks in both languages. The [contraction experiment](http://localhost:5180/functional/mappings/contraction#lab) shows the iteration path. The [Lebesgue integral experiment](http://localhost:5180/functional/measure/lebesgue#lab) compares signed area with the L¹ norm.

The original Ukrainian PDF is available on demand. Search for **№ 355** to open the page containing the start of exercise 355. Chapter entries in content/books.json contain the inclusive exercise range, the first exercise that starts on each page and the first page of the chapter’s selected answers. Pages 65–67 provide hints for some of the 358 exercises. The examples and self-checks in the lessons are separate from the numbered PDF exercises.

## Course materials

Use Зміст → Матеріали or the book icon on any map. The book selector switches between all six Ukrainian originals. The sidebar lists chapters and provides separate exercise and answer links. On phones use the top left button to open the sidebar. Arrow keys turn pages, the page field jumps to a PDF sheet and the percentage resets zoom. Open the PDF link to use the browser's own viewer. Ctrl+K searches lesson text, formulas and the bilingual chapter index.

The lesson tabs Теорія, Розбір задачі and Практика link directly to the relevant pages. Each worked example keeps its own progress while the lesson is open, including when switching languages or closing the PDF reader. Practice has five or six exercises per lesson with individually expandable solutions. The full source text, figures and exercise sets remain in the original publications.

| File in public/sources | Original | PDF pages |
| --- | --- | ---: |
| analysis.pdf | Конспект лекцій з вищої математики.pdf | 39 |
| calculus.pdf | MATinTU.Pr2.pdf | 249 |
| algebra.pdf | Конспект лекцій Лінійна алгебра та аналітична геометрія Лекції 115.pdf | 26 |
| geometry.pdf | Praktykum LAAG_rtf.pdf | 180 |
| functional.pdf | FA_zbirnyk_vprav.pdf | 67 |
| problems.pdf | Dubovyk-Yuryk.Vyshcha-matematyka.-Zbirnyk-zavdan.pdf | 241 |

- content/books.json contains bilingual chapter titles, one-based PDF destinations, workbook exercise and answer starts, and a SHA-256 checksum per original file. Some answers share a page with the next heading. Page 76 of calculus.pdf is blank in the original.
- Lesson refs.lecture, refs.review, refs.example and refs.work are one-based PDF page numbers in the matching lecture notes and workbook. Each work entry points at the beginning of a worked unit. Its tasks and answers fields locate independent exercises and their keys.
- refs.focus points to the specific example, tasks and answers for a subtopic within a broader unit. If the workbook only provides an example, tasks and answers are null. refs.supplement holds optional revision units shown separately from the current exercises.
- refs.extra contains printed page numbers for the scanned problem book. Each pair is displayed on one PDF sheet. Printed page 130 appears on sheet 66, with the answer to exercise 283 on printed page 402, sheet 202. The ten chapters have separate answer destinations.
- src/sources lazy loads the viewer, PDF.js worker and selected book. It renders one sheet at a time. Text selection is available where the original has a text layer. public/pdf-codecs contains the matching image and colour decoders and their licenses from pdfjs-dist. Refresh them from node_modules/pdfjs-dist/wasm when upgrading PDF.js.
- Run npm test to check the file hashes, page bounds, course coverage, language pairs and KaTeX. Browser tests verify chapter search, PDF rendering, navigation, zoom, scanned spreads and the existing interactive lessons.
