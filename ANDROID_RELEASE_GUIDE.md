# MedDoseOfficial Android App (Capacitor + Android Studio Guide)

Your existing **MedDoseOfficial** web platform, Cloud SQL PostgreSQL database, student accounts, PDFs, MCQs, and MedDose AI endpoints are packaged into a native Android project using Capacitor (`android/`).

- **App Name:** `MedDoseOfficial`
- **Package ID:** `com.meddoseofficial.app`
- **Configured Server URL:** `https://ais-pre-xqfgqbvrd4r53oremtopzq-460144809786.asia-northeast1.run.app` (editable in `capacitor.config.json`)
- **App Icon & Splash:** Generated directly from your original `public/favicon.ico` logo.

> **Important Note About Compiling `.apk`:** Java JDK and the Android SDK are not installed in this cloud build container, so the `android/` Android Studio project is fully prepared here, and you compile/sign the `.apk` or `.aab` locally in Android Studio.

---

## 1. Prerequisites (On Your Computer)

1. Install **Android Studio** (includes Android SDK + Gradle + bundled JDK 17/21).
2. Install **Node.js 20+** (Node 22 LTS recommended) if you want to run Capacitor sync commands locally.
3. Download or clone this full repository onto your computer.

---

## 2. Open and Test on an Android Phone

1. Open a terminal in the project root folder and sync Capacitor:
   ```bash
   npm install
   npm run cap:sync
   npm run cap:open
   ```
   *(Or open Android Studio directly and choose **File → Open** → select the `android` folder.)*
2. Wait for **Gradle Sync** to complete.
3. Enable **USB Debugging** on your Android phone (or launch an Android Emulator in **Device Manager**) and click the green **Run (▶)** button to test login, courses, PDFs, MCQs, and back-button navigation.

### Optional: Switch to Your Custom Domain
If you attach a custom domain (e.g., `https://meddoseofficial.com`) later:
1. Update `server.url` and `server.allowNavigation` in `capacitor.config.json`.
2. Run `npm run cap:sync`.

---

## 3. Generate a Signing Keystore (One-Time Setup)

Keep your keystore file and passwords safe and **never commit them to Git** (`*.jks`, `*.keystore`, and `keystore.properties` are already ignored in `android/.gitignore`).

### Option A: Using Android Studio UI (Easiest)
1. In Android Studio, select **Build → Generate Signed App Bundle / APK...**
2. Choose **APK** (for direct phone installation) or **Android App Bundle** (for Google Play Store) and click **Next**.
3. Click **Create new...** under **Key store path**:
   - **Key store path:** Save outside the git repo or inside `android/meddose-release.jks`.
   - **Password / Confirm:** Strong keystore password.
   - **Alias:** `meddose-release`
   - **Key Password / Validity:** Strong key password, validity `25` years (or more).
   - **Certificate:** Fill in your name / organization (`MedDoseOfficial`, country `NP`).
4. Click **Next**, select **release**, and click **Create**.
5. Android Studio outputs your signed `.apk` at:
   `android/app/release/app-release.apk`
   *(or `.aab` at `android/app/release/app-release.aab`)*

### Option B: Command-Line Signed Release APK (`keytool` + Gradle)
1. Create a release keystore once:
   ```bash
   keytool -genkeypair -v \
     -keystore android/meddose-release.jks \
     -alias meddose-release \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Create `android/keystore.properties` (already gitignored):
   ```properties
   storeFile=meddose-release.jks
   storePassword=YOUR_KEYSTORE_PASSWORD
   keyAlias=meddose-release
   keyPassword=YOUR_KEY_PASSWORD
   ```
3. Build the signed release APK (or Play Store AAB):
   ```bash
   cd android
   ./gradlew assembleRelease
   # Or for Google Play Store bundle:
   ./gradlew bundleRelease
   ```
4. Signed output path:
   - **Signed APK:** `android/app/build/outputs/apk/release/app-release.apk`
   - **Signed AAB:** `android/app/build/outputs/bundle/release/app-release.aab`

---

## 4. Important Production Checklist

- **Google Sign-In inside Android WebView:** Google blocks `accounts.google.com` OAuth popups inside embedded Android WebViews (`Error 403: disallowed_useragent`). Students on Android can sign in directly with **Email & Password** or **Phone OTP** (configured in Firebase Authentication), or if you want native one-tap Google Sign-In inside the APK, add `@capawesome/capacitor-firebase-authentication` and register your release keystore's **SHA-1 / SHA-256** fingerprint in Firebase Console → Project Settings.
- **PDF & Study Note Downloads:** `MainActivity.java` routes downloadable files (`/api/files/...`) through Android's native `DownloadManager` into your phone's `Downloads` folder and wires the Android Back button to WebView history.
