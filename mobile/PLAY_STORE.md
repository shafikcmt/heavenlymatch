# Play Store release checklist (HeavenlyMatch app)

## 1. Upload keystore (once, keep it safe — losing it means you cannot update the app)
```bash
keytool -genkeypair -v -keystore ~/heavenlymatch-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```
Create `mobile/android/key.properties` (git-ignored, never commit):
```
storePassword=<password>
keyPassword=<password>
keyAlias=upload
storeFile=/absolute/path/to/heavenlymatch-upload.jks
```
Then: `cd mobile && flutter build appbundle --release` → upload `build/app/outputs/bundle/release/app-release.aab`.
Without `key.properties` the build falls back to the debug key (test APKs only).
NOTE: test APKs sent so far are debug-signed. Play App Signing will re-sign for the store; phones that have the
test APK installed must uninstall it before installing the store version.

## 2. Required answers
- Package: `net.heavenlymatch.heavenlymatch`; bump `version:` in `pubspec.yaml` (`x.y.z+code`) for every upload.
- Privacy policy URL: https://heavenlymatch.net/privacy  — Terms: https://heavenlymatch.net/terms
- Account deletion: in-app (Settings → Account delete) and web https://heavenlymatch.net/delete-account (enter this URL in Play Console "Data safety → Account deletion").
- Payments: the app does not sell anything; plans are bought on the website (Play billing policy).
- Data safety: collects name, email/phone, photos, profile details (user-provided), messages; data encrypted in transit (HTTPS); user can request deletion.
- Content rating: matrimonial/dating-style app (user-generated content, chat) → answer the IARC questionnaire accordingly (18+ recommended).
- Target audience: 18+.

## 3. Store listing assets still needed (not generated yet)
Short description (80 chars), full description, 512×512 icon, 1024×500 feature graphic, ≥2 phone screenshots.
