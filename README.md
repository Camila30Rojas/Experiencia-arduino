# Experiencia Arduino Esplora

Aplicación web interactiva para dibujar en tiempo real con sensores del Arduino Esplora. La base inicial consume la API pública y el WebSocket del servidor de Arduino, con modo demo local si el hardware no está disponible.

## Estado actual

- Frontend base en Vanilla JS + Canvas
- Cliente de sensores con WebSocket y fallback REST
- Modo demo automático
- Formas predeterminadas y estilos iniciales
- Exportación PNG desde el canvas

## Desarrollo

```bash
npm install
npm run dev
```

## Próximo paso

Integrar la evaluación de dibujo con ML en navegador y afinar el mapeo de sensores por interacción.