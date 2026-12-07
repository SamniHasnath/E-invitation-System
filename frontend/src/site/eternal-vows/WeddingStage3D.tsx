import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, Lightformer, MeshTransmissionMaterial, Sparkles, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function CustomBlenderModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  return (
    <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.35}>
      <primitive object={gltf.scene} scale={1.1} position={[0, -0.35, 0]} />
    </Float>
  );
}

/** Realistic PBR interlocking wedding rings with a faceted diamond solitaire. */
function InterlockingRings({ calm }: { calm: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (calm) return;
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.35) * 0.28;
      groupRef.current.position.y = Math.sin(t * 0.7) * 0.08;
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 0.08;
    if (ring2Ref.current) ring2Ref.current.rotation.z = -t * 0.08;
  });

  return (
    <group ref={groupRef} position={[0, 0.1, 0]}>
      {/* Groom's champagne-gold band */}
      <mesh ref={ring1Ref} position={[-0.42, 0, 0]} rotation={[0.45, 0.25, 0.2]} castShadow receiveShadow>
        <torusGeometry args={[0.88, 0.11, 40, 120]} />
        <meshPhysicalMaterial
          color="#e8c88d"
          metalness={0.96}
          roughness={0.14}
          clearcoat={0.7}
          clearcoatRoughness={0.1}
          envMapIntensity={1.6}
        />
      </mesh>

      {/* Bride's rose-gold band with faceted solitaire diamond */}
      <group position={[0.42, -0.05, 0.15]} rotation={[-0.35, -0.3, -0.18]}>
        <mesh ref={ring2Ref} castShadow receiveShadow>
          <torusGeometry args={[0.82, 0.095, 40, 120]} />
          <meshPhysicalMaterial
            color="#f0b6be"
            metalness={0.94}
            roughness={0.12}
            clearcoat={0.85}
            clearcoatRoughness={0.08}
            envMapIntensity={1.7}
          />
        </mesh>

        {/* Prong setting */}
        <mesh position={[0, 0.88, 0]}>
          <cylinderGeometry args={[0.09, 0.06, 0.14, 16]} />
          <meshPhysicalMaterial color="#fff3dc" metalness={0.98} roughness={0.08} />
        </mesh>

        {/* Faceted crystal diamond */}
        <mesh position={[0, 1.02, 0]} rotation={[0.2, 0.4, 0]}>
          <octahedronGeometry args={[0.22, 0]} />
          <MeshTransmissionMaterial
            backside
            samples={4}
            thickness={0.5}
            chromaticAberration={0.08}
            anisotropy={0.3}
            ior={2.417}
            transmission={0.96}
            roughness={0.02}
            color="#ffffff"
          />
        </mesh>
      </group>
    </group>
  );
}

/** Crystalline architectural arch + orbiting sakura pearls. */
function CrystalPavilion({ calm }: { calm: boolean }) {
  const petals = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const radius = 2.1 + (i % 3) * 0.45;
        return {
          pos: [Math.cos(angle) * radius, ((i % 5) - 2) * 0.55, Math.sin(angle) * radius - 0.6] as [number, number, number],
          scale: 0.05 + (i % 4) * 0.022,
          color: i % 2 === 0 ? '#f4b8c4' : '#f5e2bd',
        };
      }),
    [],
  );

  const archRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (calm || !archRef.current) return;
    archRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.18) * 0.08;
  });

  return (
    <group>
      {/* Translucent glassmorphic halo arch */}
      <mesh ref={archRef} position={[0, 0.15, -0.7]}>
        <torusGeometry args={[2.15, 0.045, 24, 128]} />
        <meshPhysicalMaterial
          color="#f7dfc2"
          metalness={0.85}
          roughness={0.18}
          transmission={0.35}
          thickness={0.4}
          envMapIntensity={1.5}
        />
      </mesh>

      {/* Secondary delicate rose-gold ring */}
      <mesh position={[0, 0.15, -0.82]} rotation={[0.08, 0.1, 0]}>
        <torusGeometry args={[2.45, 0.02, 16, 128]} />
        <meshPhysicalMaterial color="#e5a9b4" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Floating luminous sakura pearls */}
      {petals.map((p, idx) => (
        <Float key={idx} speed={calm ? 0 : 1.1 + (idx % 3) * 0.3} floatIntensity={calm ? 0 : 0.45} rotationIntensity={0.2}>
          <mesh position={p.pos}>
            <icosahedronGeometry args={[p.scale, 1]} />
            <meshPhysicalMaterial
              color={p.color}
              roughness={0.22}
              metalness={0.35}
              clearcoat={0.9}
              emissive={p.color}
              emissiveIntensity={0.22}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

/** Mouse + scroll-linked camera rig driven by GSAP ScrollTrigger progress. */
function CameraRig({ scrollProgressRef, calm }: { scrollProgressRef: React.MutableRefObject<number>; calm: boolean }) {
  const { camera, pointer } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const p = scrollProgressRef.current;
    const mx = calm ? 0 : pointer.x * 0.42;
    const my = calm ? 0 : pointer.y * 0.25;
    target.set(mx, my + 0.15 - p * 0.6, 5.2 - Math.min(p, 1) * 1.1);
    camera.position.lerp(target, Math.min(1, delta * 3.2));
    camera.lookAt(0, 0.05 - p * 0.25, 0);
  });

  return null;
}

export function WeddingStage3D({
  scrollProgressRef,
  glbModelUrl,
  splineSceneUrl,
  calm = false,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
  glbModelUrl?: string;
  splineSceneUrl?: string;
  calm?: boolean;
}) {
  if (splineSceneUrl && /^https:\/\/(my\.spline\.design|prod\.spline\.design)\//.test(splineSceneUrl)) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-85">
        <iframe
          src={splineSceneUrl}
          title="3D Wedding Scene"
          className="h-full w-full border-0"
          allow="autoplay; fullscreen"
        />
      </div>
    );
  }

  const fallback = (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'radial-gradient(65% 55% at 50% 40%, rgba(229,169,180,0.22), transparent 70%), radial-gradient(50% 45% at 75% 25%, rgba(245,230,204,0.16), transparent 65%)',
      }}
    />
  );

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className="pointer-events-none absolute inset-0">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.15, 5.2], fov: 40 }}
          gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
        >
          <ambientLight intensity={0.45} color="#fff0e6" />
          <spotLight position={[4, 6, 5]} angle={0.45} penumbra={0.8} intensity={3.2} color="#ffe9cc" />
          <pointLight position={[-4, -2, 3]} intensity={1.8} color="#e5a9b4" />

          <Environment resolution={256}>
            <Lightformer form="ring" intensity={2.4} color="#fff4dc" position={[0, 4, 3]} scale={[6, 6, 1]} />
            <Lightformer form="rect" intensity={1.8} color="#f5b9c5" position={[-5, 1, 2]} scale={[4, 6, 1]} />
            <Lightformer form="rect" intensity={1.6} color="#cde0ff" position={[5, -1, 2]} scale={[4, 6, 1]} />
          </Environment>

          <CameraRig scrollProgressRef={scrollProgressRef} calm={calm} />

          <Suspense fallback={null}>
            {glbModelUrl && /^https:\/\//.test(glbModelUrl) ? (
              <CustomBlenderModel url={glbModelUrl} />
            ) : (
              <>
                <InterlockingRings calm={calm} />
                <CrystalPavilion calm={calm} />
              </>
            )}
          </Suspense>

          {!calm && (
            <Sparkles count={48} scale={[6, 4, 3]} size={2.2} speed={0.35} opacity={0.65} color="#f8e5c4" />
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
