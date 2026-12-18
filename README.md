# AstroCam Star Fixer

Fixes trailed and out-of-focus stars in astro photos. One web app (`www/index.html`) packaged two ways:

- **Android APK** via Capacitor
- **Windows EXE** (installer + portable) via Electron

## Get the apps from GitHub

1. Push this folder to a GitHub repository (branch `main`).
2. Open the **Actions** tab. The **Build Android APK and Windows EXE** workflow runs by itself (or press **Run workflow**).
3. When it finishes, open the run and download from **Artifacts**:
   - `android-apk` → `AstroCam-StarFixer-android.apk`
   - `windows-exe` → `AstroCam-StarFixer-setup-1.0.0.exe` (installer) and `AstroCam-StarFixer-portable-1.0.0.exe`

### Make a Release with both files attached

```
git tag v1.0.0
git push origin v1.0.0
```

The files then appear under the repository's **Releases** page.

## Updating the app over an older install (Android)

Android only updates an app if it is signed with the same key. By default every CI run uses a new throw-away debug key, so uninstall the old app first. To keep one key forever:

```
keytool -genkeypair -keystore debug.keystore -storepass android -alias androiddebugkey \
  -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=Android Debug,O=Android,C=US"
base64 -w0 debug.keystore      # copy the output
```

Add it as a repository secret named `ANDROID_KEYSTORE_BASE64` (Settings → Secrets and variables → Actions). Keep the keystore file safe and never commit it.

## Edit the app

Everything lives in `www/index.html`. Commit a change and the workflow rebuilds both apps.

## Run locally

```
npm install
npm start                 # opens the desktop app
npm run dist:win          # builds the Windows EXE into dist/ (run on Windows)
```

## Layout

```
www/index.html            the app (UI + star-fixing code)
electron/main.js          desktop window
capacitor.config.json     Android settings
resources/                icon + splash sources for Android
build/icon.png            Windows icon
.github/workflows/        the build
```

The Android project (`android/`) is generated fresh in CI, so it is not stored in the repo.
