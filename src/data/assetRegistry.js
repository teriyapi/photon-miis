/**
 * Asset registry — every category → array of { id, label, svg }.
 * Reads from manifest first, placeholder fallback.
 */
import { referenceManifest } from './referenceManifest.js';
import { placeholder } from './placeholders.js';
import cloudShirtRaw from '../assets/clothes/top--cloudshirt.svg?raw';
import jeansRaw from '../assets/clothes/bottom--jeans.svg?raw';

const m = referenceManifest.parts;

function markup(partId) { return m[partId]?.markup ?? null; }

/** Strip outer <svg> tag, colorize, wrap in positioning transform.
 *  strokeMode: 'same' = strokes match fill (currentColor),
 *              'detail' = strokes use a lighter complementary var(--detail) */
function processClothing(raw, tx, ty, strokeMode = 'same') {
  let inner = raw.replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '');
  inner = inner.replaceAll('fill="#454545"', 'fill="currentColor"');
  if (strokeMode === 'detail') {
    // Grey strokes (#454545) = texture/stitching lines → lighter detail color
    // Black strokes = structural outlines → match the fill color
    inner = inner.replaceAll('stroke="#454545"', 'stroke="var(--detail,currentColor)"');
    inner = inner.replaceAll('stroke="black"', 'stroke="currentColor"');
  } else {
    inner = inner.replaceAll('stroke="#454545"', 'stroke="currentColor"');
    inner = inner.replaceAll('stroke="black"', 'stroke="currentColor"');
  }
  return `<g transform="translate(${tx},${ty})">${inner}</g>`;
}

function entry(partId, category, label) {
  const svg = markup(partId);
  return { id: partId, label, svg: svg ?? placeholder(category, label), real: svg !== null };
}

function combined(ids, category, label) {
  const parts = ids.map(id => markup(id)).filter(Boolean);
  return {
    id: category, label,
    svg: parts.length === ids.length ? parts.join('') : placeholder(category, label),
    real: parts.length === ids.length,
  };
}

// ── Registry ────────────────────────────────────────────────────────

