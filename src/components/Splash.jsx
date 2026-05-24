import { motion } from 'framer-motion';
import buildYourRaw from '../assets/build-your.svg?raw';
import wizRaw from '../assets/wiz.svg?raw';
import './Splash.css';

// Split "build your" into individual letter SVG clips isn't practical since
// it's one path. Instead we'll animate the whole word with a letter-like
// cascade using clip masks on wrapper spans.

const LETTERS = 'build your'.split('');

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.3 },
  },
};

const letterVariants = {
  hidden: { y: 40, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 300, damping: 15 },
  },
};

const wizVariants = {
  hidden: { opacity: 0, scale: 0.5, rotate: 0 },
  visible: {
    opacity: 1,
    scale: 1,
    rotate: 8,
    transition: {
      type: 'spring',
      stiffness: 150,
      damping: 12,
      delay: 0.9,
    },
  },
};

const fadeOut = {
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: 0.35, ease: 'easeInOut' },
  },
};

export default function Splash({ onComplete }) {
  return (
    <motion.div className="splash" exit={fadeOut.exit}>
      {/* "build your" — letter cascade */}
      <motion.div
        className="splash__build-your"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        onAnimationComplete={() => {
          // After full animation, wait a beat then transition
          setTimeout(onComplete, 1400);
        }}
      >
        {LETTERS.map((ch, i) => (
          <motion.span
            key={i}
            className="splash__letter"
            variants={letterVariants}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '3.5rem',
              fontWeight: 600,
              color: '#6DB980',
              width: ch === ' ' ? '0.25em' : undefined,
            }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </motion.span>
        ))}
      </motion.div>

      {/* "Wiz" — pops in and tilts right */}
      <motion.div
        className="splash__wiz"
        variants={wizVariants}
        initial="hidden"
        animate="visible"
      >
        <div dangerouslySetInnerHTML={{ __html: wizRaw }} />
      </motion.div>
    </motion.div>
  );
}
