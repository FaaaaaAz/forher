import { useEffect, useRef, useState } from 'react';
import { bump } from './puppets.js';
import { useNearViewport } from '../../utils/useNearViewport.js';

// "Títere": da vida a una sola foto con fondo transparente. Un shader deforma la imagen por zonas
// (cabeza, orejas, pompón, mano…) que giran alrededor de un punto, estira la boca, hace parpadear
// los ojos, hace respirar al personaje y puede hacer titilar luces. Cada personaje se describe en
// puppets.js con coordenadas en píxeles de su foto original y una función `drive` que dice cómo se mueve.

const ZONES = 5;

const VERTEX = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uSize;
uniform vec2 uGround;
uniform float uBreath;
uniform vec4 uZone[${ZONES}];
uniform vec4 uZonePivot[${ZONES}];
uniform float uAngle[${ZONES}];
uniform vec4 uMouth;
uniform vec2 uMouthTop;
uniform float uOpen;
uniform vec4 uJaw;
uniform vec2 uJawDrop;
uniform vec4 uEye[2];
uniform float uReach;
uniform float uBlink;
uniform vec4 uTwinkle;
uniform float uTime;

vec2 turn(vec2 p, vec2 pivot, float angle) {
  float s = sin(angle);
  float c = cos(angle);
  vec2 d = p - pivot;
  return pivot + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}

float zone(vec2 p, vec2 center, vec2 radius, float inner, float outer) {
  return 1.0 - smoothstep(inner, outer, length((p - center) / radius));
}

vec4 sampleAt(vec2 p) {
  vec2 uv = p / uSize;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return texture2D(uImage, uv);
}

// Párpado: baja y tapa el ojo con la piel o el pelaje de alrededor; cerrado queda una curvita.
vec4 blink(vec4 color, vec2 p, vec2 center, vec2 radius) {
  if (uBlink <= 0.0 || radius.x <= 0.0) return color;
  vec2 e = (p - center) / radius;
  float region = 1.0 - smoothstep(1.1, 1.45, length(e));
  if (region <= 0.0) return color;
  float lid = mix(-1.5, 1.6, uBlink);
  float covered = smoothstep(lid + 0.12, lid - 0.12, e.y) * region;
  vec4 above = sampleAt(vec2(p.x, center.y - radius.y * uReach));
  vec4 below = sampleAt(vec2(p.x, center.y + radius.y * 1.7));
  vec4 skin = mix(above, below, clamp(e.y * 0.5 + 0.5, 0.0, 1.0));
  color = mix(color, skin, covered);
  float curve = 0.42 - 0.38 * e.x * e.x;
  float lash = (1.0 - smoothstep(0.05, 0.17, abs(e.y - curve))) * (1.0 - smoothstep(0.7, 0.95, abs(e.x))) * smoothstep(0.55, 0.95, uBlink);
  return mix(color, vec4(0.2, 0.11, 0.06, 1.0) * color.a, lash * 0.9);
}

