/**
 * Three.js backdrop of the closing section: golden fanous lanterns rising, jasmine
 * buds drifting down, a gold crescent and dust motes, with pointer / gyro parallax.
 * Ported from the original preview. Fails silently where WebGL is unavailable.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Floater { obj: THREE.Object3D; speed: number; sway: number; phase: number; spin: number; flame?: THREE.Sprite }

export function LanternScene({ className = '', count = 10 }: { className?: string; count?: number }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      return;
    }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xefe4d0, 12, 28);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
    camera.position.set(0, 0, 10);
    scene.add(new THREE.AmbientLight(0xfff0d0, 1.3));
    scene.add(new THREE.HemisphereLight(0xfff4dc, 9083504, 1.1));
    const point = new THREE.PointLight(0xffc56a, 80, 40);
    point.position.set(0, 2, 6);
    scene.add(point);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b25a, roughness: 0.28, metalness: 0.9, emissive: 3811334 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa53a, emissiveIntensity: 1.1, roughness: 0.3, transparent: true, opacity: 0.85 });
    const glassGeo = new THREE.CylinderGeometry(0.34, 0.26, 0.8, 6, 1, true);
    const capGeo = new THREE.ConeGeometry(0.4, 0.42, 6);
    const baseGeo = new THREE.CylinderGeometry(0.28, 0.16, 0.16, 6);
    const ringGeo = new THREE.TorusGeometry(0.08, 0.02, 6, 16);
    const cageGeo = new THREE.CylinderGeometry(0.36, 0.28, 0.82, 6, 1, true);
    const cageMat = new THREE.MeshStandardMaterial({ color: 0xd9b25a, metalness: 0.9, roughness: 0.3, wireframe: true });
    const glowTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,250,220,1)');
      g.addColorStop(0.2, 'rgba(255,200,90,.9)');
      g.addColorStop(0.5, 'rgba(255,140,40,.25)');
      g.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.NormalBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.75 });
    const petalGeo = new THREE.SphereGeometry(0.11, 10, 8);
    petalGeo.scale(1, 0.45, 1.6);
    const leafMat = new THREE.MeshStandardMaterial({ color: 8231522, roughness: 0.55, emissive: 1976852 });
    const budMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.5, emissive: 6973016 });

    const items: Floater[] = [];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    for (let i = 0; i < count; i++) {
      const lantern = new THREE.Group();
      lantern.add(new THREE.Mesh(glassGeo, glassMat));
      lantern.add(new THREE.Mesh(cageGeo, cageMat));
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.y = 0.61;
      lantern.add(cap);
      const base = new THREE.Mesh(baseGeo, goldMat);
      base.position.y = -0.48;
      lantern.add(base);
      const ring = new THREE.Mesh(ringGeo, goldMat);
      ring.position.y = 0.88;
      lantern.add(ring);
      const flame = new THREE.Sprite(glowMat);
      flame.scale.set(0.9, 1.2, 1);
      lantern.add(flame);
      lantern.scale.setScalar(rand(0.45, 0.85));
      lantern.position.set(rand(-5, 5), rand(-9, 9), rand(-7, 1.5));
      lantern.rotation.z = rand(-0.12, 0.12);
      scene.add(lantern);
      items.push({ obj: lantern, speed: rand(0.25, 0.55), sway: rand(0.2, 0.6), phase: rand(0, 6.28), spin: rand(-0.4, 0.4), flame });
    }

    const moonShape = new THREE.Shape();
    moonShape.absarc(0, 0, 1.6, Math.PI * 0.35, Math.PI * 1.65, false);
    moonShape.absarc(0.7, 0, 1.3, Math.PI * 1.55, Math.PI * 0.45, true);
    const moon = new THREE.Mesh(
      new THREE.ExtrudeGeometry(moonShape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 32 }),
      new THREE.MeshStandardMaterial({ color: 0xf3d98a, emissive: 0xb08a3a, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.35 }),
    );
    moon.position.set(2.6, 3.2, -10);
    moon.rotation.z = -0.4;
    scene.add(moon);

    for (let i = 0; i < Math.round(count * 1.3); i++) {
      const flower = new THREE.Group();
      const mat = i % 3 === 0 ? budMat : leafMat;
      const petals = i % 3 === 0 ? 5 : 6;
      for (let k = 0; k < petals; k++) {
        const p = new THREE.Mesh(petalGeo, mat);
        p.rotation.y = (k / petals) * Math.PI * 2;
        p.position.set(Math.sin(p.rotation.y) * 0.12, 0, Math.cos(p.rotation.y) * 0.12);
        flower.add(p);
      }
      flower.scale.setScalar(rand(0.5, 0.9));
      flower.position.set(rand(-6, 6), rand(-9, 9), rand(-7, 2));
      flower.rotation.set(rand(0, 3), rand(0, 3), 0);
      scene.add(flower);
      items.push({ obj: flower, speed: rand(-0.45, -0.2), sway: rand(0.3, 0.8), phase: rand(0, 6.28), spin: rand(-1, 1) });
    }

    const dustGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(1200);
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = rand(-9, 9);
      pos[i + 1] = rand(-9, 9);
      pos[i + 2] = rand(-10, 4);
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xb8913f, size: 0.06, transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
    scene.add(dust);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);

    const look = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      look.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      look.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      look.x = Math.max(-1, Math.min(1, e.gamma / 30));
      look.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    };
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('deviceorientation', onTilt);

    let visible = false;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    if (io) io.observe(el);
    else visible = true;

    const clock = new THREE.Clock();
    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05) * (calm ? 0.15 : 1);
      const t = clock.elapsedTime;
      for (const it of items) {
        it.obj.position.y += it.speed * dt;
        it.obj.position.x += Math.sin(t * it.sway + it.phase) * 0.004;
        it.obj.rotation.y += it.spin * dt;
        if (it.obj.position.y > 10) it.obj.position.y = -10;
        if (it.obj.position.y < -10) it.obj.position.y = 10;
        if (it.flame) {
          const f = 1 + Math.sin(t * 12 + it.phase) * 0.08;
          it.flame.scale.set(0.9 * f, 1.2 / f, 1);
        }
      }
      dust.rotation.y += dt * 0.03;
      moon.rotation.y = Math.sin(t * 0.3) * 0.25;
      camera.position.x += (look.x * 2.2 - camera.position.x) * 0.04;
      camera.position.y += (-look.y * 1.6 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      point.intensity = 78 + Math.sin(t * 7) * 6;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(frame);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onTilt);
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
      [goldMat, glassMat, cageMat, leafMat, budMat, glowMat].forEach((m) => m.dispose());
      glowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [count]);

  return <div ref={host} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
