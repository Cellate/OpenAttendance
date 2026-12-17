# OpenAttendance

An offline-first Android attendance studio for class representatives and educators—featuring branch and semester isolation, timetable auto-detection, four rapid marking modes, customizable WhatsApp-ready reports, celebratory confetti, JSON backups, and lossless in-place APK upgrades via GitHub Releases.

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
2. Base64-encode the `.jks` file:
   - **macOS / Linux**: `base64 -i openattendance-release.jks`
   - **Windows PowerShell**: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("openattendance-release.jks"))`
3. Add these four secrets in **GitHub Repository → Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS` (`openattendance`)
   - `KEY_PASSWORD`
4. Enable **GitHub Pages** in **Settings → Pages → Source: GitHub Actions**.

## Releasing a New Version

1. Bump `APP_VERSION` & `APP_VERSION_CODE` in `src/constants/appInfo.ts`, `version` in `package.json`, and `versionCode` / `versionName` in `android/app/build.gradle`.
2. Commit and push a release tag:
   ```bash
   git tag v1.0.1
   git push origin main --tags
   ```
3. GitHub Actions automatically builds the signed APK and publishes a GitHub Release with changelog notes, while the GitHub Pages landing site and the in-app **Check for Updates** button surface the new version immediately.
