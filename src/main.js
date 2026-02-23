import { state, ZOOM_MIN, ZOOM_MAX, ZOOM_STEP_WHEEL } from './state.js';
import { canvasWrapEl } from './dom.js';
import { updateZoomLayout } from './canvas.js';
import { copyEntireCanvasToClipboard } from './copy.js';
import { pasteHandler } from './paste.js';
import { initToolbar } from './toolbar.js';
import { initKeyboard } from './keyboard.js';
import { initDrop } from './drop.js';
import { showCropForImage } from './crop.js';

function initCopy() {
  document.addEventListener(
    'copy',
    (e) => {
      const inEditor = document.activeElement?.contentEditable === 'true' || document.activeElement?.closest?.('.text-el');
      if (!inEditor && state.elements.length > 0) {
        e.preventDefault();
        copyEntireCanvasToClipboard().catch((err) => console.error('[copy] error', err));
      }
    },
    true
  );
}

function initZoom() {
  updateZoomLayout();
  window.addEventListener('resize', () => updateZoomLayout());
  canvasWrapEl.addEventListener(
    'wheel',
    (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -ZOOM_STEP_WHEEL : ZOOM_STEP_WHEEL;
      state.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, state.zoom + delta));
      updateZoomLayout();
    },
    { passive: false }
  );
}

function initContextMenu() {
  document.addEventListener('contextmenu', (e) => {
    const el = e.target.closest('.canvas-element');
    if (!el || !state.selectedIds.has(el.dataset.id)) return;
    e.preventDefault();
    const id = el.dataset.id;
    const data = state.elements.find((x) => x.id === id);
    if (data?.type === 'image') showCropForImage(id);
  });
}

document.addEventListener('paste', pasteHandler);
initCopy();
initToolbar();
initKeyboard();
initDrop();
initZoom();
initContextMenu();

// Transparent window: clear webview background so macOS desktop shows through
(async () => {
  if (typeof window.__TAURI_INTERNALS__ === 'undefined' && typeof window.__TAURI__ === 'undefined') return;
  try {
    const { getCurrentWebview } = await import('@tauri-apps/api/webview');
    await getCurrentWebview().setBackgroundColor(null);
  } catch (_) {}
})();
