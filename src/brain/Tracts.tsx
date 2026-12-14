import { zoneGLSL } from "./picking";
import { useMemo, useEffect } from "react";
import * as T from "three";

function fibers() {
  let seed = 381;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const xyz: number[] = [],
    atlas: number[] = [];
  for (const side of [-1, 1]) {
    const center = new T.Vector3(0, 0.04, side * 0.423);
    const point = (angle: number, length: number, x: number) =>
      new T.Vector3(
        x,
        0.04 + length * 0.504 * Math.sin(angle),
        side * (0.44 + 0.342 * length * Math.cos(angle)),
      );
    function branch(a: T.Vector3, b: T.Vector3, phase: number, scale: number) {
      const d = a.distanceTo(b),
        count = Math.ceil(d * 177);
      const paths = [
        a,
        a
          .clone()
          .lerp(b, 0.28)
          .add(
            new T.Vector3(
              0.1 * rand(),
              d * (rand() - 0.5) * 0.48,
              d * (rand() - 0.5) * 0.47,
            ),
          ),
        a
          .clone()
          .lerp(b, 0.68)
          .add(
            new T.Vector3(
              -0.06,
              d * (rand() - 0.5) * 0.46,
              d * (rand() - 0.5) * 0.3,
            ),
          ),
        b,
      ];
      const line = new T.CatmullRomCurve3(paths);
      line.getPoints(count).forEach((p, j) => {
        xyz.push(p.x, p.y, p.z);
        atlas.push(phase + (j / count) * scale, j === count ? 1 : 0, side);
      });
    }
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + rand() * 0.23;
      const a = center
        .clone()
        .add(
          new T.Vector3(
            -0.41 + rand() * 0.4,
            rand() * 0.16 - 0.08,
            rand() * 0.08,
          ),
        );
      const b = point(angle, 0.54, -0.36 - rand() * 0.27);
      const phase = i * 0.29 + side * 0.16;
      branch(a, b, phase, 0.18);
      for (let j = -1; j <= 1; j += 2) {
        const c = point(angle + 0.24 * j, 0.91, -0.1 - rand() * 0.32);
        branch(b, c, phase + 0.18, 0.16);
        if (j > 0)
          branch(c, point(angle + 0.45, 0.86, 0.48), phase + 0.34, 0.32);
      }
      if (i % 2 === 0)
        branch(b, point(angle + 0.49, 0.73, 0.38), phase + 0.18, 0.4);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("link", new T.Float32BufferAttribute(atlas, 3));
  return geo;
}
type Uniforms = Record<string, T.IUniform>;
export function Tracts({ uniforms }: { uniforms: Uniforms }) {
  const geo = useMemo(fibers, []);
  const material = useMemo(
    () => [{ uniforms }] as [T.ShaderMaterialParameters],
    [uniforms],
  );
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <points geometry={geo} renderOrder={6} raycast={() => {}}>
      <shaderMaterial
        depthWrite={false}
        depthTest={false}
        transparent
        args={material}
        vertexShader={`
 attribute vec3 link;
 uniform float time,burst,lift;
 uniform vec3 hit;
 uniform vec3 areas;
 ${zoneGLSL}
 varying float flash, node, alpha, head;
 void main(){
  vec3 p=position;
  float nearHit=lift*(1.-smoothstep(.0,.58,distance(hit,p)));
  vec3 field=sin(p.yzx*10.+p.zxy*5.+time*vec3(1.5,-1.85,1.15))
            +.46*cos(p.zxy*17.+p.xyz*9.-time*2.45);
  p+=field*(.027+nearHit*.016);
  p+=nearHit*(hit-p)*.42;
  vec4 view=modelViewMatrix*vec4(p,1.);
  vec3 hemi=p-vec3(0.,.04,link.z*.423);
  float front=smoothstep(-.48,.46,(normalMatrix*hemi).z);
  float u=fract(time*.46-link.x);
  head=1.-smoothstep(.003,.013,min(u,1.-u));
  flash=max(head,exp(-u*18.));
  node=link.y;
  float selected=divider(position)<0. ? areas.z : dot(areas.xy,vec2(step(link.z,0.),step(0.,link.z)));
  alpha=(.12+.77*front)*(1.-smoothstep(.0,.62,burst))*(.85+.29*selected+.52*nearHit);
  gl_Position=projectionMatrix*view;
  gl_PointSize=(8.+12.*flash+8.*node+5.*nearHit)*clamp(4.6/-view.z,.55,1.7);
 }`}
        fragmentShader={`
 varying float flash,node,alpha,head;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float core=1.-smoothstep(.06,.22+node*.12,r);
  float haze=pow(max(0.,1.-r),2.);
  vec3 color=mix(vec3(.025,.31,.64),vec3(.0,.8,1.),sqrt(flash));
  color=mix(color,vec3(.95,1.,1.),core*max(node*.64,pow(head,.6)));
  gl_FragColor=vec4(color,alpha*(haze*(.21+flash*.55)+core*(.42+flash*.78+node*.35)));
 }`}
      />
    </points>
  );
}
