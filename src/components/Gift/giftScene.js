import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Regalo 3D: tiembla como si algo vivo estuviera adentro. Primer toque: se agrieta y por las grietas
// sale luz dorada. Segundo toque: la tapa sale volando, las paredes caen hacia afuera y explota confeti.

const SIZE = 1;
const HEIGHT = 0.86;
const WALL = 0.045;

const clamp = (value) => Math.min(1, Math.max(0, value));
const easeOut = (t) => 1 - (1 - t) ** 3;
function easeOutBounce(t) {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function star(ctx, x, y, radius) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? radius * 0.45 : radius;
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
}

// Papel de regalo rojo con estrellas doradas, puntitos blancos y una cinta verde en el centro.
function paperTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#d61d34');
    base.addColorStop(1, '#a3101f');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        const x = col * 80 + (row % 2 ? 40 : 0) + 10;
        const y = row * 78 + 20;
        ctx.fillStyle = '#f3c76b';
        star(ctx, x, y, 13);
        ctx.fillStyle = 'rgba(255, 255, 255, .85)';
        ctx.beginPath();
        ctx.arc(x + 40, y + 38, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const ribbon = ctx.createLinearGradient(w * 0.42, 0, w * 0.58, 0);
    ribbon.addColorStop(0, '#0f5a35');
    ribbon.addColorStop(0.5, '#2fa868');
    ribbon.addColorStop(1, '#0f5a35');
    ctx.fillStyle = ribbon;
    ctx.fillRect(w * 0.42, 0, w * 0.16, h);
    ctx.fillStyle = 'rgba(255, 230, 150, .7)';
    ctx.fillRect(w * 0.435, 0, 3, h);
    ctx.fillRect(w * 0.56, 0, 3, h);
  });
}

// Grietas: líneas quebradas que se dibujan sobre un lienzo negro y se usan como luz que sale del regalo.
function drawCracks(ctx, w, h, seed) {
  let value = seed;
  const random = () => { value = (value * 9301 + 49297) % 233280; return value / 233280; };
  ctx.strokeStyle = '#fff4c8';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let crack = 0; crack < 3; crack += 1) {
    let x = w * (0.2 + random() * 0.6);
    let y = h * (0.15 + random() * 0.2);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 9; step += 1) {
      x += (random() - 0.5) * w * 0.16;
      y += h * (0.05 + random() * 0.06);
      ctx.lineTo(x, y);
      if (random() < 0.35) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + (random() - 0.5) * w * 0.2, y + random() * h * 0.08);
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  }
}

