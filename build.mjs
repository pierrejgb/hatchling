import { build } from 'esbuild';
import fs from 'fs';
const r = await build({ entryPoints: ['main.js'], inject: ['xr-binding.js'], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.writeFileSync('index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hatchling</title><meta name="description" content="Hatch and raise your own little owl in mixed reality, then play games together. Designed for VR and AR headsets, and playable in most browsers.">
<meta property="og:title" content="Hatchling"><meta property="og:description" content="Hatch and raise your own little owl in mixed reality."><meta property="og:image" content="https://pierrejgb.github.io/hatchling/icons/tile.png"><meta name="theme-color" content="#27304f">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="48x48" href="icons/icon-48.png"><link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/icon-192.png">
<style>
html{background:#27304f}
html,body{margin:0;font-family:system-ui,sans-serif;color:#fff}
main{position:relative;display:flex;flex-direction:column;min-height:100vh;min-height:100svh}.play main{display:block;min-height:0}
#stage{isolation:isolate;position:relative;overflow:hidden;flex:1 0 max(120px,40vh)}#stage canvas{position:absolute;inset:0}.play #stage canvas{touch-action:none}#stage .clearing{z-index:-1}
@media (forced-colors:active){#stage{forced-color-adjust:none;background:#27304f}#stage .clearing{display:none}}
#ui{box-sizing:border-box;overflow-wrap:anywhere;text-align:center;pointer-events:none;padding:12px 20px 20px}
#ui[hidden],#ui [hidden]{display:none!important}
#test{pointer-events:auto;font:600 16px system-ui,sans-serif;padding:12px 24px;border:2px solid #dfe5fa;border-radius:30px;background:#27304f;color:#fff;cursor:pointer}
#results{pointer-events:auto;user-select:text;white-space:pre-wrap;text-align:left;display:inline-block;margin:14px auto 0;padding:14px 20px;border-radius:14px;background:#181c32;font:16px/1.5 system-ui,sans-serif}
#enter{pointer-events:auto;font:700 22px system-ui,sans-serif;padding:18px 36px;border:0;border-radius:40px;background:#ffd37a;color:#232843;cursor:pointer;display:inline-flex;align-items:center;gap:.5em}#enter svg{flex:none;width:1.45em;height:1.45em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}#enter .goggles{fill:currentColor;stroke:none}#enter.phone .goggles,#enter:not(.phone) .cube{display:none}
#swap,#here{pointer-events:auto;font:600 15px system-ui,sans-serif;padding:9px 18px;border:2px solid #dfe5fa;border-radius:24px;background:#27304f;color:#fff;cursor:pointer}
#enter:focus-visible,#test:focus-visible,#swap:focus-visible,#owls a:focus-visible{outline:4px solid #fff}
#starts{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px 12px}
#owls{margin:0 0 12px;font-size:17px;line-height:1.5;text-wrap:balance}#owls a{pointer-events:auto;color:#ffd37a}#owls b{display:inline-block;font-weight:inherit}
#note{max-width:34em;margin:0 auto 12px;font-size:15px;line-height:1.45;color:#dfe5fa;text-wrap:balance}#note:empty{display:none}
h1,#live{position:absolute;margin:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.start h1{position:static;overflow:visible;margin:0 0 8px;width:auto;height:auto;clip-path:none;font-size:1.8rem;line-height:1.2;color:#ffd37a}
#here:focus-visible,#play button:focus-visible{outline:4px solid #fff;outline-offset:3px}
.play #stage{height:clamp(200px,56vh,1000px)}
.play #ui{overflow-wrap:normal;max-width:60rem;margin:0 auto;padding:0 16px 24px}
#play h2{margin:14px 0 4px;font-size:1.6rem;line-height:1.2;color:#ffd37a}#words{margin:0 0 14px;font-size:1.2rem;line-height:1.45;min-height:1.45em}
#acts,#prefs{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}#prefs{margin:18px 0 14px}
#play button{pointer-events:auto;min-height:48px;font:700 1.05rem system-ui,sans-serif;padding:8px 18px;border:3px solid #8a5a35;border-radius:12px;background:#fff4dc;color:#3a2618;cursor:pointer}#acts button:hover{background:#ffe3a8}#acts [data-key=menu],#acts [data-key=close],#acts [data-key=menu]:hover,#acts [data-key=close]:hover{background:#1c5f5a;color:#fff}
#play small{display:block;font-weight:500;font-size:.85rem}#play small[hidden]{display:none}
#acts button[aria-disabled=true],#acts button[aria-disabled=true]:hover{background:#27304f;color:#c3cae6;border:2px dashed #8d97c2;cursor:default}#acts[inert]{opacity:.5}
#prefs button{background:none;color:#fff;border:2px solid #dfe5fa;font-weight:600;font-size:.95rem;min-height:44px;padding:8px 18px}
#more{display:none}
.pic{--strip:6.25rem;--tall:max(200px,calc(100vh - var(--strip)))}@supports (height:1svh){.pic{--tall:max(200px,calc(100svh - var(--strip)))}}
@media (max-width:1099px){.pic{--strip:8rem}}@media (max-height:479px){.pic{--strip:6.5rem}}@media (max-width:699px){.pic{--tall:clamp(200px,60vh,1000px)}}
.pic #stage{height:var(--tall)}.pic #play h2{margin-top:10px}.pic #words{margin-bottom:2px}.pic #more{display:block;margin:0;min-height:1.5em;line-height:1.5;color:#dfe5fa}
.pic #acts{position:absolute;left:0;top:0;width:100%;height:var(--tall);display:block;overflow:clip}
.pic #acts button,.pic #acts button:hover{background:none}.pic #acts button{position:absolute;box-sizing:border-box;min-height:0;margin:0;padding:0;transform:translate(-50%,-50%);pointer-events:none;border:0;border-radius:14px;background:none;color:#fff}
.pic #acts .round,.pic #acts .spot{border-radius:50%}
.pic #acts span{position:absolute;left:calc(50% + var(--shift,0px));top:calc(100% + 12px);transform:translateX(-50%);white-space:nowrap;padding:6px 12px;border-radius:10px;background:#181c32;font-size:1rem;opacity:0}.pic #acts .above span{top:auto;bottom:calc(100% + 12px)}.pic #acts .round span{top:50%;transform:translate(-50%,-50%)}
.pic #acts button:focus-visible{z-index:2;outline:4px solid #fff;outline-offset:2px;box-shadow:0 0 0 9px #232843}.pic #acts button:focus-visible span{opacity:1}.pic #acts .worded span,.pic #acts.bare button:not(.sign) span{opacity:0!important}
.pic #acts small{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pic #acts .sign{pointer-events:auto;min-height:44px;width:max-content;max-width:17rem;padding:8px 16px;border:3px solid #8a5a35;border-radius:12px;background:#fff4dc;color:#3a2618;font-size:1.05rem}.pic #acts .sign span{position:static;transform:none;white-space:normal;padding:0;background:none;opacity:1}
.pic #acts .sign:hover{background:#ffe3a8}.pic #acts .sign[aria-disabled=true]{border:2px dashed #8d97c2;background:#27304f;color:#c3cae6}
.pic #prefs{position:absolute;right:12px;top:10px;margin:0;gap:2px;padding:2px 8px;border-radius:14px;background:rgba(24,28,50,.82)}.pic #prefs button{min-height:36px;padding:4px 10px;border:0;background:none;color:#dfe5fa;font-size:.9rem;font-weight:500;text-decoration:underline;text-underline-offset:4px}
.pic #acts [data-key=home]{max-width:12.5rem;line-height:1.2}
.pic:not(.shown) #acts .sign:not(:focus-visible){opacity:0;pointer-events:none}#title:focus{outline:none}
.pic:not(.shown) #more{display:none}
@media (max-width:699px){.pic #prefs{position:static;margin:14px 0 0;padding:0;background:none}}
@media (min-width:700px){.pic #ui{padding-bottom:0}.pic #extra{position:absolute;left:12px;top:10px;max-width:min(25rem,36vw);display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left}.pic #extra>*{margin:0}.pic #starts{flex-direction:column;align-items:flex-start;gap:8px}.pic #owls,.pic #note{padding:8px 14px;border-radius:14px;background:rgba(24,28,50,.82);font-size:.9rem;line-height:1.45;text-wrap:wrap}.pic #enter{padding:10px 20px;font-size:1.05rem}}
@media (min-width:700px) and (max-width:1099px){.pic #extra{top:62px}}
#trouble{pointer-events:auto;width:fit-content;max-width:34em;box-sizing:border-box;margin:0 auto 12px;padding:10px 18px;border:3px solid #c23a22;border-radius:14px;background:#fff4dc;color:#3a2618;font-size:16px;line-height:1.45;text-wrap:balance}#trouble:empty{display:none}
#wait{position:fixed;inset:0;z-index:1;overflow:auto;box-sizing:border-box;padding:24px;display:flex}#wait>div{margin:auto;max-width:34rem;font-size:1.1rem;line-height:1.5}#wait>[hidden]{display:none}#wait h2{margin:0 0 .5em;font-size:1.6rem;line-height:1.25;color:#ffd37a}#wait p{margin:.6em 0}#wait ul{margin:.6em 0;padding-left:1.4em}#wait a{color:#ffd37a}#wait a:focus-visible{outline:4px solid #fff;outline-offset:3px}
#loading{animation:late .3s 1.5s both}@keyframes late{from{opacity:0}}
</style></head><body><main>
<div id="wait"><div id="loading"><h2>Hatchling is getting ready</h2><p>If this message stays, the game can't run in this browser. Update the browser, or open this page in another one, such as Chrome or Edge.</p></div>
<div id="no3d" role="alert" hidden><h2>The 3D picture can't start</h2><p>Hatchling needs WebGL, which draws 3D pictures, and this browser can't use it right now. Try these one at a time:</p><ul><li>Close other tabs, restart the browser and <a href="">open this page again</a>.</li><li>In the browser's settings, turn on graphics acceleration (also called hardware acceleration).</li><li>Open this page in another browser, such as Chrome or Edge, or on another device.</li></ul></div></div><div id="stage"></div>
<div id="ui"><h1>Hatchling</h1><section id="play" aria-labelledby="title" hidden><h2 id="title" tabindex="-1">Hatchling</h2><p id="words"></p><p id="more" aria-hidden="true"></p><div id="acts" role="group" aria-label="What you can do"></div><div id="prefs" role="group" aria-label="Settings"><button type="button" id="sound"></button><button type="button" id="calm"></button><button type="button" id="show"></button><button type="button" id="list"></button><button type="button" id="pause"></button></div></section>
<div id="extra"><p id="owls" hidden></p><p id="trouble" role="alert"></p><p id="note"></p>
<div id="starts"><button id="enter" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="goggles" fill-rule="evenodd" d="M4 5.5h16a3 3 0 0 1 3 3V15.5a3 3 0 0 1-3 3h-2.9a3 3 0 0 1-2.5-1.35l-1.15-1.75a1.75 1.75 0 0 0-2.9 0l-1.15 1.75a3 3 0 0 1-2.5 1.35H4a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3zM7 9.2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm10 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/><path class="cube" d="M2.5 7V4.5a2 2 0 0 1 2-2H7M17 2.5h2.5a2 2 0 0 1 2 2V7M21.5 17v2.5a2 2 0 0 1-2 2H17M7 21.5H4.5a2 2 0 0 1-2-2V17M12 6.2l5 2.9v5.8l-5 2.9-5-2.9V9.1zM7.2 9.2 12 12l4.8-2.8M12 12v5.6"/></svg><span>Start in headset</span></button><button id="here" type="button" hidden>Play on this page instead</button><button id="swap" hidden>Start with a new egg</button><button id="test" hidden>Smoothness test (1 minute)</button></div><pre id="results" hidden></pre></div></div><div id="live" aria-live="polite"></div></main>
<script type="module">${js}</script></body></html>`);
console.log(fs.statSync('index.html').size);
