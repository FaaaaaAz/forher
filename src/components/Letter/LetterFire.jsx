import { useEffect, useRef } from 'react';

// Fuego de la carta nueva: el borde de abajo del papel se quema y de él suben llamas hechas de
// partículas (blanco amarillo → naranja → rojo) que se mecen como lenguas de fuego, y unas brasas.
const COLORS = [[255, 244, 200], [255, 200, 80], [255, 128, 30], [214, 52, 14]];
const HEIGHT = 120;

function makeSprite([r, g, b]) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, `rgba(${r},${g},${b},1)`);
  glow.addColorStop(0.4, `rgba(${r},${g},${b},.55)`);
  glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function startFire(canvas, reduceMotion) {
  const ctx = canvas.getContext('2d');
  const sprites = COLORS.map(makeSprite);
  const particles = [];
  const embers = [];
  let width = 0;
  let ratio = 1;
  let frame = 0;
  let visible = false;
  let last = performance.now();
  let clock = Math.random() * 100;
  let pending = 0;

  function resize() {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(HEIGHT * ratio);
  }

  // Tres "lenguas" que se desplazan: más llamas nacen donde la suma de ondas es alta.
  function heat(x) {
    const u = x / Math.max(width, 1);
    return 0.55 + 0.25 * Math.sin(u * 9 + clock * 1.3) + 0.2 * Math.sin(u * 17 - clock * 2.1) + 0.15 * Math.sin(u * 4 + clock * 0.7);
  }

  function spawn(dt) {
    // Unas 450 llamas vivas en un celular: suficiente para que parezca fuego sin saturarse a blanco.
    pending += width * 1.5 * dt;
    const count = Math.floor(pending);
    pending -= count;
    for (let i = 0; i < count; i += 1) {
      const x = Math.random() * width;
      const h = heat(x);
      if (Math.random() > h) continue;
      particles.push({
        x, y: HEIGHT + 4, age: 0,
        life: 0.45 + Math.random() * 0.55 + h * 0.35,
        vy: -(38 + Math.random() * 45 + h * 55),
        vx: (Math.random() - 0.5) * 14,
        size: 13 + Math.random() * 14 + h * 10,
        wobble: Math.random() * Math.PI * 2,
      });
    }
    if (Math.random() < dt * 5) embers.push({ x: Math.random() * width, y: HEIGHT - 10, age: 0, life: 1.4 + Math.random() * 1.2, vy: -(30 + Math.random() * 40), vx: (Math.random() - 0.5) * 30, size: 1.2 + Math.random() * 1.6 });
  }

  function step(dt) {
    clock += dt;
    spawn(dt);
    for (const list of [particles, embers]) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.life) { list.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(clock * 6 + (p.wobble ?? p.x)) * 10) * dt;
        p.y += p.vy * dt;
      }
    }
  }

  function draw() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // Borde chamuscado: oscuro abajo y desvanecido hacia el papel.
    const char = ctx.createLinearGradient(0, HEIGHT, 0, HEIGHT * 0.15);
    char.addColorStop(0, 'rgba(48, 12, 4, .95)');
    char.addColorStop(0.28, 'rgba(110, 34, 8, .6)');
    char.addColorStop(0.6, 'rgba(170, 70, 20, .16)');
    char.addColorStop(1, 'rgba(170, 70, 20, 0)');
    ctx.fillStyle = char;
    ctx.fillRect(0, 0, width, HEIGHT);

    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      const t = p.age / p.life;
      // Núcleo claro solo al nacer; después amarillo, naranja y rojo que se apaga.
      const tone = t < 0.12 ? 0 : t < 0.35 ? 1 : t < 0.65 ? 2 : 3;
      const size = p.size * (1 - t * 0.6);
      // Se apagan antes del borde de arriba del lienzo para que no se vea un corte recto.
      const top = Math.min(1, Math.max(0, (p.y - size) / 45));
      ctx.globalAlpha = Math.min(1, (1 - t) ** 1.2 * (tone ? 0.34 : 0.2) * (t < 0.08 ? t / 0.08 : 1)) * top;
      ctx.drawImage(sprites[tone], p.x - size / 2, p.y - size, size, size * 1.9);
    }
    for (const e of embers) {
      ctx.globalAlpha = (1 - e.age / e.life) * 0.9 * Math.min(1, e.y / 30);
      ctx.drawImage(sprites[1], e.x - e.size * 2, e.y - e.size * 2, e.size * 4, e.size * 4);
    }

    // Línea de brasa viva en el borde.
    ctx.globalAlpha = 0.65 + Math.sin(clock * 7) * 0.1;
    const edge = ctx.createLinearGradient(0, HEIGHT - 6, 0, HEIGHT);
    edge.addColorStop(0, 'rgba(255, 120, 30, 0)');
    edge.addColorStop(1, 'rgba(255, 170, 60, .9)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, HEIGHT - 6, width, 6);
  }

  function loop(now) {
    step(Math.min(0.1, (now - last) / 1000));
    last = now;
    draw();
    frame = requestAnimationFrame(loop);
  }

  function setVisible(next) {
    if (next === visible || reduceMotion) return;
    visible = next;
    cancelAnimationFrame(frame);
    if (visible) { last = performance.now(); frame = requestAnimationFrame(loop); }
  }

  const sizeObserver = new ResizeObserver(() => {
    resize();
    if (!width) return;
    if (reduceMotion) { for (let i = 0; i < 90; i += 1) step(1 / 30); draw(); }
  });
  sizeObserver.observe(canvas);
  // La carta cerrada no se ve: el fuego solo se dibuja mientras está a la vista.
  const viewObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
  viewObserver.observe(canvas);

  return () => { cancelAnimationFrame(frame); sizeObserver.disconnect(); viewObserver.disconnect(); };
}

export default function LetterFire() {
  const canvasRef = useRef(null);
  useEffect(() => startFire(canvasRef.current, window.matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  return (
    <div className="letter-fire" aria-hidden="true">
      <canvas ref={canvasRef} className="letter-fire__canvas" />
    </div>
  );
}
