// All overlay telemetry pins share the MAGI renderer.
export { default } from './magi-console.js';
export const meta = {
  name: 'gauge', aliases: ['system-monitor'], cols: 5, rows: 1,
  palette: ['#8cbfb8'], ground: '#020c17', halftone: true, telemetry: true, static: true,
};
