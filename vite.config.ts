import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Hand tracking uses @mediapipe/tasks-vision. Its WASM runtime and the gesture model are
// downloaded at runtime from jsDelivr / Google Storage (see src/lib/handModel.ts).
export default defineConfig({
  plugins: [react()]
});
