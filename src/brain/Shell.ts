import { indexSurface, acceleratedRaycast } from "./picking";
import * as T from "three";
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
  const points: number[] = [],
    uv: number[] = [],
    levels: number[] = [];
  const add = (a: T.Vector2, scale = 1, depth = 1, level = 0) => {
    const p = direction(col + a.x * scale, row + a.y * scale).multiplyScalar(
      depth,
    );
    points.push(p.x, p.y, p.z);
    uv.push(0.5 + a.x * 0.69, 0.5 + a.y * 0.69);
    levels.push(level);
  };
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
      add(a, 0.951);
      add(b, 0.951);
      add(c, 0.951);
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
  for (let j = 0; j < outline.length; j++) {
    const a = outline[j],
      b = outline[(j + 1) % outline.length];
    for (const k of [0, 2, 3]) {
      const [s, d, f] = layers[k],
        [s2, d2, f2] = layers[k + 1];
      add(a, s, d, f);
      add(a, s2, d2, f2);
      add(b, s2, d2, f2);
      add(a, s, d, f);
      add(b, s2, d2, f2);
      add(b, s, d, f);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("level", new T.Float32BufferAttribute(levels, 1));
  return { geometry, outline };
}

function etching(index: number, glyph: string) {
  const design = document.createElement("canvas");
  design.width = design.height = 512;
  const c = design.getContext("2d")!;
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
  const tex = new T.CanvasTexture(design);
  tex.anisotropy = 4;
  return tex;
}

const vertexShader = `
attribute float level;
varying float band;
varying vec2 st;
varying vec3 normalCam;
void main(){
  st=uv;
  band=level;
  normalCam=normalMatrix*normalize(position);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying float band;
varying vec2 st;
varying vec3 normalCam;
uniform sampler2D motif;
uniform float time,heat,ink,key;
void main(){
  vec3 n=normalize(normalCam);
  vec3 light=normalize(vec3(-.45,.73,.55));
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
  vec3 marks=texture2D(motif,st).rgb;
  vec2 pos=st-.5;
  float gate=fract(length(pos)*2.34-time*.52+sin(atan(pos.y,pos.x)*3.)*.21);
  float flash=time<0.?0.:pow(1.-gate,10.);
  float grid=1.-smoothstep(.037,.099,length(fract(st*24.)-.5));
  base+=grid*mix(-.14,.18,ink);
  float strength=.10+key*.23+.47*heat;
  vec3 circuit=mix(vec3(.08,.31,.58),vec3(.5,.87,1.),ink);
  base=mix(base,circuit,marks.r*strength);
  base=mix(base,vec3(.68,1.,1.),marks.r*flash*(.38+ink+heat));
  base=mix(base,vec3(.08,.71,1.),marks.g*(.52+heat));
  base=mix(base,mix(vec3(.145,.26,.403),vec3(1.),ink),marks.b);
  if(band>.5) {
    float angle=dot(normalize(cross(dFdx(normalCam),dFdy(normalCam))),light);
    base=band<1.5?mix(vec3(.48,.62,.75),vec3(1.),.68+angle*.31):mix(vec3(.36,.53,.71),vec3(.065,.14,.25),smoothstep(2.,4.,band));
    base+=.13*cos(band*14.)+.1*angle;
    base+=heat*vec3(.02,.34,.53);
  }
  gl_FragColor=vec4(base,1.);
}`;

export function shell(glyphs: string[], enabled: boolean[]) {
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
  const textures = [
    etching(0, ""),
    ...glyphs.map((glyph, i) => etching(i, glyph)),
  ];
  const tiles: {
    mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
    normal: T.Vector3;
    slot: number;
    outline: T.Vector2[];
    heat: number;
    speed: number;
  }[] = [];
  for (let row = -2; row <= 2; row++)
    for (let col = 0; col < columns; col++) {
      const slot = slots.findIndex(
        ([x, y]) => (x + columns) % columns === col && y === row,
      );
      const { geometry, outline } = build(col, row);
      const mat = new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: T.DoubleSide,
        uniforms: {
          motif: { value: textures[slot + 1] },
          key: { value: slot >= 0 ? 1 : 0 },
          heat: { value: 0 },
          ink: { value: enabled[slot] ? 1 : 0 },
          time: clock,
        },
      });
      const mesh = new T.Mesh(indexSurface(geometry), mat);
      mesh.raycast = acceleratedRaycast;
      const normal = direction(col, row);
      group.add(mesh);
      tiles.push({ mesh, normal, slot, outline, heat: 0, speed: 0 });
    }
  function dispose() {
    core.geometry.dispose();
    core.material.dispose();
    for (const t of textures) t.dispose();
    for (const { mesh } of tiles) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
  return { group, tiles, clock, dispose };
}
