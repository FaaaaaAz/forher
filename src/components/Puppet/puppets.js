import tomiImage from '../../assets/navidad/tomi.webp';
import santaImage from '../../assets/navidad/santa.webp';
import santaLaughSound from '../../assets/audio/santa-jojojo.mp3';
import tomiBarkSound from '../../assets/audio/tomi-guau.mp3';

// Sube y baja suave entre 0 y 1 (0 fuera de ese rango): sirve para gestos que empiezan y terminan.
export const bump = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2);

// Coordenadas en píxeles de cada foto original. Las zonas se aplican en orden: primero la cabeza
// y después lo que cuelga de ella (orejas, pompón), para que se muevan juntas y con un poco de retraso.

// Cabeza de Tomi: vaivén, una inclinación curiosa de vez en cuando y un sacudón de alegría al tocarlo.
function tomiHead(t, excitedAt) {
  const idle = 0.045 * Math.sin(t * 0.9) + 0.015 * Math.sin(t * 2.3);
  const curious = 0.15 * bump(((t % 7) - 4.2) / 1.8);
  const since = t - excitedAt;
  const shake = since > 0 && since < 1.3 ? 0.13 * Math.sin(since * 19) * Math.exp(-since * 2.2) : 0;
  return idle + curious + shake;
}

export const TOMI = {
  src: tomiImage,
  size: [1134, 1387],
  ground: [567, 1387],
  zones: [
    { center: [560, 380], radius: [480, 335], pivot: [530, 730], inner: 0.82, outer: 1.12 },
    { center: [235, 410], radius: [150, 150], pivot: [320, 280], inner: 0.6, outer: 1.15 },
    { center: [780, 545], radius: [120, 120], pivot: [735, 450], inner: 0.6, outer: 1.15 },
    { center: [965, 490], radius: [130, 130], pivot: [880, 350], inner: 0.7, outer: 1.3 },
  ],
  mouth: { center: [480, 655], radius: [95, 70], top: 600, amount: 0.07 },
  // Mandíbula: desde el labio de arriba (`line`) hasta el mentón; `drop` es cuánto se estira (0,4 = 40 %).
  jaw: { center: [478, 690], radius: [130, 125], line: 600, drop: 0.42 },
  eyes: [[417, 374, 37, 33], [625, 424, 36, 32]],
  blinkReach: 1.7,
  greeting: '¡Guau!',
  sound: tomiBarkSound,
  burst: '♥',
  burstColor: '#ff5d73',
  drive(t, excitedAt) {
    const excited = Math.max(0, 1 - (t - excitedAt) / 2.5);
    const bark = bump((t - excitedAt - 0.05) / 0.42);
    const head = tomiHead(t, excitedAt) - bark * 0.06;
    const lagged = tomiHead(t - 0.28, excitedAt);
    return {
      breath: 0.013 * Math.sin(t * (2.3 + excited * 2)),
      angles: [head, -lagged * 0.9 + 0.025 * Math.sin(t * 1.7 + 1), -lagged * 0.7 + 0.02 * Math.sin(t * 1.5), tomiHead(t - 0.4, excitedAt) * 1.3 + 0.03 * Math.sin(t * 1.1)],
      open: (0.5 + 0.5 * Math.sin(t * (6.5 + excited * 5))) * (0.6 + excited * 0.6) * (1 - bark) + bark,
      jaw: bark,
    };
  },
};

// Risa de Santa: tres rebotes de "jo, jo, jo" cada tanto, o cuando lo tocan.
function santaLaugh(t, excitedAt) {
  const since = t - excitedAt;
  const phase = since > 0 && since < 1.5 ? since : (t % 7) - 4;
  if (phase <= 0 || phase >= 1.5) return { bounce: 0, active: 0 };
  const envelope = Math.sin((Math.PI * phase) / 1.5);
  return { bounce: Math.abs(Math.sin((phase / 1.5) * Math.PI * 3)) * envelope, active: envelope };
}

function santaHead(t, excitedAt) {
  const laugh = santaLaugh(t, excitedAt);
  return 0.03 * Math.sin(t * 0.8) + 0.012 * Math.sin(t * 2.1) + laugh.bounce * 0.035;
}

export const SANTA = {
  src: santaImage,
  size: [1246, 1263],
  ground: [623, 1263],
  zones: [
    { center: [585, 330], radius: [400, 330], pivot: [545, 640], inner: 0.8, outer: 1.1 },
    { center: [885, 200], radius: [85, 85], pivot: [820, 150], inner: 0.6, outer: 1.2 },
    { center: [290, 585], radius: [115, 150], pivot: [250, 740], inner: 0.7, outer: 1.1 },
  ],
  mouth: { center: [563, 440], radius: [62, 50], top: 397, amount: 0.14 },
  eyes: [[466, 328, 30, 30], [578, 290, 34, 28]],
  blinkReach: 1.45,
  twinkle: [720, 0, 1200, 600],
  greeting: null,
  sound: santaLaughSound,
  burst: '✦',
  burstColor: '#ffd36b',
  drive(t, excitedAt) {
    const laugh = santaLaugh(t, excitedAt);
    const since = t - excitedAt;
    const thumb = 0.09 * bump(((t % 5) - 1) / 0.9) + (since > 0 && since < 1.2 ? 0.1 * Math.sin(since * 12) * Math.exp(-since * 2) : 0);
    return {
      breath: 0.011 * Math.sin(t * 2) + laugh.bounce * 0.022,
      angles: [santaHead(t, excitedAt), santaHead(t - 0.35, excitedAt) * 1.4 + 0.04 * Math.sin(t * 1.3), thumb],
      open: laugh.bounce,
    };
  },
};
