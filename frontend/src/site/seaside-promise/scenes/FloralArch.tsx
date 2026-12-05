import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sandHeight } from './Coast';

const W = 1.7; // half width of the arch
const POST = 2.3; // straight part of the posts
const GROUND = sandHeight(0, 0) + 0.02;

/** Point along the arch frame, t ∈ [0,1] from the left foot, over the top, to the right foot. */
function archPoint(t: number) {
  const post = POST;
  const arc = Math.PI * W;
  const total = post * 2 + arc;
  const d = t * total;
  if (d < post) return new THREE.Vector3(-W, GROUND + d, 0);
  if (d < post + arc) {
    const a = Math.PI - ((d - post) / arc) * Math.PI;
    return new THREE.Vector3(Math.cos(a) * W, GROUND + post + Math.sin(a) * W, 0);
  }
  return new THREE.Vector3(W, GROUND + post - (d - post - arc), 0);
}

class ArchCurve extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number, target = new THREE.Vector3()) { return target.copy(archPoint(t)); }
}

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Instanced blooms clustered along the arch: heavier at the top left, trailing down the sides. */
function Blooms({ dense }: { dense: boolean }) {
  const flowers = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const { blooms, greens } = useMemo(() => {
    const clusters: [number, number, number][] = [ // [t centre, spread, weight]
      [0.36, 0.17, 1], [0.5, 0.08, 0.55], [0.62, 0.06, 0.5], [0.9, 0.08, 0.7], [0.08, 0.06, 0.45],
    ];
    const per = dense ? 150 : 80;
    const blooms: { p: THREE.Vector3; s: number; c: THREE.Color }[] = [];
    const greens: { p: THREE.Vector3; s: number; r: THREE.Euler }[] = [];
    const palette = ['#ffffff', '#fffaf2', '#f8efe4', '#f4e3d3', '#fbf4ea', '#efe0c2'].map((c) => new THREE.Color(c));
    let i = 0;
    for (const [centre, spread, weight] of clusters) {
      const n = Math.round(per * weight);
      for (let k = 0; k < n; k++, i++) {
        const t = THREE.MathUtils.clamp(centre + (rand(i) - 0.5) * 2 * spread * (0.4 + rand(i + 9)), 0, 1);
        const base = archPoint(t);
        const out = new THREE.Vector3((rand(i + 3) - 0.5) * 0.5, (rand(i + 5) - 0.5) * 0.45, (rand(i + 7) - 0.35) * 0.5);
        blooms.push({ p: base.add(out), s: 0.07 + rand(i + 11) * 0.09, c: palette[Math.floor(rand(i + 13) * palette.length)] });
        if (k % 2 === 0) {
          const g = archPoint(t).add(new THREE.Vector3((rand(i + 17) - 0.5) * 0.8, (rand(i + 19) - 0.5) * 0.6, (rand(i + 21) - 0.5) * 0.55));
          greens.push({ p: g, s: 0.12 + rand(i + 23) * 0.12, r: new THREE.Euler(rand(i) * 3, rand(i + 1) * 3, rand(i + 2) * 3) });
        }
      }
    }
    return { blooms, greens };
  }, [dense]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    blooms.forEach((b, i) => {
      q.setFromEuler(new THREE.Euler(rand(i) * 2, rand(i + 4) * 2, 0));
      m.compose(b.p, q, new THREE.Vector3(b.s, b.s * 0.72, b.s));
      flowers.current?.setMatrixAt(i, m);
      flowers.current?.setColorAt(i, b.c);
    });
    greens.forEach((g, i) => {
      m.compose(g.p, q.setFromEuler(g.r), new THREE.Vector3(g.s * 0.45, g.s, g.s * 0.08));
      leaves.current?.setMatrixAt(i, m);
    });
    if (flowers.current) { flowers.current.instanceMatrix.needsUpdate = true; if (flowers.current.instanceColor) flowers.current.instanceColor.needsUpdate = true; }
    if (leaves.current) leaves.current.instanceMatrix.needsUpdate = true;
  }, [blooms, greens]);

  return (
    <>
      <instancedMesh ref={leaves} args={[undefined, undefined, greens.length]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#9bb5a3" roughness={0.9} emissive="#2f4a3a" emissiveIntensity={0.25} />
      </instancedMesh>
      <instancedMesh ref={flowers} args={[undefined, undefined, blooms.length]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.7} emissive="#fff4e6" emissiveIntensity={0.32} />
      </instancedMesh>
    </>
  );
}

