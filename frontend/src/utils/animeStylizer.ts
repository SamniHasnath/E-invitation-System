export type AnimeStyle = 'shinkai' | 'ghibli' | 'shoujo';

export const ANIME_STYLES: { id: AnimeStyle; label: string; hint: string }[] = [
  { id: 'shinkai', label: 'Shinkai Cinematic', hint: 'Rich sky tones, crisp ink lines & golden rim bloom' },
  { id: 'ghibli', label: 'Ghibli Pastel', hint: 'Soft painterly warmth & gentle watercolor shading' },
  { id: 'shoujo', label: 'Royal Shoujo', hint: 'Luminous rose-gold skin glow & dreamy sparkle' },
];

const clamp = (v: number, lo = 0, hi = 255) => (v < lo ? lo : v > hi ? hi : v);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for anime stylization.'));
    img.src = src;
  });
}

/**
 * Edge-preserving surface smoothing (lightweight bilateral approximation)
 * so skin & clothing become clean anime cel regions without blurring outlines.
 */
function bilateralSmooth(src: Uint8ClampedArray, w: number, h: number, radius = 2, sigmaColor = 34): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const inv2Sigma = 1 / (2 * sigmaColor * sigmaColor);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r0 = src[idx];
      const g0 = src[idx + 1];
      const b0 = src[idx + 2];

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sw = 0;

      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(h - 1, y + radius);
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);

      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          const nIdx = (ny * w + nx) * 4;
          const dr = src[nIdx] - r0;
          const dg = src[nIdx + 1] - g0;
          const db = src[nIdx + 2] - b0;
          const dist2 = dr * dr + dg * dg + db * db;
          const weight = Math.exp(-dist2 * inv2Sigma);
          sr += src[nIdx] * weight;
          sg += src[nIdx + 1] * weight;
          sb += src[nIdx + 2] * weight;
          sw += weight;
        }
      }

      out[idx] = sr / sw;
      out[idx + 1] = sg / sw;
      out[idx + 2] = sb / sw;
      out[idx + 3] = src[idx + 3];
    }
  }
  return out;
}

/**
 * Converts a real photo (File or URL) into an anime-styled PNG File
 * using bilateral smoothing, cel-shaded color grading, Sobel ink outlines,
 * and atmospheric anime bloom.
 */
