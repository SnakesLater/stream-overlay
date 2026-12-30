import * as snow from './snow-train.ts';
import { wideScene } from './wide-scene.js';

const bottom = snow.villageBases[1] + 1;
const top = bottom - 72;
const scene = wideScene(snow, top, bottom - top);
export const meta = { ...scene.meta, camera: { top, bottom, anchorHouse: 1 } };
export default scene.default;
