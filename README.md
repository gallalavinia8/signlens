# SignLens: ASL learning and communication for the Deaf and hearing community

SignLens is a browser app (React + Vite + Tailwind + TensorFlow.js). Everything runs on the user's device and there is no backend.

| Module | What it does |
|---|---|
| **Home** | Live stats, a "continue learning" letter, a daily streak, and a "Practice today" card |
| **Learn** | Alphabet with a hand diagram for every letter. "Mark as learned", ← → keys, vocabulary and phrases with search and category filter |
| **Practice** | Real camera recognition with live feedback and hints. Success means holding the sign for 1 second. Every attempt is saved. Fingerspelling a word works too (`/practice?word=CAT`) |
| **Translate** | Sign → Text using your fingerspelling, with Space / Backspace / Clear / Copy / Speak. Text → Sign plays back the hand shapes |
| **Talk** | Speech-to-text and text-to-speech chat with quick phrases, a large-text mode, a live mic level meter and speed control |
| **Dictionary** | 149 signs and phrases with categories, related signs, favorites and highlighted search |
| **Quiz** | Identify, Show-the-sign (camera) or Timed modes. Choose 5, 10 or 26 questions and review your mistakes afterwards |
| **Progress** | Accuracy for all 26 letters, a weekly chart, your streak, a "Needs practice" list and a reset button |
| **Settings** | Profile, password, captions, reduce motion, high contrast, default camera, Talk language, and log out |
| **Train** (`/train`) | Record samples, train the classifier in the browser, then save, export or import |

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. **The camera only works on `localhost` or `https://`.**

## First-time setup: train the recognizer

You have to train the classifier before Practice, Translate and Quiz "Show the sign" can recognise anything. Until then they show the banner *"No trained model yet"*.

1. Open **/train**. In dev mode it's always available. On a deployed site, enable it in **Settings → Developer**.
2. Press **Start camera**, then click a letter. After a 3-second countdown it records 100 samples.
3. Record every letter except **J** and **Z**. These two are *motion letters*: the app recognises them from the I-hand (J) or the D-hand (Z) plus the path your fingertip traces.
4. Press **Train model**. Loss and accuracy update live. The model is saved to this browser (`indexeddb://signlens-asl`).

Tips for better accuracy:
- Record in different lighting, at different distances and angles, and with different people.
- M/N/T, U/V/R and A/S/E look alike, so give them extra samples.
- Left hands are mirrored automatically, so one model works for left- and right-handed signers.

### Share one model with every user
IndexedDB models only live in one browser. To share a model:
1. On `/train`, click **Download model**. You get `signlens-asl.json` and `signlens-asl.weights.bin`.
2. Put both files in `public/model/` and deploy. Every user without a local model loads it automatically.

You can also **Export** and **Import** datasets, so several signers can pool their samples before you train.

## Optional: real sign images and videos
The app draws a diagram for every letter. Real media replaces the diagrams automatically when the files exist:
- `public/signs/letters/A.png` … `Z.png`
- `public/signs/words/<word-slug>.gif`, for example `thank-you.gif` or `hello.gif`

## Notes
- **Internet is needed on first use.** The hand-tracking model (MediaPipe Hands *lite*, run on TensorFlow.js) downloads from tfhub.dev / Kaggle.
- The TF.js backend order is webgl → wasm → cpu. wasm only works if you also install `@tensorflow/tfjs-backend-wasm`.
- `vite.config.ts` replaces `@mediapipe/hands` with a small stub. We only use the `tfjs` runtime, and the real package breaks Vite production builds.
- Accounts, progress and settings are stored in `localStorage` on this device. A real multi-user deployment needs a backend for login and sync.

## Project layout
```
src/lib/handModel.ts      detector singleton + estimate(video)
src/lib/features.ts       21 keypoints → 73 features (63 positions + 10 joint angles)
src/lib/classifier.ts     tf.sequential model: build / train / save / load / predict
src/lib/dataset.ts        training samples in IndexedDB, export/import
src/hooks/useHandSign.ts  ~15 fps loop, 8-frame smoothing at ≥0.8 confidence, J/Z motion
src/components/CameraView.tsx   camera, errors, switch camera, skeleton overlay
src/components/HandSign.tsx     letter diagrams + image/GIF fallback
src/store/progress.tsx    progress store (React context + localStorage)
src/store/settings.tsx    settings, local account, high contrast / reduce motion
```
