# SignLens: Firebase Setup (Auth + Firestore + APK)

## Ano ang binago

| File | Pagbabago |
|---|---|
| `src/lib/firebase.ts` | Auth na gumagana rin sa APK + offline cache ng Firestore |
| `src/lib/cloudSync.ts` | **Bago.** Sine-sync ang settings, progress at favorites sa Firestore, live sa lahat ng device |
| `src/lib/storage.ts` | Nadagdagan ng sync hooks. Ganun pa rin ang `readJSON` / `writeJSON` |
| `src/store/settings.tsx` | Firebase Auth na ang login/register/logout/change password. Inalis ang lumang local account (password hash) |
| `src/store/progress.tsx`, `src/pages/Dictionary.tsx` | Nagre-refresh kapag may bagong data galing sa ibang device |
| `src/components/RequireAuth.tsx` | **Bago.** Hindi mabubuksan ang Dashboard at iba pang pages kapag hindi naka-login |
| `src/App.tsx` | Naka-wrap na sa `RequireAuth` ang mga app page |
| `src/pages/Login.tsx` | Gumagana na ang **Forgot password** at **Remember me** |
| `src/pages/Register.tsx` | Nagpapakita na ng error (hal. kung may account na ang email) |
| `src/pages/Settings.tsx` | Sine-save ang name sa account mo. Read-only na ang email kasi ito ang login mo |
| `src/components/AppLayout.tsx` | Hinihintay muna matapos ang logout bago lumipat ng page |
| `firestore.rules`, `firebase.json`, `.firebaserc` | Security rules: bawat user, sariling data lang |
| `capacitor.config.ts` | Para sa APK |

Pareho pa rin ang design ng lahat ng pages.

## Firestore structure

```
users/{uid}                 email, displayName, createdAt, lastLoginAt
users/{uid}/data/settings   { value: {...settings}, updatedAt }
users/{uid}/data/progress   { value: { learned, attempts, quizzes, activity }, updatedAt }
users/{uid}/data/favorites  { value: [...], updatedAt }
```

Hindi sine-sync ang `cameraId` kasi iba-iba ang camera bawat device.

---

## 1. Firebase Console (isang beses lang)

1. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**
2. **Build → Firestore Database → Create database** → Production mode → location `asia-southeast1 (Singapore)`
3. Siguraduhing kumpleto ang `.env` mo (makikita sa Project settings → General → Your apps):
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
   `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`

## 2. I-deploy ang security rules

```powershell
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```

Pwede rin manual: Firestore Database → **Rules** tab → i-paste ang laman ng `firestore.rules` → **Publish**.

## 3. I-test

```powershell
npm run dev
```

1. Mag-register ng bagong account, tapos mag-practice o mag-quiz.
2. Tingnan sa Firebase Console → Firestore. Dapat may `users/{uid}/data/progress` na.
3. Buksan sa ibang browser (o Incognito), mag-login gamit ang parehong account. Dapat nandoon din ang progress.
4. Kapag binago mo ang settings sa isang browser, makikita mo agad ang pagbabago sa kabila.

**Note:** ang mga lumang account na gawa sa local login ay wala sa Firebase, kaya **mag-register ulit**.
Sa unang login, ia-upload ang existing progress na nasa device na iyon.

## 4. APK (Android) gamit ang Capacitor

Kailangan: **Android Studio** (https://developer.android.com/studio).

```powershell
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npm run build
npx cap add android
npx cap sync android
```

Sa `android/app/src/main/AndroidManifest.xml`, idagdag ito sa itaas ng `<application ...>`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
```

Tapos:

```powershell
npx cap open android
```

Sa Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
Lalabas ang APK sa `android/app/build/outputs/apk/debug/app-debug.apk`. I-send sa phone at i-install
(i-allow ang "Install unknown apps").

Tuwing may babaguhin ka sa code:

```powershell
npm run build; npx cap sync android
```

tapos Build APK ulit.

### Mga limitasyon sa APK
- **Kailangan ng internet** sa unang bukas: dina-download ang MediaPipe model mula sa CDN.
- **Communicate page:** hindi supported ng Android WebView ang speech-to-text (Web Speech API).
  Kailangan ng `@capacitor-community/speech-recognition` at `@capacitor-community/text-to-speech` para gumana sa APK.
  Sa Chrome browser ng phone (`npm run dev -- --host` o naka-deploy), gumagana ito.
