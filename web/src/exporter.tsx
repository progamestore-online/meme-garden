import { Icon } from './Icon';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Art } from './Art';
import { CharacterArt } from './CharacterArt';
import type { CharacterRecipe } from './characters';
import { castName, getTemplate, stepText } from './templates';
import type { TemplateRecipe } from './templates';
import { createMusicStream, getMusicClip } from './music';

// Client-side export/share: memes render to a 1080x1920 canvas entirely on
// the device. No uploads, no accounts, no network writes — the file goes to
// the user's share sheet or downloads folder only.

export type ExportActor = { name: string; artId?: string; character?: CharacterRecipe };
export type ExportStep = { text: string; speaker?: string; actorIndex?: number | null; effect?: string; durationMs: number };
export type ExportPayload = {
  title: string; subtitle?: string; caption: string; actors: ExportActor[];
  steps?: ExportStep[]; details?: string[]; musicClipId?: string | null;
  filename: string; theme?: string;
};

export const EXPORT_WATERMARK = '✿ Meme Garden · meme-garden.progamestore.online';
export const EXPORT_LABEL = 'Fictional fan scene · fan art';
export const exportDurationMs = (p: ExportPayload) =>
  p.steps?.length ? Math.min(15000, p.steps.reduce((sum, s) => sum + s.durationMs, 0)) : 4000;
export const exportFilename = (name: string, ext: string) =>
  `${name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'meme-garden'}.${ext}`;
export function exportCredit(p: ExportPayload): string {
  const clip = p.musicClipId ? getMusicClip(p.musicClipId) : null;
  return clip ? `♪ ${clip.title} — ${clip.credit}. ${clip.licence}` : '';
}
export function wrapText(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last && last.length + word.length + 1 <= maxChars) lines[lines.length - 1] = `${last} ${word}`;
    else if (word.length > maxChars) lines.push(word.slice(0, maxChars));
    else lines.push(word);
  }
  return lines.length ? lines : [''];
}

export function templateExportPayload(recipe: TemplateRecipe, musicClipId?: string | null): ExportPayload {
  const template = getTemplate(recipe.templateId)!;
  const slotIndex = new Map(template.slots.map((s, i) => [s.id, i]));
  return {
    title: template.title,
    subtitle: `${template.category} · ${template.subcategory} template`,
    caption: template.steps.map(s => stepText(template, recipe, s)).join(' '),
    actors: template.slots.map(slot => {
      const cast = recipe.cast[slot.id];
      return cast.kind === 'own'
        ? { name: castName(cast), character: cast.character.recipe }
        : { name: castName(cast), artId: cast.artId };
    }),
    steps: template.steps.map(step => ({
      text: stepText(template, recipe, step),
      speaker: step.slotId ? castName(recipe.cast[step.slotId]) : undefined,
      actorIndex: step.slotId ? slotIndex.get(step.slotId) ?? null : null,
      effect: step.effect, durationMs: template.beatMs * step.beats,
    })),
    musicClipId, filename: `meme-garden-${template.id}`, theme: template.theme,
  };
}

// --- Image loading -----------------------------------------------------------
const KPOP_ART = /^(?:(?:bp|illit|bm|bts|skz|ive|lsf|aes|aespa|kat|kse|cor|crt|cortis|iu|ch|cha|chungha)-[a-z0-9-]+|iu|chungha)$/;
type LoadedImage = { source: CanvasImageSource; width: number; height: number };
const imageCache = new Map<string, Promise<LoadedImage | null>>();

