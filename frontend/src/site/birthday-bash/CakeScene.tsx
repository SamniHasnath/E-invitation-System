/**
 * The Three.js party scene of the Birthday Bash hero: a tiered cake with one candle per year,
 * floating balloons, wrapped gifts and falling confetti. Drag to spin the cake. `blow` (0–1)
 * dims the flames while the guest holds the button; `out` puts them out with puffs of smoke.
 * Transparent canvas, pauses off-screen, renders one still frame for reduced motion, and
 * falls back to a CSS cake when WebGL is unavailable.
 */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Mood } from './data';

interface Props {
  candles: number;
  mood: Mood;
  primary: string;
  accent: string;
  blow: number;
  out: boolean;
  calm: boolean;
  className?: string;
}

const PALETTE: Record<Mood, { cake: string; icing: string; band: string; plate: string; extra: string[] }> = {
  pastel: { cake: '#fff1f6', icing: '#f7b6cf', band: '#c9b3f0', plate: '#ffffff', extra: ['#ffd37a', '#8fd3ff', '#9be3c0'] },
  neon: { cake: '#25173f', icing: '#ff3da5', band: '#22e3ff', plate: '#1a1030', extra: ['#b5ff3d', '#ffe03d', '#8a5cff'] },
  golden: { cake: '#fbf5e6', icing: '#f4ead2', band: '#c9a24a', plate: '#f8f3e7', extra: ['#2f5d4a', '#e9d8a6', '#a3c4a0'] },
};

