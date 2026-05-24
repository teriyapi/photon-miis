/**
 * Pure function: config → resolved joint positions in SVG space.
 * The renderer and drag layer both consume this.
 */
import {
  JOINTS, HEAD_BUNDLE, REF_ARM_LENGTH, REF_NECK_LENGTH, NECK_ANCHORS,
  ARM_ANGLE_CLAMP, LENGTH_CLAMP, NECK_LENGTH_CLAMP,
} from './rigSpec.js';

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}
function round(v) { return Math.round(v * 10) / 10; }

/** @param {import('../types.js').CharacterConfig} config */
export function buildSkeleton(config) {
  const {
    armAngleL = 0, armAngleR = 0,
    armLengthL = 1, armLengthR = 1,
    neckLength: rawNeck = 1,
  } = config;

  // ── Fixed positions ──
  const shoulderL = { ...JOINTS.shoulderL.pivot };
  const shoulderR = { ...JOINTS.shoulderR.pivot };
  const neckPivot = { ...JOINTS.neck.pivot };

  // ── Neck / head ──
  const nL = clamp(rawNeck, NECK_LENGTH_CLAMP.min, NECK_LENGTH_CLAMP.max);
  const headOffsetY = REF_NECK_LENGTH * (1 - nL);
  const headAttach = {
    x: HEAD_BUNDLE.anchorPoint.x,
    y: round(HEAD_BUNDLE.anchorPoint.y + headOffsetY),
  };

  // ── Arms ──
  const restL = Math.atan2(JOINTS.shoulderL.boneAxis.dy, JOINTS.shoulderL.boneAxis.dx);
  const restR = Math.atan2(JOINTS.shoulderR.boneAxis.dy, JOINTS.shoulderR.boneAxis.dx);

  const aL = clamp(armAngleL, ARM_ANGLE_CLAMP.min, ARM_ANGLE_CLAMP.max);
  const aR = clamp(armAngleR, ARM_ANGLE_CLAMP.min, ARM_ANGLE_CLAMP.max);
  const lL = clamp(armLengthL, LENGTH_CLAMP.min, LENGTH_CLAMP.max);
  const lR = clamp(armLengthR, LENGTH_CLAMP.min, LENGTH_CLAMP.max);

  const totalL = restL + aL * Math.PI / 180;
  const totalR = restR + aR * Math.PI / 180;
  const lenL = REF_ARM_LENGTH * lL;
  const lenR = REF_ARM_LENGTH * lR;

  const armEndL = {
    x: round(shoulderL.x + Math.cos(totalL) * lenL),
    y: round(shoulderL.y + Math.sin(totalL) * lenL),
  };
  const armEndR = {
    x: round(shoulderR.x + Math.cos(totalR) * lenR),
    y: round(shoulderR.y + Math.sin(totalR) * lenR),
  };

  return {
    shoulderL, shoulderR, neckPivot, headAttach,
    armEndL, armEndR,
    armRotationL: aL,
    armRotationR: aR,
    restAngleL: round(restL * 180 / Math.PI),
    restAngleR: round(restR * 180 / Math.PI),
    armLengthL: lL,
    armLengthR: lR,
    neckLength: nL,
    headOffsetY: round(headOffsetY),
  };
}
