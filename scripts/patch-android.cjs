const fs = require('fs');
const path = require('path');

// 1. Notification permissions (exact alarms surviving Doze/power-saving)
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const perms = [
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
  ];
  const missing = perms
    .filter((perm) => !xml.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);
  if (missing.length) {
    xml = xml.replace('</manifest>', `${missing.join('\n')}\n</manifest>`);
    fs.writeFileSync(manifestPath, xml, 'utf8');
  }
}

// 2. Emerald splash drawables & themes for Android 6–15+ (zero black/white flash in light OR dark mode!)
const valuesDir = 'android/app/src/main/res/values';
const valuesNightDir = 'android/app/src/main/res/values-night';
const valuesV31Dir = 'android/app/src/main/res/values-v31';
const drawableDir = 'android/app/src/main/res/drawable';
fs.mkdirSync(valuesDir, { recursive: true });
fs.mkdirSync(valuesNightDir, { recursive: true });
fs.mkdirSync(valuesV31Dir, { recursive: true });
fs.mkdirSync(drawableDir, { recursive: true });

fs.writeFileSync(
  path.join(valuesDir, 'colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="splash_bg">#093b2c</color>
    <color name="colorPrimary">#093b2c</color>
    <color name="colorPrimaryDark">#052219</color>
    <color name="colorAccent">#c9a45c</color>
</resources>
`,
  'utf8',
);

// Centered open Mushaf vector icon padded safely inside Android 12+ circular splash mask
fs.writeFileSync(
  path.join(drawableDir, 'ic_splash_mushaf.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="240dp"
    android:height="240dp"
    android:viewportWidth="512"
    android:viewportHeight="512">
    <group android:translateX="106" android:translateY="106" android:scaleX="0.586" android:scaleY="0.586">
        <path
            android:fillColor="#06291e"
            android:strokeColor="#d9b974"
            android:strokeWidth="12"
            android:strokeLineJoin="round"
            android:pathData="M78,216 Q72,216 72,224 V358 Q72,368 82,368 H222 Q242,368 256,382 Q270,368 290,368 H430 Q440,368 440,358 V224 Q440,216 434,216 Z" />
        <path
            android:fillColor="#fbf5e7"
            android:strokeColor="#d9b974"
            android:strokeWidth="7"
            android:strokeLineJoin="round"
            android:pathData="M96,196 Q172,182 256,218 V352 Q174,322 96,340 Z" />
        <path
            android:fillColor="#fbf5e7"
            android:strokeColor="#d9b974"
            android:strokeWidth="7"
            android:strokeLineJoin="round"
            android:pathData="M416,196 Q340,182 256,218 V352 Q338,322 416,340 Z" />
        <path
            android:strokeColor="#9e762c"
            android:strokeWidth="5"
            android:strokeLineCap="round"
            android:pathData="M256,216 L256,354" />
        <path
            android:fillColor="#d9b974"
            android:pathData="M244,344 H268 V422 L256,408 L244,422 Z" />
    </group>
</vector>
`,
  'utf8',
);

fs.writeFileSync(
  path.join(drawableDir, 'splash_screen.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/splash_bg" />
    <item
        android:width="180dp"
        android:height="180dp"
        android:gravity="center"
        android:drawable="@drawable/ic_splash_mushaf" />
</layer-list>
`,
  'utf8',
);

const stylesPath = path.join(valuesDir, 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('splash_screen')) {
    styles = styles.replace(
      /(<style[^>]*name="AppTheme\.NoActionBarLaunch"[^>]*>)([\s\S]*?)(<\/style>)/,
      (_, open, body, close) => {
        const cleaned = body
          .replace(/<item name="android:background">[^<]*<\/item>\s*/g, '')
          .replace(/<item name="android:windowBackground">[^<]*<\/item>\s*/g, '');
        return (
          `${open}${cleaned}` +
          '        <item name="android:windowBackground">@drawable/splash_screen</item>\n' +
          '        <item name="android:statusBarColor">#093b2c</item>\n' +
          '        <item name="android:navigationBarColor">#093b2c</item>\n' +
          '        <item name="android:windowDisablePreview">false</item>\n' +
          `    ${close}`
        );
      },
    );
    if (!styles.includes('android:statusBarColor')) {
      styles = styles.replace(
        /<\/style>/g,
        '    <item name="android:windowBackground">@color/splash_bg</item>\n' +
          '    <item name="android:statusBarColor">#093b2c</item>\n' +
          '    <item name="android:navigationBarColor">#093b2c</item>\n' +
          '</style>',
      );
    } else if (!styles.includes('android:windowBackground">@color/splash_bg')) {
      styles = styles.replace(
        /(<style[^>]*name="AppTheme\.NoActionBar"[^>]*>)([\s\S]*?)(<\/style>)/,
        (_, open, body, close) =>
          `${open}${body}` +
          '        <item name="android:windowBackground">@color/splash_bg</item>\n' +
          '        <item name="android:statusBarColor">#093b2c</item>\n' +
          '        <item name="android:navigationBarColor">#093b2c</item>\n' +
          `    ${close}`,
      );
    }
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }
}

// Detect Launch theme parent from Capacitor's generated styles.xml so resource linking always succeeds
let launchParent = 'Theme.AppCompat.DayNight.NoActionBar';
if (fs.existsSync(stylesPath)) {
  const rawStyles = fs.readFileSync(stylesPath, 'utf8');
  const m = rawStyles.match(/name="AppTheme\.NoActionBarLaunch"\s+parent="([^"]+)"/);
  if (m && m[1]) launchParent = m[1];
}

// Dark mode override so phones in Dark Mode never flash pure black before splash appears
fs.writeFileSync(
  path.join(valuesNightDir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="${launchParent}">
        <item name="android:windowBackground">@drawable/splash_screen</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/splash_bg</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
    </style>
</resources>
`,
  'utf8',
);

// Android 12+ (API 31+) native SplashScreen API override — prevents white/black system flash
fs.writeFileSync(
  path.join(valuesV31Dir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="${launchParent}">
        <item name="android:windowBackground">@color/splash_bg</item>
        <item name="android:windowSplashScreenBackground">@color/splash_bg</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/ic_splash_mushaf</item>
        <item name="android:windowSplashScreenIconBackgroundColor">@color/splash_bg</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/splash_bg</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
    </style>
</resources>
`,
  'utf8',
);

// 3. Final Arabic app name in Android strings.xml
const stringsPath = 'android/app/src/main/res/values/strings.xml';
if (fs.existsSync(stringsPath)) {
  let s = fs.readFileSync(stringsPath, 'utf8');
  s = s.replace(
    /<string name="app_name">.*?<\/string>/,
    '<string name="app_name">المصحف الشريف</string>',
  );
  s = s.replace(
    /<string name="title_activity_main">.*?<\/string>/,
    '<string name="title_activity_main">المصحف الشريف</string>',
  );
  fs.writeFileSync(stringsPath, s, 'utf8');
}

// 4. Adaptive launcher background color
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#093b2c</color>\n</resources>\n',
  'utf8',
);

// 5. Monochrome white status bar notification icon (bold open Mushaf silhouette!)
const statIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="512"
    android:viewportHeight="512">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M68,162 Q156,140 248,186 V362 Q158,322 68,348 Z" />
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M444,162 Q356,140 264,186 V362 Q354,322 444,348 Z" />
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M242,366 H270 V438 L256,422 L242,438 Z" />
</vector>
`;
fs.writeFileSync(path.join(drawableDir, 'ic_stat_elmoshaf.xml'), statIconXml, 'utf8');

// 6. Enable secure Release signing via GitHub Secrets (never hardcoded)
const gradlePath = 'android/app/build.gradle';
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionName\s+"[^"]*"/, 'versionName "1.0.0"');
  if (!gradle.includes('RELEASE_STORE_FILE')) {
    gradle += `
// Release signing configured strictly from CI environment variables
def releaseStorePath = System.getenv("RELEASE_STORE_FILE")
if (releaseStorePath != null && new File(releaseStorePath).exists()) {
    android {
        signingConfigs {
            release {
                storeFile file(releaseStorePath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
        buildTypes {
            release {
                signingConfig signingConfigs.release
                minifyEnabled false
            }
        }
    }
}
`;
    fs.writeFileSync(gradlePath, gradle, 'utf8');
  }
}

// 7. Patch MainActivity.java so Android WebView matches web layout identically (no OS textZoom distortion, no overscroll bounce, #093b2c bg)
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.isFile() && entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity('android/app/src/main/java');
if (mainActivityPath) {
  let java = fs.readFileSync(mainActivityPath, 'utf8');
  if (!java.includes('setTextZoom(100)')) {
    const webViewSetup = [
      '        if (this.bridge != null && this.bridge.getWebView() != null) {',
      '            android.webkit.WebView wv = this.bridge.getWebView();',
      '            wv.getSettings().setTextZoom(100);',
      '            wv.getSettings().setGeolocationEnabled(true);',
      '            wv.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);',
      '            wv.setBackgroundColor(android.graphics.Color.parseColor("#093b2c"));',
      '        }',
    ].join('\n');

    if (/public\s+void\s+onStart\s*\(\s*\)/.test(java)) {
      java = java.replace(
        /(super\.onStart\s*\(\s*\)\s*;)/,
        `$1\n${webViewSetup}`,
      );
    } else {
      const lastBrace = java.lastIndexOf('}');
      if (lastBrace !== -1) {
        const onStartMethod = [
          '',
          '    @Override',
          '    public void onStart() {',
          '        super.onStart();',
          webViewSetup,
          '    }',
          '',
        ].join('\n');
        java = java.slice(0, lastBrace) + onStartMethod + java.slice(lastBrace);
      }
    }
    fs.writeFileSync(mainActivityPath, java, 'utf8');
  }
}

console.log('Android resources, permissions, MainActivity, and release signing config patched successfully.');