void main() {
  vec2 p = vUv * uSize;
  p = uGround + (p - uGround) / vec2(1.0 + uBreath * 0.5, 1.0 + uBreath);
  for (int i = 0; i < ${ZONES}; i++) {
    float weight = zone(p, uZone[i].xy, uZone[i].zw, uZonePivot[i].z, uZonePivot[i].w);
    p = turn(p, uZonePivot[i].xy, -uAngle[i] * weight);
  }
  if (uMouth.z > 0.0) {
    float mouth = zone(p, uMouth.xy, uMouth.zw, 0.7, 1.1);
    p.y = uMouthTop.x + (p.y - uMouthTop.x) / (1.0 + uOpen * uMouthTop.y * mouth);
  }
  if (uJaw.z > 0.0 && uJawDrop.y > 0.0) {
    // La boca se estira hacia abajo desde el labio de arriba: el interior y la lengua crecen y el
    // mentón baja, sin descubrir pelaje. El borde de la zona se suaviza para no cortar la cara.
    float jaw = zone(p, uJaw.xy, uJaw.zw, 0.5, 1.0) * smoothstep(uJawDrop.x - 6.0, uJawDrop.x + 10.0, p.y);
    p.y = uJawDrop.x + (p.y - uJawDrop.x) / (1.0 + uJawDrop.y * jaw);
  }
  vec4 color = sampleAt(p);
  color = blink(color, p, uEye[0].xy, uEye[0].zw);
  color = blink(color, p, uEye[1].xy, uEye[1].zw);

  // Luces que titilan: solo los puntos claros y cálidos dentro del rectángulo indicado.
  if (uTwinkle.z > 0.0 && p.x > uTwinkle.x && p.x < uTwinkle.z && p.y > uTwinkle.y && p.y < uTwinkle.w && color.a > 0.0) {
    vec3 c = color.rgb / color.a;
    float warm = smoothstep(0.84, 0.96, (c.r + c.g) * 0.5) * (1.0 - smoothstep(0.55, 0.8, c.b));
    vec2 cell = floor(p / 22.0);
    float seed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    float glow = 0.5 + 0.5 * sin(uTime * (1.6 + seed * 2.8) + seed * 6.2831);
    color.rgb = min(color.rgb * mix(1.0, 0.5 + glow * 0.8, warm), vec3(color.a));
  }
  gl_FragColor = color;
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader');
  return shader;
}

