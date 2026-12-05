/**
 * The Seaside Promise hero: a 3D sunset beach (React Three Fiber + drei + GSAP).
 * Loaded lazily by the hero, so invitation text never waits for WebGL.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdaptiveDpr, Environment, Lightformer, PerformanceMonitor, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { Ocean, ShoreFoam } from './Ocean';
import { Clouds, Islands, Palm, Sand, sandHeight } from './Coast';
import { CeremonySet } from './FloralArch';
import { SkyDome } from './SkyDome';

export interface BeachSceneProps {
  colors: { teal: string; gold: string; pearl: string };
  /** True once the envelope has opened — starts the camera glide. */
  ready: boolean;
  /** Render continuously only while the hero is on screen. */
  active: boolean;
  /** 0 → hero at the top, 1 → hero scrolled away. Read every frame. */
  progress: RefObject<number>;
  /** Phone-sized layout: fewer particles, lighter geometry. */
  compact: boolean;
  calm: boolean;
}

const SUN = new THREE.Vector3(-0.18, 0.06, -1).normalize();
const HORIZON = new THREE.Color('#fbd3a2');
const SKY_REFLECT = new THREE.Color('#bfe0dc');

function FallingPetals({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: (Math.sin(i * 91.7) * 0.5) * 16, y: 1 + ((i * 37) % 60) / 10, z: -2 + ((i * 53) % 100) / 9,
    speed: 0.18 + ((i * 17) % 10) / 40, spin: 0.6 + ((i * 7) % 10) / 8, sway: (i % 5) * 1.3,
  })), [count]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(0.045, 0.065, 1), []);
  useLayoutEffect(() => {
    const colors = [new THREE.Color('#ffffff'), new THREE.Color('#f9ece0'), new THREE.Color('#f3dccb')];
    seeds.forEach((_, i) => ref.current?.setColorAt(i, colors[i % 3]));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [seeds]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    seeds.forEach((p, i) => {
      const y = 7 - ((p.y + t * p.speed) % 7);
      v.set(p.x + Math.sin(t * 0.6 + p.sway) * 0.6, y, p.z + Math.cos(t * 0.4 + p.sway) * 0.4);
      q.setFromEuler(e.set(t * p.spin + i, t * p.spin * 0.7, i));
      ref.current?.setMatrixAt(i, m.compose(v, q, s));
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <circleGeometry args={[1, 7]} />
      <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.9} />
    </instancedMesh>
  );
}

/** Camera: glides in after the envelope opens, drifts with the pointer, rises towards the sky on scroll. */
function CameraRig({ ready, progress, compact, calm }: Pick<BeachSceneProps, 'ready' | 'progress' | 'compact' | 'calm'>) {
  const { camera, size } = useThree();
  const home = useMemo(() => (compact ? { x: 0, y: 1.45, z: 11.8 } : { x: 0, y: 1.3, z: 8.6 }), [compact]);
  const base = useRef({ x: 0, y: 5.2, z: 24 });
  const pointer = useRef({ x: 0, y: 0 });
  const look = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (calm) { Object.assign(base.current, home); return; }
    if (!ready) return;
    const tween = gsap.to(base.current, { ...home, duration: 3.4, ease: 'power3.inOut' });
    return () => { tween.kill(); };
  }, [ready, home, calm]);

  useEffect(() => {
    if (calm) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [calm]);

  useEffect(() => {
    (camera as THREE.PerspectiveCamera).fov = size.width < size.height ? 62 : 45;
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useFrame(() => {
    const p = Math.min(1, Math.max(0, progress.current ?? 0));
    const ease = p * p * (3 - 2 * p);
    const tx = base.current.x + pointer.current.x * 0.55;
    const ty = base.current.y - pointer.current.y * 0.2 + ease * 1.4;
    const tz = base.current.z - ease * 2.2;
    camera.position.x += (tx - camera.position.x) * 0.06;
    camera.position.y += (ty - camera.position.y) * 0.06;
    camera.position.z += (tz - camera.position.z) * 0.06;
    look.set(pointer.current.x * 0.25, 2.75 + ease * 2.6, 0);
    camera.lookAt(look);
  });
  return null;
}

function Scene({ colors, ready, progress, compact, calm }: Omit<BeachSceneProps, 'active'>) {
  const palette = useMemo(() => {
    const teal = new THREE.Color(colors.teal);
    const deep = teal.clone().lerp(new THREE.Color('#0b6e78'), 0.35);
    const shallow = teal.clone().lerp(new THREE.Color('#34d0c6'), 0.72);
    const sand = new THREE.Color('#efcd98').lerp(new THREE.Color(colors.gold), 0.3).lerp(new THREE.Color(colors.pearl), 0.12);
    const island = teal.clone().lerp(new THREE.Color('#5f8a86'), 0.55).lerp(HORIZON, 0.2);
    return { deep, shallow, sand, island, gold: new THREE.Color(colors.gold) };
  }, [colors.teal, colors.gold, colors.pearl]);
  const sunPos = useMemo(() => SUN.clone().multiplyScalar(400), []);

  return (
    <>
      <fog attach="fog" args={[HORIZON, 70, 330]} />
      <SkyDome sunDir={SUN} />
      {/* Built-in sunset light for reflections (no HDR download) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={3} color="#ffc98f" position={[0, 2, -12]} scale={[30, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#bfe6e3" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#f0d4a8" position={[0, -4, 6]} rotation-x={-Math.PI / 2} scale={[30, 30, 1]} />
      </Environment>
      <hemisphereLight args={['#fff0dc', '#d8b88e', 1.25]} />
      <directionalLight position={sunPos} color="#ffcf98" intensity={2.2} />
      {/* soft front fill so faces turned to the guest are not in silhouette */}
      <directionalLight position={[2, 6, 14]} color="#ffe8cc" intensity={1.3} />
      <ambientLight intensity={0.25} color="#fff1dd" />
      <pointLight position={[0, 3.2, 1.6]} color="#ffc98a" intensity={3} distance={8} decay={2} />

      <Clouds count={compact ? 4 : 8} />
      <Islands color={palette.island} />
      <Ocean deep={palette.deep} shallow={palette.shallow} sky={SKY_REFLECT} horizon={HORIZON} sunDir={SUN} segments={compact ? 110 : 220} />
      <ShoreFoam />
      <Sand color={palette.sand} />

      <Palm position={[-7.4, sandHeight(-7.4, 3.5), 3.5]} height={6.4} lean={0.28} turn={0.4} />
      <Palm position={[-9.6, sandHeight(-9.6, 7.5), 7.5]} height={5.2} lean={0.2} turn={-0.6} phase={1.2} />
      <Palm position={[7.8, sandHeight(7.8, 2.6), 2.6]} height={6.8} lean={0.3} turn={Math.PI - 0.3} phase={2.1} />
      {!compact && <Palm position={[12.5, sandHeight(12.5, 9), 9]} height={5.6} lean={0.22} turn={Math.PI + 0.5} phase={0.6} />}

      <CeremonySet gold={palette.gold} dense={!compact} />

      {!calm && <FallingPetals count={compact ? 14 : 36} />}
      {!calm && <Sparkles count={compact ? 35 : 80} scale={[16, 6, 12]} position={[0, 2.6, 2]} size={2.2} speed={0.25} opacity={0.75} color="#ffdca6" />}

      <CameraRig ready={ready} progress={progress} compact={compact} calm={calm} />
    </>
  );
}

export default function BeachScene({ active, calm, ...props }: BeachSceneProps) {
  const [dpr, setDpr] = useState<number>(props.compact ? 1.25 : 1.6);
  return (
    <Canvas
      className="absolute! inset-0"
      dpr={[1, dpr]}
      frameloop={active && !calm ? 'always' : 'demand'}
      camera={{ position: [0, 5.2, 24], fov: 45, near: 0.1, far: 5000 }}
      gl={{ antialias: !props.compact, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1; }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(props.compact ? 1.25 : 1.6)} />
      <AdaptiveDpr pixelated={false} />
      <Scene {...props} calm={calm} />
    </Canvas>
  );
}
