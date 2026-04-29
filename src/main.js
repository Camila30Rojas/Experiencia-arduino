import './style.css';
import { CONFIG, SHAPES, STYLES } from './config.js';
import { createArduinoClient } from './api/arduinoClient.js';
import { createRenderer } from './core/render.js';
import { createDrawingState, createShape, pushPoint } from './core/drawing.js';
import { accelerometerShakeLevel, joystickToCanvas, normalizeSensorFrame } from './core/sensors.js';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="shell">
    <header class="hero">
      <p class="eyebrow">Experiencia interactiva con Arduino Esplora</p>
      <h1>Arte en tiempo real con datos reales</h1>
      <p class="subtitle">La app usa como fuente principal el servicio público de sensores. Joystick para mover, luz para modular el color y micrófono para disparar nuevas formas. Si no hay conexión, entra en modo demo.</p>
      <div class="hero-actions">
        <button id="add-shape" class="primary">Agregar forma</button>
        <button id="clear-canvas" class="secondary">Limpiar</button>
        <button id="toggle-demo" class="secondary">Activar demo</button>
        <button id="download-png" class="secondary">Descargar PNG</button>
      </div>
    </header>

    <section class="grid">
      <article class="panel canvas-panel">
        <div class="panel-header">
          <div>
            <h2>Canvas</h2>
            <p>Arrastra con el joystick o usa el mouse para probar la escena.</p>
          </div>
          <div id="connection-pill" class="pill">Conectando...</div>
        </div>
        <canvas id="canvas"></canvas>
      </article>

      <aside class="panel controls-panel">
        <div class="panel-header"><h2>Controles</h2></div>
        <label>
          Forma
          <select id="shape-select"></select>
        </label>
        <label>
          Estilo
          <select id="style-select"></select>
        </label>
        <label>
          Puntaje de evaluación
          <output id="score-output">--</output>
        </label>
        <div class="sensor-grid">
          <div><span>Joystick X</span><strong id="joy-x">0</strong></div>
          <div><span>Joystick Y</span><strong id="joy-y">0</strong></div>
          <div><span>Luz</span><strong id="light-value">0</strong></div>
          <div><span>Micrófono</span><strong id="mic-value">0</strong></div>
        </div>
        <p class="help">La implementación inicial prioriza el flujo visual. La evaluación ML y el feedback se agregan en la siguiente iteración.</p>
      </aside>
    </section>
  </main>
