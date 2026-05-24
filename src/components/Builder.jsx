import { useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { randomConfig } from '../data/randomConfig.js';
import WizLogo from './WizLogo.jsx';
import {
  assetRegistry, skinColor, hairColor, topColor, bottomColor, shoeColor,
} from '../data/assetRegistry.js';
import { GLOBAL_VIEWBOX } from '../rig/rigSpec.js';
import CharacterCanvas from './CharacterCanvas.jsx';
import './Builder.css';

// ── Tabs ────────────────────────────────────────────────────────────

const TABS = [
  { key: 'faceShape', label: 'Face',   icon: '<circle cx="12" cy="11" r="7" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M9 14h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
  { key: 'hair',      label: 'Hair',   icon: '<path d="M6 15c0-5 2.5-10 6-10s6 5 6 10" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>' },
  { key: 'eyebrows',  label: 'Brows',  icon: '<path d="M4 12h7M13 12h7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' },
  { key: 'eyes',      label: 'Eyes',   icon: '<circle cx="8" cy="12" r="2.5" fill="currentColor"/><circle cx="16" cy="12" r="2.5" fill="currentColor"/>' },
  { key: 'nose',      label: 'Nose',   icon: '<path d="M12 5v10M9 15c1.5 1 4.5 1 6 0" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>' },
  { key: 'mouth',     label: 'Mouth',  icon: '<path d="M7 11c1 5 9 5 10 0" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>' },
  { key: 'top',       label: 'Top',    icon: '<rect x="5" y="7" width="14" height="11" rx="3" stroke="currentColor" stroke-width="2" fill="none"/><path d="M9 7V5h6v2" stroke="currentColor" stroke-width="2" fill="none"/>' },
  { key: 'bottom',    label: 'Bottom', icon: '<path d="M6 6h12v6l-3 5h-2l-1-3-1 3h-2l-3-5z" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
  { key: 'shoes',     label: 'Shoes',  icon: '<path d="M4 14c0-3 4-6 8-6s8 3 8 6H4z" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>' },
];

const THUMB_VB = {
  faceShape: '200 50 1700 1700',
  hairFront: '150 -50 1800 1000',
  hairBack:  '150 -150 1800 1800',
  eyebrows:  '500 620 1100 240',
  eyes:      '500 720 1100 300',
  nose:      '800 550 500 750',
  mouth:     '650 1200 800 450',
  top:       '350 1750 1450 1650',
  bottom:    '400 3250 1300 1100',
  sleeve:    '1200 1700 900 1200',
};

// ── Presentational ──────────────────────────────────────────────────

/** Reusable 3D tilt button — dark base stays put, lighter face shifts toward cursor.
 *  A diagonal shine line sweeps across on hover. */
function Tilt3D({ className, activeClass, onClick, children }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState(null);

  const onMove = useCallback((e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setOffset({
      x: (e.clientX - r.left) / r.width  - 0.5,
      y: (e.clientY - r.top)  / r.height - 0.5,
    });
  }, []);

  const onLeave = useCallback(() => setOffset(null), []);

  const faceStyle = offset ? {
    transform: `translate(${offset.x * 10}px, ${offset.y * 8}px)`,
  } : {};

  // Shine position follows cursor X
  const shinePos = offset ? `${(offset.x + 0.5) * 100}%` : '-50%';

  return (
    <button ref={ref}
      className={`tilt3d ${className || ''} ${activeClass || ''} ${offset ? 'tilt3d--hover' : ''}`}
      onClick={onClick}
      onMouseMove={onMove}
      onMouseLeave={onLeave}>
      <span className="tilt3d__face" style={faceStyle}>
        {children}
        <span className="tilt3d__shine"
          style={{ left: shinePos }} />
      </span>
    </button>
  );
}

function TiltTab({ tab, active, onClick }) {
  return (
    <Tilt3D className="tab-rail__tab"
      activeClass={active ? 'tab-rail__tab--active' : ''}
      onClick={onClick}>
      <svg className="tab-rail__icon" viewBox="0 0 24 24" fill="none"
        dangerouslySetInnerHTML={{ __html: tab.icon }} />
      {tab.label}
    </Tilt3D>
  );
}

function TabRail({ tabs, active, onSelect }) {
  return (
    <div className="tab-rail">
      {tabs.map(t => (
        <TiltTab key={t.key} tab={t} active={active === t.key}
          onClick={() => onSelect(t.key)} />
      ))}
    </div>
  );
}

function lighten(hex, amount = 0.35) {
  if (!hex) return hex;
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, ((n >> 16) & 0xff) + Math.round((255 - ((n >> 16) & 0xff)) * amount));
  const g = Math.min(255, ((n >> 8) & 0xff) + Math.round((255 - ((n >> 8) & 0xff)) * amount));
  const b = Math.min(255, (n & 0xff) + Math.round((255 - (n & 0xff)) * amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function OptionGrid({ category, options, selected, onSelect, label, color }) {
  const vb = THUMB_VB[category] || GLOBAL_VIEWBOX;
  const gStyle = color ? { color, '--detail': lighten(color) } : undefined;
  return (
    <div>
      {label && <p className="section-label">{label}</p>}
      <div className="option-grid">
        {options.map(opt => (
          <button key={opt.id}
            className={`option-thumb ${selected === opt.id ? 'option-thumb--selected' : ''}`}
            onClick={() => onSelect(category, opt.id)} title={opt.label}>
            <svg viewBox={vb} fill="none">
              <g style={gStyle}
                dangerouslySetInnerHTML={{ __html: opt.svg }} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}

function SwatchRow({ label, swatches, selected, onSelect }) {
  return (
    <div className="swatch-row">
      <span className="swatch-row__label">{label}</span>
      <div className="swatch-row__colors">
        {swatches.map(hex => (
          <button key={hex}
            className={`swatch ${selected === hex ? 'swatch--selected' : ''}`}
            style={{ background: hex }}
            onClick={() => onSelect(hex)} />
        ))}
      </div>
    </div>
  );
}

// ── Tab content configs ─────────────────────────────────────────────
// Maps tab key → sections (option grids) + colors (swatch rows)

const TAB_CONTENT = {
  faceShape: {
    sections: [{ cat: 'faceShape', configKey: 'faceShape' }],
    colors: [{ key: 'skinColor', label: 'Skin', swatches: skinColor }],
  },
  hair: {
    sections: [
      { cat: 'hairFront', configKey: 'hairFront', label: 'Front' },
      { cat: 'hairBack',  configKey: 'hairBack',  label: 'Back' },
    ],
    colors: [{ key: 'hairColor', label: 'Color', swatches: hairColor }],
  },
  eyebrows: {
    sections: [{ cat: 'eyebrows', configKey: 'eyebrows' }],
  },
  eyes: {
    sections: [{ cat: 'eyes', configKey: 'eyes' }],
  },
  nose:  { sections: [{ cat: 'nose',  configKey: 'nose' }] },
  mouth: { sections: [{ cat: 'mouth', configKey: 'mouth' }] },
  top: {
    sections: [
      { cat: 'top',    configKey: 'top',    label: 'Top',    colorKey: 'topColor' },
      { cat: 'sleeve', configKey: 'sleeve', label: 'Sleeve', colorKey: 'topColor' },
    ],
    colors: [{ key: 'topColor', label: 'Color', swatches: topColor }],
  },
  bottom: {
    sections: [{ cat: 'bottom', configKey: 'bottom', colorKey: 'bottomColor' }],
    colors: [{ key: 'bottomColor', label: 'Color', swatches: bottomColor }],
  },
  shoes: {
    sections: [],
    colors: [{ key: 'shoeColor', label: 'Color', swatches: shoeColor }],
  },
};

// ── Builder ─────────────────────────────────────────────────────────

export default function Builder({ config, dispatch, onDone }) {
  const [activeTab, setActiveTab] = useState('faceShape');

  const handleCanvasDrag = useCallback((changes) => {
    dispatch({ type: 'SET_BATCH', values: changes });
  }, [dispatch]);

  const handleOption = useCallback((category, id) => {
    // Map registry category → config key
    const content = TAB_CONTENT[activeTab];
    const section = content?.sections.find(s => s.cat === category);
    const configKey = section?.configKey || category;
    dispatch({ type: 'SET_OPTION', category: configKey, id });
  }, [activeTab, dispatch]);

  const handleColor = useCallback((key, hex) => {
    dispatch({ type: 'SET_COLOR', key, hex });
  }, [dispatch]);

  const tabContent = TAB_CONTENT[activeTab];

  return (
    <motion.div className="builder"
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.4, ease: 'easeInOut' }}>

      <div className="builder__preview">
        <div className="builder__preview-card">
          <CharacterCanvas config={config} interactive onConfigChange={handleCanvasDrag} />
        </div>
        <p className="builder__hint">
          tip — drag hands, feet, or the head to reshape your character.
        </p>
      </div>

      <div className="builder__panel">
        <div className="builder__logo-row">
          <WizLogo />
        </div>
        <TabRail tabs={TABS} active={activeTab} onSelect={setActiveTab} />

        {/* Option grids for this tab */}
        {tabContent?.sections.map(sec => (
          <OptionGrid
            key={sec.cat}
            category={sec.cat}
            options={assetRegistry[sec.cat] || []}
            selected={config[sec.configKey]}
            onSelect={handleOption}
            label={sec.label}
            color={sec.colorKey ? config[sec.colorKey] : undefined}
          />
        ))}

        {/* Tab-specific color swatches */}
        {tabContent?.colors?.map(c => (
          <SwatchRow key={c.key} label={c.label} swatches={c.swatches}
            selected={config[c.key]} onSelect={hex => handleColor(c.key, hex)} />
        ))}

        <div className="builder__footer">
          <Tilt3D className="btn btn--secondary"
            onClick={() => dispatch({ type: 'RANDOMIZE', config: randomConfig() })}>
            Randomize
          </Tilt3D>
          <Tilt3D className="btn btn--primary" onClick={onDone}>
            Done
          </Tilt3D>
        </div>
      </div>
    </motion.div>
  );
}
