import { state } from './state.js';
import { canvasEl, toolSelect, toolText } from './dom.js';
import { getCanvasPoint } from './canvas.js';
import { createTextElement } from './elements.js';
import { updateSelectionUI } from './selection.js';
import { cancelCropIfActive, applyCropIfActive, showCropForImage } from './crop.js';

export function updateSelectButtonVisibility() {
  toolSelect.style.display = state.tool === 'select' ? 'none' : 'inline-flex';
}

export function initToolbar() {
  function canvasClick(e) {
    if (!e.target.closest('#canvas-wrap')) return;
    if (e.target.closest('.canvas-element')) return;
    if (state.tool === 'text') {
      const { x, y } = getCanvasPoint(e.clientX, e.clientY);
      createTextElement(x, y);
      state.tool = 'select';
      canvasEl.classList.remove('tool-text');
      toolSelect.classList.add('active');
      toolText.classList.remove('active');
      updateSelectButtonVisibility();
    } else {
      if (applyCropIfActive()) return;
      cancelCropIfActive();
      state.selectedIds.clear();
      updateSelectionUI();
    }
  }

  toolSelect.addEventListener('click', () => {
    state.tool = 'select';
    canvasEl.classList.remove('tool-text');
    toolSelect.classList.add('active');
    toolText.classList.remove('active');
    updateSelectButtonVisibility();
  });

  toolText.addEventListener('click', () => {
    if (state.tool === 'text') {
      state.tool = 'select';
      canvasEl.classList.remove('tool-text');
      toolSelect.classList.add('active');
      toolText.classList.remove('active');
    } else {
      state.tool = 'text';
      canvasEl.classList.add('tool-text');
      toolText.classList.add('active');
      toolSelect.classList.remove('active');
    }
    updateSelectButtonVisibility();
  });

  canvasEl.addEventListener('dblclick', (e) => {
    const el = e.target.closest('.canvas-element.image-el');
    if (el) {
      e.preventDefault();
      showCropForImage(el.dataset.id);
    }
  });

  canvasEl.addEventListener('click', canvasClick);
  toolSelect.classList.add('active');
  updateSelectButtonVisibility();
}