export async function createGiftScene(container, { reduceMotion = false, opened = false, onOpened } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.domElement.className = 'gift-3d__webgl';
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const lookAt = new THREE.Vector3(0, 0.5, 0);
  const viewDirection = new THREE.Vector3(1.4, 1.3, 3.4).normalize();

  scene.add(new THREE.HemisphereLight('#fff1e0', '#0e2a1d', 0.8));
  const key = new THREE.DirectionalLight('#fff3e2', 2.3);
  key.position.set(2.2, 4.5, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  key.shadow.radius = 10;
  key.shadow.blurSamples = 16;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9fe3b8', 1.4);
  rim.position.set(-3, 2, -2.5);
  scene.add(rim);
  const innerLight = new THREE.PointLight('#ffd27a', 0, 4, 1.4);
  innerLight.position.set(0, 0.45, 0);
  scene.add(innerLight);

  const paper = paperTexture();
  const crackCanvas = document.createElement('canvas');
  crackCanvas.width = 256;
  crackCanvas.height = 256;
  const crackCtx = crackCanvas.getContext('2d');
  crackCtx.fillStyle = '#000';
  crackCtx.fillRect(0, 0, 256, 256);
  const cracks = new THREE.CanvasTexture(crackCanvas);
  const textures = [paper, cracks];

  const materials = {
    paper: new THREE.MeshPhysicalMaterial({ map: paper, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3, emissive: '#ffd27a', emissiveMap: cracks, emissiveIntensity: 0 }),
    inside: new THREE.MeshStandardMaterial({ color: '#f1d9a4', roughness: 0.7, metalness: 0.15 }),
    ribbon: new THREE.MeshPhysicalMaterial({ color: '#13814a', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f0c66e', metalness: 1, roughness: 0.25 }),
  };

  const gift = new THREE.Group();
  scene.add(gift);
  const cast = (mesh) => { mesh.castShadow = true; return mesh; };

  // Base y cuatro paredes con bisagra abajo, para que puedan caer hacia afuera.
  // La base queda justo por dentro de las paredes: si comparten una cara, la pantalla parpadea.
  const bottom = cast(new THREE.Mesh(new THREE.BoxGeometry(SIZE - WALL * 2 - 0.004, WALL, SIZE - WALL * 2 - 0.004), materials.inside));
  bottom.position.y = WALL / 2;
  gift.add(bottom);
  const hinges = [];
  for (let side = 0; side < 4; side += 1) {
    const holder = new THREE.Group();
    holder.rotation.y = (side * Math.PI) / 2;
    gift.add(holder);
    const hinge = new THREE.Group();
    hinge.position.set(0, 0, SIZE / 2 - WALL / 2);
    holder.add(hinge);
    const wall = cast(new THREE.Mesh(new THREE.BoxGeometry(SIZE - (side % 2 ? WALL * 2 : 0), HEIGHT, WALL), [
      materials.paper, materials.paper, materials.paper, materials.paper, materials.paper, materials.inside,
    ]));
    wall.position.y = HEIGHT / 2;
    hinge.add(wall);
    hinges.push(hinge);
  }

  // Tapa con cinta en cruz y un moño grande.
  const lid = new THREE.Group();
  lid.position.y = HEIGHT + 0.07;
  gift.add(lid);
  lid.add(cast(new THREE.Mesh(new THREE.BoxGeometry(SIZE + 0.07, 0.15, SIZE + 0.07), materials.paper)));
  for (const [index, rotation] of [0, Math.PI / 2].entries()) {
    const band = cast(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.155 + index * 0.004, SIZE + 0.08 + index * 0.004), materials.ribbon));
    band.rotation.y = rotation;
    lid.add(band);
  }
  const bow = new THREE.Group();
  bow.position.y = 0.1;
  lid.add(bow);
  for (const direction of [-1, 1]) {
    const loop = cast(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 14, 40), materials.ribbon));
    loop.scale.set(1.2, 0.75, 1);
    loop.position.set(direction * 0.15, 0.1, 0);
    loop.rotation.set(0, 0, direction * 0.5);
    bow.add(loop);
    const tail = cast(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.3), materials.ribbon));
    tail.position.set(direction * 0.07, -0.01, 0.16);
    tail.rotation.set(0.15, direction * 0.45, 0);
    bow.add(tail);
  }
  bow.add(cast(new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), materials.gold)));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.002;
  ground.receiveShadow = true;
  scene.add(ground);

  // Confeti para cuando se abre.
  const PIECES = 160;
  const confettiPositions = new Float32Array(PIECES * 3);
  const confettiColors = new Float32Array(PIECES * 3);
  const velocities = new Float32Array(PIECES * 3);
  const palette = ['#ffd36b', '#ff4d5e', '#56d38a', '#ffffff', '#8fd3ff'].map((color) => new THREE.Color(color));
  for (let i = 0; i < PIECES; i += 1) confettiColors.set(palette[i % palette.length].toArray(), i * 3);
  const confettiGeometry = new THREE.BufferGeometry();
  confettiGeometry.setAttribute('position', new THREE.BufferAttribute(confettiPositions, 3));
  confettiGeometry.setAttribute('color', new THREE.BufferAttribute(confettiColors, 3));
  const confetti = new THREE.Points(confettiGeometry, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, depthWrite: false }));
  confetti.visible = false;
  scene.add(confetti);

  let stage = opened ? 'open' : 'idle';
  let stageAt = opened ? performance.now() - 10000 : 0;
  let hover = 0;
  let hoverTarget = 0;
  let running = false;
  let inView = false;
  let frame = 0;
  let announced = opened;
  const start = performance.now();
  let last = start;
  const lidVelocity = new THREE.Vector3();
  const lidSpin = new THREE.Vector3();

  function frameCamera() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const distance = 4.6 / Math.min(1, camera.aspect / 1.05);
    camera.position.copy(lookAt).addScaledVector(viewDirection, distance);
    camera.lookAt(lookAt);
    camera.updateProjectionMatrix();
  }

  function addCracks(seed) {
    drawCracks(crackCtx, 256, 256, seed);
    cracks.needsUpdate = true;
  }

  function burst() {
    confetti.visible = true;
    for (let i = 0; i < PIECES; i += 1) {
      confettiPositions.set([(Math.random() - 0.5) * 0.4, 0.6 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4], i * 3);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 1.8;
      velocities.set([Math.cos(angle) * speed * 0.8, 2.2 + Math.random() * 2.4, Math.sin(angle) * speed * 0.8], i * 3);
    }
    lidVelocity.set((Math.random() - 0.5) * 0.8, 3.6, 0.9);
    lidSpin.set(2.5 + Math.random(), 1.5, (Math.random() - 0.5) * 3);
  }

  function update(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = (now - start) / 1000;
    const since = (now - stageAt) / 1000;
    hover += (hoverTarget - hover) * Math.min(1, dt * 6);

    // Temblor: ráfagas cortas, más fuertes con el mouse encima y casi sin parar cuando ya está agrietado.
    let shake = 0;
    if (!reduceMotion && stage !== 'open') {
      const cycle = time % 2.2;
      const burstShake = cycle < 0.55 ? Math.sin((cycle / 0.55) * Math.PI) : 0;
      shake = stage === 'cracked' ? 0.55 + 0.45 * Math.abs(Math.sin(time * 3)) : burstShake * (0.6 + hover * 0.6);
      if (stage === 'cracked' && since < 0.5) shake = 1.6 * (1 - since / 0.5) + 0.6;
    }
    gift.rotation.z = Math.sin(time * 47) * 0.035 * shake;
    gift.rotation.x = Math.sin(time * 39 + 1) * 0.02 * shake;
    gift.position.x = Math.sin(time * 53) * 0.012 * shake;
    gift.position.y = Math.abs(Math.sin(time * 23)) * 0.03 * shake;
    gift.rotation.y = reduceMotion || stage === 'open' ? 0 : Math.sin(time * 0.5) * 0.25;

    const glow = stage === 'cracked' ? 1.2 + 0.6 * Math.sin(time * 8) : 0;
    if (stage !== 'open') {
      materials.paper.emissiveIntensity = glow;
      innerLight.intensity = glow * 1.5;
    }

    if (stage === 'open') {
      // Las paredes caen con rebote; la tapa sale volando girando y se desvanece.
      const fall = easeOutBounce(clamp(since / 0.85));
      hinges.forEach((hinge) => { hinge.rotation.x = fall * (Math.PI / 2 + 0.02); });
      if (since < 2.2) {
        lidVelocity.y -= 7.5 * dt;
        lid.position.addScaledVector(lidVelocity, dt);
        lid.rotation.x += lidSpin.x * dt;
        lid.rotation.y += lidSpin.y * dt;
        lid.rotation.z += lidSpin.z * dt;
      }
      const fade = 1 - clamp((since - 0.5) / 0.7);
      lid.visible = fade > 0;
      lid.scale.setScalar(0.4 + 0.6 * fade);
      materials.paper.emissiveIntensity = Math.max(0, 2.4 * (1 - since / 0.8));
      innerLight.intensity = Math.max(0, 6 * (1 - since / 1.2));
      if (confetti.visible) {
        for (let i = 0; i < PIECES; i += 1) {
          velocities[i * 3 + 1] -= 4.2 * dt;
          velocities[i * 3] *= 0.992;
          velocities[i * 3 + 2] *= 0.992;
          confettiPositions[i * 3] += velocities[i * 3] * dt;
          confettiPositions[i * 3 + 1] = Math.max(0.01, confettiPositions[i * 3 + 1] + velocities[i * 3 + 1] * dt);
          confettiPositions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
        }
        confettiGeometry.attributes.position.needsUpdate = true;
        confetti.material.opacity = 1 - clamp((since - 3.5) / 1.5);
      }
      if (since > 0.75 && !announced) {
        announced = true;
        onOpened?.();
      }
    }

    renderer.render(scene, camera);
  }

  function loop(now) {
    update(now);
    frame = requestAnimationFrame(loop);
  }

  function syncRunning() {
    const shouldRun = inView && !document.hidden;
    if (shouldRun === running) return;
    running = shouldRun;
    cancelAnimationFrame(frame);
    if (running) { last = performance.now(); frame = requestAnimationFrame(loop); }
  }

  const resizeObserver = new ResizeObserver(() => { frameCamera(); if (!running) update(performance.now()); });
  resizeObserver.observe(container);
  const viewObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncRunning(); }, { rootMargin: '120px' });
  viewObserver.observe(container);
  document.addEventListener('visibilitychange', syncRunning);
  const onEnter = (event) => { if (event.pointerType === 'mouse') hoverTarget = 1; };
  const onLeave = () => { hoverTarget = 0; };
  container.addEventListener('pointerenter', onEnter);
  container.addEventListener('pointerleave', onLeave);

  frameCamera();
  update(performance.now());

  return {
    // Devuelve la etapa nueva: 'cracked' al primer toque, 'open' al segundo.
    tap() {
      if (stage === 'idle') {
        stage = 'cracked';
        stageAt = performance.now();
        addCracks(7);
      } else if (stage === 'cracked') {
        stage = 'open';
        stageAt = performance.now();
        addCracks(31);
        burst();
        if (reduceMotion) { announced = true; onOpened?.(); }
      }
      return stage;
    },
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', syncRunning);
      container.removeEventListener('pointerenter', onEnter);
      container.removeEventListener('pointerleave', onLeave);
      scene.traverse((object) => {
        object.geometry?.dispose();
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach((material) => material?.dispose());
      });
      textures.forEach((texture) => texture.dispose());
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
