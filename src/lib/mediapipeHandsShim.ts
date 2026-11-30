// Stub for @mediapipe/hands. SignLens uses the TensorFlow.js runtime of
// hand-pose-detection, so the MediaPipe solution runtime is never constructed.
export const VERSION = "0.4.1675469240";
export class Hands {
  constructor() {
    throw new Error("MediaPipe runtime is disabled in SignLens. Use runtime: 'tfjs'.");
  }
}
export default { Hands, VERSION };
