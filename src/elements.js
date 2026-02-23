import { state, genId } from './state.js';
import { canvasEl } from './dom.js';
import { updateZoomLayout } from './canvas.js';
import { selectOnly } from './selection.js';
import { setupElementListeners } from './drag.js';

export function syncTextSize(el, id) {
  const data = state.elements.find((e) => e.id === id);
  if (!data) return;
  const rect = el.getBoundingClientRect();
  const zoom = state.zoom || 1;
  const logicalW = Math.max(80, rect.width / zoom);
  const logicalH = Math.max(24, rect.height / zoom);
  data.width = logicalW;
  data.height = logicalH;
  el.style.width = logicalW + 'px';
  el.style.height = logicalH + 'px';
}

export function createImageElement(src, width, height, left, top) {
  const id = genId();
  const el = document.createElement('div');
  el.className = 'canvas-element image-el';
  el.dataset.id = id;
  el.style.left = left + 'px';
  el.style.top = top + 'px';
  el.style.width = width + 'px';
  el.style.height = height + 'px';
  const img = document.createElement('img');
  img.src = src;
  img.width = width;
  img.height = height;
  el.appendChild(img);
  state.elements.push({ id, type: 'image', left, top, width, height, src, originalSrc: src, cropRect: { x: 0, y: 0, w: 1, h: 1 } });
  canvasEl.appendChild(el);
  selectOnly(id);
  setupElementListeners(el, id);
  updateZoomLayout();
  return id;
}

export function createTextElement(left, top, content = 'Text') {
  const id = genId();
  const el = document.createElement('div');
  el.className = 'canvas-element text-el';
  el.dataset.id = id;
  el.contentEditable = true;
  el.textContent = content;
  el.style.left = left + 'px';
  el.style.top = top + 'px';
  el.style.width = '120px';
  el.style.height = '28px';
  state.elements.push({ id, type: 'text', left, top, width: 120, height: 28, content, fontSize: 16 });
  canvasEl.appendChild(el);
  selectOnly(id);
  el.focus();
  setupElementListeners(el, id);
  syncTextSize(el, id);
  el.addEventListener('input', () => {
    syncTextSize(el, id);
    const d = state.elements.find((e) => e.id === id);
    if (d) d.content = el.textContent || '';
  });
  updateZoomLayout();
  return id;
}

export function addImageDataUrlAt(dataUrl, left, top) {
  const img = new Image();
  img.onload = () => {
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    const max = 400;
    if (w > max || h > max) {
      if (w > h) {
        h = (h / w) * max;
        w = max;
      } else {
        w = (w / h) * max;
        h = max;
      }
    }
    createImageElement(dataUrl, w, h, left, top);
  };
  img.onerror = () => {};
  img.src = dataUrl;
}

export function addImageFileAt(file, left, top) {
  const reader = new FileReader();
  reader.onload = () => {
    addImageDataUrlAt(reader.result, left, top);
  };
  reader.readAsDataURL(file);
}
