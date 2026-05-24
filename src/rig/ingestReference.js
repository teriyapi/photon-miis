/**
 * Parses avatarwithjoints.svg (original) + 6 variant SVGs.
 * Extracts individual rig parts as inner SVG markup for inline compositing.
 *
 * Variant SVGs use a different viewBox (0 0 2234 5095 vs 0 0 2070 5295).
 * A consistent offset translate(-81, 200.76) maps variant → original coords.
 */
import svgOriginal from '../assets/avatarwithjoints.svg?raw';
import svgV1 from '../assets/variants/v1.svg?raw';
import svgV2 from '../assets/variants/v2.svg?raw';
import svgV3 from '../assets/variants/v3.svg?raw';
import svgV4 from '../assets/variants/v4.svg?raw';
import svgV5 from '../assets/variants/v5.svg?raw';
import svgV6 from '../assets/variants/v6.svg?raw';

const VIEWBOX = '0 0 2070 5295';
const VARIANT_DX = -81;
const VARIANT_DY = 200.76;

// ── Anchor IDs ──────────────────────────────────────────────────────

const ANCHOR_IDS = [
  'leftarmanchorontorso', 'rightarmanchorontorso', 'neckanchor',
  'neckanchortorsobottom', 'neckanchorheadtop',
  'rightarmanchorstart', 'rightarmanchorend',
  'leftarmanchorstart', 'leftarmanchorend', 'headanchorpoint',
];

// ── Original structural part specs ──────────────────────────────────

const STRUCT_SPECS = [
  { id: 'torso', svgId: 'torso', partAnchors: ['leftarmanchorontorso', 'rightarmanchorontorso', 'neckanchor'] },
  { id: 'top--plain-shirt', svgId: 'top--plain-shirt' },
  { id: 'neck', svgId: 'neck', partAnchors: ['neckanchortorsobottom', 'neckanchorheadtop'] },
  { id: 'bottom--shortpants', svgId: 'bottom--shortpants' },
  { id: 'left-leg', svgId: 'left leg' },
  { id: 'right-leg', svgId: 'right leg' },
  { id: 'leg-tube-left', svgId: 'Rectangle 23_3' },
  { id: 'leg-tube-right', svgId: 'Rectangle 24' },
  { id: 'shoe-left', svgId: 'Rectangle 16' },
  { id: 'shoe-right', svgId: 'Rectangle 22' },
  { id: 'rightarm', svgId: 'rightarm', partAnchors: ['rightarmanchorstart', 'rightarmanchorend'] },
  { id: 'leftarm', svgId: 'leftarm', partAnchors: ['leftarmanchorstart', 'leftarmanchorend'] },
  { id: 'tubearm-right', svgId: 'tubearm', partAnchors: ['rightarmanchorstart', 'rightarmanchorend'] },
  { id: 'hand-right', svgId: 'hand' },
  { id: 'sleeve--plain-shirt-right', svgId: 'plainshirtsleeve' },
  { id: 'tubearm-left', svgId: 'tubearm_2', partAnchors: ['leftarmanchorstart', 'leftarmanchorend'] },
  { id: 'hand-left', svgId: 'hand_2' },
  { id: 'sleeve--plain-shirt-left', svgId: 'plainshirtsleeve_2' },
  { id: 'face--round', svgId: 'face--round' },
  { id: 'eyes--round', svgId: 'eyes--round' },
  { id: 'eyebrows--straight', svgId: 'eyebrows--straight' },
  { id: 'nose--long-round', svgId: 'nose--long-round' },
  { id: 'mouth--heart-gummy-smile', svgId: 'mouth--heart-gummy-smile' },
  { id: 'hair--middle-part', svgId: 'hair--middle-part' },
];

// ── Swappable prefixes to extract from variants ─────────────────────

const SWAPPABLE_PREFIXES = [
  'hair--', 'eyebrows--', 'eyes--', 'nose--', 'mouth--',
  'bottom--', 'sleeve--', 'face--blush', 'glasses--',
];

// ── Transform math (same as before) ─────────────────────────────────

const I = [1, 0, 0, 1, 0, 0];

