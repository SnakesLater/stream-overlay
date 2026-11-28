import{build}from'esbuild';
import{fileURLToPath}from'node:url';
export async function consoleDemoDocument(){
 const root=fileURLToPath(new URL('../',import.meta.url));
 const result=await build({absWorkingDir:root,entryPoints:['web/console-demo-entry.js'],bundle:true,format:'iife',write:false,logLevel:'silent'});
 const code=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
 return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lagrang3 — standalone console demo</title>
<style>
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:"JetBrains Mono","Courier New",monospace;font-variant-numeric:tabular-nums}
#stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform:translate(-50%,-50%) scale(var(--scale,1));transform-origin:center}
canvas{position:absolute;left:33px;top:846px;width:1854px;height:206px}
#demo{position:absolute;left:33px;top:817px;color:#ffb000;background:#0a0d0c;border:1px solid #50575a;padding:4px 8px;font-size:11px;letter-spacing:1px}
</style><div id="stage"><div id="demo">DEMO // SIMULATED TELEMETRY + FICTIONAL ACTIVITY</div><canvas aria-label="Lagrang3 demonstration console"></canvas></div>
<script>${code}</script></html>\n`;
}
