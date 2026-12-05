/**
 * Three.js layer of the Nikkah Bloom hero: twinkling stars, glowing paper sky-lanterns
 * drifting upwards, 3D rose petals tumbling down and warm bokeh lights, with pointer /
 * device-tilt parallax. Transparent, so the painted dusk sky shows through.
 * Pauses off-screen, slows for reduced motion and fails silently without WebGL.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Mover { obj: THREE.Object3D; vy: number; sway: number; phase: number; spin: THREE.Vector3; glow?: THREE.Sprite }

function glowTexture(inner: string, mid: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function NikkahSky({ className = '', rose = '#c46f7f', calm = false }: { className?: string; rose?: string; calm?: boolean }) {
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
    const reduced = calm || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
    camera.position.set(0, 0, 12);
    scene.add(new THREE.AmbientLight(0xffe9dc, 1.6));
    const key = new THREE.DirectionalLight(0xffd6b0, 1.4);
    key.position.set(3, 4, 6);
    scene.add(key);

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const movers: Mover[] = [];
    const disposables: { dispose: () => void }[] = [];

    // ---- stars (upper sky only)
    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    const starPhase = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = rand(-16, 16);
      starPos[i * 3 + 1] = rand(1.5, 10);
      starPos[i * 3 + 2] = rand(-20, -8);
      starPhase[i] = rand(0, 6.28);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starTex = glowTexture('rgba(255,255,245,1)', 'rgba(255,240,210,.5)');
    const starMat = new THREE.PointsMaterial({ size: 0.32, map: starTex, transparent: true, depthWrite: false, opacity: 0.9, blending: THREE.AdditiveBlending });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposables.push(starGeo, starMat, starTex);

    // ---- sky lanterns: warm paper boxes with an inner glow, rising slowly
    const paperGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.42, 4, 1, true);
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff9a40, emissiveIntensity: 1.4, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
    const lanternGlowTex = glowTexture('rgba(255,236,190,1)', 'rgba(255,170,80,.55)');
    const lanternGlow = new THREE.SpriteMaterial({ map: lanternGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
    disposables.push(paperGeo, paperMat, lanternGlowTex, lanternGlow);
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(paperGeo, paperMat));
      const glow = new THREE.Sprite(lanternGlow);
      glow.scale.setScalar(1.6);
      g.add(glow);
      g.position.set(rand(-9, 9), rand(-6, 9), rand(-14, -3));
      g.scale.setScalar(rand(0.6, 1.2));
      scene.add(g);
      movers.push({ obj: g, vy: rand(0.18, 0.4), sway: rand(0.3, 0.7), phase: rand(0, 6.28), spin: new THREE.Vector3(0, rand(-0.3, 0.3), 0), glow });
    }

    // ---- rose petals: curved shells tumbling downwards
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, -0.18);
    petalShape.bezierCurveTo(0.2, -0.1, 0.2, 0.18, 0, 0.22);
    petalShape.bezierCurveTo(-0.2, 0.18, -0.2, -0.1, 0, -0.18);
    const petalGeo = new THREE.ShapeGeometry(petalShape, 10);
    const pos = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, (pos.getX(i) ** 2) * 1.6); // cup the petal
    petalGeo.computeVertexNormals();
    const base = new THREE.Color(rose);
    const petalMats = [0.25, 0.5, 0.75].map((t) =>
      new THREE.MeshStandardMaterial({ color: base.clone().lerp(new THREE.Color('#fff3f1'), t), roughness: 0.55, side: THREE.DoubleSide, emissive: base.clone().multiplyScalar(0.12) }),
    );
    disposables.push(petalGeo, ...petalMats);
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(petalGeo, petalMats[i % 3]);
      m.position.set(rand(-9, 9), rand(-8, 9), rand(-6, 5));
      m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
      m.scale.setScalar(rand(0.7, 1.4));
      scene.add(m);
      movers.push({ obj: m, vy: -rand(0.35, 0.8), sway: rand(0.5, 1.2), phase: rand(0, 6.28), spin: new THREE.Vector3(rand(-1.5, 1.5), rand(-1.5, 1.5), rand(-1, 1)) });
    }

    // ---- bokeh
    const bokehTex = glowTexture('rgba(255,225,200,.9)', 'rgba(255,190,160,.25)');
    const bokehMat = new THREE.SpriteMaterial({ map: bokehTex, transparent: true, depthWrite: false, opacity: 0.45, blending: THREE.AdditiveBlending });
    disposables.push(bokehTex, bokehMat);
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Sprite(bokehMat);
      s.position.set(rand(-10, 10), rand(-8, 2), rand(-4, 4));
      s.scale.setScalar(rand(0.4, 1.4));
      scene.add(s);
      movers.push({ obj: s, vy: rand(0.03, 0.1), sway: rand(0.2, 0.4), phase: rand(0, 6.28), spin: new THREE.Vector3() });
    }

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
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
      look.x = (e.clientX / innerWidth - 0.5) * 2;
      look.y = (e.clientY / innerHeight - 0.5) * 2;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      look.x = Math.max(-1, Math.min(1, e.gamma / 30));
      look.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    };
    addEventListener('pointermove', onPointer);
    addEventListener('deviceorientation', onTilt);

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    io?.observe(el);

    const clock = new THREE.Clock();
    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05) * (reduced ? 0.12 : 1);
      const t = clock.elapsedTime;
      for (const m of movers) {
        m.obj.position.y += m.vy * dt;
        m.obj.position.x += Math.sin(t * m.sway + m.phase) * 0.006;
        m.obj.rotation.x += m.spin.x * dt;
        m.obj.rotation.y += m.spin.y * dt;
        m.obj.rotation.z += m.spin.z * dt;
        if (m.obj.position.y > 10) m.obj.position.y = -9;
        if (m.obj.position.y < -9) m.obj.position.y = 10;
        if (m.glow) m.glow.material.opacity = 0.7 + Math.sin(t * 6 + m.phase) * 0.15;
      }
      starMat.opacity = 0.75 + Math.sin(t * 1.7) * 0.15;
      stars.rotation.z = Math.sin(t * 0.05) * 0.02;
      camera.position.x += (look.x * 1.4 - camera.position.x) * 0.04;
      camera.position.y += (-look.y * 0.9 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(frame);
      io?.disconnect();
      ro?.disconnect();
      removeEventListener('pointermove', onPointer);
      removeEventListener('deviceorientation', onTilt);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [rose, calm]);

  return <div ref={host} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