export async function generateAnimeImage(input: File | string, style: AnimeStyle = 'shinkai'): Promise<File> {
  const objectUrl = typeof input === 'string' ? null : URL.createObjectURL(input);
  try {
    const img = await loadImage(objectUrl ?? (input as string));
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(64, Math.round((img.naturalWidth || 640) * scale));
    const h = Math.max(64, Math.round((img.naturalHeight || 640) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    ctx.drawImage(img, 0, 0, w, h);
    const frame = ctx.getImageData(0, 0, w, h);
    const raw = frame.data;

    // 1. Two-pass fast bilateral smoothing for clean cel-paint regions
    let smooth = bilateralSmooth(raw, w, h, 2, 36);
    smooth = bilateralSmooth(smooth, w, h, 2, 28);

    // 2. Luminance buffer for Sobel ink outlines
    const lum = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      lum[i] = 0.299 * smooth[p] + 0.587 * smooth[p + 1] + 0.114 * smooth[p + 2];
    }

    // 3. Cel-shading quantization + style color grading + ink composite
    const levels = style === 'ghibli' ? 7 : 6;
    const satBoost = style === 'shinkai' ? 1.32 : style === 'shoujo' ? 1.24 : 1.18;
    const inkColor: [number, number, number] = style === 'shoujo' ? [48, 26, 44] : [30, 22, 42];
    const out = new Uint8ClampedArray(smooth.length);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const p = i * 4;

        let r = smooth[p];
        let g = smooth[p + 1];
        let b = smooth[p + 2];

        // Soft cel quantization on luminance while keeping hue smooth
        const yLum = 0.299 * r + 0.587 * g + 0.114 * b;
        const normL = yLum / 255;
        const steppedL = Math.round(normL * levels) / levels;
        const blendL = normL * 0.45 + steppedL * 0.55;
        const lFactor = yLum > 1 ? (blendL * 255) / yLum : 1;

        r *= lFactor;
        g *= lFactor;
        b *= lFactor;

        // Saturation boost around luminance
        const avg = 0.299 * r + 0.587 * g + 0.114 * b;
        r = avg + (r - avg) * satBoost;
        g = avg + (g - avg) * satBoost;
        b = avg + (b - avg) * satBoost;

        // Style-specific anime palette tinting
        if (style === 'shinkai') {
          // Warm golden highlights, cool twilight shadows
          const hi = Math.max(0, (avg - 150) / 105);
          const sh = Math.max(0, (110 - avg) / 110);
          r += hi * 16 - sh * 6;
          g += hi * 10 + sh * 2;
          b += hi * 4 + sh * 22;
        } else if (style === 'ghibli') {
          r += 10;
          g += 8;
          b -= 2;
        } else {
          // Royal Shoujo: luminous rose-gold highlight
          const hi = Math.max(0, (avg - 140) / 115);
          r += 12 + hi * 18;
          g += 4 + hi * 8;
          b += 10 + hi * 12;
        }

        // Sobel edge detection for crisp anime ink lines
        let edge = 0;
        if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
          const tl = lum[(y - 1) * w + (x - 1)];
          const tc = lum[(y - 1) * w + x];
          const tr = lum[(y - 1) * w + (x + 1)];
          const ml = lum[y * w + (x - 1)];
          const mr = lum[y * w + (x + 1)];
          const bl = lum[(y + 1) * w + (x - 1)];
          const bc = lum[(y + 1) * w + x];
          const br = lum[(y + 1) * w + (x + 1)];

          const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          const mag = Math.sqrt(gx * gx + gy * gy);
          if (mag > 42) edge = Math.min(0.82, (mag - 42) / 95);
        }

        out[p] = clamp(r * (1 - edge) + inkColor[0] * edge);
        out[p + 1] = clamp(g * (1 - edge) + inkColor[1] * edge);
        out[p + 2] = clamp(b * (1 - edge) + inkColor[2] * edge);
        out[p + 3] = smooth[p + 3];
      }
    }

    ctx.putImageData(new ImageData(out, w, h), 0, 0);

    // 4. Subtle anime atmospheric bloom & rim glow
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.28, w * 0.05, w * 0.5, h * 0.45, Math.max(w, h) * 0.72);
    if (style === 'shinkai') {
      glow.addColorStop(0, 'rgba(255, 224, 178, 0.22)');
      glow.addColorStop(0.55, 'rgba(244, 168, 210, 0.08)');
      glow.addColorStop(1, 'rgba(90, 120, 220, 0.05)');
    } else if (style === 'shoujo') {
      glow.addColorStop(0, 'rgba(255, 215, 232, 0.26)');
      glow.addColorStop(0.6, 'rgba(255, 235, 195, 0.1)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      glow.addColorStop(0, 'rgba(255, 245, 214, 0.2)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Subtle anime bokeh sparkles
    const sparkleCount = 14;
    for (let s = 0; s < sparkleCount; s++) {
      const sx = ((Math.sin(s * 78.233) * 43758.5453) % 1 + 1) % 1 * w;
      const sy = ((Math.sin(s * 19.913) * 19283.11) % 1 + 1) % 1 * h * 0.65;
      const sr = 2 + (s % 4) * 1.4;
      const sp = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3);
      sp.addColorStop(0, 'rgba(255, 250, 235, 0.65)');
      sp.addColorStop(1, 'rgba(255, 250, 235, 0)');
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode anime image.'))), 'image/png', 0.92);
    });

    const baseName = typeof input === 'string' ? 'portrait' : input.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}-anime-${style}.png`, { type: 'image/png' });
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
