// The way pictures reach the headset. three.js uses the newer way (projection layers) whenever XRWebGLBinding offers `createProjectionLayer`, and has no setting for the older one.
// So build.mjs gives everything in this bundle, three.js included, the XRWebGLBinding below instead of the browser's own. It makes real bindings, but its list of methods can be emptied,
// and then three.js takes the older way. The browser's own XRWebGLBinding stays as it is, for anything else on the page.
// Checked with three.js 0.188 (WebXRManager.js: `typeof XRWebGLBinding` and `'createProjectionLayer' in XRWebGLBinding.prototype`). Look there again after an update.
const Native = globalThis.XRWebGLBinding;
function Binding(session, gl) { return new Native(session, gl); }
if (Native) Binding.prototype = Native.prototype;
const Own = Native && Binding;
export { Own as XRWebGLBinding };
export function useOlderLayers() { if (Native) Binding.prototype = {}; }
