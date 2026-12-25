import { useEffect, useRef } from 'react';
import { createEngine } from './world/engine.js';

export default function App() {
  const host = useRef(null);
  useEffect(() => {
    const engine = createEngine(host.current, { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
    engine.setStatus({ dadi: 'chai', nandini: 'ladle', yash: 'book', anjali: 'watch', krish: 'chai', poo: 'chai', rohan: 'book' });
    return () => engine.destroy();
  }, []);
  return <main ref={host} className="house" />;
}