function mul(a, b) {
  return [
    a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1],
    a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
    a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5],
  ];
}

function parseTransform(attr) {
  if (!attr) return I;
  const mats = [];
  const re = /(matrix|rotate|translate|scale)\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(attr))) {
    const v = m[2].split(/[\s,]+/).map(Number);
    switch (m[1]) {
      case 'matrix': mats.push(v); break;
      case 'rotate': {
        const r = v[0] * Math.PI / 180, cx = v[1]||0, cy = v[2]||0;
        const c = Math.cos(r), s = Math.sin(r);
        mats.push([c, s, -s, c, cx-c*cx+s*cy, cy-s*cx-c*cy]);
        break;
      }
      case 'translate': mats.push([1,0,0,1, v[0], v[1]||0]); break;
      case 'scale': mats.push([v[0],0,0, v.length>1?v[1]:v[0], 0,0]); break;
    }
  }
  return mats.reduce(mul, I);
}

function resolveCircle(el) {
  const cx = parseFloat(el.getAttribute('cx'));
  const cy = parseFloat(el.getAttribute('cy'));
  const chain = [];
  let node = el;
  while (node && node.nodeType === 1 && node.tagName !== 'svg') {
    const t = node.getAttribute('transform');
    if (t) chain.push(parseTransform(t));
    node = node.parentNode;
  }
  chain.reverse();
  const m = chain.reduce(mul, I);
  return {
    x: Math.round((m[0]*cx + m[2]*cy + m[4]) * 100) / 100,
    y: Math.round((m[1]*cx + m[3]*cy + m[5]) * 100) / 100,
  };
}

// ── Extraction helpers ──────────────────────────────────────────────

function findEl(doc, id) { return doc.querySelector(`[id="${id}"]`); }

function stripAnchorsFrom(el) {
  for (const aid of ANCHOR_IDS) {
    const c = el.querySelector?.(`[id="${aid}"]`);
    if (c) c.remove();
  }
}

function wrapSvg(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}" fill="none">${inner}</svg>`;
}

// ── Color post-processing ───────────────────────────────────────────
// Replace hardcoded SVG colors so parts respond to CSS currentColor.

const OUTLINE = '#5c4033'; // warm brown base stroke

const SKIN_IDS = new Set([
  'face--round', 'hand-right', 'hand-left', 'hand', 'hand_2',
  'neck', 'tubearm-right', 'tubearm-left', 'tubearm', 'tubearm_2',
  'leg-tube-left', 'leg-tube-right',
]);

function isSkin(id)     { return SKIN_IDS.has(id); }
function isClothFill(id){ return id.startsWith('top--') || id === 'shoe-left' || id === 'shoe-right'; }
function isStrokeCC(id) {
  return id.startsWith('hair--') ||
         id.startsWith('bottom--') || id.startsWith('sleeve--') ||
         id.startsWith('top--') || id === 'shoe-left' || id === 'shoe-right';
}

function colorize(markup, partId) {
  let s = markup;
  // 1. All strokes → placeholder token (replaced at render time by outline color)
  s = s.replaceAll('stroke="black"', `stroke="${OUTLINE}"`);
  // 2. Skin fills → currentColor
  if (isSkin(partId))     s = s.replaceAll('fill="#D9D9D9"', 'fill="currentColor"');
  // 3. Clothing fills → currentColor
  if (isClothFill(partId)) s = s.replaceAll('fill="black"', 'fill="currentColor"');
  // 4. Stroke-colored parts (hair, eyes, brows, bottom, sleeve) → currentColor stroke
  if (isStrokeCC(partId)) s = s.replaceAll(`stroke="${OUTLINE}"`, 'stroke="currentColor"');
  return s;
}

/**
 * Two outline tones per skin color:
 *   body  — outlines on face shape, hands, neck, arms (lighter on dark skin)
 *   feature — outlines on eyes, nose, mouth, eyebrows (darker on dark skin)
 */
