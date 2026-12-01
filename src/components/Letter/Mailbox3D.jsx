import { useEffect, useRef, useState } from 'react';
import { useNearViewport } from '../../utils/useNearViewport.js';

// Buzón en 3D. Three.js se descarga solo cuando aparece esta parte de la página;
// si el dispositivo no puede dibujar 3D, se muestra el buzón plano de siempre (`fallback`).
// `empty`: no hay carta; al tocarlo la puerta se abre, se ve que está vacío y se vuelve a cerrar.
// `christmas`: rojo navideño, nieve encima y en el suelo, y copos cayendo.
export default function Mailbox3D({ onOpen, resetKey, fallback, empty = false, christmas = false }) {
  const holderRef = useRef(null);
  const sceneRef = useRef(null);
  const near = useNearViewport(holderRef);
  const onOpenRef = useRef(onOpen);
  const [status, setStatus] = useState('loading');
  const [opening, setOpening] = useState(false);
  const [peeked, setPeeked] = useState(false);

  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);

  useEffect(() => {
    if (!near) return undefined;
    let cancelled = false;
    let scene = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    import('./mailboxScene.js')
      .then(({ createMailboxScene }) => createMailboxScene(holderRef.current, { reduceMotion, empty, christmas, onOpened: () => onOpenRef.current?.() }))
      .then((created) => {
        if (cancelled) { created.dispose(); return; }
        scene = created;
        sceneRef.current = created;
        setStatus('ready');
      })
      .catch((error) => {
        console.warn('No se pudo dibujar el buzón en 3D; se usa el buzón plano.', error);
        if (!cancelled) setStatus('failed');
      });

    return () => {
      cancelled = true;
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [near, empty, christmas]);

  // Al cerrar la carta, el sobre vuelve a su sitio y la puerta se cierra.
  useEffect(() => {
    if (!resetKey) return;
    sceneRef.current?.close();
    setOpening(false);
  }, [resetKey]);

  if (status === 'failed') return fallback;

  function open() {
    if (empty) {
      sceneRef.current?.peek();
      setPeeked(true);
      return;
    }
    if (!sceneRef.current) { onOpen?.(); return; }
    if (opening) return;
    setOpening(true);
    sceneRef.current.open();
  }

  let hint = opening ? 'Abriendo tu carta…' : 'Toca el buzón: tienes una carta nueva';
  if (empty) hint = peeked ? 'Todavía no hay cartas nuevas… pronto llegará una ♡' : 'El buzón está vacío por ahora';

  return (
    <button className={`mailbox-3d${status === 'ready' ? ' is-ready' : ''}${opening ? ' is-opening' : ''}${empty ? ' is-empty' : ''}`} type="button" onClick={open} aria-label={empty ? 'Mirar dentro del buzón: está vacío por ahora' : 'Abrir la carta nueva'}>
      <span className="mailbox-3d__canvas" ref={holderRef} aria-hidden="true" />
      <span className="mailbox-3d__hint" aria-live="polite">{hint}</span>
    </button>
  );
}
