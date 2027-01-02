import { describe, it, expect, vi } from 'vitest';
import {
  EXPORT_LABEL, EXPORT_WATERMARK, exportCredit, exportDurationMs, exportFilename,
  renderExportImage, shareOrDownload, supportedVideoMime, templateExportPayload,
  videoExtension, wrapText,
} from './exporter';
import type { ExportPayload } from './exporter';
import { defaultCast, defaultLines, getTemplate, makeTemplateRecipe } from './templates';

const payload: ExportPayload = {
  title: 'Fan-Meet Hello', caption: 'A fictional hello!',
  actors: [{ name: 'Jisoo', artId: 'bp-jisoo' }, { name: 'Cat', artId: 'cat' }],
  musicClipId: 'kpop-sparkle-beat', filename: 'meme-garden-fan-meet',
};

describe('export/share', () => {
  it('builds a template payload with steps, cast and music', () => {
    const template = getTemplate('fan-meet')!;
    const recipe = makeTemplateRecipe(template, defaultCast(template), defaultLines(template));
    const built = templateExportPayload(recipe, 'cute-bubble-pop');
    expect(built.actors).toHaveLength(template.slots.length);
    expect(built.steps).toHaveLength(template.steps.length);
    expect(built.steps![0].durationMs).toBeGreaterThan(0);
    expect(exportDurationMs(built)).toBe(
      built.steps!.reduce((sum, s) => sum + s.durationMs, 0));
    expect(built.musicClipId).toBe('cute-bubble-pop');
  });

  it('wraps text, sanitises filenames and credits music', () => {
    expect(wrapText('one two three four five', 7)).toEqual(['one two', 'three', 'four', 'five']);
    expect(exportFilename('Meme Garden: Fan-Meet!', 'png')).toBe('meme-garden-fan-meet.png');
    expect(exportFilename('✿✿', 'mp4')).toBe('meme-garden.mp4');
    expect(exportCredit(payload)).toContain('Sparkle Beat');
    expect(exportCredit(payload)).toContain('PGS Music Library');
    expect(exportCredit({ ...payload, musicClipId: null })).toBe('');
  });

  it('renders a PNG blob with watermark, label and credit drawn', async () => {
    const drawn: string[] = [];
    const gradient = { addColorStop: vi.fn() };
    const ctx = new Proxy({}, {
      get: (_target, prop) => {
        if (prop === 'createLinearGradient') return () => gradient;
        if (prop === 'measureText') return (t: string) => ({ width: t.length * 10 });
        if (prop === 'fillText') return (t: string) => { drawn.push(t); };
        return vi.fn();
      },
      set: () => true,
    }) as CanvasRenderingContext2D;
    const blob = await renderExportImage(payload, {
      canvasFactory: (width, height) => ({
        width, height, getContext: () => ctx,
        toBlob: cb => cb(new Blob(['png-bytes'], { type: 'image/png' })),
      }),
      loadImages: async () => [null, null],
    });
    expect(blob.type).toBe('image/png');
    expect(blob.size).toBeGreaterThan(0);
    expect(drawn).toContain(EXPORT_WATERMARK);
    expect(drawn).toContain(EXPORT_LABEL);
    expect(drawn.some(line => line.includes('Sparkle Beat'))).toBe(true);
  });

  it('detects supported video mime types and extensions', () => {
    const mp4 = { isTypeSupported: (m: string) => m === 'video/mp4' } as unknown as typeof MediaRecorder;
    expect(supportedVideoMime(mp4)).toBe('video/mp4');
    expect(videoExtension('video/mp4')).toBe('mp4');
    const webm = { isTypeSupported: (m: string) => m.includes('webm') } as unknown as typeof MediaRecorder;
    expect(supportedVideoMime(webm)).toContain('webm');
    expect(videoExtension('video/webm;codecs=vp9,opus')).toBe('webm');
    const none = { isTypeSupported: () => false } as unknown as typeof MediaRecorder;
    expect(supportedVideoMime(none)).toBeNull();
    expect(supportedVideoMime(undefined)).toBeNull();
  });

  it('shares files when supported and falls back to download otherwise', async () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    const share = vi.fn(async () => {});
    const download = vi.fn();
    await expect(shareOrDownload(blob, 'a.png', 'T', 'text',
      { share, canShare: () => true, download })).resolves.toBe('shared');
    expect(share).toHaveBeenCalledOnce();
    expect(download).not.toHaveBeenCalled();

    await expect(shareOrDownload(blob, 'a.png', 'T', 'text',
      { share, canShare: () => false, download })).resolves.toBe('downloaded');
    expect(download).toHaveBeenCalledWith(blob, 'a.png');

    const cancelled = vi.fn(async () => { throw new DOMException('no', 'AbortError'); });
    await expect(shareOrDownload(blob, 'a.png', 'T', 'text',
      { share: cancelled, canShare: () => true, download })).resolves.toBe('cancelled');
  });
});
