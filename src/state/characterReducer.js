import { defaultConfig } from '../types.js';

/**
 * Actions:
 *   SET_OPTION   { category, id }
 *   SET_COLOR    { key, hex }
 *   SET_NECK_LENGTH { value }
 *   SET_ARM      { side:'left'|'right', angle, length }
 *   SET_SHOE_WIDTH  { value }
 *   SET_BATCH    { values: Partial<Config> }   (drag layer)
 *   RANDOMIZE    { config }
 *   RESET
 */
export function characterReducer(state, action) {
  switch (action.type) {
    case 'SET_OPTION':
      return { ...state, [action.category]: action.id };
    case 'SET_COLOR':
      return { ...state, [action.key]: action.hex };
    case 'SET_NECK_LENGTH':
      return { ...state, neckLength: action.value };
    case 'SET_ARM':
      return action.side === 'left'
        ? { ...state, armAngleL: action.angle, armLengthL: action.length }
        : { ...state, armAngleR: action.angle, armLengthR: action.length };
    case 'SET_SHOE_WIDTH':
      return { ...state, shoeWidth: action.value };
    case 'SET_BATCH':
      return { ...state, ...action.values };
    case 'RANDOMIZE':
      return { ...action.config };
    case 'RESET':
      return { ...defaultConfig };
    default:
      return state;
  }
}
