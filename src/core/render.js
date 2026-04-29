import { lightToAlpha } from './sensors.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function drawBackground(width, height) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(0.55, '#111827');
    gradient.addColorStop(1, '#1f2937');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawShapes(shapes) {
    shapes.forEach((shape) => {
      ctx.save();
      ctx.globalAlpha = shape.alpha;
      ctx.translate(shape.x, shape.y);
      ctx.strokeStyle = shape.style === 'lapiz' ? '#f8fafc' : '#c084fc';
      ctx.fillStyle = shape.style === 'lapiz' ? 'rgba(248,250,252,0.05)' : 'rgba(192,132,252,0.16)';
      ctx.lineWidth = shape.style === 'lapiz' ? 2 : 4;
      ctx.shadowBlur = shape.style === 'acuarela' ? 18 : 0;
      ctx.shadowColor = shape.style === 'acuarela' ? 'rgba(96,165,250,0.35)' : 'transparent';

      if (shape.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, shape.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (shape.shape === 'square') {
        ctx.fillRect(-shape.scale, -shape.scale, shape.scale * 2, shape.scale * 2);
        ctx.strokeRect(-shape.scale, -shape.scale, shape.scale * 2, shape.scale * 2);
      } else if (shape.shape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -shape.scale);
        ctx.lineTo(shape.scale, shape.scale);
        ctx.lineTo(-shape.scale, shape.scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (shape.shape === 'line') {
        ctx.beginPath();
        ctx.moveTo(-shape.scale, 0);
        ctx.lineTo(shape.scale, 0);
        ctx.stroke();
      } else if (shape.shape === 'star') {
        drawStar(ctx, 0, 0, 5, shape.scale * 0.4, shape.scale);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    });
  }

  function drawTrail(points, style, luz) {
    if (points.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = style === 'lapiz' ? '#f8fafc' : '#93c5fd';
    ctx.shadowBlur = style === 'acuarela' ? 14 : 0;
    ctx.shadowColor = 'rgba(96,165,250,0.30)';
    ctx.globalAlpha = lightToAlpha(luz);
    ctx.lineWidth = style === 'lapiz' ? 1.8 : 5;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      const point = points[index];
      ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawCursor(point) {
    if (!point) return;
    ctx.save();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(point.x, point.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render(state) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const shakeX = state.shake ? randomOffset(state.shake) : 0;
    const shakeY = state.shake ? randomOffset(state.shake) : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawBackground(width, height);
    drawTrail(state.points, state.activeStyle, state.sensors.luz);
    drawShapes(state.shapes);
    drawCursor(state.cursor);
    ctx.restore();
  }

  return { resize, render };
}

function randomOffset(intensity) {
  return (Math.random() * 2 - 1) * intensity * 16;
}

function drawStar(ctx, x, y, points, innerRadius, outerRadius) {
  let rotation = Math.PI / 2 * 3;
  const step = Math.PI / points;
  ctx.beginPath();
  ctx.moveTo(x, y - outerRadius);
  for (let i = 0; i < points; i += 1) {
    ctx.lineTo(x + Math.cos(rotation) * outerRadius, y + Math.sin(rotation) * outerRadius);
    rotation += step;
    ctx.lineTo(x + Math.cos(rotation) * innerRadius, y + Math.sin(rotation) * innerRadius);
    rotation += step;
  }
  ctx.lineTo(x, y - outerRadius);
  ctx.closePath();
}
