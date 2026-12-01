import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Buzón 3D de la carta nueva. Todo se construye con geometría propia (sin modelos que descargar).
// Al abrirlo: la puerta cae, la bandera baja, sale una luz cálida y el sobre vuela hacia la cámara.

const W = 1;          // ancho del buzón
const H = 0.48;       // alto de las paredes rectas (encima va el medio cilindro)
const DEPTH = 1.5;    // largo
const WALL = 0.045;
const OPEN_TIME = 1.7;
const CLOSE_TIME = 0.9;

const clamp = (value) => Math.min(1, Math.max(0, value));
const seg = (p, from, to) => clamp((p - from) / (to - from));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

// Perfil del buzón clásico: rectángulo con un arco encima.
function archShape(width, inset = 0) {
  const half = width / 2 - inset;
  const shape = new THREE.Shape();
  shape.moveTo(-half, inset);
  shape.lineTo(half, inset);
  shape.lineTo(half, H);
  shape.absarc(0, H, half, 0, Math.PI, false);
  shape.lineTo(-half, inset);
  return shape;
}

function heartShape(size) {
  const s = size;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.9 * s);
  shape.bezierCurveTo(-0.15 * s, -0.7 * s, -1 * s, -0.25 * s, -1 * s, 0.25 * s);
  shape.bezierCurveTo(-1 * s, 0.8 * s, -0.3 * s, 0.95 * s, 0, 0.5 * s);
  shape.bezierCurveTo(0.3 * s, 0.95 * s, 1 * s, 0.8 * s, 1 * s, 0.25 * s);
  shape.bezierCurveTo(1 * s, -0.25 * s, 0.15 * s, -0.7 * s, 0, -0.9 * s);
  return shape;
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

function envelopeTexture(font) {
  return canvasTexture(1024, 683, (ctx, w, h) => {
    const paper = ctx.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, '#fffaf2');
    paper.addColorStop(1, '#f0d9c6');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);

    // Solapa cerrada.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w / 2, h * 0.56);
    ctx.lineTo(w, 0);
    ctx.closePath();
    const flap = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    flap.addColorStop(0, '#f6e4d4');
    flap.addColorStop(1, '#e6c9b4');
    ctx.fillStyle = flap;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 70, 80, .28)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.42, h * 0.5);
    ctx.moveTo(w, h);
    ctx.lineTo(w * 0.58, h * 0.5);
    ctx.strokeStyle = 'rgba(120, 70, 80, .14)';
    ctx.stroke();

    // Sello de lacre.
    const cx = w / 2;
    const cy = h * 0.56;
    const wax = ctx.createRadialGradient(cx - 18, cy - 18, 8, cx, cy, 78);
    wax.addColorStop(0, '#e2566a');
    wax.addColorStop(0.7, '#a92a43');
    wax.addColorStop(1, '#7c1a2f');
    ctx.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const angle = (i / 24) * Math.PI * 2;
      const radius = 74 + (i % 2 ? 5 : -3);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
    ctx.fillStyle = wax;
    ctx.shadowColor = 'rgba(80, 20, 30, .35)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(cx, cy, 54, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 210, 215, .35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffe3e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 44px ${font}`;
    ctx.fillText('F&G', cx, cy + 2);

    // Estampilla y destinataria.
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = '#b2627a';
    ctx.lineWidth = 4;
    ctx.strokeRect(w - 170, 40, 120, 140);
    ctx.setLineDash([]);
    ctx.fillStyle = '#c0607a';
    ctx.font = `72px ${font}`;
    ctx.fillText('♡', w - 110, 112);
    ctx.fillStyle = '#7a4456';
    ctx.font = `600 34px ${font}`;
    ctx.fillText('P A R A   G R A C E', w / 2, h - 82);
  });
}

