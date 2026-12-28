import { build } from 'esbuild';
import fs from 'fs';
const r = await build({ entryPoints: ['main.js'], inject: ['xr-binding.js'], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.writeFileSync('index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hatchling</title><meta name="claude:search" content="A short 3D game about hatching and raising an owl. Players warm an egg, feed the owlet grasshoppers, let it perch on a hand and hang stars for it to catch. Made for mixed reality headsets using WebXR, with a tap or mouse preview in ordinary browsers. A virtual pet game for VR and AR beginners.">
<meta property="og:title" content="Hatchling"><meta property="og:description" content="Hatch and raise your own little owl in mixed reality."><meta property="og:image" content="https://pierrejgb.github.io/WebXR-testing/icons/tile.png"><meta name="theme-color" content="#27304f">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="48x48" href="icons/icon-48.png"><link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/icon-192.png">
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#27304f;font-family:system-ui,sans-serif;color:#fff}
#stage canvas{position:fixed;inset:0;touch-action:none}
#ui{position:fixed;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));max-height:calc(100% - max(12px,env(safe-area-inset-bottom)) - env(safe-area-inset-top));box-sizing:border-box;overflow:hidden auto;scroll-padding:12px;overflow-wrap:anywhere;text-align:center;pointer-events:none;padding:8px 20px}
#ui.tight{pointer-events:auto;touch-action:pan-y;overscroll-behavior:contain}
#ui[hidden],#ui [hidden]{display:none!important}
#test{pointer-events:auto;font:600 16px system-ui,sans-serif;margin:14px 0 0;padding:12px 24px;border:2px solid #dfe5fa;border-radius:30px;background:#27304f;color:#fff;cursor:pointer}
#results{pointer-events:auto;user-select:text;white-space:pre-wrap;text-align:left;display:inline-block;margin:14px auto 0;padding:14px 20px;border-radius:14px;background:#181c32;font:16px/1.5 system-ui,sans-serif}
#enter{pointer-events:auto;font:700 22px system-ui,sans-serif;padding:18px 36px;border:0;border-radius:40px;background:#ffd37a;color:#232843;cursor:pointer}
#swap{pointer-events:auto;font:600 15px system-ui,sans-serif;margin:10px 0 0;padding:9px 18px;border:2px solid #dfe5fa;border-radius:24px;background:#27304f;color:#fff;cursor:pointer}
#enter:focus-visible,#test:focus-visible,#swap:focus-visible,#owls a:focus-visible{outline:4px solid #fff}
#owls{display:table;margin:0 auto 14px;padding:10px 20px;border-radius:16px;background:rgba(24,28,50,.9);font-size:17px;line-height:1.5}#owls a{pointer-events:auto;color:#ffd37a}
#note{width:fit-content;max-width:34em;box-sizing:border-box;margin:12px auto;padding:8px 18px;border-radius:14px;background:rgba(24,28,50,.9);font-size:15px;line-height:1.45;color:#dfe5fa;text-wrap:balance}#note:empty{display:none}
h1,#live{position:absolute;margin:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#here{pointer-events:auto;font:600 15px system-ui,sans-serif;margin:10px 0 0;padding:9px 18px;border:2px solid #dfe5fa;border-radius:24px;background:#27304f;color:#fff;cursor:pointer}
#here:focus-visible,#play button:focus-visible{outline:4px solid #fff;outline-offset:3px}
.play,.play body{height:auto;overflow:visible}
.play #stage{position:relative;overflow:hidden;height:clamp(200px,56vh,1000px)}.play #stage canvas{position:absolute}
.play #ui{position:static;max-height:none;overflow:visible;overflow-wrap:normal;pointer-events:none;max-width:60rem;margin:0 auto;box-sizing:border-box;padding:0 16px 24px}
#play h2{margin:14px 0 4px;font-size:1.6rem;line-height:1.2;color:#ffd37a}#words{margin:0 0 14px;font-size:1.2rem;line-height:1.45;min-height:1.45em}
#acts,#prefs{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}#prefs{margin:18px 0 14px}
#play button{pointer-events:auto;min-height:48px;font:700 1.05rem system-ui,sans-serif;padding:8px 18px;border:3px solid #8a5a35;border-radius:12px;background:#fff4dc;color:#3a2618;cursor:pointer}#acts button:hover{background:#ffe3a8}#acts [data-key=menu],#acts [data-key=close],#acts [data-key=menu]:hover,#acts [data-key=close]:hover{background:#c23a22;color:#fff}
#play small{display:block;font-weight:500;font-size:.85rem}#play small[hidden]{display:none}
#acts button[aria-disabled=true],#acts button[aria-disabled=true]:hover{background:#27304f;color:#c3cae6;border:2px dashed #8d97c2;cursor:default}#acts[inert]{opacity:.5}
#prefs button{background:none;color:#fff;border:2px solid #dfe5fa;font-weight:600;font-size:.95rem;min-height:44px;padding:8px 18px}
main{position:relative}#more{display:none}
.pic #stage{height:max(340px,calc(100vh - 190px))}.pic #play h2{margin-top:10px}.pic #words{margin-bottom:2px}.pic #more{display:block;margin:0;min-height:1.5em;line-height:1.5;color:#dfe5fa}
.pic #acts{position:absolute;left:0;top:0;width:100%;height:max(340px,calc(100vh - 190px));display:block;overflow:clip}
.pic #acts button,.pic #acts button:hover{background:none}.pic #acts button{position:absolute;box-sizing:border-box;min-height:0;margin:0;padding:0;transform:translate(-50%,-50%);pointer-events:none;border:0;border-radius:14px;background:none;color:#fff}
.pic #acts .round,.pic #acts .spot{border-radius:50%}
.pic #acts span{position:absolute;left:50%;top:calc(100% + 12px);transform:translateX(-50%);white-space:nowrap;padding:6px 12px;border-radius:10px;background:#181c32;font-size:1rem;opacity:0}.pic #acts .round span{top:50%;transform:translate(-50%,-50%)}
.pic #acts button:focus-visible{z-index:2;outline:4px solid #fff;outline-offset:2px;box-shadow:0 0 0 9px #232843}.pic #acts button:focus-visible span{opacity:1}.pic #acts .worded span,.pic #acts.bare button:not(.sign) span{opacity:0!important}
.pic #acts small{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pic #acts .sign{pointer-events:auto;min-height:44px;width:max-content;max-width:17rem;padding:8px 16px;border:3px solid #8a5a35;border-radius:12px;background:#fff4dc;color:#3a2618;font-size:1.05rem}.pic #acts .sign span{position:static;transform:none;white-space:normal;padding:0;background:none;opacity:1}
.pic #acts .sign:hover{background:#ffe3a8}.pic #acts .sign[aria-disabled=true]{border:2px dashed #8d97c2;background:#27304f;color:#c3cae6}
.pic #prefs{position:absolute;right:12px;top:10px;margin:0;gap:2px}.pic #prefs button{min-height:36px;padding:4px 10px;border:0;background:none;color:#dfe5fa;font-size:.9rem;font-weight:500;text-decoration:underline;text-underline-offset:4px}
.pic #acts [data-key=home]{max-width:12.5rem;line-height:1.2}
.pic:not(.shown) #acts .sign:not(:focus-visible){opacity:0;pointer-events:none}#title:focus{outline:none}
.play #ui br,.pic:not(.shown) #more{display:none}.pic #note{max-width:none;margin:6px auto 0;padding:0;background:none}
@media (max-width:699px),(max-height:479px){.pic #stage,.pic #acts{height:clamp(200px,60vh,1000px)}.pic #prefs{position:static;margin:14px 0 0}}
#trouble{pointer-events:auto;width:fit-content;max-width:34em;box-sizing:border-box;margin:0 auto 12px;padding:10px 18px;border:3px solid #c23a22;border-radius:14px;background:#fff4dc;color:#3a2618;font-size:16px;line-height:1.45;text-wrap:balance}#trouble:empty{display:none}.play #trouble{margin-top:14px}
#wait{position:fixed;inset:0;z-index:1;overflow:auto;box-sizing:border-box;padding:24px;display:flex}#wait>div{margin:auto;max-width:34rem;font-size:1.1rem;line-height:1.5}#wait>[hidden]{display:none}#wait h2{margin:0 0 .5em;font-size:1.6rem;line-height:1.25;color:#ffd37a}#wait p{margin:.6em 0}#wait ul{margin:.6em 0;padding-left:1.4em}#wait a{color:#ffd37a}#wait a:focus-visible{outline:4px solid #fff;outline-offset:3px}
#loading{animation:late .3s 1.5s both}@keyframes late{from{opacity:0}}
</style></head><body><main>
<h1>Hatchling</h1><div id="wait"><div id="loading"><h2>Hatchling is getting ready</h2><p>If this message stays, the game can't run in this browser. Update the browser, or open this page in another one, such as Chrome or Edge.</p></div>
<div id="no3d" role="alert" hidden><h2>The 3D picture can't start</h2><p>Hatchling needs WebGL, which draws 3D pictures, and this browser can't use it right now. Try these one at a time:</p><ul><li>Close other tabs, restart the browser and <a href="">open this page again</a>.</li><li>In the browser's settings, turn on graphics acceleration (also called hardware acceleration).</li><li>Open this page in another browser, such as Chrome or Edge, or on another device.</li></ul></div></div><div id="stage"></div>
<div id="ui"><section id="play" aria-labelledby="title" hidden><h2 id="title" tabindex="-1">Hatchling</h2><p id="words"></p><p id="more" aria-hidden="true"></p><div id="acts" role="group" aria-label="What you can do"></div><div id="prefs" role="group" aria-label="Settings"><button type="button" id="sound"></button><button type="button" id="calm"></button><button type="button" id="show"></button><button type="button" id="list"></button><button type="button" id="pause"></button></div></section>
<p id="owls" hidden></p><p id="trouble" role="alert"></p><button id="enter" hidden>Start in headset</button><br><button id="here" type="button" hidden>Play on this page instead</button><p id="note"></p><button id="swap" hidden>Start with a new egg</button> <button id="test" hidden>Smoothness test (1 minute)</button><br><pre id="results" hidden></pre></div><div id="live" aria-live="polite"></div></main>
<script type="module">${js}</script></body></html>`);
console.log(fs.statSync('index.html').size);
