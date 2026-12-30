import { themeDeckDocument } from './theme-deck-document.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { consoleDemoDocument } from './console-demo-document.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const targets = [
  { entry: 'web/ascii-panel-entry.js', output: 'web/ascii-panel.js', globalName: 'OverlayPanel' },
  { entry: 'web/ascii-art-worker-entry.js', output: 'web/ascii-art-worker.js' },
];
await Promise.all(targets.map(async ({ entry, output, globalName }) => {
  const result = await build({ absWorkingDir: root, entryPoints: [entry], outfile: output,
    bundle: true, preserveSymlinks: true, format: 'iife', globalName, write: false, logLevel: 'silent' });
  const expected = await readFile(new URL('../' + output, import.meta.url));
  if (!expected.equals(Buffer.from(result.outputFiles[0].contents))) {
    console.error(`${output} is stale. Run npm run build:panel.`);
    process.exitCode = 1;
  } else {
    console.log(`Current: ${output}`);
  }
}));
const demo=await readFile(new URL('../web/console-demo.html',import.meta.url),'utf8');
if(demo!==await consoleDemoDocument()){
  console.error('web/console-demo.html is stale. Run npm run build:panel.');process.exitCode=1;
}else console.log('Current: web/console-demo.html');
const themeDeck = await readFile(new URL('../web/theme-deck.html', import.meta.url), 'utf8');
if (themeDeck !== await themeDeckDocument()) {
  console.error('web/theme-deck.html is stale. Run npm run build:panel.');
  process.exitCode = 1;
} else console.log('Current: web/theme-deck.html');