function startPuppet(canvas, image, rig, reduceMotion) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) throw new Error('Sin WebGL');
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('No se pudo enlazar el shader');
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const at = (name) => gl.getUniformLocation(program, name);
  const u = Object.fromEntries(['uSize', 'uGround', 'uBreath', 'uZone', 'uZonePivot', 'uAngle', 'uMouth', 'uMouthTop', 'uOpen', 'uJaw', 'uJawDrop', 'uEye', 'uReach', 'uBlink', 'uTwinkle', 'uTime'].map((name) => [name, at(name)]));

  // Datos fijos del personaje.
  const zones = rig.zones.slice(0, ZONES);
  const zoneShape = new Float32Array(ZONES * 4).fill(1);
  const zonePivot = new Float32Array(ZONES * 4);
  zones.forEach((zone, index) => {
    zoneShape.set([...zone.center, ...zone.radius], index * 4);
    zonePivot.set([...zone.pivot, zone.inner ?? 0.7, zone.outer ?? 1.1], index * 4);
  });
  for (let index = zones.length; index < ZONES; index += 1) zonePivot.set([0, 0, 0.7, 1.1], index * 4);
  gl.uniform2f(u.uSize, ...rig.size);
  gl.uniform2f(u.uGround, ...rig.ground);
  gl.uniform4fv(u.uZone, zoneShape);
  gl.uniform4fv(u.uZonePivot, zonePivot);
  gl.uniform4f(u.uMouth, ...(rig.mouth ? [...rig.mouth.center, ...rig.mouth.radius] : [0, 0, 0, 0]));
  gl.uniform2f(u.uMouthTop, rig.mouth?.top ?? 0, rig.mouth?.amount ?? 0);
  gl.uniform4f(u.uJaw, ...(rig.jaw ? [...rig.jaw.center, ...rig.jaw.radius] : [0, 0, 0, 0]));
  gl.uniform4fv(u.uEye, new Float32Array([...(rig.eyes?.[0] ?? [0, 0, 0, 0]), ...(rig.eyes?.[1] ?? [0, 0, 0, 0])]));
  gl.uniform1f(u.uReach, rig.blinkReach ?? 1.7);
  gl.uniform4f(u.uTwinkle, ...(rig.twinkle ?? [0, 0, 0, 0]));

  const start = performance.now();
  let excitedAt = -10;
  let nextBlink = 1.5;
  let frame = 0;
  let visible = false;
  const angles = new Float32Array(ZONES);

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function draw(now) {
    const t = reduceMotion ? 0 : (now - start) / 1000;
    const pose = rig.drive(t, excitedAt);
    if (t > nextBlink + 0.5) nextBlink = t + 2.8 + Math.random() * 3.2;
    angles.fill(0);
    pose.angles.forEach((angle, index) => { angles[index] = angle; });

    gl.uniform1f(u.uBreath, pose.breath ?? 0);
    gl.uniform1fv(u.uAngle, angles);
    gl.uniform1f(u.uOpen, reduceMotion ? 0 : pose.open ?? 0);
    gl.uniform2f(u.uJawDrop, rig.jaw?.line ?? 0, reduceMotion ? 0 : (pose.jaw ?? 0) * (rig.jaw?.drop ?? 0));
    gl.uniform1f(u.uBlink, reduceMotion ? 0 : bump((t - nextBlink) / 0.2) ** 0.6);
    gl.uniform1f(u.uTime, t);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function loop(now) {
    draw(now);
    frame = requestAnimationFrame(loop);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !reduceMotion) frame = requestAnimationFrame(loop);
    else draw(performance.now());
  }

  const sizeObserver = new ResizeObserver(() => { resize(); draw(performance.now()); });
  sizeObserver.observe(canvas);
  const viewObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  viewObserver.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  resize();
  draw(performance.now());

  return {
    excite() { excitedAt = (performance.now() - start) / 1000; },
    dispose() {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

let burstId = 0;

// Personaje animado y tocable. Si el dispositivo no tiene WebGL, se muestra la foto con un balanceo suave.
export default function Puppet({ rig, label, className = '' }) {
  const canvasRef = useRef(null);
  const puppetRef = useRef(null);
  const soundRef = useRef(null);
  const near = useNearViewport(canvasRef);
  const [mode, setMode] = useState('loading');
  const [bursts, setBursts] = useState([]);
  const [greetings, setGreetings] = useState(0);

  useEffect(() => {
    if (!near) return undefined;
    let cancelled = false;
    let timer = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const image = new Image();
    image.src = rig.src;
    image.decode()
      // Deja que la página se pinte antes de preparar el dibujo animado.
      .then(() => new Promise((resolve) => { timer = window.setTimeout(resolve, 400); }))
      .then(() => {
        if (cancelled) return;
        puppetRef.current = startPuppet(canvasRef.current, image, rig, reduceMotion);
        setMode('alive');
      })
      .catch((error) => {
        console.warn('El personaje se muestra quieto.', error);
        if (!cancelled) setMode('still');
      });
    return () => { cancelled = true; window.clearTimeout(timer); puppetRef.current?.dispose(); puppetRef.current = null; };
  }, [near, rig]);

  function greet() {
    puppetRef.current?.excite();
    if (rig.sound) {
      soundRef.current ??= new Audio(rig.sound);
      soundRef.current.currentTime = 0;
      soundRef.current.play().catch(() => {});
    }
    setGreetings((value) => value + 1);
    const burst = Array.from({ length: 6 }, (_, index) => ({
      id: (burstId += 1),
      x: 28 + Math.random() * 44,
      drift: Math.round((Math.random() - 0.5) * 90),
      delay: index * 0.07,
      size: 14 + Math.random() * 12,
    }));
    setBursts((current) => [...current, ...burst]);
    window.setTimeout(() => setBursts((current) => current.filter((item) => !burst.includes(item))), 1900);
  }

  return (
    <button className={`puppet puppet--${mode} ${className}`} type="button" onClick={greet} aria-label={label} style={{ aspectRatio: `${rig.size[0]} / ${rig.size[1]}`, '--burst-color': rig.burstColor }}>
      <canvas ref={canvasRef} className="puppet__canvas" aria-hidden="true" />
      {mode !== 'alive' && <img className="puppet__still" src={rig.src} alt="" />}
      {bursts.map((item) => (
        <span className="puppet__burst" key={item.id} aria-hidden="true" style={{ left: `${item.x}%`, '--drift': `${item.drift}px`, '--delay': `${item.delay}s`, fontSize: item.size }}>{rig.burst}</span>
      ))}
      {greetings > 0 && rig.greeting && <span className="puppet__bubble" key={greetings} aria-hidden="true">{rig.greeting}</span>}
    </button>
  );
}
