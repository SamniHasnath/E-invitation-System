import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function StageModel({ calm, compact }: { calm: boolean; compact: boolean }) {
  const rig = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const tick = useRef(0);
  const rings = useMemo(() => [0.94, 1.24, 1.54], []);
  useFrame((_, delta) => {
    if (calm) return;
    tick.current += delta;
    if (rig.current) rig.current.rotation.y += delta * 0.055;
    if (ring.current) ring.current.rotation.z = Math.sin(tick.current * 0.22) * 0.1;
  });

  return (
    <group ref={rig} position={[1.2, 0, 0]} rotation={[0.16, -0.25, -0.08]}>
      <ambientLight intensity={1.1} />
      <pointLight position={[2, 3, 4]} color="#ffe0a0" intensity={24} distance={11} />
      <pointLight position={[-3, -1, 2]} color="#4376c6" intensity={15} distance={10} />
      {rings.map((radius, index) => (
        <mesh key={radius} ref={index === 1 ? ring : undefined} rotation={[0.7 + index * 0.22, 0.25, index * 0.45]}>
          <torusGeometry args={[radius, compact ? 0.012 : 0.018, 12, 112]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.94} roughness={0.22} emissive="#6d542c" emissiveIntensity={0.24} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0]} rotation={[0.18, 0.35, 0.18]}>
        <octahedronGeometry args={[0.57, 0]} />
        <meshPhysicalMaterial color="#263B61" metalness={0.84} roughness={0.2} transmission={0.14} thickness={0.8} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      <mesh position={[0, 0, -0.16]} rotation={[0.18, 0.35, 0.18]}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#C8A96B" metalness={0.96} roughness={0.24} wireframe />
      </mesh>
      <mesh position={[-1.08, -0.72, -0.25]} rotation={[0.4, 0.2, 0.7]}>
        <icosahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#d9bc82" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[1.18, 0.75, -0.45]} rotation={[0.2, 0.8, 0.4]}>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#8aa9dd" metalness={0.8} roughness={0.24} />
      </mesh>
      <Sparkles count={compact ? 18 : 42} scale={[5.4, 4.2, 2.7]} size={compact ? 1.8 : 2.4} speed={calm ? 0 : 0.22} color="#E4C785" opacity={0.72} />
    </group>
  );
}

export function CorporateStageCanvas({ calm, compact, active }: { calm: boolean; compact: boolean; active: boolean }) {
  return <Canvas className="!absolute inset-0" camera={{ position: [0, 0, 5.5], fov: 38 }} dpr={compact ? [1, 1.15] : [1, 1.4]} frameloop={calm || !active ? 'demand' : 'always'} gl={{ alpha: true, antialias: !compact, powerPreference: 'low-power' }}>
    <StageModel calm={calm} compact={compact} />
  </Canvas>;
}
