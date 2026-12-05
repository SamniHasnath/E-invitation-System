import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Art-directed golden-hour sky: gold at the horizon, apricot glow, soft aqua overhead,
 * with a glowing sun. Hand-tuned instead of a physical sky so the palette stays on brief
 * (no pink or purple) at any exposure.
 */
export function SkyDome({ sunDir }: { sunDir: THREE.Vector3 }) {
  const uniforms = useMemo(() => ({
    uSun: { value: sunDir.clone().normalize() },
    uHorizon: { value: new THREE.Color('#ffd49c') },
    uGlow: { value: new THREE.Color('#f7b887') },
    uHigh: { value: new THREE.Color('#a9d6d4') },
    uZenith: { value: new THREE.Color('#6fb0bb') },
    uSunColor: { value: new THREE.Color('#fff2cf') },
  }), [sunDir]);
  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1800, 48, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        toneMapped={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={/* glsl */ `
          uniform vec3 uSun, uHorizon, uGlow, uHigh, uZenith, uSunColor;
          varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float h = max(d.y, 0.0);
            vec3 col = mix(uHorizon, uGlow, smoothstep(0.0, 0.07, h));
            col = mix(col, uHigh, smoothstep(0.05, 0.32, h));
            col = mix(col, uZenith, smoothstep(0.3, 0.9, h));
            float s = max(dot(d, normalize(uSun)), 0.0);
            // warm haze around the sun, wider along the horizon
            col = mix(col, uSunColor, pow(s, 6.0) * 0.55 * (1.0 - smoothstep(0.0, 0.4, h)));
            col += uSunColor * pow(s, 60.0) * 0.6;
            col = mix(col, vec3(1.0, 0.98, 0.9), smoothstep(0.9993, 0.9997, s));
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}