export const assetRegistry = {
  // ── Body (fixed) ──
  torso:  [entry('torso', 'torso', 'Torso')],
  legs:   [combined(['leg-tube-left', 'leg-tube-right'], 'legs', 'Legs')],
  feet:   [combined(['shoe-left', 'shoe-right'], 'feet', 'Shoes')],
  neck:   [entry('neck', 'neck', 'Neck')],

  // ── Head bundle ──
  faceShape: [entry('face--round', 'faceShape', 'Round')],

  hairFront: [
    entry('hair--middle-part',               'hairFront', 'Middle Part'),
    entry('hair--bangslonghair-front',       'hairFront', 'Bangs Long'),
    entry('hair--shortgrass-frontnoback',    'hairFront', 'Short Grass'),
    entry('hair--middlepart-front',          'hairFront', 'Middle Part V2'),
    entry('hair--pigstail',                  'hairFront', 'Pigtails'),
    entry('hair--shorthairfluffy',           'hairFront', 'Short Fluffy'),
  ],

  hairBack: [
    { id: 'none', label: 'None', svg: '', real: true },
    entry('hair--longhair-back',  'hairBack', 'Long Back'),
    entry('hair--short-back',     'hairBack', 'Short Back'),
  ],

  eyebrows: [
    entry('eyebrows--straight',      'eyebrows', 'Straight'),
    entry('eyebrows--roundnormal',   'eyebrows', 'Round'),
    entry('eyebrows--roundraised',   'eyebrows', 'Raised'),
    entry('eyebrows--downturned',    'eyebrows', 'Downturned'),
    entry('eyebrows--intenseangry',  'eyebrows', 'Intense'),
    entry('eyebrows--wiggly',        'eyebrows', 'Wiggly'),
  ],

  eyes: [
    entry('eyes--round',            'eyes', 'Round'),
    entry('eyes--roundclosed',      'eyes', 'Closed'),
    entry('eyes--roundglasses',     'eyes', 'Glasses'),
    entry('eyes--mischievouseyes',  'eyes', 'Mischievous'),
    entry('eyes--eyelashesround',   'eyes', 'Eyelashes'),
    entry('eyes--rectangle',        'eyes', 'Rectangle'),
    entry('eyes--halfclosedround',  'eyes', 'Half Closed'),
  ],

  nose: [
    entry('nose--long-round',   'nose', 'Long Round'),
    entry('nose--roundsmall',   'nose', 'Small Round'),
    entry('nose--straight',     'nose', 'Straight'),
    entry('nose--biground',     'nose', 'Big Round'),
    entry('nose--longslender',  'nose', 'Long Slender'),
    entry('nose--triangle',     'nose', 'Triangle'),
    entry('nose--buttonnose',   'nose', 'Button'),
  ],

  mouth: [
    entry('mouth--heart-gummy-smile',    'mouth', 'Gummy Smile'),
    entry('mouth--smileroundgentle',     'mouth', 'Gentle Smile'),
    entry('mouth--smallo',               'mouth', 'Small O'),
    entry('mouth--bigsmileteeth',        'mouth', 'Big Teeth'),
    entry('mouth--bodaciouslips',        'mouth', 'Lips'),
    entry('mouth--bigsmile',             'mouth', 'Big Smile'),
    entry('mouth--mischievouscatsmile',  'mouth', 'Cat Smile'),
  ],

  // ── Body clothing ──
  top: [
    entry('top--plain-shirt', 'top', 'Plain Shirt'),
    { id: 'top--cloudshirt', label: 'Cloud Shirt',
      svg: processClothing(cloudShirtRaw, 447, 1880), real: true },
  ],

  bottom: [
    entry('bottom--shortpants', 'bottom', 'Short Pants'),
    entry('bottom--longpants',  'bottom', 'Long Pants'),
    entry('bottom--longskirt',  'bottom', 'Long Skirt'),
    { id: 'bottom--jeans', label: 'Jeans',
      svg: processClothing(jeansRaw, 490, 3085, 'detail'), real: true },
  ],

  // ── Arm ──
  tubearm: [entry('tubearm-right', 'tubearm', 'Tube Arm')],
  hand:    [entry('hand-right', 'hand', 'Hand')],

  sleeve: [
    { id: 'none', label: 'None', svg: '', real: true },
    { id: 'sleeve--plain-shirt', label: 'Short Sleeve',
      svg: markup('sleeve--plain-shirt-right') ?? placeholder('sleeve', 'Short Sleeve'), real: !!markup('sleeve--plain-shirt-right') },
    { id: 'sleeve--long-sleeve', label: 'Long Sleeve',
      svg: markup('sleeve--long-sleeve-right') ?? placeholder('sleeve', 'Long Sleeve'), real: !!markup('sleeve--long-sleeve-right') },
  ],
};

// ── Swatch arrays ───────────────────────────────────────────────────

export const skinColor = [
  '#fce4cc', '#f5d6b8', '#d4a574',
  '#a67c52', '#7a5539', '#4a3222',
];

export const hairColor = [
  '#1a1a1a', '#4a3728', '#8b6914', '#c4842d',
  '#e0c97f', '#a52a2a', '#d46a2e', '#e8e8e8',
];

export const topColor = [
  '#1a1a1a', '#2c3e50', '#c0392b', '#2980b9',
  '#27ae60', '#8e44ad', '#f39c12', '#ecf0f1',
];

export const bottomColor = [
  '#1a1a1a', '#2c3e50', '#34495e', '#7f8c8d',
  '#2980b9', '#8b6914', '#c0392b', '#d4a574',
];

export const eyeColor = [
  '#2b2b2b', '#5b4f3b', '#3b7a57', '#4a8db7',
  '#6b8e9b', '#7b8b6f',
];

export const shoeColor = [
  '#1a1a1a', '#2c3e50', '#5c4033', '#8b4513',
  '#c0392b', '#ecf0f1',
];
