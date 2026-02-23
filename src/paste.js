import { getCanvasRect, getCanvasPoint } from './canvas.js';
import { addImageFileAt } from './elements.js';

export function pasteHandler(e) {
  const items = e.clipboardData?.items;
  if (!items) return;
  const r = getCanvasRect();
  const rw = r.width || 400;
  const rh = r.height || 300;
  const viewportCenterX = r.left + rw / 2;
  const viewportCenterY = r.top + rh / 2;
  const { x: centerX, y: centerY } = getCanvasPoint(viewportCenterX, viewportCenterY);
  const left = Math.max(0, (isFinite(centerX) ? centerX : rw / 2) - 80);
  const top = Math.max(0, (isFinite(centerY) ? centerY : rh / 2) - 80);
  let offset = 0;
  for (const item of items) {
    if (item.type.indexOf('image') !== 0) continue;
    e.preventDefault();
    const file = item.getAsFile();
    if (!file) continue;
    addImageFileAt(file, left + offset, top + offset);
    offset += 24;
  }
}
