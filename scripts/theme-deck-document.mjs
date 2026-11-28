import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export async function themeDeckDocument() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const template = await readFile(new URL('./theme-deck-template.html', import.meta.url), 'utf8');
  const result = await build({
    absWorkingDir: root, entryPoints: ['web/theme-deck-entry.js'], bundle: true,
    format: 'iife', write: false, logLevel: 'silent',
  });
  const code = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  return template.replace('<!-- THEME DECK SCRIPT -->', () => `<script>${code}</script>`);
}
