import { state } from './state.js';
import { canvasEl } from './dom.js';
import { updateResizeHandles } from './resize.js';

export function selectOnly(id) {
  state.selectedIds.clear();
  state.selectedIds.add(id);
  updateSelectionUI();
}

export function addSelection(id) {
  state.selectedIds.add(id);
  updateSelectionUI();
}

export function updateSelectionUI() {
  canvasEl.querySelectorAll('.canvas-element').forEach((el) => {
    el.classList.toggle('selected', state.selectedIds.has(el.dataset.id));
  });
  updateResizeHandles();
}