function loadImage(src: string): Promise<LoadedImage | null> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<LoadedImage | null>(resolve => {
    const img = new Image();
    img.onload = () => resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

async function svgImage(element: React.ReactElement, key: string): Promise<LoadedImage | null> {
  const cached = imageCache.get(key);
  if (cached) return cached;
  const promise = (async (): Promise<LoadedImage | null> => {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:800px;visibility:hidden';
    document.body.appendChild(host);
    const root = createRoot(host);
    try {
      root.render(element);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const svg = host.querySelector('svg');
      if (!svg) return null;
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', '800'); clone.setAttribute('height', '800');
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
      const loaded = await loadImage(url);
      return loaded;
    } catch { return null; }
    finally { root.unmount(); host.remove(); }
  })();
  imageCache.set(key, promise);
  return promise;
}

export async function loadActorImages(payload: ExportPayload): Promise<(LoadedImage | null)[]> {
  return Promise.all(payload.actors.map(actor => {
    if (actor.character) return svgImage(<CharacterArt recipe={actor.character} />, `char:${JSON.stringify(actor.character)}`);
    if (actor.artId && KPOP_ART.test(actor.artId)) return loadImage(`/art/kpop/${actor.artId}.webp`);
    if (actor.artId) return svgImage(<Art id={actor.artId} />, `art:${actor.artId}`);
    return Promise.resolve(null);
  }));
}

// --- Canvas rendering --------------------------------------------------------
const THEMES: Record<string, [string, string]> = {
  rose: ['#ffd9e4', '#b5658f'], sky: ['#cfeaff', '#5b7fb8'], mint: ['#d8f3dc', '#4d8f6a'],
  lilac: ['#e6dcff', '#7a63b8'], peach: ['#ffe5cf', '#c97a4d'], night: ['#2b3350', '#141a2e'],
};
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawContain(ctx: CanvasRenderingContext2D, img: LoadedImage, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale; const dh = img.height * scale;
  ctx.drawImage(img.source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
function drawCover(ctx: CanvasRenderingContext2D, img: LoadedImage, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale; const dh = img.height * scale;
  ctx.drawImage(img.source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, colour: string, weight = 700, align: CanvasTextAlign = 'center') {
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.fillText(value, x, y);
}

export function drawExportFrame(ctx: CanvasRenderingContext2D, payload: ExportPayload,
  images: (LoadedImage | null)[], timeMs: number, width = 1080, height = 1920): void {
  const u = width / 1080;
  const [top, bottom] = THEMES[payload.theme ?? ''] ?? ['#fdf6e3', '#7fae7a'];
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, top); gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  // Deterministic sparkles drifting with time.
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173) % 1000 + 40) * u;
    const y = (((i * 311) % 1750) + 60 - (timeMs / 28 + i * 37) % 120) * u;
    ctx.beginPath(); ctx.arc(x, y, (4 + (i % 4) * 2) * u, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, '✿ MEME GARDEN', width / 2, 92 * u, 40 * u, 'rgba(38,58,44,.75)', 800);
  wrapText(payload.title, 24).slice(0, 2).forEach((line, i) =>
    text(ctx, line, width / 2, (168 + i * 76) * u, 66 * u, '#22382a', 900));
  if (payload.subtitle) text(ctx, payload.subtitle, width / 2, 330 * u, 36 * u, 'rgba(34,56,42,.8)', 600);

  const duration = exportDurationMs(payload);
  const clamped = Math.max(0, Math.min(timeMs, duration - 1));
  let step: ExportStep | undefined; let stepStart = 0; let stepIndex = -1;
  if (payload.steps?.length) {
    let acc = 0;
    payload.steps.forEach((s, i) => { if (clamped >= acc && clamped < acc + s.durationMs) { step = s; stepStart = acc; stepIndex = i; } acc += s.durationMs; });
    if (!step) { step = payload.steps[payload.steps.length - 1]; stepIndex = payload.steps.length - 1; stepStart = duration - step.durationMs; }
  }
  const stepProgress = step ? Math.min(1, (clamped - stepStart) / step.durationMs) : clamped / duration;

  // Actors.
  const actors = payload.actors.length ? payload.actors : [{ name: 'Meme Garden' }];
  const areaY = 400 * u; const areaH = 820 * u;
  actors.forEach((actor, i) => {
    const cols = actors.length === 1 ? 1 : 2;
    const rows = Math.ceil(actors.length / cols);
    const cellW = (width - 120 * u) / cols; const cellH = areaH / rows;
    const cx = 60 * u + (i % cols) * cellW; const cy = areaY + Math.floor(i / cols) * cellH;
    const speaking = !step || step.actorIndex === null || step.actorIndex === undefined || step.actorIndex === i;
    const bounce = Math.sin((clamped / 320) + i * 1.7) * 10 * u * (speaking ? 1 : 0.35);
    const enter = step ? Math.min(1, stepProgress * 4) : Math.min(1, clamped / 500);
    const scale = (speaking ? 1 : 0.92) * (0.92 + 0.08 * enter);
    const w = cellW * 0.92 * scale; const h = (cellH - 86 * u) * scale;
    const x = cx + (cellW - w) / 2; const y = cy + (cellH - 86 * u - h) / 2 + bounce;
    ctx.save();
    ctx.shadowColor = 'rgba(20,40,28,.35)'; ctx.shadowBlur = 34 * u; ctx.shadowOffsetY = 14 * u;
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    roundRect(ctx, x, y, w, h, 44 * u); ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, x, y, w, h, 44 * u); ctx.clip();
    if (!speaking) ctx.globalAlpha = 0.72;
    const img = images[i];
    if (img && actor.artId && KPOP_ART.test(actor.artId)) {
      ctx.save(); ctx.globalAlpha *= 0.55; drawCover(ctx, img, x, y, w, h); ctx.restore();
      drawContain(ctx, img, x, y, w, h);
    } else if (img) drawContain(ctx, img, x + 18 * u, y + 18 * u, w - 36 * u, h - 36 * u);
    else text(ctx, '✿', x + w / 2, y + h / 2, 150 * u, '#7fae7a', 900);
    ctx.restore();
    // Name pill.
    ctx.font = `800 ${34 * u}px system-ui, sans-serif`;
    const pillW = Math.min(cellW * 0.9, ctx.measureText(actor.name).width + 52 * u);
    ctx.fillStyle = speaking ? '#22382a' : 'rgba(34,56,42,.65)';
    roundRect(ctx, cx + (cellW - pillW) / 2, cy + cellH - 72 * u, pillW, 54 * u, 27 * u); ctx.fill();
    text(ctx, actor.name, cx + cellW / 2, cy + cellH - 44 * u, 34 * u, '#ffffff', 800);
  });

  if (step?.effect) text(ctx, step.effect, width / 2, 1280 * u, 64 * u, '#ffffff', 900);

  // Caption / speech bubble.
  const bubbleText = step?.text ?? payload.caption;
  const lines = wrapText(bubbleText, 30).slice(0, 5);
  const bubbleH = (110 + lines.length * 62) * u;
  const bubbleY = 1330 * u;
  ctx.save();
  ctx.shadowColor = 'rgba(20,40,28,.3)'; ctx.shadowBlur = 28 * u; ctx.shadowOffsetY = 10 * u;
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, 70 * u, bubbleY, width - 140 * u, bubbleH, 40 * u); ctx.fill();
  ctx.restore();
  if (step?.speaker) text(ctx, step.speaker, width / 2, bubbleY + 48 * u, 34 * u, '#7a5a8f', 800);
  lines.forEach((line, i) =>
    text(ctx, line, width / 2, bubbleY + (step?.speaker ? 112 : 84) * u + i * 62 * u, 48 * u, '#273c32', 750));

  // Dark scrim so details/credit/label stay readable over any theme/art.
  ctx.fillStyle = 'rgba(10,16,26,.55)';
  roundRect(ctx, 40 * u, bubbleY + bubbleH + 16 * u, width - 80 * u, height - (bubbleY + bubbleH + 16 * u) - 24 * u, 36 * u); ctx.fill();
  let detailY = bubbleY + bubbleH + 52 * u;
  (payload.details ?? []).slice(0, 3).forEach(detail => {
    wrapText(detail, 44).slice(0, 2).forEach(line => { text(ctx, line, width / 2, detailY, 34 * u, 'rgba(255,255,255,.95)', 600); detailY += 46 * u; });
  });

  if (payload.steps?.length) payload.steps.forEach((_, i) => {
    ctx.fillStyle = i <= stepIndex ? '#ffffff' : 'rgba(255,255,255,.4)';
    ctx.beginPath();
    ctx.arc(width / 2 + (i - (payload.steps!.length - 1) / 2) * 44 * u, 1740 * u, 11 * u, 0, Math.PI * 2);
    ctx.fill();
  });
  const credit = exportCredit(payload);
  if (credit) wrapText(credit, 58).slice(0, 2).forEach((line, i) =>
    text(ctx, line, width / 2, (1788 + i * 38) * u, 27 * u, 'rgba(255,255,255,.92)', 600));
  text(ctx, EXPORT_LABEL, width / 2, 1862 * u, 30 * u, 'rgba(255,255,255,.92)', 700);
  text(ctx, EXPORT_WATERMARK, width / 2, 1906 * u, 26 * u, 'rgba(255,255,255,.85)', 600);
}