function glowTexture(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, color);
  g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function CakeScene({ candles, mood, primary, accent, blow, out, calm, className = '' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ blow, out });
  live.current = { blow, out };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setFailed(true);
      return;
    }
    const reduced = calm || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = 'pan-y';
    el.appendChild(renderer.domElement);

    const pal = PALETTE[mood];
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    camera.position.set(0, 4.2, 10.5);
    camera.lookAt(0, 1.7, 0);
    scene.add(new THREE.HemisphereLight(mood === 'neon' ? 0x8a5cff : 0xfff4e8, mood === 'neon' ? 0x10061f : 0xe8d9c8, mood === 'neon' ? 1.1 : 1.6));
    const key = new THREE.DirectionalLight(0xffffff, mood === 'neon' ? 0.8 : 1.5);
    key.position.set(4, 8, 6);
    scene.add(key);
    const candleLight = new THREE.PointLight(0xffb347, 6, 9, 1.6);
    scene.add(candleLight);

    const disposables: { dispose: () => void }[] = [renderer];
    const mat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...extra });
      disposables.push(m);
      return m;
    };
    const geo = <G extends THREE.BufferGeometry>(g: G) => { disposables.push(g); return g; };

    // ------------------------------------------------------------------ cake
    const cake = new THREE.Group();
    scene.add(cake);
    const plate = new THREE.Mesh(geo(new THREE.CylinderGeometry(2.6, 2.4, 0.16, 64)), mat(pal.plate, { roughness: 0.3, metalness: mood === 'golden' ? 0.25 : 0 }));
    plate.position.y = 0.08;
    cake.add(plate);
    const tiers = mood === 'golden' ? [[2.0, 1.0], [1.5, 0.85], [1.05, 0.75]] : [[1.95, 1.15], [1.38, 0.95]];
    let y = 0.16;
    const neonGlow = mood === 'neon' ? { emissive: new THREE.Color(primary), emissiveIntensity: 0.55 } : {};
    tiers.forEach(([r, h], i) => {
      const body = new THREE.Mesh(geo(new THREE.CylinderGeometry(r, r, h, 64)), mat(pal.cake, { roughness: 0.75 }));
      body.position.y = y + h / 2;
      cake.add(body);
      // icing on top + a rounded rim
      const top = new THREE.Mesh(geo(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.12, 64)), mat(pal.icing, { roughness: 0.35, ...neonGlow }));
      top.position.y = y + h;
      cake.add(top);
      const rim = new THREE.Mesh(geo(new THREE.TorusGeometry(r, 0.07, 12, 72)), mat(pal.icing, { roughness: 0.35, ...neonGlow }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = y + h;
      cake.add(rim);
      // icing drips
      const drips = Math.round(r * 9);
      for (let k = 0; k < drips; k++) {
        const a = (k / drips) * Math.PI * 2;
        const len = 0.18 + ((k * 37) % 7) / 18;
        const drip = new THREE.Mesh(geo(new THREE.CapsuleGeometry(0.07, len, 4, 8)), mat(pal.icing, { roughness: 0.35, ...neonGlow }));
        drip.position.set(Math.cos(a) * r * 1.0, y + h - len / 2 - 0.02, Math.sin(a) * r * 1.0);
        cake.add(drip);
      }
      // a ribbon band
      const band = new THREE.Mesh(geo(new THREE.CylinderGeometry(r * 1.005, r * 1.005, 0.12, 64, 1, true)), mat(pal.band, { roughness: 0.25, metalness: mood === 'golden' ? 0.7 : 0.1, side: THREE.DoubleSide, ...(mood === 'neon' ? { emissive: new THREE.Color(accent), emissiveIntensity: 0.9 } : {}) }));
      band.position.y = y + 0.22;
      cake.add(band);
      // sprinkles / pearls round the side
      const dots = Math.round(r * 14);
      for (let k = 0; k < dots; k++) {
        const a = (k / dots) * Math.PI * 2 + i;
        const dot = new THREE.Mesh(geo(new THREE.SphereGeometry(mood === 'golden' ? 0.05 : 0.045, 8, 8)), mat(mood === 'golden' ? '#e8d39a' : pal.extra[k % pal.extra.length], { roughness: 0.3, metalness: mood === 'golden' ? 0.6 : 0 }));
        dot.position.set(Math.cos(a) * r * 1.02, y + h * 0.55 + Math.sin(k * 1.7) * h * 0.12, Math.sin(a) * r * 1.02);
        cake.add(dot);
      }
      // golden: sugar leaves on each tier
      if (mood === 'golden') {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + 0.4 + i;
          const leaf = new THREE.Mesh(geo(new THREE.SphereGeometry(0.16, 10, 8)), mat('#2f5d4a', { roughness: 0.5 }));
          leaf.scale.set(1, 0.35, 0.55);
          leaf.position.set(Math.cos(a) * r * 1.04, y + h * 0.78, Math.sin(a) * r * 1.04);
          leaf.rotation.y = -a;
          cake.add(leaf);
        }
      }
      y += h;
    });
    const topR = tiers.at(-1)![0];
    const topY = y + 0.06;

    // ------------------------------------------------------------------ candles
    const n = Math.max(1, Math.min(candles, 100));
    const s = Math.max(0.42, Math.min(1, 2.2 / Math.sqrt(n)));
    const flames: { core: THREE.Mesh; glow: THREE.Sprite; seed: number; base: THREE.Vector3 }[] = [];
    const glowTex = glowTexture('rgba(255,190,80,0.9)');
    disposables.push(glowTex);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd36b });
    disposables.push(flameMat);
    const flameGeo = geo(new THREE.SphereGeometry(1, 12, 10));
    const candleGeo = geo(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 0.6 * s, 10));
    const wickGeo = geo(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 4));
    const wickMat = mat('#2b1d14');
    const stripeA = mat(primary, { roughness: 0.4 }), stripeB = mat(mood === 'golden' ? '#fffaf0' : accent, { roughness: 0.4 });
    for (let i = 0; i < n; i++) {
      const rr = n === 1 ? 0 : topR * 0.8 * Math.sqrt((i + 0.5) / n);
      const th = i * 2.39996;
      const cx = Math.cos(th) * rr, cz = Math.sin(th) * rr;
      const candle = new THREE.Mesh(candleGeo, i % 2 ? stripeA : stripeB);
      candle.position.set(cx, topY + 0.3 * s, cz);
      cake.add(candle);
      const wick = new THREE.Mesh(wickGeo, wickMat);
      wick.position.set(cx, topY + 0.6 * s + 0.03, cz);
      cake.add(wick);
      const base = new THREE.Vector3(cx, topY + 0.6 * s + 0.12 * s, cz);
      const core = new THREE.Mesh(flameGeo, flameMat);
      core.scale.set(0.05 * s, 0.11 * s, 0.05 * s);
      core.position.copy(base);
      cake.add(core);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      disposables.push(glow.material);
      glow.scale.setScalar(0.55 * s);
      glow.position.copy(base);
      cake.add(glow);
      flames.push({ core, glow, seed: i * 1.37, base });
    }
    candleLight.position.set(0, topY + 1.2, 0);

    // smoke puffs (shown once blown out)
    const smokeTex = glowTexture('rgba(220,220,230,0.55)');
    disposables.push(smokeTex);
    const puffs = flames.filter((_, i) => i % Math.max(1, Math.ceil(n / 14)) === 0).map((f) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false, color: 0xdddddd }));
      disposables.push(sp.material);
      sp.position.copy(f.base);
      sp.scale.setScalar(0.3);
      cake.add(sp);
      return { sp, base: f.base.clone(), t: -1 };
    });

    // ------------------------------------------------------------------ balloons
    const balloonColors = [primary, accent, ...pal.extra];
    const balloons: { g: THREE.Group; x: number; y: number; z: number; ph: number }[] = [];
    const bGeo = geo(new THREE.SphereGeometry(0.62, 28, 22));
    const knotGeo = geo(new THREE.ConeGeometry(0.1, 0.16, 10));
    [[-3.4, 4.3, -1.6], [3.3, 4.8, -2.0], [-2.5, 6.0, -3.4], [3.0, 2.9, -0.8], [-3.7, 2.5, -2.8], [1.4, 6.3, -4.2]].forEach(([x, yy, z], i) => {
      const g = new THREE.Group();
      const color = balloonColors[i % balloonColors.length];
      const m = mat(color, { roughness: 0.25, metalness: mood === 'golden' && i % 2 === 0 ? 0.55 : 0.05, ...(mood === 'neon' ? { emissive: new THREE.Color(color), emissiveIntensity: 0.35 } : {}) });
      const ball = new THREE.Mesh(bGeo, m);
      ball.scale.set(1, 1.18, 1);
      g.add(ball);
      const knot = new THREE.Mesh(knotGeo, m);
      knot.position.y = -0.78;
      knot.rotation.x = Math.PI;
      g.add(knot);
      const pts = Array.from({ length: 12 }, (_, k) => new THREE.Vector3(Math.sin(k * 0.9) * 0.08, -0.85 - k * 0.22, 0));
      const lineGeo = geo(new THREE.BufferGeometry().setFromPoints(pts));
      const lineMat = new THREE.LineBasicMaterial({ color: mood === 'neon' ? 0xffffff : 0x9a8a80, transparent: true, opacity: 0.6 });
      disposables.push(lineMat);
      g.add(new THREE.Line(lineGeo, lineMat));
      g.position.set(x, yy, z);
      scene.add(g);
      balloons.push({ g, x, y: yy, z, ph: i * 1.3 });
    });

    // ------------------------------------------------------------------ gifts
    const giftColors = [accent, primary, pal.extra[0]];
    [[-3.2, 0.5, 1.2, 0.95], [3.1, 0.42, 1.4, 0.8], [-2.2, 0.32, 2.4, 0.6]].forEach(([x, half, z, size], i) => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(geo(new THREE.BoxGeometry(size, size * 0.85, size)), mat(giftColors[i % giftColors.length], { roughness: 0.45 }));
      g.add(box);
      const ribbonMat = mat(mood === 'golden' ? '#c9a24a' : '#ffffff', { roughness: 0.3, metalness: mood === 'golden' ? 0.6 : 0 });
      const r1 = new THREE.Mesh(geo(new THREE.BoxGeometry(size * 1.02, size * 0.87, size * 0.16)), ribbonMat);
      const r2 = new THREE.Mesh(geo(new THREE.BoxGeometry(size * 0.16, size * 0.87, size * 1.02)), ribbonMat);
      g.add(r1, r2);
      const bowGeo = geo(new THREE.TorusGeometry(size * 0.16, size * 0.05, 8, 20));
      const bowA = new THREE.Mesh(bowGeo, ribbonMat);
      bowA.position.set(-size * 0.12, size * 0.5, 0);
      bowA.rotation.set(0, Math.PI / 2, 0.6);
      const bowB = bowA.clone();
      bowB.position.x = size * 0.12;
      bowB.rotation.z = -0.6;
      g.add(bowA, bowB);
      g.position.set(x, half, z);
      g.rotation.y = 0.4 + i;
      scene.add(g);
    });

    // ------------------------------------------------------------------ confetti
    const CONF = reduced ? 0 : 140;
    const confGeo = geo(new THREE.PlaneGeometry(0.09, 0.16));
    const confMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
    disposables.push(confMat);
    const conf = new THREE.InstancedMesh(confGeo, confMat, Math.max(CONF, 1));
    conf.count = CONF;
    const confState = Array.from({ length: CONF }, () => ({
      x: (Math.random() - 0.5) * 13, y: Math.random() * 9, z: -4 + Math.random() * 6,
      vy: 0.6 + Math.random() * 0.9, rx: Math.random() * 6, ry: Math.random() * 6, spin: 1 + Math.random() * 3, sway: Math.random() * 6,
    }));
    const tmpColor = new THREE.Color();
    confState.forEach((_, i) => conf.setColorAt(i, tmpColor.set(balloonColors[i % balloonColors.length])));
    scene.add(conf);
    const dummy = new THREE.Object3D();

    // ------------------------------------------------------------------ sizing & interaction
    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.position.z = w / h < 0.9 ? 13.5 : 10.5;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);

    let spin = 0, vel = reduced ? 0 : 0.18, dragX: number | null = null, lastX = 0;
    const down = (e: PointerEvent) => { dragX = e.clientX; lastX = e.clientX; };
    const move = (e: PointerEvent) => {
      if (dragX === null) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      spin += dx * 0.012;
      vel = dx * 0.5;
    };
    const up = () => { dragX = null; };
    renderer.domElement.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    io?.observe(el);

    const clock = new THREE.Clock();
    let frame = 0, wasOut = false;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const { blow: b, out: isOut } = live.current;

      if (dragX === null) { vel *= 0.96; vel = Math.abs(vel) < 0.18 ? 0.18 * Math.sign(vel || 1) : vel; spin += vel * dt; }
      cake.rotation.y = spin;

      const level = isOut ? 0 : Math.max(0, 1 - b);
      flames.forEach(({ core, glow, seed, base }) => {
        const flick = 1 + Math.sin(t * 17 + seed) * 0.12 + Math.sin(t * 29 + seed * 2) * 0.08;
        const lean = b * 0.12 * Math.sin(t * 9 + seed);
        core.visible = glow.visible = level > 0.02;
        core.scale.set(0.05 * s * level, 0.11 * s * flick * level, 0.05 * s * level);
        core.position.set(base.x + lean * s, base.y + lean * 0.2, base.z);
        glow.scale.setScalar(0.55 * s * level * flick);
      });
      candleLight.intensity = 6 * level * (1 + Math.sin(t * 13) * 0.08);

      if (isOut && !wasOut) puffs.forEach((p, i) => { p.t = -i * 0.05; });
      wasOut = isOut;
      puffs.forEach((p) => {
        if (p.t < -0.9 || !isOut) { (p.sp.material as THREE.SpriteMaterial).opacity = 0; return; }
        p.t += dt;
        if (p.t < 0) return;
        const k = Math.min(p.t / 2.4, 1);
        p.sp.position.set(p.base.x + Math.sin(p.t * 3) * 0.1, p.base.y + k * 1.6, p.base.z);
        p.sp.scale.setScalar(0.25 + k * 0.9);
        (p.sp.material as THREE.SpriteMaterial).opacity = 0.6 * (1 - k);
        if (k >= 1) p.t = -1;
      });

      balloons.forEach(({ g, x, y: by, z, ph }) => {
        g.position.set(x + Math.sin(t * 0.6 + ph) * 0.25, by + Math.sin(t * 0.9 + ph) * 0.3, z);
        g.rotation.z = Math.sin(t * 0.7 + ph) * 0.12;
      });

      confState.forEach((c, i) => {
        c.y -= c.vy * dt;
        if (c.y < -0.5) { c.y = 9; c.x = (Math.random() - 0.5) * 13; }
        dummy.position.set(c.x + Math.sin(t + c.sway) * 0.3, c.y, c.z);
        dummy.rotation.set(c.rx + t * c.spin, c.ry + t * c.spin * 0.7, 0);
        dummy.updateMatrix();
        conf.setMatrixAt(i, dummy.matrix);
      });
      conf.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (reduced) cancelAnimationFrame(frame);
    };
    if (reduced) {
      // a single still frame, re-rendered when the flames change
      const still = () => { tick(); };
      still();
      const id = setInterval(still, 250);
      disposables.push({ dispose: () => clearInterval(id) });
    } else tick();

    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      io?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      disposables.forEach((d) => d.dispose());
      renderer.domElement.remove();
    };
  }, [candles, mood, primary, accent, calm]);

  if (failed) return <CssCake candles={candles} out={out} blow={blow} className={className} />;
  return <div ref={host} className={`bb-cake3d ${className}`} role="img" aria-label={`Birthday cake with ${candles} ${candles === 1 ? 'candle' : 'candles'}${out ? ', blown out' : ''}`} />;
}

/** A simple CSS cake for devices without WebGL (and for tests). */
export function CssCake({ candles, out, blow, className = '' }: { candles: number; out: boolean; blow: number; className?: string }) {
  const n = Math.max(1, Math.min(candles, 100));
  const shown = Math.min(n, 24);
  return (
    <div className={`bb-csscake ${className}`} role="img" aria-label={`Birthday cake with ${candles} ${candles === 1 ? 'candle' : 'candles'}${out ? ', blown out' : ''}`}>
      <div className="bb-csscake-candles">
        {Array.from({ length: shown }, (_, i) => (
          <span key={i} className="bb-csscake-candle">
            {!out && <i className="bb-csscake-flame" style={{ opacity: Math.max(0, 1 - blow), animationDelay: `${-i * 0.13}s` }} />}
          </span>
        ))}
      </div>
      {n > shown && <span className="bb-csscake-more">+{n - shown}</span>}
      <div className="bb-csscake-tier bb-csscake-top" />
      <div className="bb-csscake-tier bb-csscake-bottom" />
      <div className="bb-csscake-plate" />
    </div>
  );
}
