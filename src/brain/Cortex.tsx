import { indexSurface, acceleratedRaycast, zoneAt, zoneGLSL } from "./picking";
import { usePrefs, pixelCap } from "../app/preferences";
import { Tracts } from "./Tracts";
import { useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, events } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as T from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import gsap from "gsap";

type Props = {
  active: number;
  highlight: (zone: number) => void;
  loaded: () => void;
  burst: number;
  enter: (i: number, x: number, y: number) => void;
};
const vertex = `
uniform vec3 hit;
uniform float lift, time, burst;
uniform vec3 areas;
${zoneGLSL}
attribute vec3 detail;
varying vec2 tex;
varying float band, light, selected, opacity, seed;
void main(){
 vec3 base=instanceMatrix[3].xyz;
 vec3 norm=normalize(instanceMatrix[2].xyz);
 float area=step(0.,base.z);
 seed=detail.y;
 band=divider(base);
 selected=band<0. ? areas.z : mix(areas.x,areas.y,area);
 float nearHit=1.-smoothstep(0.,.39,distance(hit,base));
 float drift=detail.z*(.09+seed*.45+.045*sin(time*1.5+seed*27.));
 float shift=lift*(nearHit*.18+selected*.018)*(.38+seed)+drift;
 float flight=burst*(.28+seed)*(selected*1.3+.18);
 vec3 p=base+norm*shift+normalize(base+norm*.42)*flight;
 p.y+=flight*(seed-.25);
 vec3 n=normalMatrix*norm;
 vec3 local=mat3(instanceMatrix)*position;
 vec3 offset=mix(local,mat3(instanceMatrix)*vec3(-position.y,position.x,0.),flight*.68);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p+offset,1.);
 tex=uv;
 float diffuse=dot(n,normalize(vec3(.46,.94,.46)));
 float fres=1.-abs(n.z);
 light=(.20+.41*diffuse+.24*fres+.14*base.y)*.78+.5*detail.x+(seed-.55)*.18;
 light+=.14*lift*nearHit+.06*detail.z;
 opacity=1.-smoothstep(.04+selected*.38,.8+selected*.2,burst);
}
`;
const fragment = `
varying vec2 tex;
varying float band, light, selected, opacity, seed;
void main(){
 vec2 grid=abs(tex-.5);
 float d=max(grid.x,grid.y);
 float rim=smoothstep(.45,.5,d);
 vec3 ice=mix(vec3(.065,.114,.196),vec3(.55,.615,.71),smoothstep(-.12,.63,light));
 ice=mix(ice,vec3(.986,.998,1.),smoothstep(.52,1.,light));
 ice+=rim*mix(-.105,.145,step(.5,tex.y+tex.x*.28));
 vec2 cells=floor(tex*4.);
 float sparkle=fract(sin(dot(cells,vec2(54.4,87.6))+floor(seed*234.))*237.32);
 ice+=(sparkle-.52)*.064;
 ice+=vec3(-.09,.055,.045)*(1.-step(0.,band));
 ice*=.59+.41*smoothstep(.001,.019,abs(band));
 ice+=selected*vec3(-.105,.04,.16);
 ice+=.16*step(.968,sparkle);
 gl_FragColor=vec4(ice,opacity);
}
`;
function tiles(source: T.Mesh) {
  let seed = 106;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sampler = Object.assign(new MeshSurfaceSampler(source), {
    randomFunction: rand,
  })
    .setWeightAttribute("color")
    .build();
  const count = 4000;
  const geometry = new T.PlaneGeometry(1, 1);
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    uniforms: {
      hit: { value: new T.Vector3() },
      lift: { value: 0 },
      areas: { value: new T.Vector3() },
      burst: { value: 0 },
      time: { value: 0 },
    },
  });
  const mesh = new T.InstancedMesh(geometry, material, count);
  const pos = new T.Vector3(),
    norm = new T.Vector3(),
    color = new T.Color(),
    dummy = new T.Object3D();
  const data = new Float32Array(count * 3);
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    let key = 0;
    for (let j = 0; j < 24; j++) {
      sampler.sample(pos, norm, color);
      key =
        Math.floor(pos.x * 24) * 10000 +
        Math.floor(pos.y * 24) * 100 +
        Math.floor(pos.z * 24);
      if (!used.has(key)) break;
    }
    used.add(key);
    const loose = i > 3750;
    dummy.position.copy(pos);
    dummy.lookAt(pos.clone().add(norm));
    dummy.scale.setScalar(
      loose ? 0.012 + rand() * 0.028 : 0.053 + rand() * 0.022,
    );
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    data.set([color.r, rand(), loose ? 1 : 0], 3 * i);
  }
  geometry.setAttribute("detail", new T.InstancedBufferAttribute(data, 3));
  mesh.frustumCulled = false;
  return mesh;
}
function Sculpture({ active, highlight, loaded, burst, enter }: Props) {
  const { scene } = useGLTF("/cortex.glb");
  const source = scene.getObjectByProperty("type", "Mesh") as T.Mesh;
  const mesh = useMemo(() => tiles(source), [source]);

  const click = useRef([0, 0]);
  const hover = useRef(-1);
  const surface = useMemo(() => indexSurface(source.geometry), [source]);
  const aim = useMemo(() => new T.Vector3(), []);
  const u = mesh.material.uniforms;
  useEffect(() => {
    loaded();
    return () => {
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    };
  }, [mesh, loaded]);
  useEffect(() => {
    const tween = gsap.to(u.burst, {
      value: burst,
      duration: burst ? 0.92 : 0.62,
      ease: "power3.inOut",
    });
    return () => {
      tween.kill();
    };
  }, [burst, u]);
  useFrame(({ invalidate }, dt) => {
    if (burst === 0 || u.burst.value < 1) invalidate();
    const k = 1 - Math.exp(-12 * dt);
    u.time.value += dt;
    u.areas.value.x += ((active === 0 ? 1 : 0) - u.areas.value.x) * k;
    u.areas.value.y += ((active === 1 ? 1 : 0) - u.areas.value.y) * k;
    u.areas.value.z += ((active === 2 ? 1 : 0) - u.areas.value.z) * k;
    u.hit.value.lerp(aim, k);
    u.lift.value += ((hover.current >= 0 ? 1 : 0) - u.lift.value) * k;
  });
  return (
    <>
      <primitive object={mesh} />
      <Tracts uniforms={u} />
      <mesh
        geometry={surface}
        raycast={acceleratedRaycast}
        onPointerDown={(e) => {
          click.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (burst) return;
          aim.copy(e.point);
          if (hover.current < 0) u.hit.value.copy(aim);
          const zone = zoneAt(aim);
          if (hover.current !== zone) {
            hover.current = zone;
            highlight(zone);
          }
        }}
        onPointerOut={() => {
          hover.current = -1;
          if (!burst) highlight(-1);
        }}
        onClick={(e) => {
          if (
            burst ||
            Math.hypot(
              e.clientX - click.current[0],
              e.clientY - click.current[1],
            ) > 5
          )
            return;
          const zone = zoneAt(e.point);
          highlight(zone);
          enter(zone, e.clientX, e.clientY);
        }}
      >
        <meshBasicMaterial visible={false} side={T.DoubleSide} />
      </mesh>
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.72}
        enabled={!burst}
      />
    </>
  );
}
// Many mice produce several events per paint. Keep only the last hover sample.
// Clicks and OrbitControls drag events still use the original pointer stream.
const hoverEvents: typeof events = (store) => {
  const manager = events(store);
  const handlers = manager.handlers!;
  const { onPointerMove: move } = handlers;
  const { disconnect } = manager;
  let frame = 0,
    latest: Event;
  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  handlers.onPointerMove = (e) => {
    latest = e;
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        move(latest);
      });
  };
  for (const key of [
    "onPointerLeave",
    "onPointerCancel",
    "onPointerDown",
  ] as const) {
    const handle = handlers[key];
    handlers[key] = (e) => {
      cancel();
      handle(e);
    };
  }
  manager.disconnect = () => {
    cancel();
    disconnect?.();
  };
  return manager;
};
export default function Cortex(props: Props) {
  const quality = usePrefs((s) => s.quality);
  return (
    <Canvas
      events={hoverEvents}
      frameloop="demand"
      onCreated={({ raycaster }) => {
        raycaster.firstHitOnly = true;
      }}
      camera={{ position: [-4.12, 1.94, 0.16], fov: 33 }}
      dpr={[1, pixelCap[quality]]}
      gl={{ alpha: true, antialias: true }}
    >
      <Sculpture {...props} />
    </Canvas>
  );
}
