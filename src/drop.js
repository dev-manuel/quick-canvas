import { state } from './state.js';
import { canvasWrapEl } from './dom.js';
import { getCanvasPoint } from './canvas.js';
import { addImageDataUrlAt, addImageFileAt } from './elements.js';

export function handleFileDropPayload(payload) {
  const paths = payload?.paths;
  if (!paths?.length) return;
  const imageExt = /\.(png|jpe?g|gif|webp|bmp)$/i;
  const imagePaths = paths.filter((p) => typeof p === 'string' && imageExt.test(p));
  if (imagePaths.length === 0) return;
  const pos = payload.position;
  let x, y;
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
    const pt = getCanvasPoint(pos.x, pos.y);
    x = pt.x;
    y = pt.y;
  } else {
    x = (canvasWrapEl.scrollLeft + canvasWrapEl.clientWidth / 2) / state.zoom - 40;
    y = (canvasWrapEl.scrollTop + canvasWrapEl.clientHeight / 2) / state.zoom - 40;
  }
  (async () => {
    const { invoke } = await import('@tauri-apps/api/core');
    for (let i = 0; i < imagePaths.length; i++) {
      try {
        const dataUrl = await invoke('read_file_as_data_url', { path: imagePaths[i] });
        addImageDataUrlAt(dataUrl, x + i * 24, y + i * 24);
      } catch (e) {
        console.warn('[drop] read_file_as_data_url failed', e);
      }
    }
  })();
}

export function initDrop() {
  canvasWrapEl.addEventListener('dragover', (e) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    canvasWrapEl.classList.add('drag-over');
  });

  canvasWrapEl.addEventListener('dragleave', (e) => {
    if (!canvasWrapEl.contains(e.relatedTarget)) canvasWrapEl.classList.remove('drag-over');
  });

  canvasWrapEl.addEventListener('drop', (e) => {
    canvasWrapEl.classList.remove('drag-over');
    if (!e.dataTransfer.files?.length) return;
    e.preventDefault();
    const { x, y } = getCanvasPoint(e.clientX, e.clientY);
    const imageFiles = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    imageFiles.forEach((file, i) => {
      addImageFileAt(file, x + i * 24, y + i * 24);
    });
  });

  (async () => {
    if (typeof window.__TAURI_INTERNALS__ === 'undefined' && typeof window.__TAURI__ === 'undefined') return;
    try {
      const { listen } = await import('@tauri-apps/api/event');
      await listen('quick-canvas://file-drop', (event) => {
        canvasWrapEl.classList.remove('drag-over');
        handleFileDropPayload(event.payload);
      });
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();
      await win.onDragDropEvent((event) => {
        const payload = event.payload;
        if (payload.type === 'enter' || payload.type === 'over') canvasWrapEl.classList.add('drag-over');
        else if (payload.type === 'leave' || payload.type === 'drop') canvasWrapEl.classList.remove('drag-over');
      });
    } catch (e) {
      console.warn('[drop] Tauri drag-drop init failed', e);
    }
  })();
}
