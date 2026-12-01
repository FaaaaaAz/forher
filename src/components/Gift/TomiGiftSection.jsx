import { useEffect, useRef, useState } from 'react';
import { useNearViewport } from '../../utils/useNearViewport.js';
import Puppet from '../Puppet/Puppet.jsx';
import { TOMI } from '../Puppet/puppets.js';
import { TOMI_GIFT_KEY } from '../../data/storageKeys.js';

// Un regalo que tiembla. Primer toque: se agrieta. Segundo: se rompe y sale Tomi, que se queda
// sentado encima de la caja abierta. Se abre una sola vez (se recuerda en este dispositivo).

function readOpened() {
  try { return window.localStorage.getItem(TOMI_GIFT_KEY) === 'opened'; } catch { return false; }
}

function saveOpened() {
  try { window.localStorage.setItem(TOMI_GIFT_KEY, 'opened'); } catch { /* Sin almacenamiento: vale solo para esta visita. */ }
}

const HINTS = {
  closed: 'Tócalo…',
  cracked: '¡Se está rompiendo! Tócalo una vez más',
  opening: '¡Sorpresa!',
  opened: '',
};

function GiftStage({ opened, onStage }) {
  const holderRef = useRef(null);
  const sceneRef = useRef(null);
  const near = useNearViewport(holderRef);
  const onStageRef = useRef(onStage);
  const [status, setStatus] = useState('loading');
  const [stage, setStage] = useState(opened ? 'opened' : 'closed');

  useEffect(() => { onStageRef.current = onStage; }, [onStage]);

  useEffect(() => {
    if (!near) return undefined;
    let cancelled = false;
    let scene = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('./giftScene.js')
      .then(({ createGiftScene }) => createGiftScene(holderRef.current, { reduceMotion, opened, onOpened: () => onStageRef.current('revealed') }))
      .then((created) => {
        if (cancelled) { created.dispose(); return; }
        scene = created;
        sceneRef.current = created;
        setStatus('ready');
      })
      .catch((error) => {
        console.warn('El regalo se muestra sin 3D.', error);
        if (!cancelled) setStatus('flat');
      });
    return () => { cancelled = true; scene?.dispose(); sceneRef.current = null; };
    // Se crea una sola vez: si se abre mientras se mira, la escena ya sabe que está abierta.
  }, [near]);

  function tap() {
    if (stage === 'opening' || stage === 'opened') return;
    let next;
    if (sceneRef.current) next = sceneRef.current.tap() === 'open' ? 'opening' : 'cracked';
    else next = stage === 'closed' ? 'cracked' : 'opening';
    setStage(next);
    onStageRef.current(next);
    if (!sceneRef.current && next === 'opening') window.setTimeout(() => onStageRef.current('revealed'), 500);
  }

  const done = stage === 'opening' || stage === 'opened';
  return (
    <button className={`gift-3d gift-3d--${stage}${status === 'ready' ? ' is-ready' : ''}${status === 'flat' ? ' is-flat' : ''}`} type="button" onClick={tap} disabled={done} tabIndex={stage === 'opened' ? -1 : undefined} aria-label={stage === 'closed' ? 'Tocar el regalo' : 'Tocar el regalo otra vez para abrirlo'} aria-hidden={stage === 'opened' || undefined}>
      <span className="gift-3d__canvas" ref={holderRef} aria-hidden="true" />
      {status === 'flat' && <span className="gift-flat" aria-hidden="true"><i className="gift-flat__lid" /><i className="gift-flat__box" /></span>}
      {HINTS[stage] && <span className="gift-3d__hint" aria-live="polite">{HINTS[stage]}</span>}
    </button>
  );
}

export default function TomiGiftSection() {
  const [stage, setStage] = useState(() => (readOpened() ? 'opened' : 'closed'));
  const isOpen = stage === 'revealed' || stage === 'opened';

  function changeStage(next) {
    setStage(next);
    if (next === 'revealed') saveOpened();
  }

  return (
    <section className={`tomi-gift tomi-gift--${stage}`} id="tomi" aria-labelledby="tomi-gift-title">
      <div className="tomi-gift__copy" key={isOpen ? 'open' : 'closed'}>
        {isOpen ? (
          <>
            <p className="chapter__eyebrow">NUESTRO REGALO</p>
            <h2 id="tomi-gift-title">Tomi, <em>para siempre.</em></h2>
            <p>Ya está en casa. Muy pronto vas a poder vestirlo, jugar con él y darle de comer.</p>
          </>
        ) : (
          <>
            <p className="chapter__eyebrow">UN REGALO PARA TI</p>
            <h2 id="tomi-gift-title">Tienes un <em>hermoso regalo.</em></h2>
            <p>Un regalo que siempre va a estar presente… ¿y qué mejor momento para dártelo que esta Navidad?</p>
          </>
        )}
      </div>

      <div className="tomi-gift__stage">
        {/* La caja toma su estado al dibujarse: si Tomi ya salió, aparece abierta en el suelo. */}
        <GiftStage opened={isOpen} onStage={changeStage} />
        {isOpen && (
          <div className={`tomi-gift__tomi${stage === 'revealed' ? ' tomi-gift__tomi--pop' : ''}`}>
            <Puppet rig={TOMI} label="Tomi, nuestro perrito con gorro de Navidad. Tócalo para saludarlo" />
          </div>
        )}
        {isOpen && <span className="tomi-gift__hint">Tócalo para saludarlo ♡</span>}
      </div>
    </section>
  );
}
