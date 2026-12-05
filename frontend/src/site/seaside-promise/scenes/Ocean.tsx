import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertex = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;

  // Sum of directional swells plus a shore-bound roll; calmer close to the beach.
  float waveH(vec2 p) {
    float calm = mix(0.35, 1.0, smoothstep(2.0, -18.0, p.y));
    float h = 0.0;
    h += sin(dot(p, vec2(0.95, 0.30)) * 0.32 + uTime * 0.85) * 0.16;
    h += sin(dot(p, vec2(-0.40, 0.92)) * 0.58 + uTime * 1.25) * 0.09;
    h += sin(dot(p, vec2(0.70, -0.71)) * 1.05 + uTime * 1.70) * 0.05;
    h += sin(dot(p, vec2(0.15, 0.99)) * 2.10 + uTime * 2.40) * 0.025;
    h *= calm;
    // rolling waves heading for the shore
    h += sin(p.y * 0.85 - uTime * 1.35 + sin(p.x * 0.12) * 1.5) * 0.07 * smoothstep(-30.0, -2.0, p.y);
    return h;
  }

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec2 p = world.xz;
    float e = 0.15;
    float h = waveH(p);
    float hx = waveH(p + vec2(e, 0.0));
    float hz = waveH(p + vec2(0.0, e));
    world.y += h;
    vHeight = h;
    vNormal = normalize(vec3(-(hx - h) / e, 1.0, -(hz - h) / e));
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uSky;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - max(dot(n, view), 0.0), 3.0);

    float shore = smoothstep(-26.0, 0.5, vWorld.z);
    vec3 base = mix(uDeep, uShallow, clamp(shore * 0.85 + vHeight * 1.4, 0.0, 1.0));
    vec3 col = mix(base, uSky, fresnel * 0.32);

    vec3 r = reflect(-uSunDir, n);
    float glitter = pow(max(dot(r, view), 0.0), 220.0) * 4.0 + pow(max(dot(r, view), 0.0), 18.0) * 0.16;
    col += uSunColor * glitter;

    // foam on crests and at the waterline
    col = mix(col, vec3(1.0, 0.98, 0.93), smoothstep(0.17, 0.26, vHeight) * 0.35);
    col = mix(col, vec3(1.0, 0.98, 0.94), smoothstep(-2.6, -1.0, vWorld.z) * 0.45);

    float d = length(vWorld.xz - cameraPosition.xz);
    col = mix(col, uHorizon, smoothstep(90.0, 290.0, d) * 0.85);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Ocean({ deep, shallow, sky, horizon, sunDir, segments }: { deep: THREE.Color; shallow: THREE.Color; sky: THREE.Color; horizon: THREE.Color; sunDir: THREE.Vector3; segments: number }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uDeep: { value: deep },
    uShallow: { value: shallow },
    uSky: { value: sky },
    uHorizon: { value: horizon },
    uSunDir: { value: sunDir.clone().normalize() },
    uSunColor: { value: new THREE.Color('#ffd9a3') },
  }), [deep, shallow, sky, horizon, sunDir]);

  useFrame((_, dt) => {
    if (material.current) material.current.uniforms.uTime.value += Math.min(dt, 0.05);
  });

  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -148]}>
      <planeGeometry args={[620, 300, segments, segments]} />
      <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  );
}

/** Thin band of foam that washes up and back along the shoreline. */
export function ShoreFoam() {
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame((_, dt) => {
    if (material.current) material.current.uniforms.uTime.value += Math.min(dt, 0.05);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, -1.3]}>
      <planeGeometry args={[120, 3.2, 1, 1]} />
      <shaderMaterial
        ref={material}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.); }`}
        fragmentShader={/* glsl */ `
          uniform float uTime; varying vec2 vUv; varying vec3 vW;
          void main(){
            float edge = 0.45 + 0.18 * sin(uTime * 0.7) + 0.04 * sin(vW.x * 0.9 + uTime * 1.3) + 0.03 * sin(vW.x * 2.3 - uTime);
            float band = smoothstep(edge - 0.06, edge, vUv.y) * (1.0 - smoothstep(edge, edge + 0.025, vUv.y));
            float lace = 0.6 + 0.4 * sin(vW.x * 7.0 + vUv.y * 30.0 + uTime * 2.0);
            float a = band * lace * 0.85 * smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
            float d = abs(vW.x) / 60.0;
            gl_FragColor = vec4(vec3(1.0, 0.985, 0.95), a * (1.0 - d));
          }`}
      />
    </mesh>
  );
}
