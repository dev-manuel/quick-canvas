import { state, DRAG_THRESHOLD_PX } from './state.js';
import { canvasEl } from './dom.js';
import { selectOnly, addSelection, updateSelectionUI } from './selection.js';

export function startDrag(e, id) {
  if (state.tool !== 'select') return;
  const targets = [...state.selectedIds];
  const elements = state.elements.filter((x) => targets.includes(x.id));
  const startX = e.clientX;
  const startY = e.clientY;
  const startLeft = elements.map((x) => x.left);
  const startTop = elements.map((x) => x.top);
  function move(ev) {
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    elements.forEach((el, i) => {
      el.left = startLeft[i] + dx;
      el.top = startTop[i] + dy;
      const dom = canvasEl.querySelector(`[data-id="${el.id}"]`);
      if (dom) {
        dom.style.left = el.left + 'px';
        dom.style.top = el.top + 'px';
      }
    });
  }
  function up() {
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
  }
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
}

export function setupElementListeners(el, id) {
  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.tool === 'text') return;
    if (!state.selectedIds.has(id)) {
      if (!e.shiftKey) selectOnly(id);
      else addSelection(id);
    }
    const data = state.elements.find((x) => x.id === id);
    const isText = data?.type === 'text';
    if (isText) {
      const startX = e.clientX;
      const startY = e.clientY;
      let didDrag = false;
      function move(ev) {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!didDrag && (Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX)) {
          didDrag = true;
          document.removeEventListener('mousemove', move);
          document.removeEventListener('mouseup', up);
          startDrag({ ...e, clientX: startX, clientY: startY }, id);
        }
      }
      function up() {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        if (!didDrag) {
          el.focus();
          const sel = window.getSelection();
          if (sel) {
            sel.selectAllChildren(el);
            sel.collapseToEnd();
          }
        }
      }
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up, { once: true });
    } else {
      startDrag(e, id);
    }
  });
}
