/*
  node pack.mjs <directory containing package/ from @mediapipe/tasks-vision and pose.task>
  Builds one lazy classic script. Embedded bytes also work on file:// without a web server.
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const load = file => readFileSync(resolve(process.argv[2], file));
const model = load('pose.task');
const wasm = load('package/wasm/vision_wasm_internal.wasm');
const glue = load('package/wasm/vision_wasm_internal.js');
const vision = load('package/vision_bundle.cjs').toString().split('//# sourceMappingURL')[0];
if (createHash('sha256').update(model).digest('hex') !== '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a') throw Error('Expected Pose Landmarker Lite v1');
if (JSON.parse(load('package/package.json')).version !== '0.10.18') throw Error('Expected MediaPipe 0.10.18');
writeFileSync(new URL('./pose.js', import.meta.url),
`/* MediaPipe Tasks Vision 0.10.18. See NOTICE.txt and LICENSE.txt for credits and packaging. */
self.TutuVision = function() {
  const api = {};
  (function(exports) {
${vision}
  })(api);
${glue}
  function bytes(base64) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(base64);
    const data = atob(base64), buf = new Uint8Array(data.length);
    for (let i = 0; i < buf.length; i++) buf[i] = data.charCodeAt(i);
    return buf;
  }
  self.TutuPose = {
    async create(numPoses = 1) {
      const wasmBinary = bytes('${wasm.toString('base64')}');
      const modelAssetBuffer = bytes('${model.toString('base64')}');
      self.ModuleFactory = cfg => ModuleFactory({...cfg,wasmBinary});
      return api.PoseLandmarker.createFromOptions({ wasmBinaryPath:'embedded.wasm' }, {
        baseOptions: {modelAssetBuffer, delegate:'CPU'}, runningMode:'VIDEO',
        numPoses, minPoseDetectionConfidence:0.5, minPosePresenceConfidence:0.5,
        minTrackingConfidence:0.5
      });
    }
  };
};
`);
