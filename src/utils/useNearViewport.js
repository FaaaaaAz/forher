import { useEffect, useState } from 'react';

// Avisa cuando un elemento está por entrar en pantalla (y se queda así). Armar una escena 3D
// congela unos instantes el celular: se hace solo cuando de verdad se va a ver, no al abrir la app.
export function useNearViewport(ref, margin = '350px') {
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near || !ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin, near]);

  return near;
}
