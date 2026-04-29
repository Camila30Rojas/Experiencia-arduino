import { CONFIG } from '../config.js';

export function normalizeSensorFrame(frame = {}) {
  return {
    joystick: {
      x: clampNumber(frame?.joystick?.x ?? 0, -CONFIG.JOYSTICK_RANGE, CONFIG.JOYSTICK_RANGE),
      y: clampNumber(frame?.joystick?.y ?? 0, -CONFIG.JOYSTICK_RANGE, CONFIG.JOYSTICK_RANGE),
    },
    luz: clampNumber(frame?.luz ?? 0, CONFIG.LIGHT_MIN, CONFIG.LIGHT_MAX),
    temperatura: clampNumber(frame?.temperatura ?? 0, -40, 120),
    slider: clampNumber(frame?.slider ?? 0, 0, 1023),
    acelerometro: {
      x: clampNumber(frame?.acelerometro?.x ?? 0, -CONFIG.JOYSTICK_RANGE, CONFIG.JOYSTICK_RANGE),
      y: clampNumber(frame?.acelerometro?.y ?? 0, -CONFIG.JOYSTICK_RANGE, CONFIG.JOYSTICK_RANGE),
      z: clampNumber(frame?.acelerometro?.z ?? 0, -CONFIG.JOYSTICK_RANGE, CONFIG.JOYSTICK_RANGE),
    },
    botones: {
      btn1: Boolean(frame?.botones?.btn1),
      btn2: Boolean(frame?.botones?.btn2),
      btn3: Boolean(frame?.botones?.btn3),
      btn4: Boolean(frame?.botones?.btn4),
    },
    microfono: clampNumber(frame?.microfono ?? 0, 0, 1023),
    timestamp: frame?.timestamp ?? new Date().toISOString(),
  };
}

function clampNumber(value, min, max) {
  const number = Number(value);
  if (Number.isNaN(number)) return min;
  return Math.max(min, Math.min(max, number));
}

export function lightToAlpha(luz) {
  const normalized = (clampNumber(luz, CONFIG.LIGHT_MIN, CONFIG.LIGHT_MAX) - CONFIG.LIGHT_MIN) / (CONFIG.LIGHT_MAX - CONFIG.LIGHT_MIN);
  return 0.25 + normalized * 0.75;
}

export function joystickToCanvas(joystick, width, height) {
  const x = width / 2 - (joystick.x / CONFIG.JOYSTICK_RANGE) * (width * 0.35);
  const y = height / 2 + (joystick.y / CONFIG.JOYSTICK_RANGE) * (height * 0.35);
  return { x, y };
}

export function accelerometerShakeLevel(accelerometro) {
  const x = Math.abs(accelerometro?.x ?? 0);
  const y = Math.abs(accelerometro?.y ?? 0);
  const z = Math.abs(accelerometro?.z ?? 0);
  const magnitude = Math.sqrt(x * x + y * y + z * z);
  const threshold = 220;
  const maxMagnitude = 850;

  if (magnitude <= threshold) return 0;

  const normalized = (magnitude - threshold) / (maxMagnitude - threshold);
  return Math.max(0, Math.min(1, normalized));
}
