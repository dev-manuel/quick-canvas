import { state, ZOOM_MIN, ZOOM_MAX, ZOOM_STEP } from './state.js';
import { canvasEl, toolSelect, toolText } from './dom.js';
import { updateZoomLayout } from './canvas.js';
import { updateSelectionUI } from './selection.js';
import { updateSelectButtonVisibility } from './toolbar.js';

export function initKeyboard() {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'c') return;
    if (e.key === 't' && !e.ctrlKey && !e.metaKey) {
      const target = e.target;
      if (target.closest('.text-el') || target.closest('.tool-btn')) return;
      state.tool = 'text';
      canvasEl.classList.add('tool-text');
      toolText.classList.add('active');
      toolSelect.classList.remove('active');
      updateSelectButtonVisibility();
    }
    if (e.key === 'Escape') {
      state.selectedIds.clear();
      updateSelectionUI();
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
      e.preventDefault();
      state.zoom = Math.min(ZOOM_MAX, state.zoom + ZOOM_STEP);
      updateZoomLayout();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === '-') {
      e.preventDefault();
      state.zoom = Math.max(ZOOM_MIN, state.zoom - ZOOM_STEP);
      updateZoomLayout();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === '0') {
      e.preventDefault();
      state.zoom = 1;
      updateZoomLayout();
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (document.activeElement?.contentEditable === 'true' || document.activeElement?.closest?.('.text-el')) return;
      e.preventDefault();
      if (state.selectedIds.size) {
        state.selectedIds.forEach((id) => {
          const data = state.elements.find((x) => x.id === id);
          if (!data) return;
          const dom = canvasEl.querySelector(`[data-id="${id}"]`);
          if (dom) dom.remove();
          state.elements = state.elements.filter((x) => x.id !== id);
        });
        state.selectedIds.clear();
      } else if (state.elements.length > 0) {
        state.elements.forEach((data) => {
          const dom = canvasEl.querySelector(`[data-id="${data.id}"]`);
          if (dom) dom.remove();
        });
        state.elements = [];
        state.selectedIds.clear();
      }
      updateSelectionUI();
    }
  });
}
