import { useEffect, useRef, useState } from 'react';

// Buzón en 3D. Three.js se descarga solo cuando aparece esta parte de la página;
// si el dispositivo no puede dibujar 3D, se muestra el buzón plano de siempre (`fallback`).
export default function Mailbox3D({ onOpen, resetKey, fallback }) {
  const holderRef = useRef(null);
  const sceneRef = useRef(null);
  const onOpenRef = useRef(onOpen);
  const [status, setStatus] = useState('loading');
  const [opening, setOpening] = useState(false);

  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);

  useEffect(() => {
    let cancelled = false;
    let scene = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    import('./mailboxScene.js')
      .then(({ createMailboxScene }) => createMailboxScene(holderRef.current, { reduceMotion, onOpened: () => onOpenRef.current?.() }))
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
  }, []);

  // Al cerrar la carta, el sobre vuelve a su sitio y la puerta se cierra.
  useEffect(() => {
    if (!resetKey) return;
    sceneRef.current?.close();
    setOpening(false);
  }, [resetKey]);

  if (status === 'failed') return fallback;

  function open() {
    if (!sceneRef.current) { onOpen(); return; }
    if (opening) return;
    setOpening(true);
    sceneRef.current.open();
  }

  return (
    <button className={`mailbox-3d${status === 'ready' ? ' is-ready' : ''}${opening ? ' is-opening' : ''}`} type="button" onClick={open} aria-label="Abrir la carta nueva">
      <span className="mailbox-3d__canvas" ref={holderRef} aria-hidden="true" />
      <span className="mailbox-3d__hint">{opening ? 'Abriendo tu carta…' : 'Toca el buzón: tienes una carta nueva'}</span>
    </button>
  );
}
