/**
 * Rig specification constants derived from avatarwithjoints.svg.
 *
 * All coordinates are in the SVG's own coordinate space:
 *   viewBox = "0 0 2070 5295"
 *
 * Joint pivots come directly from named anchor circles in the reference file.
 * Bone axes are the ACTUAL vectors from anchorstart → anchorend in SVG space.
 */

// ── Global viewBox ──────────────────────────────────────────────────

export const GLOBAL_VIEWBOX = '0 0 2070 5295';

// ── Joint definitions ───────────────────────────────────────────────
// pivot    = {x, y}    — the rotation origin (torso socket)
// boneAxis = {dx, dy}  — vector from arm anchorstart → anchorend (not normalised)

export const JOINTS = {
  /** Neck pivot — circle #neckanchor */
  neck: {
    pivot: { x: 1035.48, y: 2643.3 },
    boneAxis: { dx: 0, dy: -1 },
  },

  /**
   * Left shoulder — circle #leftarmanchorontorso
   * Bone axis: leftarmanchorstart (611.59, 2047.85) → leftarmanchorend (317.06, 3147.08)
   */
  shoulderL: {
    pivot: { x: 616.48, y: 2149.3 },
    boneAxis: { dx: -295, dy: 1099 },
  },

  /**
   * Right shoulder — circle #rightarmanchorontorso
   * Pivot nudged +100 Y so tube cap stays under the shirt top.
   */
  shoulderR: {
    pivot: { x: 1455.48, y: 2149.3 },
    boneAxis: { dx: 295, dy: 1099 },
  },

  // NOTE: No hip joints — legs are part of the static body group.
};

// ── Head bundle ─────────────────────────────────────────────────────

export const HEAD_BUNDLE = {
  /** Attachment point — circle #headanchorpoint */
  anchorPoint: { x: 1029.48, y: 1508.3 },
};

// ── Reference limb lengths ──────────────────────────────────────────
// Right arm: √(295² + 1099²) ≈ 1138 px
// Left arm:  √(295² + 1099²) ≈ 1138 px

export const REF_ARM_LENGTH = 1138;

// ── Neck geometry ───────────────────────────────────────────────────
// Neck spans from torso-bottom anchor to head-top anchor.

export const NECK_ANCHORS = {
  bottom: { x: 1032.48, y: 2019.3 },   // neckanchortorsobottom
  top:    { x: 1029.48, y: 1508.3 },   // neckanchorheadtop
};

/** Default neck length in SVG units (bottom.y − top.y) */
export const REF_NECK_LENGTH = 511;

/** Approximate Y of the topmost head art (hair) in the reference */
export const HEAD_TOP_REF_Y = 42;

// ── Shoe geometry ───────────────────────────────────────────────────

export const SHOE_CX_LEFT = 640;
export const SHOE_CX_RIGHT = 1493;
export const SHOE_HALF_WIDTH = 300;
export const SHOE_Y = 5115;

// ── Toe geometry ────────────────────────────────────────────────────
// Foot SVGs are in local space; these transforms place them in the global viewBox.
// Left foot: viewBox 0 0 712 439 → positioned at left shoe area
// Right foot: viewBox 0 0 717 434 → positioned at right shoe area

export const FOOT_TRANSFORM = {
  left:  { tx: 310, ty: 4920, scale: 0.88 },
  right: { tx: 1160, ty: 4920, scale: 0.88 },
};

// Toe anchors in each foot's LOCAL coordinate space.
// Each: { start: base of toe, end: tip of toe }
export const TOE_ANCHORS = {
  left: [
    { start: { x: 158.9, y: 305.5 }, end: { x: 66.9, y: 370.5 } },
    { start: { x: 263.9, y: 305.5 }, end: { x: 171.9, y: 370.5 } },
    { start: { x: 366.9, y: 305.5 }, end: { x: 274.9, y: 370.5 } },
    { start: { x: 464.9, y: 305.5 }, end: { x: 372.9, y: 370.5 } },
    { start: { x: 585.9, y: 305.5 }, end: { x: 493.9, y: 370.5 } },
  ],
  right: [
    { start: { x: 557.2, y: 300.5 }, end: { x: 649.2, y: 365.5 } },
    { start: { x: 452.2, y: 300.5 }, end: { x: 544.2, y: 365.5 } },
    { start: { x: 349.2, y: 300.5 }, end: { x: 441.2, y: 365.5 } },
    { start: { x: 251.2, y: 300.5 }, end: { x: 343.2, y: 365.5 } },
    { start: { x: 130.2, y: 300.5 }, end: { x: 222.2, y: 365.5 } },
  ],
};

export const TOE_LENGTH_CLAMP = { min: 0.3, max: Infinity };

// ── Clamps ──────────────────────────────────────────────────────────

/** Min/max arm length as a fraction of REF_ARM_LENGTH */
export const LENGTH_CLAMP = { min: 0.5, max: Infinity };

/** Min/max shoe width as a fraction of default shoe width */
export const SHOE_WIDTH_CLAMP = { min: 0.8, max: 1.4 };

/** Arm rotation limits in degrees (relative to rest pose).
 *  min=-45 keeps arms below horizontal so the tube never clips above the shirt. */
export const ARM_ANGLE_CLAMP = { min: -45, max: 90 };

/** Min/max neck length as a fraction of REF_NECK_LENGTH */
export const NECK_LENGTH_CLAMP = { min: 0.5, max: 2.0 };
