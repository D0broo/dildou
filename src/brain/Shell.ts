import { indexSurface, acceleratedRaycast } from "./picking";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { veins } from "./Puzzle";

const columns = 8;
const yaw = (2 * Math.PI) / columns,
  pitch = Math.PI / 5;
const direction = (x: number, y: number) =>
  new T.Vector3(
    Math.sin(x * yaw) * Math.cos(y * pitch),
    Math.sin(y * pitch),
    Math.cos(x * yaw) * Math.cos(y * pitch),
  );

function edge(col: number, row: number) {
  const top = (i: number, j: number) =>
    Math.sin((i + 4) * 43 + (j + 2) * 19) > 0 ? 1 : -1;
  const right = (i: number, j: number) =>
    Math.cos((i + 3) * 71 + j * 47) > 0 ? 1 : -1;
  const tabs = [
    row === -2 ? 0 : -top(col, row - 1),
    right(col, row),
    row === 2 ? 0 : top(col, row),
    -right((col + 7) % 8, row),
  ];
  const outline: T.Vector2[] = [];
  for (let k = 0; k < 4; k++) {
    const dx = [1, 0, -1, 0][k],
      dy = [0, 1, 0, -1][k];
    const add = (u: number, v: number) =>
      outline.push(
        new T.Vector2(dx * u + dy * (0.5 + v), dy * u - dx * (0.5 + v)),
      );
    const tab = tabs[k];
    const shape = [
      [0, 0],
      [0.052, 0],
      [0.082, 0.008],
      [0.09, 0.02],
      [0.083, 0.037],
      [0.058, 0.061],
      [0.046, 0.083],
      [0.046, 0.112],
      [0.059, 0.14],
      [0.079, 0.16],
      [0.11, 0.173],
      [0.14, 0.177],
    ];
    const coords = shape.map(([u, v]) => [u - 0.14, v]);
    const half = [[-0.5, 0], [-0.405, 0], [-0.31, 0], [-0.225, 0], ...coords];
    for (const [u, v] of half) add(u, v * tab);
    for (let j = half.length - 2; j >= 1; j--)
      add(-half[j][0], half[j][1] * tab);
  }
  return outline;
}

