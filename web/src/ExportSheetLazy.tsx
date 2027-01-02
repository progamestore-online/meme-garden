import { Suspense, lazy } from 'react';
import type { ExportPayload } from './exporter';

const ExportSheetInner = lazy(() => import('./exporter').then(m => ({ default: m.ExportSheet })));

// Exporter (canvas/video rendering) loads on first share, not first paint.
export function ExportSheet({ payload, onClose }: { payload: ExportPayload | null; onClose: () => void }) {
  if (!payload) return null;
  return <Suspense fallback={null}><ExportSheetInner payload={payload} onClose={onClose} /></Suspense>;
}
