import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// We run hand-pose-detection with the "tfjs" runtime only. The library still imports
// @mediapipe/hands (a non-ESM script) at the top level, which breaks Vite production
// builds. The alias swaps it for a tiny stub so dev and build both work.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@mediapipe/hands": fileURLToPath(new URL("./src/lib/mediapipeHandsShim.ts", import.meta.url))
    }
  },
  optimizeDeps: {
    include: ["@tensorflow/tfjs", "@tensorflow-models/hand-pose-detection"]
  }
});
