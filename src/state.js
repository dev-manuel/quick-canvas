export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.25;
export const ZOOM_STEP_WHEEL = 0.03;
export const DRAG_THRESHOLD_PX = 5;

export const state = {
  tool: 'select',
  elements: [],
  selectedIds: new Set(),
  nextId: 1,
  drag: null,
  zoom: 1,
  logicalCanvasWidth: 0,
  logicalCanvasHeight: 0,
};

export function genId() {
  return 'el-' + state.nextId++;
}
