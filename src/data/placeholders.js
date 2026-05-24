/**
 * Position-aware placeholder SVG markup for categories the reference file
 * doesn't cover. All authored in viewBox 0 0 2070 5295 so they stack
 * correctly with real art.
 *
 * Recolorable categories use fill="currentColor".
 */

// Approximate bounding regions derived from reference SVG element positions
const REGIONS = {
  faceShape:  { cx: 1030, cy: 940,  w: 1200, h: 1200 },
  hairFront:  { cx: 1030, cy: 430,  w: 1400, h: 700  },
  hairBack:   { cx: 1030, cy: 600,  w: 1400, h: 1400 },
  eyes:       { cx: 1050, cy: 870,  w: 880,  h: 160  },
  eyebrows:   { cx: 1050, cy: 730,  w: 860,  h: 60   },
  nose:       { cx: 1000, cy: 940,  w: 120,  h: 520  },
  mouth:      { cx: 1040, cy: 1430, w: 500,  h: 210  },
  top:        { cx: 1035, cy: 2640, w: 1140, h: 1490 },
  bottom:     { cx: 1050, cy: 3830, w: 1030, h: 870  },
  sleeve:     { cx: 1500, cy: 2150, w: 500,  h: 500  },
  tubearm:    { cx: 1500, cy: 2500, w: 300,  h: 1200 },
  hand:       { cx: 1810, cy: 3250, w: 480,  h: 480  },
  legs:       { cx: 1030, cy: 4200, w: 900,  h: 1600 },
  feet:       { cx: 1030, cy: 5100, w: 1460, h: 360  },
  torso:      { cx: 1035, cy: 2640, w: 1140, h: 1490 },
  neck:       { cx: 1030, cy: 1760, w: 300,  h: 820  },
};

const DEFAULT_REGION = { cx: 1035, cy: 2650, w: 400, h: 400 };

const RECOLORABLE = new Set(['faceShape', 'hairFront', 'hairBack', 'top', 'bottom']);

/**
 * Generate inner SVG markup (no <svg> wrapper) for a placeholder asset.
 * @param {string} category  Registry category key
 * @param {string} label     Human-readable label shown in the placeholder
 * @returns {string} SVG markup to inline inside a shared <svg>
 */
export function placeholder(category, label) {
  const r = REGIONS[category] || DEFAULT_REGION;
  const x = r.cx - r.w / 2;
  const y = r.cy - r.h / 2;
  const recolor = RECOLORABLE.has(category);
  const fill = recolor ? 'currentColor' : '#ccc';
  const textFill = recolor ? '#fff' : '#555';
  const fontSize = Math.min(60, Math.floor(r.w / (label.length * 0.7)));

  return [
    `<g data-placeholder="${category}">`,
    `<rect x="${x}" y="${y}" width="${r.w}" height="${r.h}" rx="24" fill="${fill}" opacity="0.25"/>`,
    `<text x="${r.cx}" y="${r.cy}" text-anchor="middle" dominant-baseline="middle"`,
    ` font-family="sans-serif" font-size="${fontSize}" fill="${textFill}">${label}</text>`,
    `</g>`,
  ].join('');
}