type CanvasLike = {
  width: number; height: number;
  getContext: (kind: '2d') => CanvasRenderingContext2D | null;
  toBlob: (cb: (blob: Blob | null) => void, type?: string) => void;
  captureStream?: (fps?: number) => MediaStream;
};
const makeCanvas = (w: number, h: number): CanvasLike => {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; return canvas;
};

export async function renderExportImage(payload: ExportPayload, deps: {
  canvasFactory?: (w: number, h: number) => CanvasLike;
  loadImages?: (p: ExportPayload) => Promise<(LoadedImage | null)[]>;
} = {}): Promise<Blob> {
  const canvas = (deps.canvasFactory ?? makeCanvas)(1080, 1920);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image export is not available in this browser.');
  const images = await (deps.loadImages ?? loadActorImages)(payload);
  drawExportFrame(ctx, payload, images, exportDurationMs(payload) - 1, 1080, 1920);
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('Could not create the image.')), 'image/png'));
}

// --- Video -------------------------------------------------------------------
export function supportedVideoMime(recorder: typeof MediaRecorder | undefined =
  typeof MediaRecorder !== 'undefined' ? MediaRecorder : undefined): string | null {
  if (!recorder || typeof recorder.isTypeSupported !== 'function') return null;
  return ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find(mime => { try { return recorder.isTypeSupported(mime); } catch { return false; } }) ?? null;
}
export const videoExtension = (mime: string) => mime.includes('mp4') ? 'mp4' : 'webm';

