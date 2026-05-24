import { useReducer, useState, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { characterReducer } from './state/characterReducer.js';
import { randomConfig } from './data/randomConfig.js';
import Splash from './components/Splash.jsx';
import Builder from './components/Builder.jsx';
import RevealScene from './components/RevealScene.jsx';
import WizLogo from './components/WizLogo.jsx';
import './styles/tokens.css';

const initialConfig = randomConfig();

export default function App() {
  const [config, dispatch] = useReducer(characterReducer, initialConfig);
  const [phase, setPhase] = useState('splash');

  const handleSplashDone = useCallback(() => setPhase('building'), []);
  const handleDone = useCallback(() => setPhase('reveal'), []);
  const handleStartOver = useCallback(() => setPhase('building'), []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', overflow: 'hidden' }}>
      <AnimatePresence mode="wait">
        {phase === 'splash' && (
          <Splash key="splash" onComplete={handleSplashDone} />
        )}
        {phase === 'building' && (
          <Builder
            key="builder"
            config={config}
            dispatch={dispatch}
            onDone={handleDone}
          />
        )}
        {phase === 'reveal' && (
          <RevealScene
            key="reveal"
            config={config}
            onStartOver={handleStartOver}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