`;

const canvas = document.querySelector('#canvas');
const connectionPill = document.querySelector('#connection-pill');
const shapeSelect = document.querySelector('#shape-select');
const styleSelect = document.querySelector('#style-select');
const scoreOutput = document.querySelector('#score-output');
const joyX = document.querySelector('#joy-x');
const joyY = document.querySelector('#joy-y');
const lightValue = document.querySelector('#light-value');
const micValue = document.querySelector('#mic-value');
const addShapeButton = document.querySelector('#add-shape');
const clearCanvasButton = document.querySelector('#clear-canvas');
const toggleDemoButton = document.querySelector('#toggle-demo');
const downloadPngButton = document.querySelector('#download-png');

SHAPES.forEach((shape) => {
  const option = document.createElement('option');
  option.value = shape;
  option.textContent = shape;
  shapeSelect.appendChild(option);
});

STYLES.forEach((style) => {
  const option = document.createElement('option');
  option.value = style;
  option.textContent = style;
  styleSelect.appendChild(option);
});

const state = {
  ...createDrawingState(),
  sensors: normalizeSensorFrame(),
  cursor: null,
  useDemo: false,
  score: 0,
  hasInitialFigure: false,
  lastMicValue: 0,
  shake: 0,
  shakeIntensity: 0,
  lastJoystickSpawnAt: 0,
  lastJoystickMagnitude: 0,
};

state.activeShape = shapeSelect.value = SHAPES[0];
state.activeStyle = styleSelect.value = STYLES[0];

const renderer = createRenderer(canvas);

let client = null;

function bootClient(useDemo) {
  if (client) client.stop();

  client = createArduinoClient({
    useDemo,
  onStatus(status) {
    const sourceText = status.source === 'ws' ? 'WebSocket' : status.source === 'rest' ? 'REST' : 'Demo';
    connectionPill.textContent = status.connected ? `Conectado vía ${sourceText}` : `Sin conexión, usando ${sourceText}`;
    connectionPill.dataset.state = status.connected ? 'ok' : 'warn';
  },
  onFrame(frame) {
    const sensors = normalizeSensorFrame(frame);
    state.sensors = sensors;
    state.shakeIntensity = Math.max(state.shakeIntensity, accelerometerShakeLevel(sensors.acelerometro));
    joyX.textContent = String(sensors.joystick.x);
    joyY.textContent = String(sensors.joystick.y);
    lightValue.textContent = String(sensors.luz);
    micValue.textContent = String(sensors.microfono);
    state.cursor = joystickToCanvas(sensors.joystick, canvas.clientWidth, canvas.clientHeight);
    const joystickMagnitude = Math.sqrt((sensors.joystick.x * sensors.joystick.x) + (sensors.joystick.y * sensors.joystick.y));
    const joystickMoved = joystickMagnitude > 120 && Math.abs(joystickMagnitude - state.lastJoystickMagnitude) > 24;
    const now = Date.now();

    if (!state.hasInitialFigure && state.cursor) {
      state.shapes.unshift(createShape(state.activeShape, state.cursor.x, state.cursor.y, 54, state.activeStyle, sensors.luz));
      state.hasInitialFigure = true;
    }

    if (joystickMoved && now - state.lastJoystickSpawnAt > 220 && state.cursor) {
      state.shapes.unshift(createShape(state.activeShape, state.cursor.x, state.cursor.y, 46, state.activeStyle, sensors.luz));
      state.lastJoystickSpawnAt = now;
    }

    if (sensors.microfono > CONFIG.MIC_THRESHOLD && sensors.microfono > state.lastMicValue + 120) {
      const shape = createShape(state.activeShape, state.cursor.x, state.cursor.y, 42, state.activeStyle, sensors.luz);
      state.shapes.unshift(shape);
      state.score = Math.min(100, state.score + 8);
      scoreOutput.textContent = `${state.score}%`;
    }

    if (state.points.length < 120) {
      pushPoint(state, { x: state.cursor.x, y: state.cursor.y });
    }

    state.lastMicValue = sensors.microfono;
    state.lastJoystickMagnitude = joystickMagnitude;
  },
  });

  client.start();
}

bootClient(false);

shapeSelect.addEventListener('change', () => {
  state.activeShape = shapeSelect.value;
});

styleSelect.addEventListener('change', () => {
  state.activeStyle = styleSelect.value;
});

addShapeButton.addEventListener('click', () => {
  const centerX = canvas.clientWidth / 2;
  const centerY = canvas.clientHeight / 2;
  state.shapes.unshift(createShape(state.activeShape, centerX, centerY, 48, state.activeStyle, state.sensors.luz));
});

clearCanvasButton.addEventListener('click', () => {
  state.shapes = [];
  state.points = [];
  state.score = 0;
  state.hasInitialFigure = false;
  scoreOutput.textContent = '--';
});

toggleDemoButton.addEventListener('click', () => {
  state.useDemo = !state.useDemo;
  toggleDemoButton.textContent = state.useDemo ? 'Usar servicio' : 'Activar demo';
  bootClient(state.useDemo);
});

downloadPngButton.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `experiencia-arduino-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

let dragging = false;
canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  const rect = canvas.getBoundingClientRect();
  state.points.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const rect = canvas.getBoundingClientRect();
  state.points.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
});

window.addEventListener('pointerup', () => {
  dragging = false;
});

window.addEventListener('resize', () => renderer.resize());
renderer.resize();

function updateShake() {
  state.shake = state.shake * 0.82 + state.shakeIntensity * 0.18;
  state.shakeIntensity *= 0.72;
  if (state.shake < 0.01) state.shake = 0;
  if (state.shakeIntensity < 0.01) state.shakeIntensity = 0;
}

function frame() {
  updateShake();
  renderer.render(state);
  window.requestAnimationFrame(frame);
}

frame();
