import { themeDeckDocument } from './theme-deck-document.mjs';
import{writeFile}from'node:fs/promises';
import{consoleDemoDocument}from'./console-demo-document.mjs';
await writeFile(new URL('../web/console-demo.html',import.meta.url),await consoleDemoDocument());
console.log('Built standalone console-demo.html');
await writeFile(new URL('../web/theme-deck.html', import.meta.url), await themeDeckDocument());
console.log('Built standalone theme-deck.html');
