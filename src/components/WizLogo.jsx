import { useState, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import wizRaw from '../assets/wiz.svg?raw';

const CONFETTI_COLORS = ['#6DB980', '#7fb685', '#4a9e5e', '#a8d5b0', '#3d8b52', '#b5e2c0'];

function ConfettiBurst() {
  const particles = useMemo(() =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const d = 50 + Math.random() * 80;
      return {
        x: Math.cos(a) * d,
        y: Math.sin(a) * d - 30,
        r: 4 + Math.random() * 5,
        rot: Math.random() * 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        dur: 0.5 + Math.random() * 0.3,
        isRect: Math.random() > 0.5,
      };
    }), []);

  return (
    <div style={{ position: 'absolute', top: '50%', left: '50%', pointerEvents: 'none' }}>
      {particles.map((p, i) => (
        <motion.div key={i}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.3, rotate: p.rot }}
          transition={{ duration: p.dur, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            width: p.r, height: p.isRect ? p.r * 1.6 : p.r,
            borderRadius: p.isRect ? 2 : '50%',
            background: p.color,
            marginLeft: -p.r / 2, marginTop: -p.r / 2,
          }}
        />
      ))}
    </div>
  );
}

export default function WizLogo() {
  const ref = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [confettiKey, setConfettiKey] = useState(0);

  const onMove = useCallback((e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -y * 25, ry: x * 25 });
  }, []);

  const onLeave = useCallback(() => setTilt({ rx: 0, ry: 0 }), []);

  return (
    <div ref={ref}
      className="wiz-logo"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={() => setConfettiKey(k => k + 1)}
      style={{
        position: 'relative',
        cursor: 'pointer',
        perspective: 400,
      }}>
      <motion.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        style={{ transformStyle: 'preserve-3d' }}
        dangerouslySetInnerHTML={{ __html: wizRaw.replace(/<svg/, '<svg style="height:48px;width:auto;display:block"') }}
      />
      <AnimatePresence>
        {confettiKey > 0 && <ConfettiBurst key={confettiKey} />}
      </AnimatePresence>
    </div>
  );
}
