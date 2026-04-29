import { CONFIG } from '../config.js';

function createDemoSensorFrame(index = 0) {
  const base = Math.sin(index / 18);
  const light = Math.round(500 + 400 * Math.sin(index / 40));

  return {
    joystick: {
      x: Math.round(180 * Math.sin(index / 16)),
      y: Math.round(180 * Math.cos(index / 22)),
    },
    luz: Math.max(CONFIG.LIGHT_MIN, Math.min(CONFIG.LIGHT_MAX, light)),
    temperatura: Math.round(24 + 2 * Math.sin(index / 55)),
    slider: Math.round((base + 1) * 511),
    acelerometro: {
      x: Math.round(180 * Math.sin(index / 12)),
      y: Math.round(180 * Math.cos(index / 12)),
      z: 196,
    },
    botones: {
      btn1: index % 60 < 5 ? 1 : 0,
      btn2: 0,
      btn3: 0,
      btn4: 0,
    },
    microfono: index % 45 < 3 ? 700 : 120,
    timestamp: new Date().toISOString(),
  };
}

export function createArduinoClient({ onFrame, onStatus, useDemo = true } = {}) {
  let ws = null;
  let stopped = false;
  let demoTimer = null;
  let pollTimer = null;
  let demoIndex = 0;

  const emitStatus = (status) => {
    onStatus?.(status);
  };

  const startDemo = () => {
    emitStatus({ connected: true, source: 'demo' });
    const tick = () => {
      if (stopped) return;
      demoIndex += 1;
      onFrame?.(createDemoSensorFrame(demoIndex));
      demoTimer = window.setTimeout(tick, 1000 / CONFIG.DEMO_FPS);
    };
    tick();
  };

  const startPolling = () => {
    emitStatus({ connected: false, source: 'rest' });
    const tick = async () => {
      if (stopped) return;
      try {
        const response = await fetch(CONFIG.REST_URL, { cache: 'no-store' });
        const payload = await response.json();
        if (payload?.ok && payload.data) {
          emitStatus({ connected: true, source: 'rest' });
          onFrame?.(payload.data);
        }
      } catch {
        emitStatus({ connected: false, source: 'rest' });
      }
      pollTimer = window.setTimeout(tick, CONFIG.REST_POLL_MS);
    };
    tick();
  };

  return {
    start() {
      if (useDemo) {
        startDemo();
        return;
      }

      startPolling();
    },
    stop() {
      stopped = true;
      if (ws) ws.close();
      if (demoTimer) window.clearTimeout(demoTimer);
      if (pollTimer) window.clearTimeout(pollTimer);
    },
  };
}
