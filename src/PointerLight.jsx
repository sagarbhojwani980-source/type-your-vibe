import { useEffect, useRef } from 'react';
export default function PointerLight() {
  const ref = useRef(null);
  useEffect(() => {
    const mq = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
    let frame = 0;
    const move = (e) => {
      if (!mq.matches || frame) return;
      frame = requestAnimationFrame(() => {
        ref.current.style.transform = `translate3d(${e.clientX - 200}px,${e.clientY - 200}px,0)`;
        frame = 0;
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return <div ref={ref} className="pointer-light" aria-hidden="true" />;
}
