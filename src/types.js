/**
 * @typedef {Object} CharacterConfig
 *
 * ── Head bundle ──
 * @property {string}  faceShape       - faceShape category asset id
 * @property {string}  skinColor       - Hex color for skin
 * @property {string}  hairFront       - front hair asset id
 * @property {string}  hairBack        - back hair asset id ("none" = off)
 * @property {string}  hairColor       - Hex color for hair
 * @property {string}  eyes            - eyes category asset id
 * @property {string}  eyeColor        - Hex color for eyes
 * @property {string}  eyebrows        - eyebrows category asset id
 * @property {string}  nose            - nose category asset id
 * @property {string}  mouth           - mouth category asset id
 *
 * ── Feature adjustments (range -1 to 1, 0 = neutral) ──
 * @property {number}  eyeSize
 * @property {number}  eyeSpacing
 * @property {number}  eyebrowHeight
 * @property {number}  noseY
 * @property {number}  mouthSize
 *
 * ── Body / clothing ──
 * @property {string}  top             - top category asset id
 * @property {string}  topColor        - Hex color for top
 * @property {string}  bottom          - bottom category asset id
 * @property {string}  bottomColor     - Hex color for bottom
 * @property {string}  sleeve          - sleeve category asset id ("none" = off)
 *
 * ── Posing ──
 * @property {number}  neckLength      - Neck length fraction (1 = default)
 * @property {number}  armAngleL       - Left arm rotation degrees (0 = rest)
 * @property {number}  armAngleR       - Right arm rotation degrees (0 = rest)
 * @property {number}  armLengthL      - Left arm length fraction (1 = ref)
 * @property {number}  armLengthR      - Right arm length fraction (1 = ref)
 * @property {string}  shoeColor       - Hex color for shoes
 * @property {number[]} toes           - 10 toe extension fractions [L0-L4, R0-R4] (1 = default)
 * @property {number}  shoeWidth       - Shoe width fraction (1 = default)
 */

/** @type {CharacterConfig} */
export const defaultConfig = {
  faceShape: 'face--round',
  skinColor: '#f5d6b8',
  hairFront: 'hair--middle-part',
  hairBack: 'none',
  hairColor: '#4a3728',
  eyes: 'eyes--round',
  eyeColor: '#5b4f3b',
  eyebrows: 'eyebrows--straight',
  nose: 'nose--long-round',
  mouth: 'mouth--heart-gummy-smile',
  eyeSize: 0,
  eyeSpacing: 0,
  eyebrowHeight: 0,
  noseY: 0,
  mouthSize: 0,
  top: 'top--plain-shirt',
  topColor: '#1a1a1a',
  bottom: 'bottom--shortpants',
  bottomColor: '#1a1a1a',
  sleeve: 'sleeve--plain-shirt',
  shoeOffL: 0,
  shoeOffR: 0,
  shoeColor: '#1a1a1a',
  toes: [
    {l:1,a:0},{l:1,a:0},{l:1,a:0},{l:1,a:0},{l:1,a:0},
    {l:1,a:0},{l:1,a:0},{l:1,a:0},{l:1,a:0},{l:1,a:0},
  ],
  neckLength: 1,
  armAngleL: 0,
  armAngleR: 0,
  armLengthL: 1,
  armLengthR: 1,
  shoeWidth: 1,
};
