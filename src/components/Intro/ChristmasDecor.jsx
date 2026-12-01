import { memo, useEffect, useRef } from 'react';

// Navidad (todo diciembre): nieve que cae, guirnalda de luces, bolas colgando, árboles y un muñeco de nieve.
// Todo se dibuja con SVG, CSS y un lienzo para la nieve: nada que descargar.

const BULB_COLORS = ['#ff4d5e', '#ffd36b', '#56d38a', '#8fd3ff'];

// Guirnalda: cuatro curvas de lado a lado; los focos siguen la curva (y = 4 + 72·t·(1−t)).
const SWAGS = 4;
const BULBS = Array.from({ length: SWAGS }, (_, swag) => [0.16, 0.39, 0.61, 0.84].map((t, index) => ({
  left: ((swag + t) / SWAGS) * 100,
  top: 4 + 72 * t * (1 - t),
  color: BULB_COLORS[(swag * 4 + index) % BULB_COLORS.length],
  delay: ((swag * 4 + index) * 0.37) % 2.4,
}))).flat();
const GARLAND_PATH = Array.from({ length: SWAGS }, (_, swag) => {
  const from = (swag / SWAGS) * 100;
  const to = ((swag + 1) / SWAGS) * 100;
  return `${swag ? '' : `M${from} 4 `}Q${(from + to) / 2} 40 ${to} 4`;
}).join(' ');

const BAUBLES = [
  { id: 1, side: 'left', offset: '5%', string: 70, size: 38, color: 'red', delay: '0s' },
  { id: 2, side: 'left', offset: '15%', string: 120, size: 30, color: 'gold', delay: '-1.4s' },
  { id: 3, side: 'right', offset: '6%', string: 96, size: 42, color: 'green', delay: '-0.7s' },
  { id: 4, side: 'right', offset: '17%', string: 50, size: 28, color: 'red', delay: '-2.1s' },
  { id: 5, side: 'right', offset: '27%', string: 136, size: 24, color: 'gold', delay: '-1s' },
];

const BAUBLE_FILL = {
  red: ['#ff7a83', '#c4152a', '#6d0714'],
  gold: ['#fff1b8', '#e0a93a', '#7d5410'],
  green: ['#8ff0b5', '#1d8a4f', '#0b3d22'],
};

function Bauble({ color, size, id }) {
  const [light, mid, dark] = BAUBLE_FILL[color];
  const gradient = `xmas-bauble-${id}`;
  return (
    <svg viewBox="0 0 40 52" width={size} height={size * 1.3} aria-hidden="true">
      <defs>
        <radialGradient id={gradient} cx="35%" cy="58%" r="70%">
          <stop offset="0" stopColor={light} />
          <stop offset=".45" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <circle cx="20" cy="4" r="3" fill="none" stroke="#d9b45a" strokeWidth="1.5" />
      <rect x="15" y="6" width="10" height="6" rx="1.5" fill="#d9b45a" />
      <circle cx="20" cy="31" r="19" fill={`url(#${gradient})`} />
      <path d="M2.5 27q17.5 7 35 0M1.5 34q18.5 7 37 0" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.2" strokeDasharray="2 3" />
      <ellipse cx="13" cy="23" rx="4" ry="6" fill="rgba(255,255,255,.5)" transform="rotate(30 13 23)" />
    </svg>
  );
}

function Tree({ className, lights = 9 }) {
  // Tres pisos de ramas con nieve en los bordes, estrella y luces que parpadean.
  const lightPositions = Array.from({ length: lights }, (_, index) => {
    const row = index % 3;
    const y = 58 + row * 38 + ((index * 7) % 10);
    const half = 18 + row * 14;
    const x = 60 + (((index * 37) % 100) / 100 - 0.5) * half * 1.6;
    return { x, y, color: BULB_COLORS[index % BULB_COLORS.length], delay: (index * 0.43) % 2.6 };
  });
  return (
    <svg className={className} viewBox="0 0 120 190" aria-hidden="true">
      <rect x="52" y="156" width="16" height="24" rx="2" fill="#4a2c1d" />
      <path d="M60 16 98 82H22Z" fill="#1f6b45" />
      <path d="M60 46 108 124H12Z" fill="#185a3a" />
      <path d="M60 82 116 162H4Z" fill="#124a30" />
      <path d="M22 82q8-7 15 0 8-6 15 0 8-7 16 0 7-6 15 0 8-6 15 0" fill="none" stroke="#f4f8ff" strokeWidth="5" strokeLinecap="round" />
      <path d="M12 124q9-8 17 0 8-7 16 0 8-8 16 0 8-7 16 0 8-8 16 0 8-7 15 0" fill="none" stroke="#f4f8ff" strokeWidth="5" strokeLinecap="round" />
      <path d="M4 162q9-8 18 0 9-7 18 0 9-8 18 0 9-7 18 0 9-8 18 0 9-7 18 0" fill="none" stroke="#f4f8ff" strokeWidth="5" strokeLinecap="round" />
      <path className="xmas-tree__star" d="m60 2 4 9 10 1-7.5 6.5 2.5 10L60 23l-9 5.5 2.5-10L46 12l10-1Z" fill="#ffd66b" />
      {lightPositions.map((light, index) => (
        <circle className="xmas-light" key={index} cx={light.x} cy={light.y} r="3" fill={light.color} style={{ '--delay': `${light.delay}s`, '--glow': light.color }} />
      ))}
    </svg>
  );
}

