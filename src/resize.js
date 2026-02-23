import { state } from './state.js';
import { canvasEl } from './dom.js';
import { getCanvasPoint } from './canvas.js';
import { updateZoomLayout } from './canvas.js';

const HANDLE_SIZE = 20;
const MIN_SIZE = 20;
const MIN_FONT_SIZE = 8;
const MAX_FONT_SIZE = 120;

let currentOverlayEl = null;

function createHandle(className, cursor) {
  const h = document.createElement('div');
  h.className = `resize-handle resize-handle-${className}`;
  h.style.cursor = cursor;
  return h;
}

function removeResizeOverlay() {
  if (currentOverlayEl) {
    const overlay = currentOverlayEl.querySelector('.resize-handles-overlay');
    if (overlay) {
      if (overlay._cleanup) overlay._cleanup();
      if (overlay._ro) overlay._ro.disconnect();
      overlay.remove();
    }
    currentOverlayEl = null;
  }
}

export function updateResizeHandles() {
  removeResizeOverlay();
  if (state.selectedIds.size !== 1) return;

  const id = [...state.selectedIds][0];
  const data = state.elements.find((e) => e.id === id);
  if (!data || (data.type !== 'image' && data.type !== 'text')) return;

  const el = canvasEl.querySelector(`[data-id="${id}"]`);
  if (!el) return;
  if (data.type === 'image' && el.querySelector('.crop-inline-overlay')) return;

  const overlay = document.createElement('div');
  overlay.className = 'resize-handles-overlay';

  const handles = {
    nw: createHandle('nw', 'nwse-resize'),
    n: createHandle('n', 'ns-resize'),
    ne: createHandle('ne', 'nesw-resize'),
    e: createHandle('e', 'ew-resize'),
    se: createHandle('se', 'nwse-resize'),
    s: createHandle('s', 'ns-resize'),
    sw: createHandle('sw', 'nesw-resize'),
    w: createHandle('w', 'ew-resize'),
  };

  Object.values(handles).forEach((h) => overlay.appendChild(h));

  const elW = () => el.offsetWidth;
  const elH = () => el.offsetHeight;

  function layout() {
    const w = elW();
    const h = elH();
    const hs = HANDLE_SIZE / 2;
    const place = (handle, left, top) => {
      handle.style.left = (left - hs) + 'px';
      handle.style.top = (top - hs) + 'px';
    };
    place(handles.nw, 0, 0);
    place(handles.n, w / 2, 0);
    place(handles.ne, w, 0);
    place(handles.e, w, h / 2);
    place(handles.se, w, h);
    place(handles.s, w / 2, h);
    place(handles.sw, 0, h);
    place(handles.w, 0, h / 2);
  }

  let drag = null;

  function startResize(handleId, clientX, clientY) {
    const pt = getCanvasPoint(clientX, clientY);
    drag = {
      handle: handleId,
      startX: pt.x,
      startY: pt.y,
      left: data.left,
      top: data.top,
      width: data.width || elW(),
      height: data.height || elH(),
      fontSize: data.type === 'text' ? (data.fontSize || parseFloat(getComputedStyle(el).fontSize) || 16) : null,
    };
  }

  function moveResize(clientX, clientY) {
    if (!drag) return;
    const pt = getCanvasPoint(clientX, clientY);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;

    let { left, top, width, height } = drag;
    const dw = Math.max(MIN_SIZE, width);
    const dh = Math.max(MIN_SIZE, height);

    switch (drag.handle) {
      case 'nw':
        left = drag.left + dx;
        top = drag.top + dy;
        width = dw - dx;
        height = dh - dy;
        break;
      case 'n':
        top = drag.top + dy;
        height = dh - dy;
        break;
      case 'ne':
        top = drag.top + dy;
        width = dw + dx;
        height = dh - dy;
        break;
      case 'e':
        width = dw + dx;
        break;
      case 'se':
        width = dw + dx;
        height = dh + dy;
        break;
      case 's':
        height = dh + dy;
        break;
      case 'sw':
        left = drag.left + dx;
        width = dw - dx;
        height = dh + dy;
        break;
      case 'w':
        left = drag.left + dx;
        width = dw - dx;
        break;
    }

    width = Math.max(MIN_SIZE, width);
    height = Math.max(MIN_SIZE, height);

    data.left = left;
    data.top = top;
    data.width = width;
    data.height = height;

    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.width = width + 'px';
    el.style.height = height + 'px';

    if (data.type === 'image') {
      const img = el.querySelector('img');
      if (img) {
        img.width = width;
        img.height = height;
      }
    } else if (data.type === 'text' && drag.fontSize != null) {
      const scale = height / (drag.height || 1);
      const newFontSize = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, Math.round(drag.fontSize * scale)));
      data.fontSize = newFontSize;
      el.style.fontSize = newFontSize + 'px';
    }

    layout();
    updateZoomLayout();
  }

  function endResize() {
    drag = null;
  }

  Object.entries(handles).forEach(([key, handle]) => {
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      startResize(key, e.clientX, e.clientY);
    });
  });

  const moveHandler = (e) => moveResize(e.clientX, e.clientY);
  document.addEventListener('mousemove', moveHandler);
  document.addEventListener('mouseup', endResize);

  overlay._cleanup = () => {
    document.removeEventListener('mousemove', moveHandler);
    document.removeEventListener('mouseup', endResize);
  };

  el.style.position = 'relative';
  el.appendChild(overlay);
  currentOverlayEl = el;
  layout();

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  overlay._ro = ro;
}

export function clearResizeHandles() {
  removeResizeOverlay();
}