export async function renderExportVideo(payload: ExportPayload, options: {
  includeMusic?: boolean; onProgress?: (fraction: number) => void; signal?: AbortSignal;
} = {}): Promise<{ blob: Blob; mime: string }> {
  const mime = supportedVideoMime();
  if (!mime) throw new Error('Video export is not supported in this browser — export an image instead.');
  const canvas = makeCanvas(720, 1280) as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function')
    throw new Error('Video export is not supported in this browser — export an image instead.');
  const images = await loadActorImages(payload);
  const duration = exportDurationMs(payload);
  const stream = canvas.captureStream(30);
  const music = options.includeMusic && payload.musicClipId
    ? createMusicStream(payload.musicClipId, duration / 1000) : null;
  music?.stream.getAudioTracks().forEach(track => stream.addTrack(track));
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
  drawExportFrame(ctx, payload, images, 0, 720, 1280);
  recorder.start(200);
  const started = performance.now();
  try {
    await new Promise<void>((resolve, reject) => {
      const frame = () => {
        if (options.signal?.aborted) { reject(new DOMException('Export cancelled', 'AbortError')); return; }
        const elapsed = performance.now() - started;
        drawExportFrame(ctx, payload, images, Math.min(elapsed, duration - 1), 720, 1280);
        options.onProgress?.(Math.min(1, elapsed / duration));
        if (elapsed >= duration) resolve(); else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  } finally {
    if (recorder.state !== 'inactive') recorder.stop();
    await stopped;
    stream.getTracks().forEach(track => track.stop());
    music?.stop();
  }
  if (options.signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
  const blob = new Blob(chunks, { type: mime.split(';')[0] });
  if (!blob.size) throw new Error('The video came out empty — try image export instead.');
  return { blob, mime };
}

// --- Share / download ----------------------------------------------------------
export type ShareEnvironment = {
  share?: (data: { files?: File[]; title?: string; text?: string; url?: string }) => Promise<void>;
  canShare?: (data: { files?: File[] }) => boolean;
  download?: (blob: Blob, filename: string) => void;
};
function browserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export async function shareOrDownload(blob: Blob, filename: string, title: string, text: string,
  env: ShareEnvironment = {}): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const share = env.share ?? nav?.share?.bind(nav);
  const canShare = env.canShare ?? nav?.canShare?.bind(nav);
  const download = env.download ?? browserDownload;
  const file = new File([blob], filename, { type: blob.type });
  if (share && canShare?.({ files: [file] })) {
    try { await share({ files: [file], title, text }); return 'shared'; }
    catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Share sheet failed for another reason: fall back to a download.
    }
  }
  download(blob, filename);
  return 'downloaded';
}
export async function copyExportLink(): Promise<boolean> {
  const url = typeof location !== 'undefined' ? location.href : 'https://meme-garden.progamestore.online';
  try { await navigator.clipboard.writeText(url); return true; }
  catch {
    try {
      const area = document.createElement('textarea');
      area.value = url; document.body.appendChild(area); area.select();
      const ok = document.execCommand('copy'); area.remove(); return ok;
    } catch { return false; }
  }
}

// --- Sheet UI ------------------------------------------------------------------
export function ExportSheet({ payload, onClose }: { payload: ExportPayload | null; onClose: () => void }) {
  const [busy, setBusy] = useState<'image' | 'video' | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [includeMusic, setIncludeMusic] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const mime = supportedVideoMime();
  useEffect(() => { setBusy(null); setProgress(0); setStatus(''); setError(''); setIncludeMusic(true); }, [payload]);
  if (!payload) return null;
  const clip = payload.musicClipId ? getMusicClip(payload.musicClipId) : null;
  const shareText = `${payload.title} — made in Meme Garden ✿ ${EXPORT_LABEL}${clip ? ` · ♪ ${clip.title} (${clip.credit})` : ''}`;
  async function run(kind: 'image' | 'video') {
    if (!payload || busy) return;
    setBusy(kind); setError(''); setStatus(kind === 'video' ? 'Rendering video…' : 'Rendering image…'); setProgress(0);
    const controller = new AbortController(); abortRef.current = controller;
    try {
      if (kind === 'image') {
        const blob = await renderExportImage(payload);
        const result = await shareOrDownload(blob, exportFilename(payload.filename, 'png'), payload.title, shareText);
        setStatus(result === 'shared' ? 'Shared! ✿' : result === 'downloaded' ? 'Image downloaded — check your downloads.' : 'Share cancelled.');
      } else {
        const { blob, mime: videoMime } = await renderExportVideo(payload,
          { includeMusic, signal: controller.signal, onProgress: setProgress });
        const result = await shareOrDownload(blob, exportFilename(payload.filename, videoExtension(videoMime)), payload.title, shareText);
        setStatus(result === 'shared' ? 'Shared! ✿' : result === 'downloaded' ? 'Video downloaded — check your downloads.' : 'Share cancelled.');
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') setStatus('Export cancelled.');
      else setError(e instanceof Error ? e.message : 'Export failed — try the image instead.');
    } finally { setBusy(null); abortRef.current = null; }
  }
  return <div className="sheet-backdrop export-backdrop" onClick={() => { if (!busy) onClose(); }}>
    <section className="sheet export-sheet" role="dialog" aria-modal="true" aria-label="Export or share this meme"
      onClick={e => e.stopPropagation()}>
      <header><h2>Share this meme</h2>
        <button onClick={onClose} aria-label="Close export" disabled={!!busy}>×</button></header>
      <p className="export-note">Made on your device — nothing is uploaded. Exports keep the
        “{EXPORT_LABEL}” label and Meme Garden watermark{clip ? ', plus the music credit' : ''}.</p>
      {clip && <label className="export-music">
        <input type="checkbox" checked={includeMusic} disabled={!!busy}
          onChange={e => setIncludeMusic(e.target.checked)} />
        Include ♪ {clip.title} in the video
      </label>}
      <div className="export-options">
        <button className="primary" disabled={!!busy} onClick={() => void run('image')}>
          <Icon name="image" size={20} /> Export image<small>PNG · 1080 × 1920</small></button>
        <button className="primary" disabled={!!busy || !mime} onClick={() => void run('video')}>
          <Icon name="film" size={20} /> Export video<small>{mime
            ? `${videoExtension(mime).toUpperCase()} · animated${clip && includeMusic ? ' with music' : ''} · ${Math.round(exportDurationMs(payload) / 1000)}s`
            : 'Not supported in this browser — use image'}</small></button>
        <button disabled={!!busy} onClick={() => void copyExportLink().then(ok =>
          setStatus(ok ? 'Link copied! ✿' : 'Copy failed — the address bar link works too.'))}>
          <Icon name="link" size={20} /> Copy link<small>Meme Garden app link</small></button>
      </div>
      {busy === 'video' && <div className="export-progress">
        <div role="progressbar" aria-label="Video rendering progress"
          aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${Math.round(progress * 100)}%` }} /></div>
        <button onClick={() => abortRef.current?.abort()}>Cancel export</button>
      </div>}
      {status && <p role="status" className="export-status">{status}</p>}
      {error && <p role="alert" className="export-error">{error}</p>}
    </section>
  </div>;
}
