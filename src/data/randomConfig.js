import { assetRegistry, skinColor, hairColor, topColor, bottomColor, eyeColor, shoeColor } from './assetRegistry.js';
import { LENGTH_CLAMP, ARM_ANGLE_CLAMP, SHOE_WIDTH_CLAMP, NECK_LENGTH_CLAMP } from '../rig/rigSpec.js';

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(min, max) { return Math.round((min + Math.random() * (max - min)) * 100) / 100; }

/** @returns {import('../types.js').CharacterConfig} */
export function randomConfig() {
  return {
    faceShape: pick(assetRegistry.faceShape).id,
    skinColor: pick(skinColor),
    hairFront: pick(assetRegistry.hairFront).id,
    hairBack: pick(assetRegistry.hairBack).id,
    hairColor: pick(hairColor),
    eyes: pick(assetRegistry.eyes).id,
    eyeColor: pick(eyeColor),
    eyebrows: pick(assetRegistry.eyebrows).id,
    nose: pick(assetRegistry.nose).id,
    mouth: pick(assetRegistry.mouth).id,
    eyeSize: 0, eyeSpacing: 0, eyebrowHeight: 0, noseY: 0, mouthSize: 0,
    top: pick(assetRegistry.top).id,
    topColor: pick(topColor),
    bottom: pick(assetRegistry.bottom).id,
    bottomColor: pick(bottomColor),
    sleeve: pick(assetRegistry.sleeve).id,
    shoeOffL: 0,
    shoeOffR: 0,
    shoeColor: pick(shoeColor),
    toes: Array.from({ length: 10 }, () => 0),
    neckLength: rand(0.85, 1.15),
    armAngleL: rand(-10, 10),
    armAngleR: rand(-10, 10),
    armLengthL: rand(0.9, 1.1),
    armLengthR: rand(0.9, 1.1),
    shoeWidth: rand(0.9, 1.1),
  };
}
