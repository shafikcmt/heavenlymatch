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

## 4. Store listing text (copy into Play Console)
Assets generated in `mobile/store/`: `icon-512.png`, `feature-1024x500.png` (simple logo banner — replace with a designed one if you like).
Phone screenshots (≥2, 16:9 or 9:16, min 320px) must be taken from the real app on a phone.

**App name:** HeavenlyMatch — বিয়ের প্রোফাইল

**Short description (≤80):**
- বাংলা: বিশ্বস্ত বাংলাদেশি বিয়ের প্রোফাইল — খুঁজুন, আগ্রহ জানান, নিরাপদে কথা বলুন।
- English: Trusted Bangladeshi matrimony profiles — search, send interest and chat safely.

**Full description (বাংলা):**
হেভেনলি ম্যাচ বাংলাদেশের জন্য একটি নিরাপদ ও যাচাই-করা বিয়ের প্রোফাইল প্ল্যাটফর্ম। জেনারেল ও ইসলামিক — দুই ধরনের প্রোফাইলে আপনার পছন্দের পাত্র-পাত্রী খুঁজুন।

• বিস্তারিত ফিল্টারে খুঁজুন — বয়স, উচ্চতা, বিভাগ, জেলা, শিক্ষা, পেশা, পরিবার ও আরও অনেক কিছু
• আগ্রহ পাঠান, গ্রহণ বা বাতিল করুন, শর্টলিস্ট করুন
• সংযুক্ত হলে নিরাপদ চ্যাট
• প্রোফাইলের ছবি ও যোগাযোগ তথ্যের গোপনীয়তা আপনার নিয়ন্ত্রণে
• ধাপে ধাপে বায়োডাটা তৈরি, খসড়া সংরক্ষণ ও অ্যাডমিন যাচাই
• বাংলা ও ইংরেজি ভাষা
• রেফারেল কোডে বন্ধুকে আমন্ত্রণ জানান
সদস্যপদ কিনতে বা নবায়ন করতে আমাদের ওয়েবসাইট heavenlymatch.net ব্যবহার করুন।

**Full description (English):**
HeavenlyMatch is a safe, verified matrimony platform for Bangladesh with General and Islamic profile types.
• Detailed filters — age, height, division, district, education, occupation, family and more
• Send, accept or decline interests; shortlist profiles
• Safe chat once connected
• You control who sees your photos and contact details
• Step-by-step biodata with drafts and admin verification
• Bangla and English
• Invite friends with your referral code
Memberships are purchased on heavenlymatch.net.

**Category:** Dating (or Lifestyle) · **Contact email/website:** set in Play Console · **Content rating:** see §2.
