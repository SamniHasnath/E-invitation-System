import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Height of the beach at (x, z): crosses the waterline at z ≈ -1, the arch stands near z = 0. */
export function sandHeight(x: number, z: number) {
  const ripple = Math.sin(x * 1.7 + z * 0.6) * 0.012 + Math.sin(x * 0.31 - z * 0.9) * 0.03;
  const dune = Math.max(0, z - 12) * 0.02 + Math.sin(x * 0.12) * 0.08 * smooth(10, 26, z);
  return -0.35 + 0.6 * smooth(-5, 2, z) + ripple + dune;
}

/** Golden sand that slopes gently into the water, darker where it is wet. */
export function Sand({ color }: { color: THREE.Color }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(140, 34, 140, 48);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 15);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const dry = color.clone();
    const wet = color.clone().multiplyScalar(0.62).lerp(new THREE.Color('#6f7f70'), 0.15);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, sandHeight(x, z));
      tmp.copy(wet).lerp(dry, smooth(-1.2, 1.8, z));
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [color]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  );
}

/** Distant tropical islands, softened by the scene fog. */
export function Islands({ color }: { color: THREE.Color }) {
  const islands: [number, number, number, number, number][] = [
    [-110, -210, 44, 6.5, 16], [-62, -240, 26, 4, 10], [92, -225, 50, 8, 18], [150, -260, 30, 5, 12],
  ];
  return (
    <group>
      {islands.map(([x, z, sx, sy, sz], i) => (
        <mesh key={i} position={[x, -0.5, z]} scale={[sx, sy, sz]}>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function frondGeometry(length: number) {
  const g = new THREE.PlaneGeometry(length, 0.55, 14, 2);
  g.translate(length / 2, 0, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const t = Math.min(1, Math.max(0, x / length)); // rounding can put x a hair below 0 → pow() would be NaN
    const y = pos.getY(i);
    const width = Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * 0.35);
    // leaflets: a sawtooth edge so the frond reads as a palm leaf, not a ribbon
    const saw = 0.75 + 0.25 * Math.abs(Math.sin(t * 42));
    pos.setXYZ(i, x, -Math.pow(t, 1.7) * length * 0.55, y * width * saw);
    pos.setY(i, pos.getY(i) + Math.abs(y) * 0.35 * width);
  }
  g.computeVertexNormals();
  return g;
}

/** A procedural coconut palm: ringed trunk along a curve, drooping fronds that sway. */
export function Palm({ position, height = 6, lean = 0.25, turn = 0, phase = 0 }: { position: [number, number, number]; height?: number; lean?: number; turn?: number; phase?: number }) {
  const crown = useRef<THREE.Group>(null);
  const { segments, top } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * height * 0.25, height * 0.35, 0),
      new THREE.Vector3(lean * height * 0.7, height * 0.72, 0),
      new THREE.Vector3(lean * height, height, 0),
    ]);
    const parts = 14;
    const segs = Array.from({ length: parts }, (_, i) => {
      const a = curve.getPoint(i / parts);
      const b = curve.getPoint((i + 1) / parts);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      return { mid, q, len: dir.length(), r: 0.2 - (i / parts) * 0.09 };
    });
    return { segments: segs, top: curve.getPoint(1) };
  }, [height, lean]);
  const frond = useMemo(() => frondGeometry(height * 0.42), [height]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (crown.current) {
      crown.current.rotation.z = Math.sin(t * 0.6 + phase) * 0.05;
      crown.current.rotation.x = Math.cos(t * 0.45 + phase) * 0.04;
    }
  });

  return (
    <group position={position} rotation-y={turn}>
      {segments.map((s, i) => (
        <mesh key={i} position={s.mid} quaternion={s.q}>
          <cylinderGeometry args={[s.r * 0.92, s.r, s.len * 1.02, 8]} />
          <meshStandardMaterial color={i % 2 ? '#6e5640' : '#7d6449'} roughness={1} />
        </mesh>
      ))}
      <group ref={crown} position={top}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} geometry={frond} rotation={[0.1 * (i % 3), (i / 9) * Math.PI * 2, 0.25 + (i % 2) * 0.18]}>
            <meshStandardMaterial color={i % 2 ? '#3f6b47' : '#4f7d52'} roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {[0, 1, 2].map((i) => (
          <mesh key={`c${i}`} position={[Math.cos(i * 2.1) * 0.18, -0.25, Math.sin(i * 2.1) * 0.18]}>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial color="#5a4a2e" roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function cloudTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 14; i++) {
    const x = 24 + Math.random() * 80;
    const y = 50 + Math.random() * 30;
    const r = 18 + Math.random() * 26;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A few soft sunset clouds drifting slowly across the sky. */
export function Clouds({ count = 7 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const texture = useMemo(cloudTexture, []);
  const clouds = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: -160 + (i / count) * 320 + Math.sin(i * 7.3) * 20,
    y: 22 + ((i * 13) % 5) * 7,
    z: -240 - ((i * 37) % 60),
    s: 50 + ((i * 29) % 40),
    tint: i % 2 ? '#ffd7c2' : '#ffe9cf',
  })), [count]);
  useFrame((_, dt) => {
    if (group.current) group.current.position.x = (group.current.position.x + dt * 0.6) % 60;
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.42, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={texture} color={c.tint} transparent opacity={0.55} depthWrite={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
}
