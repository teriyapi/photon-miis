import { useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CharacterCanvas from './CharacterCanvas.jsx';
import './RevealScene.css';

const sceneVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.45, delayChildren: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.3 } },
};

const canvasVariants = {
  hidden: { scale: 1.6, opacity: 0, y: -30 },
  visible: {
    scale: 1, opacity: 1, y: 0,
    transition: { type: 'spring', stiffness: 90, damping: 16 },
  },
};

const ctaVariants = {
  hidden: { opacity: 0, scale: 0.6, y: 24 },
  visible: {
    opacity: 1, scale: 1, y: 0,
    transition: { type: 'spring', stiffness: 180, damping: 13 },
  },
};

const SPARKLE_COLORS = ['#6DB980', '#7fb685', '#4a9e5e', '#a8d5b0', '#3d8b52', '#b5e2c0'];

function SparkleBurst() {
  const particles = useMemo(
    () => Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const d = 35 + Math.random() * 45;
      return {
        x: Math.cos(a) * d, y: Math.sin(a) * d,
        size: 5 + Math.random() * 6,
        color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
        dur: 0.45 + Math.random() * 0.25,
      };
    }), [],
  );

  return (
    <div className="sparkle-burst">
      {particles.map((p, i) => (
        <motion.div key={i} className="sparkle"
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.2 }}
          transition={{ duration: p.dur, ease: 'easeOut' }}
          style={{ width: p.size, height: p.size, background: p.color,
                   marginLeft: -p.size/2, marginTop: -p.size/2 }} />
      ))}
    </div>
  );
}

function CtaButton({ onClick }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState(null);

  const onMove = useCallback((e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setOffset({
      x: (e.clientX - r.left) / r.width - 0.5,
      y: (e.clientY - r.top) / r.height - 0.5,
    });
  }, []);

  const onLeave = useCallback(() => setOffset(null), []);

  const faceStyle = offset ? {
    transform: `translate(${offset.x * 10}px, ${offset.y * 8}px)`,
  } : {};

  const shinePos = offset ? `${(offset.x + 0.5) * 100}%` : '-50%';

  return (
    <button ref={ref} className={`reveal__cta-base ${offset ? 'reveal__cta-base--hover' : ''}`}
      onClick={onClick} onMouseMove={onMove} onMouseLeave={onLeave}>
      <span className="reveal__cta-face" style={faceStyle}>
        wanna see who AI thinks you are?
        <span className="reveal__cta-shine" style={{ left: shinePos }} />
      </span>
    </button>
  );
}

export default function RevealScene({ config, onStartOver }) {
  const [sparkleKey, setSparkleKey] = useState(0);

  return (
    <motion.div className="reveal"
      variants={sceneVariants} initial="hidden" animate="visible" exit="exit">

      <motion.div className="reveal__canvas" variants={canvasVariants}>
        <CharacterCanvas config={config} interactive={false} />
      </motion.div>

      <motion.div className="reveal__cta-wrap" variants={ctaVariants}>
        <div style={{ position: 'relative' }}>
          <CtaButton onClick={() => setSparkleKey(k => k + 1)} />
          <AnimatePresence>
            {sparkleKey > 0 && <SparkleBurst key={sparkleKey} />}
          </AnimatePresence>
        </div>
      </motion.div>

      <motion.button className="reveal__start-over"
        initial={{ opacity: 0 }} animate={{ opacity: 0.35 }}
        transition={{ delay: 2.2, duration: 0.5 }}
        onClick={onStartOver}>
        start over
      </motion.button>
    </motion.div>
  );
}
