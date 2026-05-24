import { useRef, useCallback, useMemo } from 'react';
import { buildSkeleton } from '../rig/skeleton.js';
import { referenceManifest, outlineForSkin, featureOutlineForSkin } from '../data/referenceManifest.js';
import { assetRegistry } from '../data/assetRegistry.js';
import { placeholder } from '../data/placeholders.js';
import {
  GLOBAL_VIEWBOX, JOINTS, NECK_ANCHORS, HEAD_BUNDLE,
  REF_ARM_LENGTH, REF_NECK_LENGTH,
  ARM_ANGLE_CLAMP, LENGTH_CLAMP, NECK_LENGTH_CLAMP,
  SHOE_WIDTH_CLAMP, SHOE_CX_LEFT, SHOE_CX_RIGHT, SHOE_HALF_WIDTH, SHOE_Y,
  FOOT_TRANSFORM, TOE_ANCHORS, TOE_LENGTH_CLAMP,
} from '../rig/rigSpec.js';
import leftFootRaw from '../assets/left-foot.svg?raw';
import rightFootRaw from '../assets/right-foot.svg?raw';
import './CharacterCanvas.css';

const m = referenceManifest.parts;
const OUTLINE_PLACEHOLDER = '#5c4033';

const REST_ANGLE_L = Math.atan2(JOINTS.shoulderL.boneAxis.dy, JOINTS.shoulderL.boneAxis.dx) * 180 / Math.PI;
const REST_ANGLE_R = Math.atan2(JOINTS.shoulderR.boneAxis.dy, JOINTS.shoulderR.boneAxis.dx) * 180 / Math.PI;

const HIT_RADIUS = 140;
const TOE_HIT = 60;
const defaultToes = Array.from({length:10}, () => ({l:1,a:0}));

// Extract just the foot base shape (the masked path) from the foot SVG raw string.
// Strip everything except the mask + the main path that uses it.
function extractFootBase(raw) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'image/svg+xml');
  const ser = new XMLSerializer();
  // Keep only mask and the path that uses it (first two children after the mask)
  const mask = doc.querySelector('mask');
  const maskedPath = doc.querySelector('path[mask]');
  if (!mask || !maskedPath) return '';
  let s = ser.serializeToString(mask) + ser.serializeToString(maskedPath);
  s = s.replaceAll('fill="#D9D9D9"', 'fill="currentColor"');
  s = s.replaceAll('stroke="black"', 'stroke="currentColor"');
  return s;
}

const footBaseL = extractFootBase(leftFootRaw);
const footBaseR = extractFootBase(rightFootRaw);

/** Convert a point from foot-local to global viewBox coords */
function footToGlobal(pt, ft) {
  return { x: ft.tx + pt.x * ft.scale, y: ft.ty + pt.y * ft.scale };
}

/** Compute toe tip position given base, {l, a} config, and foot transform.
 *  l = length fraction (1 = default), a = angle offset in degrees */
function toeEnd(toe, cfg, ft) {
  const l = cfg?.l ?? 1, a = cfg?.a ?? 0;
  const s = footToGlobal(toe.start, ft);
  const dx = (toe.end.x - toe.start.x) * ft.scale;
  const dy = (toe.end.y - toe.start.y) * ft.scale;
  const defLen = Math.sqrt(dx * dx + dy * dy);
  const restAngle = Math.atan2(dy, dx);
  const total = restAngle + a * Math.PI / 180;
  const len = defLen * l;
  return { sx: s.x, sy: s.y, ex: s.x + Math.cos(total) * len, ey: s.y + Math.sin(total) * len };
}

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

