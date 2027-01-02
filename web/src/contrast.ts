import { useEffect, useState } from 'react';

// Adaptive text contrast: sample background luminance, then pick text/scrim
// colours that meet WCAG-ish contrast (white on dark, near-black on light).
export function relativeLuminance(r: number, g: number, b: number): number {
  const f = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrastRatio(l1: number, l2: number): number {
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}
export type TextContrast = { mode: 'light-text' | 'dark-text'; color: string; scrim: string; shadow: string };
export function textOnLuminance(luminance: number): TextContrast {
  // Threshold chosen so chosen text vs scrim-blended background stays >= ~4.5:1
  // for typical photo regions; scrims strengthen the effective background.
  return luminance < 0.42
    ? { mode: 'light-text', color: '#ffffff', scrim: 'rgba(10,16,26,.62)', shadow: '0 2px 0 rgba(10,16,26,.85),0 4px 14px rgba(10,16,26,.8)' }
    : { mode: 'dark-text', color: '#17232e', scrim: 'rgba(255,255,255,.78)', shadow: '0 1px 0 rgba(255,255,255,.9),0 3px 12px rgba(255,255,255,.75)' };
}
export function luminanceOfHex(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0.2;
  const n = parseInt(m[1], 16);
  return relativeLuminance((n >> 16) & 255, (n >> 8) & 255, n & 255);
}
const cache = new Map<string, number>();
export async function sampleImageLuminance(url: string): Promise<number> {
  const hit = cache.get(url);
  if (hit !== undefined) return hit;
  const luminance = await new Promise<number>(resolve => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24; canvas.height = 24;
        const ctx = canvas.getContext('2d')!;
        // Sample the lower-middle region where captions/bubbles sit.
        ctx.drawImage(img, 0, img.height * 0.45, img.width, img.height * 0.55, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        let sum = 0; let count = 0;
        for (let i = 0; i < data.length; i += 16) { sum += relativeLuminance(data[i], data[i + 1], data[i + 2]); count++; }
        resolve(count ? sum / count : 0.2);
      } catch { resolve(0.2); }
    };
    img.onerror = () => resolve(0.2);
    img.src = url;
  });
  cache.set(url, luminance);
  return luminance;
}
const KPOP_ART = /^(?:(?:bp|illit|bm|bts|skz|ive|lsf|aes|kse|crt|iu|ch)-[a-z0-9-]+)$/;
// Contrast for text over a post's art. K-pop portraits are luminance-sampled
// (cached); SVG/topic art sits on the dark scene gradient, so light text.
export function useArtContrast(artId: string | undefined): TextContrast {
  const [contrast, setContrast] = useState<TextContrast>(() => textOnLuminance(0.15));
  useEffect(() => {
    let live = true;
    if (artId && KPOP_ART.test(artId)) {
      sampleImageLuminance(`/art/kpop/${artId}.webp`).then(l => { if (live) setContrast(textOnLuminance(l)); });
    } else setContrast(textOnLuminance(0.15));
    return () => { live = false; };
  }, [artId]);
  return contrast;
}
