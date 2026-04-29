import { lightToAlpha } from './sensors.js';

export function createDrawingState() {
  return {
    shapes: [],
    points: [],
    activeShape: 'circle',
    activeStyle: 'acuarela',
    score: null,
  };
}

export function createShape(shape, x, y, scale, style, luz) {
  return {
    id: crypto.randomUUID(),
    shape,
    x,
    y,
    scale,
    style,
    alpha: lightToAlpha(luz),
    createdAt: Date.now(),
  };
}

export function pushPoint(state, point, limit = 140) {
  state.points.push(point);
  if (state.points.length > limit) state.points.shift();
}
