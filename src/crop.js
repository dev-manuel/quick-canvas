import { state } from './state.js';
import { canvasEl } from './dom.js';
import { clearResizeHandles, updateResizeHandles } from './resize.js';

const CORNER_SIZE = 24;
const SIDE_LINE_LENGTH = 48;
const SIDE_LINE_THICKNESS = 12;
const MIN_CROP = 24;

let currentCropCancel = null;
let currentCropApply = null;

export function cancelCropIfActive() {
  if (currentCropCancel) {
    currentCropCancel();
    currentCropCancel = null;
    currentCropApply = null;
  }
}

export function applyCropIfActive() {
  if (currentCropApply) {
    currentCropApply();
    currentCropApply = null;
    currentCropCancel = null;
    return true;
  }
  return false;
}

function createHandle(className, cursor) {
  const h = document.createElement('div');
  const isCorner = ['nw', 'ne', 'se', 'sw'].includes(className);
  h.className = `crop-handle crop-handle-${className} ${isCorner ? 'crop-handle-corner' : 'crop-handle-side'}`;
  h.style.cursor = cursor;
  return h;
}

export function showCropForImage(id) {
  const data = state.elements.find((e) => e.id === id && e.type === 'image');
  if (!data) return;
  const el = canvasEl.querySelector(`[data-id="${id}"]`);
  if (!el || !el.classList.contains('image-el')) return;
  const img = el.querySelector('img');
  if (!img) return;

  clearResizeHandles();

  if (!data.originalSrc) data.originalSrc = data.src;
  if (!data.cropRect) data.cropRect = { x: 0, y: 0, w: 1, h: 1 };

  const overlay = document.createElement('div');
  overlay.className = 'crop-inline-overlay';

  const dimTop = document.createElement('div');
  const dimLeft = document.createElement('div');
  const dimRight = document.createElement('div');
  const dimBottom = document.createElement('div');
  dimTop.className = 'crop-dim';
  dimLeft.className = 'crop-dim';
  dimRight.className = 'crop-dim';
  dimBottom.className = 'crop-dim';

  const border = document.createElement('div');
  border.className = 'crop-border';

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

  overlay.appendChild(dimTop);
  overlay.appendChild(dimLeft);
  overlay.appendChild(dimRight);
  overlay.appendChild(dimBottom);
  overlay.appendChild(border);
  Object.values(handles).forEach((h) => overlay.appendChild(h));

  const elW = () => el.offsetWidth;
  const elH = () => el.offsetHeight;

  let crop = { x: 0, y: 0, w: elW(), h: elH() };

  function restoreDisplayToCurrent() {
    img.src = data.src;
    img.width = data.width;
    img.height = data.height;
    el.style.width = data.width + 'px';
    el.style.height = data.height + 'px';
  }

  function switchToOriginalForCrop(origW, origH) {
    img.src = data.originalSrc;
    img.width = origW;
    img.height = origH;
    el.style.width = origW + 'px';
    el.style.height = origH + 'px';
  }

  function clampCrop() {
    const w = elW();
    const h = elH();
    crop.w = Math.max(MIN_CROP, Math.min(w, crop.w));
    crop.h = Math.max(MIN_CROP, Math.min(h, crop.h));
    crop.x = Math.max(0, Math.min(w - crop.w, crop.x));
    crop.y = Math.max(0, Math.min(h - crop.h, crop.y));
  }

  function layout() {
    const w = elW();
    const h = elH();
    clampCrop();
    const { x, y, w: cw, h: ch } = crop;

    dimTop.style.top = '0';
    dimTop.style.left = '0';
    dimTop.style.width = w + 'px';
    dimTop.style.height = y + 'px';

    dimBottom.style.top = y + ch + 'px';
    dimBottom.style.left = '0';
    dimBottom.style.width = w + 'px';
    dimBottom.style.height = h - (y + ch) + 'px';

    dimLeft.style.top = y + 'px';
    dimLeft.style.left = '0';
    dimLeft.style.width = x + 'px';
    dimLeft.style.height = ch + 'px';

    dimRight.style.top = y + 'px';
    dimRight.style.left = x + cw + 'px';
    dimRight.style.width = w - (x + cw) + 'px';
    dimRight.style.height = ch + 'px';

    border.style.left = x + 'px';
    border.style.top = y + 'px';
    border.style.width = cw + 'px';
    border.style.height = ch + 'px';

    const cs = CORNER_SIZE;
    const sl = SIDE_LINE_LENGTH;
    const st = SIDE_LINE_THICKNESS;
    const place = (handle, left, top) => {
      handle.style.left = left + 'px';
      handle.style.top = top + 'px';
    };
    // Corners: L-shape aligned so the corner point sits exactly on the crop border
    place(handles.nw, x, y);
    place(handles.ne, x + cw - cs, y);
    place(handles.se, x + cw - cs, y + ch - cs);
    place(handles.sw, x, y + ch - cs);
    // Sides: short lines centered on each edge
    place(handles.n, x + cw / 2 - sl / 2, y - st / 2);
    place(handles.s, x + cw / 2 - sl / 2, y + ch - st / 2);
    place(handles.e, x + cw - st / 2, y + ch / 2 - sl / 2);
    place(handles.w, x - st / 2, y + ch / 2 - sl / 2);
  }

  let drag = null;

  function startDrag(handleId, clientX, clientY) {
    drag = {
      handle: handleId,
      startX: clientX,
      startY: clientY,
      x: crop.x,
      y: crop.y,
      w: crop.w,
      h: crop.h,
    };
  }

  function moveDrag(clientX, clientY) {
    if (!drag) return;
    const dx = clientX - drag.startX;
    const dy = clientY - drag.startY;
    const w = elW();
    const h = elH();

    let { x, y, w: cw, h: ch } = drag;
    switch (drag.handle) {
      case 'nw':
        x = drag.x + dx;
        y = drag.y + dy;
        cw = drag.w - dx;
        ch = drag.h - dy;
        break;
      case 'n':
        y = drag.y + dy;
        ch = drag.h - dy;
        break;
      case 'ne':
        y = drag.y + dy;
        cw = drag.w + dx;
        ch = drag.h - dy;
        break;
      case 'e':
        cw = drag.w + dx;
        break;
      case 'se':
        cw = drag.w + dx;
        ch = drag.h + dy;
        break;
      case 's':
        ch = drag.h + dy;
        break;
      case 'sw':
        x = drag.x + dx;
        cw = drag.w - dx;
        ch = drag.h + dy;
        break;
      case 'w':
        x = drag.x + dx;
        cw = drag.w - dx;
        break;
    }
    crop = { x, y, w: cw, h: ch };
    clampCrop();
    layout();
  }

  function endDrag() {
    drag = null;
  }

  Object.entries(handles).forEach(([key, handle]) => {
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      startDrag(key, e.clientX, e.clientY);
    });
  });

  document.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
  document.addEventListener('mouseup', endDrag);

  function doApply() {
    const w = elW();
    const h = elH();
    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    const scaleX = nw / w;
    const scaleY = nh / h;
    const sx = Math.round(crop.x * scaleX);
    const sy = Math.round(crop.y * scaleY);
    const sw = Math.round(crop.w * scaleX);
    const sh = Math.round(crop.h * scaleY);

    data.cropRect = { x: sx / nw, y: sy / nh, w: sw / nw, h: sh / nh };

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    const srcImg = new Image();
    srcImg.crossOrigin = 'anonymous';
    srcImg.onload = () => {
      ctx.drawImage(srcImg, sx, sy, sw, sh, 0, 0, sw, sh);
      const dataUrl = canvas.toDataURL('image/png');
      data.src = dataUrl;
      data.width = sw;
      data.height = sh;
      restoreDisplayToCurrent();
      document.removeEventListener('mousemove', moveDrag);
      document.removeEventListener('mouseup', endDrag);
      document.removeEventListener('keydown', onCropKeydown);
      ro.disconnect();
      overlay.remove();
      currentCropCancel = null;
      currentCropApply = null;
      updateResizeHandles();
    };
    srcImg.onerror = () => {};
    srcImg.src = data.originalSrc;
  }

  function doCancel() {
    restoreDisplayToCurrent();
    document.removeEventListener('mousemove', moveDrag);
    document.removeEventListener('mouseup', endDrag);
    document.removeEventListener('keydown', onCropKeydown);
    ro.disconnect();
    overlay.remove();
    currentCropCancel = null;
    currentCropApply = null;
    updateResizeHandles();
  }

  function onCropKeydown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doApply();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      doCancel();
    }
  }
  document.addEventListener('keydown', onCropKeydown);

  const ro = new ResizeObserver(layout);
  ro.observe(el);

  currentCropCancel = doCancel;
  currentCropApply = doApply;

  el.style.position = 'relative';

  el.appendChild(overlay);

  const origImg = new Image();
  origImg.onload = () => {
    const ow = origImg.naturalWidth;
    const oh = origImg.naturalHeight;
    switchToOriginalForCrop(ow, oh);
    const r = data.cropRect;
    crop = { x: r.x * ow, y: r.y * oh, w: r.w * ow, h: r.h * oh };
    clampCrop();
    layout();
  };
  origImg.onerror = () => layout();
  origImg.src = data.originalSrc;
}
