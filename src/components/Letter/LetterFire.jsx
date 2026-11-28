// Fuego de la carta nueva: llamas al pie y brasas que suben por detrás del texto.
// Posiciones y ritmos salen del índice para que no cambien en cada render.
const FLAMES = Array.from({ length: 17 }, (_, index) => ({
  '--x': `${(index / 16) * 100}%`,
  '--w': `${34 + ((index * 13) % 26)}px`,
  '--h': `${42 + ((index * 29) % 46)}px`,
  '--d': `${(0.9 + ((index * 7) % 10) / 10).toFixed(1)}s`,
  '--delay': `${(-((index * 11) % 20) / 10).toFixed(1)}s`,
}));

const EMBERS = Array.from({ length: 24 }, (_, index) => ({
  '--x': `${4 + ((index * 37) % 92)}%`,
  '--s': `${3 + ((index * 5) % 4)}px`,
  '--d': `${(3.5 + ((index * 17) % 40) / 10).toFixed(1)}s`,
  '--delay': `${(-((index * 23) % 70) / 10).toFixed(1)}s`,
  '--rise': `${180 + ((index * 53) % 260)}px`,
  '--drift': `${((index * 31) % 50) - 25}px`,
}));

export default function LetterFire() {
  return (
    <div className="letter-fire" aria-hidden="true">
      <span className="letter-fire__glow" />
      {FLAMES.map((style, index) => <i className="letter-fire__flame" style={style} key={`flame-${index}`} />)}
      {EMBERS.map((style, index) => <i className="letter-fire__ember" style={style} key={`ember-${index}`} />)}
    </div>
  );
}