/** Lighten a hex color by mixing toward white */
function lighten(hex, amount = 0.35) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, ((n >> 16) & 0xff) + Math.round((255 - ((n >> 16) & 0xff)) * amount));
  const g = Math.min(255, ((n >> 8) & 0xff) + Math.round((255 - ((n >> 8) & 0xff)) * amount));
  const b = Math.min(255, (n & 0xff) + Math.round((255 - (n & 0xff)) * amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Swap the placeholder outline color for the skin-matched one */
function reoutline(markup, outlineHex) {
  if (!markup || outlineHex === OUTLINE_PLACEHOLDER) return markup;
  return markup.replaceAll(OUTLINE_PLACEHOLDER, outlineHex);
}

function partMarkup(id, outline) { return reoutline(m[id]?.markup ?? '', outline); }
function registryMarkup(category, id, outline) {
  const entries = assetRegistry[category];
  if (!entries) return '';
  const svg = (entries.find(e => e.id === id))?.svg ?? placeholder(category, id);
  return reoutline(svg, outline);
}

// ── Transforms ──────────────────────────────────────────────────────

function handXform(shoulder, restDeg, angleDeg, lengthFrac) {
  const { x: sx, y: sy } = shoulder;
  const r = (restDeg + angleDeg) * Math.PI / 180;
  const dx = REF_ARM_LENGTH * (lengthFrac - 1) * Math.cos(r);
  const dy = REF_ARM_LENGTH * (lengthFrac - 1) * Math.sin(r);
  return `translate(${dx},${dy}) rotate(${angleDeg},${sx},${sy})`;
}
function sleeveXform(shoulder, angleDeg) {
  const { x: sx, y: sy } = shoulder;
  return `rotate(${angleDeg},${sx},${sy})`;
}
function neckXform(nL) {
  const { x: nx, y: ny } = NECK_ANCHORS.bottom;
  return `translate(${nx},${ny}) scale(1,${nL}) translate(${-nx},${-ny})`;
}
function shoeXform(cx, sw) {
  return `translate(${cx},0) scale(${sw},1) translate(${-cx},0)`;
}

// ── Layer ───────────────────────────────────────────────────────────

function Layer({ svg, color, transform, style }) {
  if (!svg) return null;
  const s = color || style ? { ...style, color } : undefined;
  return (
    <g style={s} transform={transform || undefined}>
      <g dangerouslySetInnerHTML={{ __html: svg }} />
    </g>
  );
}

// ── Component ───────────────────────────────────────────────────────

export default function CharacterCanvas({ config, interactive = false, onConfigChange, className }) {
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const skel = useMemo(() => buildSkeleton(config), [config]);

  // ── Outline colors adapt to skin tone ──
  const ol = outlineForSkin(config.skinColor);       // body outlines (lighter on dark skin)
  const fl = featureOutlineForSkin(config.skinColor); // face feature outlines (darker on dark skin)

  // ── Resolve markup ──
  const torsoSvg     = partMarkup('torso', ol);
  const legLSvg      = partMarkup('leg-tube-left', ol);
  const legRSvg      = partMarkup('leg-tube-right', ol);
  const shoeLSvg     = partMarkup('shoe-left', ol);
  const shoeRSvg     = partMarkup('shoe-right', ol);
  const neckSvg      = partMarkup('neck', ol);
  const topSvg       = registryMarkup('top', config.top, ol);
  const bottomSvg    = registryMarkup('bottom', config.bottom, ol);
  const faceSvg      = registryMarkup('faceShape', config.faceShape, ol);
  const mouthSvg     = registryMarkup('mouth', config.mouth, fl);
  const noseSvg      = registryMarkup('nose', config.nose, fl);
  const eyesSvg      = registryMarkup('eyes', config.eyes, fl);
  const browsSvg     = registryMarkup('eyebrows', config.eyebrows, fl);
  const hairFrontSvg = registryMarkup('hairFront', config.hairFront, ol);
  const hairBackSvg  = config.hairBack === 'none' ? '' : registryMarkup('hairBack', config.hairBack, ol);
  const handR = partMarkup('hand-right', ol);
  const slvR  = config.sleeve === 'none' ? '' : partMarkup(`${config.sleeve}-right`, fl);
  const handL = partMarkup('hand-left', ol);
  const slvL  = config.sleeve === 'none' ? '' : partMarkup(`${config.sleeve}-left`, fl);

  // ── Computed transforms ──
  const sw = clamp(config.shoeWidth ?? 1, SHOE_WIDTH_CLAMP.min, SHOE_WIDTH_CLAMP.max);
  // When interactive, user controls arms via drag — no idle animation, full transforms.
  // When not interactive, idle animation handles rotation — transforms only do length offset.
  const handXformL   = interactive
    ? handXform(JOINTS.shoulderL.pivot, REST_ANGLE_L, skel.armRotationL, skel.armLengthL)
    : `translate(${REF_ARM_LENGTH * (skel.armLengthL - 1) * Math.cos((REST_ANGLE_L + skel.armRotationL) * Math.PI / 180)},${REF_ARM_LENGTH * (skel.armLengthL - 1) * Math.sin((REST_ANGLE_L + skel.armRotationL) * Math.PI / 180)})`;
  const handXformR   = interactive
    ? handXform(JOINTS.shoulderR.pivot, REST_ANGLE_R, skel.armRotationR, skel.armLengthR)
    : `translate(${REF_ARM_LENGTH * (skel.armLengthR - 1) * Math.cos((REST_ANGLE_R + skel.armRotationR) * Math.PI / 180)},${REF_ARM_LENGTH * (skel.armLengthR - 1) * Math.sin((REST_ANGLE_R + skel.armRotationR) * Math.PI / 180)})`;
  const sleeveXformL = interactive ? sleeveXform(JOINTS.shoulderL.pivot, skel.armRotationL) : undefined;
  const sleeveXformR = interactive ? sleeveXform(JOINTS.shoulderR.pivot, skel.armRotationR) : undefined;
  const neckT  = neckXform(skel.neckLength);
  const headT  = `translate(0,${skel.headOffsetY})`;
  const shoeLT = shoeXform(SHOE_CX_LEFT, sw);
  const shoeRT = shoeXform(SHOE_CX_RIGHT, sw);

  // ── Drag handle positions ──
  const shoeLHandleX = SHOE_CX_LEFT  - SHOE_HALF_WIDTH * sw;
  const shoeRHandleX = SHOE_CX_RIGHT + SHOE_HALF_WIDTH * sw;

  // ── Pointer → SVG ──
  const screenToSvg = useCallback((cx, cy) => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const ctm = el.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const inv = ctm.inverse();
    return { x: inv.a*cx + inv.c*cy + inv.e, y: inv.b*cx + inv.d*cy + inv.f };
  }, []);

  const onDown = useCallback((e, type, side) => {
    if (!interactive) return;
    e.target.setPointerCapture(e.pointerId);
    dragRef.current = { type, side };
  }, [interactive]);

  const onMove = useCallback((e) => {
    const drag = dragRef.current;
    if (!drag || !onConfigChange) return;
    const { x, y } = screenToSvg(e.clientX, e.clientY);

    switch (drag.type) {
      case 'head': {
        // Handle is at head anchor; dragging changes neck length
        const nl = clamp(
          1 - (y - HEAD_BUNDLE.anchorPoint.y) / REF_NECK_LENGTH,
          NECK_LENGTH_CLAMP.min, NECK_LENGTH_CLAMP.max,
        );
        onConfigChange({ neckLength: Math.round(nl * 100) / 100 });
        break;
      }
      case 'arm': {
        const shoulder = drag.side === 'left' ? JOINTS.shoulderL.pivot : JOINTS.shoulderR.pivot;
        const axis = drag.side === 'left' ? JOINTS.shoulderL.boneAxis : JOINTS.shoulderR.boneAxis;
        const rest = Math.atan2(axis.dy, axis.dx);
        const dx = x - shoulder.x, dy = y - shoulder.y;
        const len = Math.sqrt(dx*dx + dy*dy);
        let angle = (Math.atan2(dy, dx) - rest) * 180 / Math.PI;
        while (angle > 180) angle -= 360;
        while (angle < -180) angle += 360;
        const armLength = clamp(len / REF_ARM_LENGTH, LENGTH_CLAMP.min, LENGTH_CLAMP.max);
        const armAngle = clamp(angle, ARM_ANGLE_CLAMP.min, ARM_ANGLE_CLAMP.max);
        if (drag.side === 'left') {
          onConfigChange({ armAngleL: Math.round(armAngle*10)/10, armLengthL: Math.round(armLength*100)/100 });
        } else {
          onConfigChange({ armAngleR: Math.round(armAngle*10)/10, armLengthR: Math.round(armLength*100)/100 });
        }
        break;
      }
      case 'shoeOff': break; // handled by click, not drag
      case 'toe': {
        const idx = drag.toeIdx;
        const side = idx < 5 ? 'left' : 'right';
        const localIdx = idx < 5 ? idx : idx - 5;
        const ft = FOOT_TRANSFORM[side];
        const toe = TOE_ANCHORS[side][localIdx];
        const s = footToGlobal(toe.start, ft);
        const defDx = (toe.end.x - toe.start.x) * ft.scale;
        const defDy = (toe.end.y - toe.start.y) * ft.scale;
        const defLen = Math.sqrt(defDx*defDx + defDy*defDy);
        const restAngle = Math.atan2(defDy, defDx);
        const vecX = x - s.x, vecY = y - s.y;
        const curLen = Math.sqrt(vecX*vecX + vecY*vecY);
        const curAngle = Math.atan2(vecY, vecX);
        let angDeg = (curAngle - restAngle) * 180 / Math.PI;
        while (angDeg > 180) angDeg -= 360;
        while (angDeg < -180) angDeg += 360;
        const newToes = [...(config.toes || defaultToes)];
        newToes[idx] = {
          l: Math.round(clamp(curLen / defLen, TOE_LENGTH_CLAMP.min, TOE_LENGTH_CLAMP.max) * 100) / 100,
          a: Math.round(clamp(angDeg, -90, 90) * 10) / 10,
        };
        onConfigChange({ toes: newToes });
        break;
      }
    }
  }, [screenToSvg, onConfigChange]);

  const onUp = useCallback(() => { dragRef.current = null; }, []);

  const cn = ['character-canvas', interactive && 'character-canvas--interactive', className].filter(Boolean).join(' ');

  return (
    <div className={cn}>
      <svg
        ref={svgRef}
        viewBox="-500 -200 3070 5695"
        fill="none"
        onPointerMove={interactive ? onMove : undefined}
        onPointerUp={interactive ? onUp : undefined}
        onPointerLeave={interactive ? onUp : undefined}
      >
        {/* Paper-grain texture pattern baked into SVG */}
        <defs>
          <pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse">
            <circle cx="12" cy="18" r="1.2" fill="#000" opacity="0.04"/>
            <circle cx="45" cy="8" r="1" fill="#000" opacity="0.03"/>
            <circle cx="78" cy="32" r="1.4" fill="#000" opacity="0.04"/>
            <circle cx="25" cy="55" r="1" fill="#000" opacity="0.03"/>
            <circle cx="60" cy="48" r="1.3" fill="#000" opacity="0.05"/>
            <circle cx="88" cy="72" r="1.1" fill="#000" opacity="0.03"/>
            <circle cx="35" cy="85" r="1.2" fill="#000" opacity="0.04"/>
            <circle cx="70" cy="90" r="1" fill="#000" opacity="0.03"/>
            <circle cx="8" cy="68" r="1.3" fill="#000" opacity="0.04"/>
            <circle cx="52" cy="75" r="0.9" fill="#000" opacity="0.05"/>
            <circle cx="93" cy="15" r="1.1" fill="#000" opacity="0.03"/>
            <circle cx="18" cy="40" r="1" fill="#000" opacity="0.04"/>
          </pattern>
        </defs>

        <g id="rig">
          {/* ── LEGS + FEET — no bob, planted on ground ── */}
          <Layer svg={legLSvg}  color={config.skinColor} />
          <Layer svg={legRSvg}  color={config.skinColor} />
          {/* ── Feet: toes fade in per-foot as each shoe is flicked off ── */}
          {(() => {
            const offL = config.shoeOffL ?? 0, offR = config.shoeOffR ?? 0;
            const ftL = FOOT_TRANSFORM.left, ftR = FOOT_TRANSFORM.right;
            const swT = 109 * ftL.scale;
            return <>
              {/* Left foot + toes — only when shoe is off */}
              {offL ? <>
                <g transform={`translate(${ftL.tx},${ftL.ty}) scale(${ftL.scale})`}
                   style={{ color: config.skinColor }}>
                  <g dangerouslySetInnerHTML={{ __html: footBaseL }} />
                </g>
                {TOE_ANCHORS.left.map((toe, i) => {
                  const t = toeEnd(toe, config.toes?.[i], ftL);
                  return <g key={`toeL${i}`}>
                    <line x1={t.sx} y1={t.sy} x2={t.ex} y2={t.ey}
                          stroke={ol} strokeWidth={swT + 40} strokeLinecap="round" />
                    <line x1={t.sx} y1={t.sy} x2={t.ex} y2={t.ey}
                          stroke={config.skinColor} strokeWidth={swT - 10} strokeLinecap="round" />
                  </g>;
                })}
              </> : null}
              {/* Right foot + toes — only when shoe is off */}
              {offR ? <>
                <g transform={`translate(${ftR.tx},${ftR.ty}) scale(${ftR.scale})`}
                   style={{ color: config.skinColor }}>
                  <g dangerouslySetInnerHTML={{ __html: footBaseR }} />
                </g>
                {TOE_ANCHORS.right.map((toe, i) => {
                  const t = toeEnd(toe, config.toes?.[5 + i], ftR);
                  return <g key={`toeR${i}`}>
                    <line x1={t.sx} y1={t.sy} x2={t.ex} y2={t.ey}
                          stroke={ol} strokeWidth={swT + 40} strokeLinecap="round" />
                    <line x1={t.sx} y1={t.sy} x2={t.ex} y2={t.ey}
                          stroke={config.skinColor} strokeWidth={swT - 10} strokeLinecap="round" />
                  </g>;
                })}
              </> : null}
              {/* Left shoe — click to kick off */}
              <g className={`shoe-kick shoe-kick--left ${offL ? 'shoe-kick--off' : ''}`}>
                <Layer svg={shoeLSvg} color={config.shoeColor} transform={shoeLT} />
              </g>
              {/* Right shoe — click to kick off */}
              <g className={`shoe-kick shoe-kick--right ${offR ? 'shoe-kick--off' : ''}`}>
                <Layer svg={shoeRSvg} color={config.shoeColor} transform={shoeRT} />
              </g>
            </>;
          })()}

          {/* ── HAIR BACK — bobs with head timing, behind everything ── */}
          <g id="hair-back-bob">
            {!interactive && <animateTransform attributeName="transform" type="translate"
              values="0 0; 0 -60; 0 0" dur="2.6s" begin="0.15s" repeatCount="indefinite" />}
            <g transform={headT}>
              <Layer svg={hairBackSvg} color={config.hairColor} />
            </g>
          </g>

          {/* ── BODY BOB — torso, arms, clothing (gentle bounce) ── */}
          <g id="body-bob">
            {!interactive && <animateTransform attributeName="transform" type="translate"
              values="0 0; 0 -40; 0 0" dur="2.6s" repeatCount="indefinite" />}

            {/* Neck behind torso */}
            <g transform={neckT}>
              <Layer svg={neckSvg} color={config.skinColor} />
            </g>
            <Layer svg={torsoSvg} color={config.skinColor} />

            {/* Left arm — tube + sleeve + hand */}
            <g>
              {!interactive && <animateTransform attributeName="transform" type="rotate"
                values={`15 ${skel.shoulderL.x} ${skel.shoulderL.y}; 22 ${skel.shoulderL.x} ${skel.shoulderL.y}; 15 ${skel.shoulderL.x} ${skel.shoulderL.y}`}
                dur="2.6s" begin="0.3s" repeatCount="indefinite" />}
              <line x1={skel.shoulderL.x} y1={skel.shoulderL.y}
                    x2={skel.armEndL.x} y2={skel.armEndL.y}
                    stroke={ol} strokeWidth={333} strokeLinecap="round" />
              <line x1={skel.shoulderL.x} y1={skel.shoulderL.y}
                    x2={skel.armEndL.x} y2={skel.armEndL.y}
                    stroke={config.skinColor} strokeWidth={260} strokeLinecap="round" />
              <Layer svg={slvL} color={config.topColor} transform={sleeveXformL} />
              <Layer svg={handL} color={config.skinColor} transform={handXformL} />
            </g>
            {/* Right arm — tube + sleeve + hand */}
            <g>
              {!interactive && <animateTransform attributeName="transform" type="rotate"
                values={`-15 ${skel.shoulderR.x} ${skel.shoulderR.y}; -22 ${skel.shoulderR.x} ${skel.shoulderR.y}; -15 ${skel.shoulderR.x} ${skel.shoulderR.y}`}
                dur="2.6s" begin="0.3s" repeatCount="indefinite" />}
              <line x1={skel.shoulderR.x} y1={skel.shoulderR.y}
                    x2={skel.armEndR.x} y2={skel.armEndR.y}
                    stroke={ol} strokeWidth={333} strokeLinecap="round" />
              <line x1={skel.shoulderR.x} y1={skel.shoulderR.y}
                    x2={skel.armEndR.x} y2={skel.armEndR.y}
                    stroke={config.skinColor} strokeWidth={260} strokeLinecap="round" />
              <Layer svg={slvR} color={config.topColor} transform={sleeveXformR} />
              <Layer svg={handR} color={config.skinColor} transform={handXformR} />
            </g>

            {/* Clothing */}
            <Layer svg={bottomSvg} color={config.bottomColor}
              style={{ '--detail': lighten(config.bottomColor || '#1a1a1a') }} />
            <Layer svg={topSvg}    color={config.topColor} />
          </g>

          {/* ── HEAD BOB — bouncier, offset timing ── */}
          <g id="head-bob">
            {!interactive && <animateTransform attributeName="transform" type="translate"
              values="0 0; 0 -60; 0 0" dur="2.6s" begin="0.15s" repeatCount="indefinite" />}

            {/* Head bundle */}
            <g transform={headT}>
              <Layer svg={faceSvg}      color={config.skinColor} />
              <Layer svg={mouthSvg} />
              <Layer svg={noseSvg} />
              <Layer svg={eyesSvg} />
              <Layer svg={browsSvg} />
              <Layer svg={hairFrontSvg} color={config.hairColor} />
            </g>
          </g>

          {/* ── Paper grain overlay ── */}
          <rect x="0" y="0" width="2070" height="5295" fill="url(#grain)" pointerEvents="none"/>

          {/* ── Drag handles ── */}
          {interactive && (
            <g className="drag-handles">
              {/* Head handle — at head anchor point */}
              <circle className="drag-handle drag-handle--head"
                cx={skel.headAttach.x} cy={skel.headAttach.y} r={HIT_RADIUS}
                onPointerDown={e => onDown(e, 'head')} />

              <circle className="drag-handle drag-handle--arm"
                cx={skel.armEndL.x} cy={skel.armEndL.y} r={HIT_RADIUS}
                onPointerDown={e => onDown(e, 'arm', 'left')} />
              <circle className="drag-handle drag-handle--arm"
                cx={skel.armEndR.x} cy={skel.armEndR.y} r={HIT_RADIUS}
                onPointerDown={e => onDown(e, 'arm', 'right')} />

              {/* Shoe click-to-toggle handles */}
              <circle className="drag-handle drag-handle--shoe"
                cx={SHOE_CX_LEFT} cy={SHOE_Y} r={HIT_RADIUS}
                onClick={() => onConfigChange?.({ shoeOffL: config.shoeOffL ? 0 : 1 })} />
              <circle className="drag-handle drag-handle--shoe"
                cx={SHOE_CX_RIGHT} cy={SHOE_Y} r={HIT_RADIUS}
                onClick={() => onConfigChange?.({ shoeOffR: config.shoeOffR ? 0 : 1 })} />

              {/* Left toe handles (visible when left shoe is off) */}
              {config.shoeOffL &&
                TOE_ANCHORS.left.map((toe, i) => {
                  const t = toeEnd(toe, config.toes?.[i], FOOT_TRANSFORM.left);
                  return <circle key={`thL${i}`} className="drag-handle drag-handle--arm"
                    cx={t.ex} cy={t.ey} r={TOE_HIT}
                    onPointerDown={e => { e.target.setPointerCapture(e.pointerId); dragRef.current = { type: 'toe', toeIdx: i }; }} />;
                })}
              {/* Right toe handles (visible when right shoe is off) */}
              {config.shoeOffR &&
                TOE_ANCHORS.right.map((toe, i) => {
                  const t = toeEnd(toe, config.toes?.[5 + i], FOOT_TRANSFORM.right);
                  return <circle key={`thR${i}`} className="drag-handle drag-handle--arm"
                    cx={t.ex} cy={t.ey} r={TOE_HIT}
                    onPointerDown={e => { e.target.setPointerCapture(e.pointerId); dragRef.current = { type: 'toe', toeIdx: 5 + i }; }} />;
                })}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
