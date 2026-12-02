# SignLens: ASL learning and communication for the Deaf and hearing community

SignLens is a browser app (React + Vite + Tailwind + Google MediaPipe). Everything runs on the user's device and there is no backend.

| Module | What it does |
|---|---|
| **Home** | Live stats, a "continue learning" letter, a daily streak, and a "Practice today" card |
| **Learn** | Alphabet with a hand diagram for every letter. "Mark as learned", ← → keys, vocabulary and phrases with search and category filter |
| **Practice** | Real camera recognition with live feedback and hints. Success means holding the sign for 1 second. Every attempt is saved. Fingerspelling a word works too (`/practice?word=CAT`) |
| **Translate** | Sign → Text in two modes: **Letters** (fingerspelling A–Z) or **Words** (Hello, Thank You, I Love You, Peace, Good, Bad, Yes, No, OK, Call Me). The camera box shows the sign and its match %, e.g. `Hello: 96.4%`. Text → Sign plays back the hand shapes |
| **Talk** | Speech-to-text and text-to-speech chat with quick phrases, a large-text mode, a live mic level meter and speed control |
| **Dictionary** | 149 signs and phrases with categories, related signs, favorites and highlighted search |
| **Quiz** | Identify, Show-the-sign (camera) or Timed modes. Choose 5, 10 or 26 questions and review your mistakes afterwards |
| **Progress** | Accuracy for all 26 letters, a weekly chart, your streak, a "Needs practice" list and a reset button |
| **Settings** | Profile, password, captions, reduce motion, high contrast, default camera, Talk language, and log out |

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. **The camera only works on `localhost` or `https://`.**

## How recognition works (no training needed)

1. **MediaPipe Gesture Recognizer** (`@mediapipe/tasks-vision`) finds one hand and returns 21 landmarks (2D + 3D) and its own built-in gesture guess.
2. **`src/lib/signRecognizer.ts`** measures the hand: how bent each finger is, where the thumb sits, finger spread, and which way the hand points.
3. Every sign is a list of weighted conditions. The weighted average is the **match %** drawn on the box around the hand.
4. In Words mode MediaPipe's own gestures (Open_Palm, Victory, ILoveYou, Thumb_Up, Thumb_Down, Closed_Fist) can raise the score of the matching sign.
5. Scores are smoothed over a few frames. A sign is accepted once it stays on top for ~6–8 frames above 78%.

J and Z are motion letters: start with the I hand (J) or an index point (Z) and trace the letter.

### Add or tune a sign
Edit `LETTER_SIGNS` or `WORD_SIGNS` in `src/lib/signRecognizer.ts`. Each rule is `[condition 0..1, weight]`. Add a word to `WORDS` and `WORD_HINTS` too.

### Reference: WLASL
[WLASL](https://github.com/dxli94/WLASL) is a word-level ASL video dataset (up to 2,000 glosses) with I3D and Pose-TGCN baselines. Those models need video clips and PyTorch, and the data is for academic use only (C-UDA license), so SignLens doesn't ship them. The word list follows WLASL's gloss naming, and WLASL is a good source if you later want to train a bigger word model offline.

## Optional: real sign images and videos
The app draws a diagram for every letter. Real media replaces the diagrams automatically when the files exist:
- `public/signs/letters/A.png` … `Z.png`
- `public/signs/words/<word-slug>.gif`, for example `thank-you.gif` or `hello.gif`

## Notes
- **Internet is needed on first use.** The MediaPipe WASM runtime loads from jsDelivr and the gesture model (`gesture_recognizer.task`) from storage.googleapis.com. It runs on the GPU when it can and falls back to the CPU.
- The WASM URL in `src/lib/handModel.ts` uses the same version as `@mediapipe/tasks-vision` in `package.json` (0.10.14). Change both together.
- Accounts, progress and settings are stored in `localStorage` on this device. A real multi-user deployment needs a backend for login and sync.

## Project layout
```
src/lib/handModel.ts      MediaPipe GestureRecognizer singleton + estimate(video)
src/lib/signRecognizer.ts training-free letter + word recognizer (match %)
src/hooks/useHandSign.ts  ~20 fps loop, score smoothing, ≥0.78 threshold, J/Z motion
src/components/CameraView.tsx   camera, errors, switch camera, skeleton overlay
src/components/HandSign.tsx     letter diagrams + image/GIF fallback
src/store/progress.tsx    progress store (React context + localStorage)
src/store/settings.tsx    settings, local account, high contrast / reduce motion
```