function spriteTexture() {
  return canvasTexture(64, 64, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.35, 'rgba(255,255,255,.55)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
}

function stageGlowTexture(rgb = '255, 150, 175', edge = '220, 110, 140') {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    glow.addColorStop(0, `rgba(${rgb}, .55)`);
    glow.addColorStop(0.5, `rgba(${edge}, .18)`);
    glow.addColorStop(1, `rgba(${edge}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
}

// Poste de bastón de caramelo para Navidad: franjas rojas y blancas en diagonal.
function candyTexture() {
  const texture = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fbf7f2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8172c';
    for (let i = -2; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 48, h);
      ctx.lineTo(i * 48 + 24, h);
      ctx.lineTo(i * 48 + 24 + w, 0);
      ctx.lineTo(i * 48 + w, 0);
      ctx.fill();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 5);
  return texture;
}

// Capa de nieve sobre el techo curvo: borde de afuera irregular, como nieve acumulada.
function snowCapShape() {
  const shape = new THREE.Shape();
  const from = 0.22;
  const to = Math.PI - 0.22;
  const steps = 48;
  for (let i = 0; i <= steps; i += 1) {
    const angle = from + ((to - from) * i) / steps;
    const lift = Math.sin(((angle - from) / (to - from)) * Math.PI);
    const radius = W / 2 + 0.012 + lift * 0.075 + Math.sin(angle * 11) * 0.012 * lift;
    const x = Math.cos(angle) * radius;
    const y = H + Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const angle = from + ((to - from) * i) / steps;
    shape.lineTo(Math.cos(angle) * (W / 2 - 0.006), H + Math.sin(angle) * (W / 2 - 0.006));
  }
  return shape;
}

export async function createMailboxScene(container, { reduceMotion = false, onOpened, empty = false, christmas = false } = {}) {
  // La fuente de la página tiene que estar lista para dibujar el sobre.
  await document.fonts?.ready;
  const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'Georgia, serif';

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.domElement.className = 'mailbox-3d__webgl';
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.04).texture;
  room.dispose?.();
  scene.environment = envMap;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const lookAt = new THREE.Vector3(0, 0.18, 0.15);
  const viewDirection = new THREE.Vector3(2.1, 1.25, 4.3).normalize();

  // Luces: principal cálida, contraluz rosado y una luz dentro del buzón que se enciende al abrir.
  scene.add(new THREE.HemisphereLight('#ffdbe4', '#2a1018', 0.7));
  const key = new THREE.DirectionalLight('#fff0df', 2.4);
  key.position.set(2.5, 5, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.left = -2;
  key.shadow.camera.right = 2;
  key.shadow.camera.top = 2;
  key.shadow.camera.bottom = -2;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 10;
  key.shadow.blurSamples = 16;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ff7fa6', 2);
  rim.position.set(-3, 2.2, -3);
  scene.add(rim);

  const materials = {
    paint: new THREE.MeshPhysicalMaterial({ color: christmas ? '#b3172c' : '#8e3853', roughness: 0.34, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide }),
    gold: new THREE.MeshStandardMaterial({ color: '#e8bd6c', metalness: 1, roughness: 0.25 }),
    flag: new THREE.MeshPhysicalMaterial({ color: christmas ? '#1f7a4c' : '#f0bf62', roughness: 0.32, clearcoat: 0.8 }),
    post: new THREE.MeshStandardMaterial({ color: '#41202b', roughness: 0.65 }),
    snow: new THREE.MeshStandardMaterial({ color: '#e6eefa', roughness: 0.95 }),
    inner: new THREE.MeshStandardMaterial({ color: '#2b0f19', roughness: 0.9, side: THREE.BackSide }),
    paper: new THREE.MeshStandardMaterial({ color: '#f7e7d6', roughness: 0.8 }),
  };
  const textures = [envelopeTexture(font), spriteTexture(), christmas ? stageGlowTexture('255, 226, 180', '170, 200, 255') : stageGlowTexture()];
  const [envelopeMap, sprite, stageGlow] = textures;
  if (christmas) {
    const candy = candyTexture();
    textures.push(candy);
    materials.post = new THREE.MeshStandardMaterial({ map: candy, roughness: 0.35 });
  }
  materials.envelope = new THREE.MeshStandardMaterial({ map: envelopeMap, roughness: 0.75, emissive: '#ffd9b8', emissiveIntensity: 0 });

  const mailbox = new THREE.Group();
  scene.add(mailbox);
  const shadowed = (mesh) => { mesh.castShadow = true; return mesh; };

  // Cuerpo hueco (para ver el interior al abrir) con fondo cerrado.
  const outline = archShape(W);
  outline.holes.push(archShape(W, WALL));
  const bodyGeometry = new THREE.ExtrudeGeometry(outline, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 4, curveSegments: 48 });
  bodyGeometry.translate(0, 0, -DEPTH / 2);
  mailbox.add(shadowed(new THREE.Mesh(bodyGeometry, materials.paint)));

  const backGeometry = new THREE.ExtrudeGeometry(archShape(W), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3, curveSegments: 48 });
  backGeometry.translate(0, 0, -DEPTH / 2 - 0.02);
  mailbox.add(shadowed(new THREE.Mesh(backGeometry, materials.paint)));

  // Forro oscuro por dentro, para que se note la profundidad cuando la puerta está abierta.
  const innerGeometry = new THREE.ExtrudeGeometry(archShape(W, WALL + 0.004), { depth: DEPTH - 0.06, bevelEnabled: false, curveSegments: 40 });
  innerGeometry.translate(0, 0, -DEPTH / 2 + 0.02);
  mailbox.add(new THREE.Mesh(innerGeometry, materials.inner));

  // Bandas doradas.
  for (const z of [DEPTH / 2 - 0.16, -DEPTH / 2 + 0.16]) {
    const band = archShape(W + 0.025);
    band.holes.push(archShape(W + 0.025, 0.016));
    const bandGeometry = new THREE.ExtrudeGeometry(band, { depth: 0.035, bevelEnabled: false, curveSegments: 48 });
    bandGeometry.translate(0, 0, z - 0.0175);
    mailbox.add(shadowed(new THREE.Mesh(bandGeometry, materials.gold)));
  }

  // Puerta con bisagra abajo.
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0, 0, DEPTH / 2 + 0.012);
  mailbox.add(doorPivot);
  const doorGeometry = new THREE.ExtrudeGeometry(archShape(W + 0.035), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 4, curveSegments: 48 });
  doorPivot.add(shadowed(new THREE.Mesh(doorGeometry, materials.paint)));
  const heartGeometry = new THREE.ExtrudeGeometry(heartShape(0.17), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 4, curveSegments: 24 });
  const heart = shadowed(new THREE.Mesh(heartGeometry, materials.gold));
  heart.position.set(0, H * 0.92, 0.07);
  doorPivot.add(heart);
  const latch = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 6, 12), materials.gold));
  latch.rotation.z = Math.PI / 2;
  latch.position.set(0, H + W / 2 - 0.07, 0.085);
  doorPivot.add(latch);

  // Bandera al costado: arriba significa que hay carta.
  const flagPivot = new THREE.Group();
  flagPivot.position.set(W / 2 + 0.045, H * 0.55, -DEPTH * 0.22);
  mailbox.add(flagPivot);
  const pole = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.78, 0.04), materials.flag));
  pole.position.y = 0.36;
  flagPivot.add(pole);
  const flagPlate = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape(0.13), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }), materials.flag));
  flagPlate.rotation.y = Math.PI / 2;
  flagPlate.position.set(0, 0.68, -0.13);
  flagPivot.add(flagPlate);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), materials.gold);
  pin.rotation.z = Math.PI / 2;
  flagPivot.add(pin);

  // Poste y base.
  const post = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), materials.post));
  post.position.y = -0.6;
  mailbox.add(post);
  const mount = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, DEPTH * 0.75), materials.post));
  mount.position.y = -0.03;
  mailbox.add(mount);

  // Navidad: nieve sobre el techo, en la base y un montículo alrededor del poste.
  if (christmas) {
    const cap = new THREE.ExtrudeGeometry(snowCapShape(), { depth: DEPTH + 0.02, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 4, curveSegments: 12 });
    cap.translate(0, 0, -(DEPTH + 0.02) / 2);
    mailbox.add(shadowed(new THREE.Mesh(cap, materials.snow)));
    for (let i = 0; i < 7; i += 1) {
      const lump = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06 + (i % 3) * 0.018, 16, 12), materials.snow));
      lump.scale.y = 0.7;
      lump.position.set(-0.42 + i * 0.14, H + W / 2 + 0.07 + Math.sin(i * 2.3) * 0.015, -0.4 + ((i * 37) % 80) / 100);
      mailbox.add(lump);
    }
    const flagSnow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), materials.snow);
    flagSnow.scale.set(0.9, 0.55, 1.6);
    flagSnow.position.set(0, 0.8, -0.13);
    flagPivot.add(flagSnow);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), materials.snow);
    mound.scale.set(1.05, 0.15, 0.82);
    mound.position.y = -1.22;
    mound.receiveShadow = true;
    scene.add(mound);
    for (const [x, z, size] of [[-0.55, 0.3, 0.24], [0.5, -0.25, 0.2], [0.3, 0.45, 0.16]]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 14), materials.snow);
      bump.scale.y = 0.45;
      bump.position.set(x, -1.12, z);
      bump.receiveShadow = true;
      scene.add(bump);
    }
  }

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.2;
  ground.receiveShadow = true;
  scene.add(ground);
  const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: stageGlow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = -1.19;
  scene.add(glowDisc);

  const innerLight = new THREE.PointLight('#ffb36b', 0, 2.6, 1.6);
  innerLight.position.set(0, 0.42, 0.35);
  mailbox.add(innerLight);

  // El sobre, acostado dentro del buzón.
  const envelope = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.008), [
    materials.paper, materials.paper, materials.paper, materials.paper, materials.envelope, materials.paper,
  ]);
  envelope.castShadow = true;
  if (!empty) mailbox.add(envelope);
  const envelopeStart = new THREE.Vector3(0, WALL + 0.03, 0.05);
  const envelopeStartRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const envelopeTarget = new THREE.Vector3(0, 0.82, 1.45);
  const envelopeTargetRotation = new THREE.Quaternion();
  const flightControl = new THREE.Vector3(0, 0.08, 1.35);
  const flightPoint = new THREE.Vector3();

  // Destellos que suben alrededor.
  const SPARKS = 46;
  const sparkPositions = new Float32Array(SPARKS * 3);
  const sparkColors = new Float32Array(SPARKS * 3);
  const sparkSpeed = new Float32Array(SPARKS);
  // En Navidad son copos de nieve que caen; el resto del año, destellos que suben.
  const palette = christmas
    ? [new THREE.Color('#ffffff'), new THREE.Color('#e3eeff'), new THREE.Color('#cfe0ff')]
    : [new THREE.Color('#ffc2d0'), new THREE.Color('#f3c873'), new THREE.Color('#ff8fae')];
  for (let i = 0; i < SPARKS; i += 1) {
    sparkPositions.set([(Math.random() - 0.5) * 3.4, -1.1 + Math.random() * 3, (Math.random() - 0.5) * 2.4], i * 3);
    sparkColors.set(palette[i % palette.length].toArray(), i * 3);
    sparkSpeed[i] = 0.08 + Math.random() * 0.2;
  }
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  sparkGeometry.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
  const sparks = new THREE.Points(sparkGeometry, new THREE.PointsMaterial({ size: christmas ? 0.085 : 0.07, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(sparks);

  // Estado de la animación.
  let progress = 0;
  let direction = 0;
  let peekStart = -Infinity;
  let announced = false;
  let hover = 0;
  let hoverTarget = 0;
  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();
  let running = false;
  let inView = false;
  let frame = 0;
  let last = performance.now();
  const startTime = last;

  function frameCamera() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const distance = 5.3 / Math.min(1, camera.aspect / 1.05);
    camera.position.copy(lookAt).addScaledVector(viewDirection, distance);
    camera.lookAt(lookAt);
    camera.updateProjectionMatrix();
    // El sobre termina mirando a la cámara, un poco inclinado.
    const helper = new THREE.Object3D();
    helper.position.copy(envelopeTarget);
    helper.lookAt(camera.position);
    helper.rotateZ(-0.06);
    envelopeTargetRotation.copy(helper.quaternion);
  }

  function update(now) {
    // `elapsed` mueve la apertura en tiempo real aunque el equipo dibuje pocos cuadros; `delta` suaviza.
    const elapsed = Math.min(0.25, (now - last) / 1000);
    const delta = Math.min(0.05, elapsed);
    last = now;
    const time = (now - startTime) / 1000;

    if (direction) {
      progress = clamp(progress + (direction > 0 ? elapsed / OPEN_TIME : -elapsed / CLOSE_TIME));
      if (direction > 0 && progress === 1 && !announced) {
        announced = true;
        onOpened?.();
      }
      if (progress === 0 || progress === 1) direction = 0;
    }
    const p = progress;
    const calm = 1 - easeOut(seg(p, 0, 0.3));
    hover += (hoverTarget - hover) * Math.min(1, delta * 8);
    pointer.lerp(pointerTarget, Math.min(1, delta * 5));

    // Vaivén suave y seguimiento del mouse; se quieta al abrir.
    const sway = reduceMotion ? 0 : Math.sin(time * 0.6) * 0.12;
    mailbox.rotation.y = (sway + pointer.x * 0.35) * calm;
    mailbox.rotation.x = pointer.y * 0.08 * calm;
    mailbox.position.y = reduceMotion ? 0 : Math.sin(time * 1.2) * 0.025 * calm;

    // Buzón vacío: al tocarlo la puerta se abre, se ve que no hay nada, tiembla un poco y se cierra.
    const peekTime = (now - peekStart) / 1000;
    let peekOpen = 0;
    if (peekTime >= 0 && peekTime < 2.8) {
      if (peekTime < 0.5) peekOpen = easeOut(peekTime / 0.5);
      else if (peekTime < 2.1) peekOpen = 1;
      else peekOpen = 1 - easeInOut((peekTime - 2.1) / 0.7);
      if (!reduceMotion && peekTime > 0.6 && peekTime < 1.4) mailbox.rotation.z = Math.sin(peekTime * 32) * 0.025 * (1.4 - peekTime);
      else mailbox.rotation.z = 0;
    }

    const doorOpen = Math.max(easeOutBack(seg(p, 0, 0.32)), peekOpen * 0.92);
    doorPivot.rotation.x = doorOpen * 1.72 + hover * 0.16 * (1 - doorOpen);
    const flagDown = empty ? 1 : easeInOut(seg(p, 0.08, 0.38));
    flagPivot.rotation.x = flagDown * (Math.PI / 2) + (reduceMotion ? 0 : Math.sin(time * 3) * 0.04 * (1 - flagDown));
    innerLight.intensity = Math.max(easeOut(seg(p, 0.05, 0.4)) * 4, peekOpen * 2.2) + hover * 1.4;
    materials.envelope.emissiveIntensity = easeOut(seg(p, 0.5, 1)) * 0.22;

    // Vuelo del sobre: sale deslizándose por la puerta y sube girando hacia la cámara.
    const fly = easeInOut(seg(p, 0.22, 0.95));
    const u = 1 - fly;
    flightPoint.set(0, 0, 0)
      .addScaledVector(envelopeStart, u * u)
      .addScaledVector(flightControl, 2 * u * fly)
      .addScaledVector(envelopeTarget, fly * fly);
    envelope.position.copy(flightPoint);
    if (p > 0.95 && !reduceMotion) envelope.position.y += Math.sin(time * 2.2) * 0.02;
    envelope.quaternion.slerpQuaternions(envelopeStartRotation, envelopeTargetRotation, easeInOut(seg(p, 0.35, 0.95)));
    envelope.scale.setScalar(1 + easeOut(seg(p, 0.4, 1)) * 0.35);

    if (!reduceMotion) {
      const positions = sparkGeometry.attributes.position.array;
      for (let i = 0; i < SPARKS; i += 1) {
        if (christmas) {
          positions[i * 3 + 1] -= sparkSpeed[i] * delta * 1.6;
          positions[i * 3] += Math.sin(time * 0.9 + i) * delta * 0.06;
          if (positions[i * 3 + 1] < -1.15) positions[i * 3 + 1] = 1.9;
        } else {
          positions[i * 3 + 1] += sparkSpeed[i] * delta * (1 + p * 2);
          if (positions[i * 3 + 1] > 1.9) positions[i * 3 + 1] = -1.1;
        }
      }
      sparkGeometry.attributes.position.needsUpdate = true;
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
    if (running) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    } else {
      cancelAnimationFrame(frame);
    }
  }

  const resizeObserver = new ResizeObserver(() => { frameCamera(); if (!running) update(performance.now()); });
  resizeObserver.observe(container);
  const viewObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncRunning(); }, { rootMargin: '120px' });
  viewObserver.observe(container);
  document.addEventListener('visibilitychange', syncRunning);

  // Solo el mouse inclina el buzón; en el celular el dedo sigue sirviendo para desplazarse.
  function onPointerMove(event) {
    if (event.pointerType !== 'mouse') return;
    const bounds = container.getBoundingClientRect();
    pointerTarget.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1);
    hoverTarget = 1;
  }
  function onPointerLeave() { pointerTarget.set(0, 0); hoverTarget = 0; }
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerleave', onPointerLeave);

  frameCamera();
  update(performance.now());

  return {
    peek() {
      peekStart = performance.now();
      if (reduceMotion || !running) update(performance.now());
    },
    open() {
      if (progress === 1) { onOpened?.(); return; }
      announced = false;
      if (reduceMotion) {
        progress = 1;
        announced = true;
        update(performance.now());
        onOpened?.();
        return;
      }
      direction = 1;
    },
    close() {
      announced = false;
      if (reduceMotion) { progress = 0; direction = 0; update(performance.now()); return; }
      direction = -1;
    },
    dispose() {
      cancelAnimationFrame(frame);
      running = false;
      resizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', syncRunning);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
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
