# OpenAttendance

An offline-first Android attendance studio for class representatives and educators—featuring system-matched Dark/Light mode, optional 4-digit PIN app lock, branch and semester isolation, timetable auto-detection, four rapid marking modes, non-intrusive attendance statistics, customizable WhatsApp-ready reports, celebratory confetti, JSON backups, and lossless in-place APK upgrades via GitHub Releases.

- **Repository**: https://github.com/Cellate/OpenAttendance
- **Android Package ID**: `com.cellate.openattendance`
- **Landing Site**: https://cellate.github.io/OpenAttendance/

---

## One-Time Setup for Lossless In-Place APK Upgrades

Android only lets users install a new APK over an existing app (preserving all branches, semesters, and history) when the **Package ID** and **Signing Key** match across every release.

1. Generate **one** release keystore locally (keep this file backed up safely forever):
   ```bash
   keytool -genkey -v -keystore openattendance-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias openattendance
   ```
2. Base64-encode the `.jks` file directly to your clipboard or a file (avoid manually highlighting wrapped terminal text):
   - **macOS**: `base64 -i openattendance-release.jks | pbcopy`
   - **Linux**: `base64 -w 0 openattendance-release.jks > keystore.b64.txt` (then copy the contents of `keystore.b64.txt` and delete it)
   - **Windows PowerShell**: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("openattendance-release.jks")) | Set-Clipboard`
3. Add these four secrets in **GitHub Repository → Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS` (`openattendance`)
   - `KEY_PASSWORD`
4. Enable **GitHub Pages** in **Settings → Pages → Source: GitHub Actions**.

> **Important if you previously installed `-debug-preview.apk` builds from Actions Artifacts:** Without the 4 secrets above, GitHub Actions creates a new random debug key on every run, so Android blocks installing newer preview APKs over older ones. Before switching to keystore-signed APKs, export your data in **Settings → Export JSON Backup**, uninstall the old debug-preview APK once, install the new keystore-signed APK, and import your JSON backup. Every update after that will install in place with zero data loss.

## Semantic Versioning (`MAJOR.MINOR.PATCH`) & Releasing

OpenAttendance follows strict `MAJOR.MINOR.PATCH` semantic versioning:
- **`PATCH` (`1.1.x`)**: Hotfixes and bug fixes (`npm run version:bump -- patch`)
- **`MINOR` (`1.x.0`)**: New backwards-compatible features (`npm run version:bump -- minor`)
- **`MAJOR` (`x.0.0`)**: Major milestone updates (`npm run version:bump -- major`)

To release a new version (preserving all user data across updates):
1. Run the version-bump helper to atomically update `package.json`, `package-lock.json`, `src/constants/appInfo.ts`, and `android/app/build.gradle` (`versionName` + monotonic `versionCode`):
   ```bash
   npm run version:bump -- patch
   ```
2. Commit and push with a matching `vX.Y.Z` tag:
   ```bash
   git add package.json package-lock.json src/constants/appInfo.ts android/app/build.gradle
   git commit -m "chore(release): v1.1.1"
   git tag v1.1.1
   git push origin main --tags
   ```
3. GitHub Actions automatically builds the signed APK and publishes a GitHub Release with changelog notes, while the GitHub Pages landing site and the in-app **Check for Updates** button surface the new version immediately.
