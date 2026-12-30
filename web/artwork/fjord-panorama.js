import * as fjord from './aurora-fjord.js';
import { wideScene } from './wide-scene.js';

const scene = wideScene(fjord, 18, 59);
export const meta = scene.meta;
export default scene.default;