function Snowman({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 150" aria-hidden="true">
      <defs>
        <radialGradient id="xmas-snow-ball" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".7" stopColor="#e6eef8" />
          <stop offset="1" stopColor="#b9c8dc" />
        </radialGradient>
      </defs>
      <path d="M30 78 8 60M70 78l22-18M14 64l-6-4m4 10-8-1M86 64l6-4m-4 10 8-1" stroke="#5b3a26" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="50" cy="118" r="30" fill="url(#xmas-snow-ball)" />
      <circle cx="50" cy="76" r="22" fill="url(#xmas-snow-ball)" />
      <circle cx="50" cy="42" r="17" fill="url(#xmas-snow-ball)" />
      <circle cx="50" cy="70" r="2.6" fill="#1d1a1f" />
      <circle cx="50" cy="80" r="2.6" fill="#1d1a1f" />
      <circle cx="50" cy="106" r="3" fill="#1d1a1f" />
      <circle cx="44" cy="39" r="2.2" fill="#1d1a1f" />
      <circle cx="56" cy="39" r="2.2" fill="#1d1a1f" />
      <path d="M50 44 66 47 50 48Z" fill="#f08a2c" />
      <path d="M42 50q8 5 16 0" stroke="#1d1a1f" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.1 3.4" fill="none" />
      <path d="M33 56q17 8 34 0l-1 7q-16 7-32 0Z" fill="#c4152a" />
      <path d="M58 60l6 18 6-2-5-17Z" fill="#a50f22" />
      <rect x="30" y="24" width="40" height="5" rx="2" fill="#1d1a1f" />
      <rect x="37" y="5" width="26" height="21" rx="3" fill="#1d1a1f" />
      <rect x="37" y="18" width="26" height="5" fill="#c4152a" />
    </svg>
  );
}

// Nieve: copos redondos y algunos cristales de seis puntas, que caen con un vaivén suave.
function useSnow(canvasRef) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let flakes = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();

    function makeFlake(anywhere) {
      const crystal = Math.random() < 0.12;
      const r = crystal ? 4 + Math.random() * 4 : 0.8 + Math.random() * 2.4;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -10 - Math.random() * 40,
        r, crystal,
        speed: crystal ? 22 + Math.random() * 18 : 18 + r * 16 + Math.random() * 14,
        sway: 10 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.2,
        angle: Math.random() * Math.PI,
        alpha: crystal ? 0.55 + Math.random() * 0.3 : 0.35 + Math.random() * 0.5,
      };
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(Math.min(150, Math.max(55, (width * height) / 8500)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    }

    function drawCrystal(flake) {
      ctx.save();
      ctx.translate(flake.x, flake.y);
      ctx.rotate(flake.angle);
      ctx.strokeStyle = `rgba(240, 248, 255, ${flake.alpha})`;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let arm = 0; arm < 6; arm += 1) {
        ctx.rotate(Math.PI / 3);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -flake.r * 2);
        ctx.moveTo(0, -flake.r * 1.2);
        ctx.lineTo(-flake.r * 0.5, -flake.r * 1.65);
        ctx.moveTo(0, -flake.r * 1.2);
        ctx.lineTo(flake.r * 0.5, -flake.r * 1.65);
      }
      ctx.stroke();
      ctx.restore();
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f3f8ff';
      for (const flake of flakes) {
        if (flake.crystal) { drawCrystal(flake); continue; }
        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(flake.x + Math.sin(time + flake.phase) * flake.sway * 0.15, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const time = now / 1000;
      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        flake.y += flake.speed * dt;
        flake.x += Math.sin(time * 0.8 + flake.phase) * flake.sway * dt;
        flake.angle += flake.spin * dt;
        if (flake.y > height + 12 || flake.x < -20 || flake.x > width + 20) flakes[i] = makeFlake(false);
      }
      draw(time);
      frame = requestAnimationFrame(loop);
    }

    function onVisibility() {
      cancelAnimationFrame(frame);
      if (!document.hidden && !reduceMotion) { last = performance.now(); frame = requestAnimationFrame(loop); }
    }

    resize();
    draw(0);
    if (!reduceMotion) frame = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [canvasRef]);
}

// Guirnalda de luces de lado a lado; se pone sobre la sección de actividades.
export function ChristmasGarland() {
  return (
    <div className="xmas-garland" aria-hidden="true">
      <svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d={GARLAND_PATH} /></svg>
      {BULBS.map((bulb, index) => (
        <span className="xmas-garland__bulb" key={index} style={{ left: `${bulb.left}%`, top: `${bulb.top}px`, '--bulb': bulb.color, '--delay': `${bulb.delay}s` }} />
      ))}
    </div>
  );
}

function ChristmasDecor() {
  const snowRef = useRef(null);
  useSnow(snowRef);

  return (
    <>
      <div className="xmas-decor" aria-hidden="true">
        <canvas className="xmas-snow" ref={snowRef} />
        {BAUBLES.map((bauble) => (
          <span className={`xmas-bauble xmas-bauble--${bauble.id}`} key={bauble.id} style={{ [bauble.side]: bauble.offset, '--string': `${bauble.string}px`, '--delay': bauble.delay }}>
            <Bauble {...bauble} />
          </span>
        ))}
        <span className="xmas-drift xmas-drift--left" />
        <span className="xmas-drift xmas-drift--right" />
        <Tree className="xmas-tree xmas-tree--1" />
        <Tree className="xmas-tree xmas-tree--2" lights={6} />
        <Tree className="xmas-tree xmas-tree--3" lights={11} />
        <Snowman className="xmas-snowman" />
      </div>
    </>
  );
}

export default memo(ChristmasDecor);
