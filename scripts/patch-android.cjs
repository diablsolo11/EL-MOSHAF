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
  ];
  const missing = perms
    .filter((perm) => !xml.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);
  if (missing.length) {
    xml = xml.replace('</manifest>', `${missing.join('\n')}\n</manifest>`);
    fs.writeFileSync(manifestPath, xml, 'utf8');
  }
}

// 2. Emerald window background to eliminate white launch flash
const stylesPath = 'android/app/src/main/res/values/styles.xml';
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowBackground')) {
    styles = styles.replace(
      /<\/style>/g,
      '    <item name="android:windowBackground">#093b2c</item>\n' +
        '    <item name="android:statusBarColor">#093b2c</item>\n' +
        '    <item name="android:navigationBarColor">#093b2c</item>\n' +
        '</style>',
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }
}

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
const valuesDir = 'android/app/src/main/res/values';
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#093b2c</color>\n</resources>\n',
  'utf8',
);

// 5. Monochrome white status bar notification icon (replaces exclamation mark)
const drawableDir = 'android/app/src/main/res/drawable';
fs.mkdirSync(drawableDir, { recursive: true });
const statIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="512"
    android:viewportHeight="512">
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FFFFFFFF"
        android:strokeWidth="26"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:pathData="M158,340 V236 C158,176 208,132 256,102 C304,132 354,176 354,236 V340" />
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M276,216 A38,38 0 1,1 236,184 A28,28 0 1,0 276,216 Z" />
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M128,312 C174,298 218,312 256,338 C294,312 338,298 384,312 V390 C338,376 294,390 256,416 C218,390 174,376 128,390 Z" />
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

console.log('Android resources, permissions, and release signing config patched successfully.');
