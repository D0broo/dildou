<div align="center">

<a href="https://dildou.maluta896.workers.dev/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
    <img src="docs/assets/banner-light.svg" width="840" alt="NeuroMath">
  </picture>
</a>

**Interactive university mathematics in Ukrainian and Russian**

[![Topics: 16](https://img.shields.io/badge/topics-16-286674?style=flat-square&labelColor=475968)](https://dildou.maluta896.workers.dev/map) [![Lessons: 55](https://img.shields.io/badge/lessons-55-286674?style=flat-square&labelColor=475968)](#course) [![Worked examples: 165](https://img.shields.io/badge/worked%20examples-165-286674?style=flat-square&labelColor=475968)](docs/guide.md#inside-a-lesson) [![Practice problems: 279](https://img.shields.io/badge/practice%20problems-279-286674?style=flat-square&labelColor=475968)](docs/guide.md#inside-a-lesson)

[**Open NeuroMath**](https://dildou.maluta896.workers.dev/) &nbsp; / &nbsp; [Knowledge map](https://dildou.maluta896.workers.dev/map) &nbsp; / &nbsp; [Laboratory](https://dildou.maluta896.workers.dev/lab) &nbsp; / &nbsp; [Українською](docs/uk.md) &nbsp; / &nbsp; [По-русски](docs/ru.md)

<img src="docs/assets/divider.svg" width="720" alt="">

</div>

NeuroMath is a browser-based course in calculus, linear algebra, analytic geometry and functional analysis. Choose a topic on the map, open a neuron to study a lesson, then change the numbers in an interactive model to see what the equations mean.

<div align="center">

<a href="https://dildou.maluta896.workers.dev/lab">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/laboratory-still.webp">
    <img src="docs/assets/laboratory.webp" width="896" alt="A plane moves through a rotating hyperboloid. The orange ellipse shrinks at the waist and grows again on the other side.">
  </picture>
</a>

<sub><b><a href="https://dildou.maluta896.workers.dev/lab">Try it in the laboratory</a></b> · Move the horizontal plane through the hyperboloid. Where is the orange ellipse smallest?</sub>

</div>

## Explore NeuroMath

| [01　Choose a subject](https://dildou.maluta896.workers.dev/) | [02　Find a topic](https://dildou.maluta896.workers.dev/algebra) |
| :--- | :--- |
| [![Three subject areas on the interactive brain](docs/assets/brain.webp)](https://dildou.maluta896.workers.dev/) | [![The algebra puzzle sphere and its seven topics](docs/assets/topics.webp)](https://dildou.maluta896.workers.dev/algebra) |
| Choose one of three regions on the brain, or use the course index to jump to a lesson. | Rotate the puzzle sphere. Select a piece or its label to open the lessons for that topic. |

| [03　Trace a learning path](https://dildou.maluta896.workers.dev/map?topic=integrals) | [04　Work through a lesson](https://dildou.maluta896.workers.dev/analysis/limits/function) |
| :--- | :--- |
| [![The recommended route from functions to integrals](docs/assets/path.webp)](https://dildou.maluta896.workers.dev/map?topic=integrals) | [![The four parts of the lesson on the limit of a function](docs/assets/lesson.webp)](https://dildou.maluta896.workers.dev/analysis/limits/function) |
| The knowledge map highlights prerequisites. Follow the path from functions to integrals. | Check the prerequisites, read the theory, follow three worked examples and try the exercises before revealing the solutions. |

## Course

Each lesson includes an interactive model. Try one from each subject.

| Subject | Topics | Lessons | Try an experiment |
| :--- | ---: | ---: | :--- |
| [Calculus](https://dildou.maluta896.workers.dev/analysis) | 4 | 21 | [Drag B toward A](https://dildou.maluta896.workers.dev/analysis/derivatives/derivative#lab) and watch a secant approach the tangent. |
| [Linear algebra & analytic geometry](https://dildou.maluta896.workers.dev/algebra) | 7 | 20 | [Change the coefficients](https://dildou.maluta896.workers.dev/algebra/curves/surfaces#3d) and compare cross sections of different surfaces. |
| [Functional analysis](https://dildou.maluta896.workers.dev/functional) | 5 | 14 | [Change the sign of *q*](https://dildou.maluta896.workers.dev/functional/mappings/contraction#lab) and see how the iterates approach a fixed point. |

- **Study with the books.** Search with <kbd>Ctrl</kbd> + <kbd>K</kbd> or follow a lesson reference to a page in one of six Ukrainian PDFs.
- **Build your own examples.** The [laboratory](https://dildou.maluta896.workers.dev/lab) accepts equations, functions, matrices, integrals and vectors. Save an experiment in your browser and reopen it later.
- **Choose how to study.** Switch between Ukrainian and Russian, use the lesson list in place of the graph, or adjust motion, sound and graphics in **Атмосфера**.

[Course guide](docs/guide.md) · [Book index](docs/guide.md#course-materials) · [Developer guide](docs/development.md)

## Run locally

Use Node.js 24 and npm. The course content and PDF files are included in this repository.

```sh
git clone https://github.com/D0broo/dildou.git
cd dildou
npm ci
npm run dev
```

Open [localhost:5180](http://localhost:5180/). No account or API key is required.

<details>
<summary><b>Tests, production build and project structure</b></summary>

Keep the development server running. In a second terminal, run the following commands. The browser tests use Google Chrome.

```sh
npm test
npm run build
npm run e2e
```

The app uses React, TypeScript and Vite. Three.js and Canvas render the interactive scenes. KaTeX typesets equations and PDF.js displays the books.

See the [developer guide](docs/development.md) for the directory layout, lesson format, validation and deployment.

</details>