/** Sheer ivory fabric hanging from the top corners, moving in the sea breeze. */
function Drape({ side }: { side: -1 | 1 }) {
  const mesh = useRef<THREE.Mesh>(null);
  const { geometry, rest } = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.62, POST + 0.75, 8, 26);
    g.translate(0, -(POST + 0.75) / 2, 0);
    return { geometry: g, rest: Float32Array.from(g.attributes.position.array) };
  }, []);
  useFrame(({ clock }) => {
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.getElapsedTime();
    for (let i = 0; i < pos.count; i++) {
      const x = rest[i * 3];
      const y = rest[i * 3 + 1];
      const hang = -y / (POST + 0.75); // 0 at the top, 1 at the bottom
      const gather = 1 - Math.sin(hang * Math.PI) * 0.45; // pulled in at the middle like a tie-back
      pos.setXYZ(i,
        x * gather + side * Math.sin(hang * 2.2 + t * 0.9) * 0.05 * hang,
        y,
        Math.sin(x * 6 + y * 1.4 + t * 1.3) * 0.06 * hang + Math.sin(t * 0.7 + side) * 0.12 * hang * hang);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  });
  return (
    <mesh ref={mesh} geometry={geometry} position={[side * (W - 0.05), GROUND + POST + W * 0.55, -0.12]} rotation-y={side * 0.25}>
      <meshStandardMaterial color="#ffffff" emissive="#fff1df" emissiveIntensity={0.55} transparent opacity={0.5} roughness={0.7} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

/** Gold lantern with a glowing glass body and candle. */
function Lantern({ position, gold, light = false, phase = 0 }: { position: [number, number, number]; gold: THREE.Color; light?: boolean; phase?: number }) {
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const lamp = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const f = 1 + Math.sin(t * 8 + phase) * 0.06 + Math.sin(t * 13.7 + phase * 2) * 0.04;
    if (glow.current) glow.current.emissiveIntensity = 2.2 * f;
    if (lamp.current) lamp.current.intensity = 2.4 * f;
  });
  const frame = <meshStandardMaterial color={gold} metalness={0.75} roughness={0.3} envMapIntensity={1.4} />;
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.34, 0.05, 0.34]} />{frame}</mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
        <mesh key={i} position={[x * 0.15, 0.27, z * 0.15]}><boxGeometry args={[0.025, 0.46, 0.025]} />{frame}</mesh>
      ))}
      <mesh position={[0, 0.27, 0]}>
        <boxGeometry args={[0.28, 0.42, 0.28]} />
        <meshStandardMaterial color="#fff1d0" transparent opacity={0.28} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.045, 0.045, 0.18, 12]} /><meshStandardMaterial color="#fbf3e2" roughness={0.6} /></mesh>
      <mesh position={[0, 0.28, 0]}><sphereGeometry args={[0.03, 10, 8]} /><meshStandardMaterial ref={glow} color="#ffcf7a" emissive="#ffb347" emissiveIntensity={2.2} /></mesh>
      <mesh position={[0, 0.53, 0]}><coneGeometry args={[0.2, 0.14, 4]} />{frame}</mesh>
      <mesh position={[0, 0.63, 0]}><torusGeometry args={[0.035, 0.01, 6, 14]} />{frame}</mesh>
      {light && <pointLight ref={lamp} position={[0, 0.3, 0]} color="#ffb867" intensity={2.4} distance={3.2} decay={2} />}
    </group>
  );
}

