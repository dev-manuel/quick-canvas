import { state } from './state.js';
import { canvasEl, canvasWrapEl } from './dom.js';

/** Get each element’s logical rect (left, top, width, height) from DOM and global bounds. */
function getElementRectsFromDOM() {
  const zoom = state.zoom || 1;
  const wrapRect = canvasWrapEl.getBoundingClientRect();
  const scrollLeft = canvasWrapEl.scrollLeft;
  const scrollTop = canvasWrapEl.scrollTop;
  const rects = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const data of state.elements) {
    const el = canvasEl.querySelector(`[data-id="${data.id}"]`);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const left = (r.left - wrapRect.left + scrollLeft) / zoom;
    const top = (r.top - wrapRect.top + scrollTop) / zoom;
    const right = (r.right - wrapRect.left + scrollLeft) / zoom;
    const bottom = (r.bottom - wrapRect.top + scrollTop) / zoom;
    const width = right - left;
    const height = bottom - top;
    rects.push({ id: data.id, left, top, width, height });
    minX = Math.min(minX, left);
    minY = Math.min(minY, top);
    maxX = Math.max(maxX, right);
    maxY = Math.max(maxY, bottom);
  }
  return { rects, minX, minY, maxX, maxY };
}

export async function copyEntireCanvasToClipboard() {
  if (state.elements.length === 0) return false;
  const { rects, minX, minY, maxX, maxY } = getElementRectsFromDOM();
  if (minX === Infinity || rects.length === 0) return false;
  const w = Math.round(maxX - minX);
  const h = Math.round(maxY - minY);
  if (w <= 0 || h <= 0) return false;
  const rectById = Object.fromEntries(rects.map((r) => [r.id, r]));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  for (const data of state.elements) {
    const box = rectById[data.id];
    if (!box) continue;
    const dx = box.left - minX;
    const dy = box.top - minY;
    if (data.type === 'image') {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = data.src;
      });
      ctx.drawImage(img, dx, dy, box.width, box.height);
    } else if (data.type === 'text') {
      const dom = canvasEl.querySelector(`[data-id="${data.id}"]`);
      const text = dom ? dom.textContent || data.content || '' : (data.content || '');
      if (!text.trim()) continue;
      ctx.save();
      ctx.font = '16px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#000';
      const x = dx;
      const y = dy + 16;
      const lines = String(text).split(/\n/);
      const lineHeight = 18;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x, y + i * lineHeight);
      }
      ctx.restore();
    }
  }
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob || blob.size === 0) { resolve(false); return; }
      let savedText = null;
      try {
        const mod = await import('@tauri-apps/plugin-clipboard-manager');
        savedText = await mod.readText();
      } catch (_) {}
      const getBase64 = () => new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => {
          const dataUrl = r.result;
          const base64 = typeof dataUrl === 'string' && dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          res(base64);
        };
        r.onerror = rej;
        r.readAsDataURL(blob);
      });
      const restoreClipboard = async () => {
        if (savedText != null) {
          try {
            const { writeText } = await import('@tauri-apps/plugin-clipboard-manager');
            await writeText(savedText);
          } catch (_) {}
        }
      };
      (async () => {
        let ok = false;
        try {
          if (typeof window.__TAURI_INTERNALS__ !== 'undefined' || typeof window.__TAURI__ !== 'undefined') {
            const { invoke } = await import('@tauri-apps/api/core');
            const base64 = await getBase64();
            await invoke('write_clipboard_png', { base64Png: base64 });
            ok = true;
          } else {
            const clip = navigator.clipboard;
            if (clip?.write) {
              await clip.write([new ClipboardItem({ 'image/png': blob })]);
              ok = true;
            }
          }
        } catch (e) {
          console.warn('[copy] failed:', e);
        }
        if (!ok) await restoreClipboard();
        resolve(ok);
      })();
    }, 'image/png');
  });
}
