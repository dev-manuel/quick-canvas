import { state } from './state.js';
import { canvasEl, canvasZoomEl, canvasWrapEl } from './dom.js';

export function getCanvasRect() {
  return canvasWrapEl.getBoundingClientRect();
}

export function getCanvasPoint(clientX, clientY) {
  const r = getCanvasRect();
  const zoom = state.zoom;
  return {
    x: (clientX - r.left + canvasWrapEl.scrollLeft) / zoom,
    y: (clientY - r.top + canvasWrapEl.scrollTop) / zoom,
  };
}

function getLogicalCanvasSize() {
  const vw = canvasWrapEl.clientWidth || 800;
  const vh = canvasWrapEl.clientHeight || 600;
  const z = state.zoom;
  const minW = vw / z;
  const minH = vh / z;
  let w = Math.max(minW, state.logicalCanvasWidth);
  let h = Math.max(minH, state.logicalCanvasHeight);
  for (const el of state.elements) {
    const right = el.left + (el.width || 0) + 80;
    const bottom = el.top + (el.height || 0) + 80;
    w = Math.max(w, right);
    h = Math.max(h, bottom);
  }
  return { w, h };
}

export function updateZoomLayout() {
  const { w, h } = getLogicalCanvasSize();
  state.logicalCanvasWidth = w;
  state.logicalCanvasHeight = h;
  const z = state.zoom;
  canvasZoomEl.style.width = w * z + 'px';
  canvasZoomEl.style.height = h * z + 'px';
  canvasEl.style.width = w + 'px';
  canvasEl.style.height = h + 'px';
  canvasEl.style.transform = z === 1 ? 'none' : `scale(${z})`;
  canvasEl.style.transformOrigin = '0 0';
}