const OUTLINE_MAP = {
  '#fce4cc': { body: '#8b6b4a', feature: '#5c4033' },
  '#f5d6b8': { body: '#7a5c3e', feature: '#5c4033' },
  '#d4a574': { body: '#6b4a30', feature: '#4a3520' },
  '#a67c52': { body: '#d4a574', feature: '#3e2a1a' },
  '#7a5539': { body: '#c49a6c', feature: '#2e1e10' },
  '#4a3222': { body: '#b08860', feature: '#1e1208' },
};

export function outlineForSkin(skinHex) {
  const entry = OUTLINE_MAP[skinHex?.toLowerCase()];
  return entry ? entry.body : OUTLINE;
}

export function featureOutlineForSkin(skinHex) {
  const entry = OUTLINE_MAP[skinHex?.toLowerCase()];
  return entry ? entry.feature : OUTLINE;
}

// ── Process original ────────────────────────────────────────────────

function processOriginal(svgStr) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgStr, 'image/svg+xml');
  const ser = new XMLSerializer();

  const anchors = {};
  for (const id of ANCHOR_IDS) {
    const el = findEl(doc, id);
    if (el) anchors[id] = resolveCircle(el);
  }

  let computedArmLength = null;
  const rS = anchors.rightarmanchorstart, rE = anchors.rightarmanchorend;
  if (rS && rE) {
    const dx = rE.x - rS.x, dy = rE.y - rS.y;
    computedArmLength = Math.round(Math.sqrt(dx*dx + dy*dy) * 10) / 10;
  }

  const parts = {};
  for (const spec of STRUCT_SPECS) {
    const el = findEl(doc, spec.svgId);
    if (!el) continue;
    const clone = el.cloneNode(true);
    stripAnchorsFrom(clone);
    const markup = colorize(ser.serializeToString(clone), spec.id);
    const partAnchors = {};
    if (spec.partAnchors) {
      for (const aid of spec.partAnchors) if (anchors[aid]) partAnchors[aid] = anchors[aid];
    }
    parts[spec.id] = {
      id: spec.id, markup, svg: wrapSvg(markup),
      anchors: Object.keys(partAnchors).length > 0 ? partAnchors : undefined,
    };
  }

  parts['head-bundle'] = { id: 'head-bundle', anchors: { headanchorpoint: anchors.headanchorpoint } };
  return { parts, anchors, computedArmLength };
}

// ── Process one variant SVG ─────────────────────────────────────────

function processVariant(svgStr) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgStr, 'image/svg+xml');
  const ser = new XMLSerializer();
  const parts = {};

  const allWithId = doc.querySelectorAll('[id]');
  for (const el of allWithId) {
    const rawId = el.getAttribute('id');
    if (!SWAPPABLE_PREFIXES.some(p => rawId.startsWith(p))) continue;
    // Skip structural duplicates (face--round already in original)
    if (rawId === 'face--round') continue;

    const clone = el.cloneNode(true);
    stripAnchorsFrom(clone);
    const inner = ser.serializeToString(clone);

    // Normalize sleeve _2 → -left, bare → -right
    let partId = rawId;
    if (rawId.startsWith('sleeve--') && rawId.endsWith('_2')) {
      partId = rawId.slice(0, -2) + '-left';
    } else if (rawId.startsWith('sleeve--') && !rawId.endsWith('-left') && !rawId.endsWith('-right')) {
      partId = rawId + '-right';
    }
    // Sanitize parentheses in IDs
    partId = partId.replace(/[()]/g, '');

    // Apply offset + colorize
    const colored = colorize(inner, partId);
    const markup = `<g transform="translate(${VARIANT_DX},${VARIANT_DY})">${colored}</g>`;

    if (!parts[partId]) {
      parts[partId] = { id: partId, markup, svg: wrapSvg(markup) };
    }
  }
  return parts;
}

// ── Main ────────────────────────────────────────────────────────────

function ingest() {
  const result = processOriginal(svgOriginal);

  // Process each variant; add only parts not already in the original
  for (const svgStr of [svgV1, svgV2, svgV3, svgV4, svgV5, svgV6]) {
    const vParts = processVariant(svgStr);
    for (const [id, part] of Object.entries(vParts)) {
      if (!result.parts[id]) {
        result.parts[id] = part;
      }
    }
  }

  return result;
}

export const referenceManifest = ingest();