/** A cluster of pillar candles with flickering flames. */
function Candles({ position }: { position: [number, number, number] }) {
  const flames = useRef<THREE.Group>(null);
  const pillars: [number, number, number][] = [[0, 0, 0.36], [0.17, 0.08, 0.24], [-0.15, 0.1, 0.18], [0.05, -0.15, 0.14]];
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    flames.current?.children.forEach((c, i) => { c.scale.y = 1 + Math.sin(t * 11 + i * 2.3) * 0.18; });
  });
  return (
    <group position={position}>
      <group ref={flames}>
        {pillars.map(([x, z, h], i) => (
          <mesh key={i} position={[x, h + 0.04, z]}>
            <coneGeometry args={[0.018, 0.07, 8]} />
            <meshStandardMaterial color="#ffd27a" emissive="#ffae3d" emissiveIntensity={3} />
          </mesh>
        ))}
      </group>
      {pillars.map(([x, z, h], i) => (
        <mesh key={i} position={[x, h / 2, z]}>
          <cylinderGeometry args={[0.055, 0.06, h, 16]} />
          <meshStandardMaterial color="#fbf4e6" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

/** Petals scattered along the aisle. */
function AislePetals({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = [new THREE.Color('#ffffff'), new THREE.Color('#f7e7d8'), new THREE.Color('#f1d9c4')];
    for (let i = 0; i < count; i++) {
      const z = 1.2 + rand(i) * 7.5;
      const side = rand(i + 1) > 0.5 ? 1 : -1;
      const x = side * (0.55 + rand(i + 2) * 0.35) + (rand(i + 3) - 0.5) * 0.25;
      q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (rand(i + 4) - 0.5) * 0.4, 0, rand(i + 5) * 6));
      m.compose(new THREE.Vector3(x, sandHeight(x, z) + 0.012, z), q, new THREE.Vector3(0.05, 0.07, 1));
      ref.current?.setMatrixAt(i, m);
      ref.current?.setColorAt(i, c[i % 3]);
    }
    if (ref.current) { ref.current.instanceMatrix.needsUpdate = true; if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true; }
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <circleGeometry args={[1, 8]} />
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.8} emissive="#fff2e4" emissiveIntensity={0.3} />
    </instancedMesh>
  );
}

/** The ceremony set: arch, flowers, drapes, lanterns, candles and an aisle of petals. */
export function CeremonySet({ gold, dense }: { gold: THREE.Color; dense: boolean }) {
  const frame = useMemo(() => new THREE.TubeGeometry(new ArchCurve(), 120, 0.055, 10, false), []);
  return (
    <group>
      <mesh geometry={frame}>
        <meshStandardMaterial color="#fbf7ef" roughness={0.5} emissive="#fff6e8" emissiveIntensity={0.2} />
      </mesh>
      {[-W, W].map((x) => (
        <mesh key={x} position={[x, GROUND + 0.04, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 0.08, 20]} />
          <meshStandardMaterial color="#efe6d6" roughness={0.7} />
        </mesh>
      ))}
      <Blooms dense={dense} />
      <Drape side={-1} />
      <Drape side={1} />
      <Candles position={[-W - 0.45, sandHeight(-W - 0.45, 0.3), 0.3]} />
      <Candles position={[W + 0.42, sandHeight(W + 0.42, 0.35), 0.35]} />
      {[2.4, 4.6, 6.8].map((z, i) => (
        <group key={z}>
          <Lantern position={[-1.25, sandHeight(-1.25, z), z]} gold={gold} light={i === 0} phase={i} />
          <Lantern position={[1.25, sandHeight(1.25, z), z]} gold={gold} light={i === 0} phase={i + 3} />
        </group>
      ))}
      <AislePetals count={dense ? 140 : 70} />
    </group>
  );
}