function build(col: number, row: number) {
  const outline = edge(col, row);
  const indices: number[] = [],
    points: number[] = [],
    uv: number[] = [],
    levels: number[] = [];
  const add = (a: T.Vector2, scale = 1, depth = 1, level = 0) => {
    const p = direction(col + a.x * scale, row + a.y * scale).multiplyScalar(
      depth,
    );
    points.push(p.x, p.y, p.z);
    uv.push(0.5 + a.x * 0.69, 0.5 + a.y * 0.69);
    levels.push(level);
    return levels.length - 1;
  };
  const front = new Map<T.Vector2, number>();
  function vertex(p: T.Vector2) {
    const existing = front.get(p);
    if (existing !== undefined) return existing;
    const i = add(p, 0.951);
    front.set(p, i);
    return i;
  }
  function triangle(a: T.Vector2, b: T.Vector2, c: T.Vector2) {
    const u = a.distanceToSquared(b),
      v = b.distanceToSquared(c),
      w = c.distanceToSquared(a);
    const max = Math.max(u, v, w);
    if (max > 0.021) {
      const [s, t, r] =
        max === u ? [a, b, c] : max === v ? [b, c, a] : [c, a, b];
      const mid = s.clone().lerp(t, 0.5);
      triangle(s, mid, r);
      triangle(mid, t, r);
    } else {
      indices.push(vertex(a), vertex(b), vertex(c));
    }
  }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline, []))
    triangle(outline[a], outline[b], outline[c]);
  const layers = [
    [0.951, 1, 1],
    [0.982, 0.986, 1],
    [0.982, 0.986, 2],
    [0.986, 0.953, 3],
    [0.986, 0.856, 4],
  ];
  const rim = outline.map((p) => layers.map(([s, d, f]) => add(p, s, d, f)));
  for (let j = 0; j < rim.length; j++) {
    const a = rim[j],
      b = rim[(j + 1) % rim.length];
    for (const k of [0, 2, 3]) {
      indices.push(a[k], a[k + 1], b[k + 1], a[k], b[k + 1], b[k]);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("level", new T.Float32BufferAttribute(levels, 1));
  geometry.setAttribute(
    "piece",
    new T.BufferAttribute(
      new Float32Array(levels.length).fill((row + 2) * columns + col),
      1,
    ),
  );
  const border = rim.map(([i]) => new T.Vector3().fromArray(points, i * 3));
  return { geometry, border };
}

function atlas(glyphs: string[]) {
  const design = document.createElement("canvas");
  design.width = 4 * 512;
  design.height = 2 * 512;
  const c = design.getContext("2d")!;
  for (const [i, glyph] of ["", ...glyphs].entries()) {
    c.save();
    c.translate((i % 4) * 512, Math.floor(i / 4) * 512);
    c.beginPath();
    c.rect(0, 0, 512, 512);
    c.clip();
    etching(c, Math.max(0, i - 1), glyph);
    c.restore();
  }
  const tex = new T.CanvasTexture(design);
  tex.anisotropy = 4;
  return tex;
}

function etching(c: CanvasRenderingContext2D, index: number, glyph: string) {
  c.scale(512 / 300, 512 / 300);
  c.fillStyle = "black";
  c.fillRect(0, 0, 300, 300);
  c.lineWidth = 1.55;
  for (const [i, { line, fork, node }] of veins(index).entries()) {
    c.strokeStyle = i % 2 ? "#ff0000" : "#b90000";
    c.stroke(new Path2D(line));
    c.stroke(new Path2D(fork));
    const [x, y] = node.split(" ").map(Number);
    c.fillStyle = "#ffff00";
    c.fillRect(x - 2, y - 2, 4, 4);
  }
  if (glyph) {
    c.textAlign = "center";
    c.font = "italic 74px Georgia";
    c.lineWidth = 11;
    c.strokeStyle = "black";
    c.strokeText(glyph, 150, 171);
    c.fillStyle = "#0000ff";
    c.fillText(glyph, 150, 171);
  }
}

// Geometry and hit-test trees do not depend on the selected subject.
const surfaces: ReturnType<typeof build>[] = [];
function surface(col: number, row: number) {
  const id = (row + 2) * columns + col;
  return (surfaces[id] ??= build(col, row));
}

const vertexShader = `
attribute float level,piece;
uniform mat4 poses[40];
uniform vec3 marksByTile[40];
flat varying vec3 tile;
varying float band;
varying vec2 st;
varying vec3 normalCam;
void main(){
  st=uv;
  band=level;
  mat4 pose=poses[int(piece)];
  tile=marksByTile[int(piece)];
  normalCam=normalMatrix*(mat3(pose)*normalize(position));
  gl_Position=projectionMatrix*(modelViewMatrix*(pose*vec4(position,1.)));
}`;
const fragmentShader = `
varying float band;
varying vec2 st;
varying vec3 normalCam;
flat varying vec3 tile;
uniform sampler2D motif;
uniform float time;
void main(){
  vec3 light=normalize(vec3(-.45,.73,.55));
  float heat=tile.y;
  if(band>.5) {
    float angle=dot(normalize(cross(dFdx(normalCam),dFdy(normalCam))),light);
    vec3 edge=band<1.5?mix(vec3(.48,.62,.75),vec3(1.),.68+angle*.31):mix(vec3(.36,.53,.71),vec3(.065,.14,.25),smoothstep(2.,4.,band));
    edge+=.13*cos(band*14.)+.1*angle;
    gl_FragColor=vec4(edge+heat*vec3(.02,.34,.53),1.);
    return;
  }
  float ink=tile.z,key=step(.5,tile.x);
  vec3 n=normalize(normalCam);
  float d=dot(n,light);
  float rim=pow(1.-abs(n.z),3.);
  float shine=pow(max(dot(n,normalize(vec3(-.38,.55,1.))),0.),20.);
  float gloss=smoothstep(.94,.99,dot(n,normalize(vec3(.72,.38,.9))));
  float seed=fract(sin(dot(floor(st*64.),vec2(77.3,39.1)))*43758.12);
  vec3 silver=mix(vec3(.32,.44,.60),vec3(.81,.88,.96),smoothstep(-.8,.5,d));
  silver+=.15*shine+.085*gloss+.17*rim+.066*key;
  vec3 navy=mix(vec3(.034,.087,.18),vec3(.12,.33,.57),smoothstep(-.52,.93,d));
  navy+=vec3(.2,.42,.63)*shine+vec3(.11,.26,.34)*rim;
  vec3 base=mix(silver,navy,ink);
  base+=vec3(.011,.098,.14)*heat;
  base+=(seed-.5)*.026;
  vec2 cell=vec2(mod(tile.x,4.),1.-floor(tile.x/4.));
  vec3 marks=texture2D(motif,(cell+st)*vec2(.25,.5)).rgb;
  vec2 pos=st-.5;
  float radius=length(pos);
  float s=pos.y/max(radius,.00001);
  float gate=fract(radius*2.34-time*.52+s*(3.-4.*s*s)*.21);
  float flash=time<0.?0.:pow(1.-gate,10.);
  float grid=1.-smoothstep(.037,.099,length(fract(st*24.)-.5));
  base+=grid*mix(-.14,.18,ink);
  float strength=.10+key*.23+.47*heat;
  vec3 circuit=mix(vec3(.08,.31,.58),vec3(.5,.87,1.),ink);
  base=mix(base,circuit,marks.r*strength);
  base=mix(base,vec3(.68,1.,1.),marks.r*flash*(.38+ink+heat));
  base=mix(base,vec3(.08,.71,1.),marks.g*(.52+heat));
  base=mix(base,mix(vec3(.145,.26,.403),vec3(1.),ink),marks.b);
  gl_FragColor=vec4(base,1.);
}`;

export function shell(glyphs: string[], enabled: boolean[], webgl: boolean) {
  const slots =
    glyphs.length === 4
      ? [
          [-1, 0],
          [0, 0],
          [0, 1],
          [1, 0],
        ]
      : glyphs.length === 5
        ? [
            [-1, 1],
            [-1, 0],
            [0, 1],
            [1, 0],
            [0, -1],
          ]
        : [
            [-1, 1],
            [-1, 0],
            [-1, -1],
            [0, 1],
            [0, 0],
            [1, 0],
            [1, -1],
          ];
  const group = new T.Group();
  const core = new T.Mesh(
    new T.SphereGeometry(0.861, 48, 36),
    new T.MeshBasicMaterial({ color: 0x194565 }),
  );
  group.add(core);
  const clock = { value: 0 };
  const selection = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const tiles: {
    mesh: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
    normal: T.Vector3;
    slot: number;
    border: T.Vector3[];
    state: T.Vector3;
    heat: number;
    speed: number;
  }[] = [];
  for (let row = -2; row <= 2; row++)
    for (let col = 0; col < columns; col++) {
      const slot = slots.findIndex(
        ([x, y]) => (x + columns) % columns === col && y === row,
      );
      const { geometry, border } = surface(col, row);
      const mesh = new T.Mesh(indexSurface(geometry), selection);
      mesh.visible = false;
      mesh.raycast = acceleratedRaycast;
      const normal = direction(col, row);
      group.add(mesh);
      const state = new T.Vector3(slot + 1, 0, enabled[slot] ? 1 : 0);
      tiles.push({ mesh, normal, slot, border, state, heat: 0, speed: 0 });
    }
  // Picking keeps the individual BVHs. The GPU receives one indexed shell
  // and follows the same local matrices, including the lifted tile.
  let batch: T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined;
  if (webgl) {
    const geometry = mergeGeometries(tiles.map((t) => t.mesh.geometry));
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      uniforms: {
        motif: { value: atlas(glyphs) },
        poses: { value: tiles.map((t) => t.mesh.matrix) },
        marksByTile: { value: tiles.map((t) => t.state) },
        time: clock,
      },
    });
    batch = new T.Mesh(geometry, material);
    batch.frustumCulled = false;
    group.add(batch);
  }
  function dispose() {
    core.geometry.dispose();
    core.material.dispose();
    selection.dispose();
    batch?.material.uniforms.motif.value.dispose();
    batch?.material.dispose();
    batch?.geometry.dispose();
  }
  return { group, tiles, clock, dispose };
}
