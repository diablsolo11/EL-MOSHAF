const fs = require('fs');
const path = require('path');

const DOWNLOADS_REPO =
  (process.env.DOWNLOADS_REPOSITORY || '').trim() || 'diablsolo11/diablsolo11-downloads';
const VERSION_JSON_PATH = 'el-moshaf/version.json';
const VERSION_JSON_ASSET_FILE = 'version.json';
const UPDATE_VERSION_URL = `https://raw.githubusercontent.com/${DOWNLOADS_REPO}/main/${VERSION_JSON_PATH}`;
const RELEASE_VERSION_URL = `https://github.com/${DOWNLOADS_REPO}/releases/latest/download/${VERSION_JSON_ASSET_FILE}`;
const LATEST_RELEASE_PAGE_URL = `https://github.com/${DOWNLOADS_REPO}/releases/latest`;

let appVersion = { versionCode: 2, versionName: '1.1.0' };
const appVersionPath = path.join(__dirname, '..', 'app-version.json');
if (fs.existsSync(appVersionPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(appVersionPath, 'utf8'));
    if (Number.isFinite(Number(parsed.versionCode)) && typeof parsed.versionName === 'string') {
      appVersion = {
        versionCode: Number(parsed.versionCode),
        versionName: parsed.versionName.trim(),
      };
    }
  } catch (e) {
    console.warn('Could not parse app-version.json, using fallback:', e.message);
  }
}

// 1. Notification, Location, In-App Update & Background Audio permissions
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const perms = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
    'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.REQUEST_INSTALL_PACKAGES',
    'android.permission.UPDATE_PACKAGES_WITHOUT_USER_ACTION',
  ];
  const missing = perms
    .filter((perm) => !xml.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);
  if (missing.length) {
    xml = xml.replace('</manifest>', `${missing.join('\n')}\n</manifest>`);
  }

  if (!xml.includes('application/vnd.android.package-archive')) {
    const queriesBlock = [
      '    <queries>',
      '        <intent>',
      '            <action android:name="android.intent.action.VIEW" />',
      '            <data android:mimeType="application/vnd.android.package-archive" />',
      '        </intent>',
      '    </queries>',
    ].join('\n');
    xml = xml.replace('<application', `${queriesBlock}\n    <application`);
  }

  if (!xml.includes('android:resizeableActivity')) {
    xml = xml.replace(
      /(<activity\b[^>]*android:name="\.MainActivity"[^>]*)/,
      '$1\n            android:resizeableActivity="true"\n            android:windowSoftInputMode="adjustResize"',
    );
  }

  if (!xml.includes('MorningQuranService')) {
    const components = [
      '        <service',
      '            android:name=".MorningQuranService"',
      '            android:exported="false"',
      '            android:stopWithTask="false"',
      '            android:foregroundServiceType="mediaPlayback" />',
      '        <receiver',
      '            android:name=".MorningQuranReceiver"',
      '            android:exported="false">',
      '            <intent-filter>',
      '                <action android:name="android.intent.action.BOOT_COMPLETED" />',
      '                <action android:name="android.intent.action.REBOOT" />',
      '                <action android:name="android.intent.action.QUICKBOOT_POWERON" />',
      '                <action android:name="com.htc.intent.action.QUICKBOOT_POWERON" />',
      '                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />',
      '                <action android:name="android.intent.action.TIME_SET" />',
      '                <action android:name="android.intent.action.TIMEZONE_CHANGED" />',
      '                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />',
      '            </intent-filter>',
      '        </receiver>',
    ].join('\n');
    xml = xml.replace('</application>', `${components}\n    </application>`);
  } else {
    if (!xml.includes('android:stopWithTask="false"')) {
      xml = xml.replace(
        /(android:name="\.MorningQuranService"[^>]*?)(\s*\/>)/,
        '$1\n            android:stopWithTask="false"$2',
      );
    }
    if (!xml.includes('SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED')) {
      xml = xml.replace(
        '                <action android:name="android.intent.action.TIMEZONE_CHANGED" />',
        '                <action android:name="android.intent.action.TIMEZONE_CHANGED" />\n                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />',
      );
    }
  }

  if (!xml.includes('UpdateDownloadService')) {
    const updateSvcBlock = [
      '        <service',
      '            android:name=".UpdateDownloadService"',
      '            android:exported="false"',
      '            android:foregroundServiceType="dataSync" />',
    ].join('\n');
    xml = xml.replace('</application>', `${updateSvcBlock}\n    </application>`);
  }

  if (!xml.includes('UpdateInstallReceiver')) {
    const updaterReceiverBlock = [
      '        <receiver',
      '            android:name=".UpdateInstallReceiver"',
      '            android:exported="false" />',
    ].join('\n');
    xml = xml.replace('</application>', `${updaterReceiverBlock}\n    </application>`);
  }

  if (!xml.includes('androidx.media.session.MediaButtonReceiver')) {
    const mediaBtnBlock = [
      '        <receiver',
      '            android:name="androidx.media.session.MediaButtonReceiver"',
      '            android:exported="true">',
      '            <intent-filter>',
      '                <action android:name="android.intent.action.MEDIA_BUTTON" />',
      '            </intent-filter>',
      '        </receiver>',
    ].join('\n');
    xml = xml.replace('</application>', `${mediaBtnBlock}\n    </application>`);
  }

  if (!xml.includes('androidx.core.content.FileProvider')) {
    const fpBlock = [
      '        <provider',
      '            android:name="androidx.core.content.FileProvider"',
      '            android:authorities="${applicationId}.fileprovider"',
      '            android:exported="false"',
      '            android:grantUriPermissions="true">',
      '            <meta-data',
      '                android:name="android.support.FILE_PROVIDER_PATHS"',
      '                android:resource="@xml/file_paths" />',
      '        </provider>',
    ].join('\n');
    xml = xml.replace('</application>', `${fpBlock}\n    </application>`);
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');

  // Ensure FileProvider paths XML exposes cache/updates/ for APK self-installation
  const fpResMatch = xml.match(/android:resource="@xml\/([a-zA-Z0-9_]+)"/);
  const fpXmlName = fpResMatch ? fpResMatch[1] : 'file_paths';
  const xmlDir = 'android/app/src/main/res/xml';
  fs.mkdirSync(xmlDir, { recursive: true });
  const fpXmlPath = path.join(xmlDir, `${fpXmlName}.xml`);
  if (fs.existsSync(fpXmlPath)) {
    let fpXml = fs.readFileSync(fpXmlPath, 'utf8');
    if (!fpXml.includes('path="updates/"')) {
      fpXml = fpXml.replace(
        '</paths>',
        '    <cache-path name="updates" path="updates/" />\n</paths>',
      );
      fs.writeFileSync(fpXmlPath, fpXml, 'utf8');
    }
  } else {
    fs.writeFileSync(
      fpXmlPath,
      `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <external-path name="my_images" path="." />
    <cache-path name="updates" path="updates/" />
</paths>
`,
      'utf8',
    );
  }
}

// 2. Emerald splash drawables & themes for Android 6–15+ (zero black/white flash in light OR dark mode!)
const valuesDir = 'android/app/src/main/res/values';
const valuesNightDir = 'android/app/src/main/res/values-night';
const valuesV28Dir = 'android/app/src/main/res/values-v28';
const valuesV31Dir = 'android/app/src/main/res/values-v31';
const drawableDir = 'android/app/src/main/res/drawable';
fs.mkdirSync(valuesDir, { recursive: true });
fs.mkdirSync(valuesNightDir, { recursive: true });
fs.mkdirSync(valuesV28Dir, { recursive: true });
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

// Android 9–11 (API 28+) punch-hole / notch shortEdges support
fs.writeFileSync(
  path.join(valuesV28Dir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="${launchParent}">
        <item name="android:windowBackground">@drawable/splash_screen</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/splash_bg</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>
</resources>
`,
  'utf8',
);

// Android 12+ (API 31+) native SplashScreen API + notch cutout override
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
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/splash_bg</item>
        <item name="android:statusBarColor">#093b2c</item>
        <item name="android:navigationBarColor">#093b2c</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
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

// Crisp monochrome white media control icons for Android MediaStyle lockscreen / shade card
const mediaIcons = {
  ic_media_prev:
    'M6,6 H8 V18 H6 Z M9.5,12 L18,18 V6 Z',
  ic_media_next:
    'M16,6 H18 V18 H16 Z M6,18 L14.5,12 L6,6 Z',
  ic_media_pause:
    'M6,5 H10 V19 H6 Z M14,5 H18 V19 H14 Z',
  ic_media_play:
    'M8,5.14 V19.14 L19,12.14 Z',
  ic_media_stop:
    'M6,6 H18 V18 H6 Z',
};
for (const [name, pathData] of Object.entries(mediaIcons)) {
  fs.writeFileSync(
    path.join(drawableDir, `${name}.xml`),
    `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="${pathData}" />
</vector>
`,
    'utf8',
  );
}

// 6. Sync app version, dynamic GitHub update URLs (BuildConfig), & Release signing via CI secrets
const gradlePath = 'android/app/build.gradle';
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${appVersion.versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${appVersion.versionName}"`);

  if (!gradle.includes('UPDATE_VERSION_URL')) {
    gradle = gradle.replace(
      /(versionName\s+"[^"]*")/,
      `$1\n        buildConfigField "String", "UPDATE_VERSION_URL", "\\"${UPDATE_VERSION_URL}\\""\n        buildConfigField "String", "RELEASE_VERSION_URL", "\\"${RELEASE_VERSION_URL}\\""\n        buildConfigField "String", "LATEST_RELEASE_PAGE_URL", "\\"${LATEST_RELEASE_PAGE_URL}\\""\n        buildConfigField "String", "GITHUB_REPO", "\\"${DOWNLOADS_REPO}\\""`,
    );
  } else {
    gradle = gradle.replace(
      /buildConfigField\s+"String",\s+"UPDATE_VERSION_URL",\s+"[^"]*"/,
      `buildConfigField "String", "UPDATE_VERSION_URL", "\\"${UPDATE_VERSION_URL}\\""`,
    );
    gradle = gradle.replace(
      /buildConfigField\s+"String",\s+"RELEASE_VERSION_URL",\s+"[^"]*"/,
      `buildConfigField "String", "RELEASE_VERSION_URL", "\\"${RELEASE_VERSION_URL}\\""`,
    );
    gradle = gradle.replace(
      /buildConfigField\s+"String",\s+"GITHUB_REPO",\s+"[^"]*"/,
      `buildConfigField "String", "GITHUB_REPO", "\\"${DOWNLOADS_REPO}\\""`,
    );
  }

  if (!/buildFeatures\s*\{[\s\S]*buildConfig\s+true/.test(gradle)) {
    gradle = gradle.replace(
      /(android\s*\{)/,
      `$1\n    buildFeatures {\n        buildConfig true\n    }`,
    );
  }

  if (!gradle.includes('androidx.media:media:') && /dependencies\s*\{/.test(gradle)) {
    gradle = gradle.replace(
      /(dependencies\s*\{)/,
      `$1\n    implementation 'androidx.media:media:1.7.0'\n    implementation 'androidx.work:work-runtime:2.9.1'`,
    );
  }

  if (!gradle.includes('androidx.media3:media3-exoplayer:') && /dependencies\s*\{/.test(gradle)) {
    gradle = gradle.replace(
      /(dependencies\s*\{)/,
      `$1\n    implementation 'androidx.media3:media3-exoplayer:1.4.1'`,
    );
  }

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
  }
  fs.writeFileSync(gradlePath, gradle, 'utf8');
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
  const pkgDir = path.dirname(mainActivityPath);
  let java = fs.readFileSync(mainActivityPath, 'utf8');
  const pkgMatch = java.match(/^\s*package\s+([a-zA-Z0-9_.]+)\s*;/m);
  const pkgName = pkgMatch ? pkgMatch[1] : 'com.redfox.elmoshaf';

  // 7a. Generate MorningQuranService.java (Ultra-fast ExoPlayer streaming + MediaStyle single pause/play card + direct HTTP Range resume)
  fs.writeFileSync(
    path.join(pkgDir, 'MorningQuranService.java'),
    `package ${pkgName};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.NetworkRequest;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.media.session.MediaButtonReceiver;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;

public class MorningQuranService extends Service {
    public static final String ACTION_PLAY = "${pkgName}.MORNING_QURAN_PLAY";
    public static final String ACTION_STOP = "${pkgName}.MORNING_QURAN_STOP";
    public static final String ACTION_PAUSE = "${pkgName}.MORNING_QURAN_PAUSE";
    public static final String ACTION_RESUME = "${pkgName}.MORNING_QURAN_RESUME";
    public static final String ACTION_TOGGLE_PAUSE = "${pkgName}.MORNING_QURAN_TOGGLE_PAUSE";
    public static final String ACTION_NEXT = "${pkgName}.MORNING_QURAN_NEXT";
    public static final String ACTION_PREV = "${pkgName}.MORNING_QURAN_PREV";
    public static final String EXTRA_RECITER = "reciterId";
    public static final String EXTRA_SURAH = "surahNumber";
    public static final String EXTRA_POSITION_MS = "positionMs";
    public static final String EXTRA_DURATION_MIN = "durationMinutes";
    public static final String EXTRA_IGNORE_RINGER_MODE = "ignoreRingerMode";

    private static final String CHANNEL_ID = "elmoshaf_morning_audio";
    private static final int NOTIF_ID = 4105;

    private static final String[] SURAH_NAMES = new String[] {
        "الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس",
        "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه",
        "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم",
        "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر",
        "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
        "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة",
        "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج",
        "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
        "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد",
        "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات",
        "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر",
        "المسد", "الإخلاص", "الفلق", "الناس"
    };

    private static volatile boolean playing = false;
    private static volatile boolean paused = false;
    private static volatile boolean buffering = false;
    private static volatile int activeSurah = 1;
    private static volatile int activePositionMs = 0;
    private static volatile int activeDurationMs = 0;
    private static volatile long activeEndsAtMs = 0L;
    private static volatile String activeReciter = "ar.yasserdosari";
    private static volatile boolean ignoreRingerMode = false;
    private static volatile MorningQuranService activeInstance = null;
    private static volatile Bitmap cachedArtwork = null;
    private static PowerManager.WakeLock sharedWakeLock = null;
    private static WifiManager.WifiLock sharedWifiLock = null;
    private static final Object WAKELOCK_LOCK = new Object();

    private ExoPlayer exoPlayer;
    private MediaSessionCompat mediaSession;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private int streamAttempt = 0;
    private int mirrorCycleCount = 0;
    private int networkRetryCount = 0;
    private int activeDurationMin = 30;
    private boolean ringerReceiverRegistered = false;
    private boolean metadataHasDuration = false;
    private ConnectivityManager.NetworkCallback networkCallback = null;

    public static void acquireBootWakeLock(Context ctx, long timeoutMs) {
        long safeTimeout = Math.max(10_000L, timeoutMs);
        synchronized (WAKELOCK_LOCK) {
            try {
                Context appCtx = ctx.getApplicationContext();
                if (sharedWakeLock == null) {
                    PowerManager pm = (PowerManager) appCtx.getSystemService(Context.POWER_SERVICE);
                    if (pm != null) {
                        sharedWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ElMoshaf:MorningQuranWakeLock");
                        sharedWakeLock.setReferenceCounted(false);
                    }
                }
                if (sharedWakeLock != null) {
                    sharedWakeLock.acquire(safeTimeout);
                }
                if (sharedWifiLock == null) {
                    WifiManager wm = (WifiManager) appCtx.getSystemService(Context.WIFI_SERVICE);
                    if (wm != null) {
                        int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                            ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                            : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
                        sharedWifiLock = wm.createWifiLock(mode, "ElMoshaf:MorningQuranWifiLock");
                        sharedWifiLock.setReferenceCounted(false);
                    }
                }
                if (sharedWifiLock != null && !sharedWifiLock.isHeld()) {
                    sharedWifiLock.acquire();
                }
            } catch (Exception ignored) {
            }
        }
    }

    public static void releaseWakeLockStatic() {
        synchronized (WAKELOCK_LOCK) {
            try {
                if (sharedWifiLock != null && sharedWifiLock.isHeld()) {
                    sharedWifiLock.release();
                }
            } catch (Exception ignored) {
            }
            try {
                if (sharedWakeLock != null && sharedWakeLock.isHeld()) {
                    sharedWakeLock.release();
                }
            } catch (Exception ignored) {
            }
        }
    }

    private void acquirePlaybackWakeLock() {
        long safetyMs = Math.max(30, activeDurationMin) * 60_000L + 180_000L;
        acquireBootWakeLock(this, safetyMs);
    }

    private final Runnable timerStopRunnable = () -> {
        saveProgressNow();
        stopPlaybackAndService();
    };

    private final Runnable networkRetryRunnable = () -> {
        if (paused || (!ignoreRingerMode && !isNormalRingerMode(MorningQuranService.this))) {
            stopPlaybackAndService();
            return;
        }
        if (isNetworkAvailable(MorningQuranService.this)) {
            networkRetryCount = 0;
            unregisterNetworkCallback();
            refreshNotification();
            beginStreaming(activeReciter, activeSurah, activePositionMs, false);
        } else if (networkRetryCount < 15) {
            networkRetryCount++;
            scheduleNetworkRetry();
        } else {
            unregisterNetworkCallback();
            saveProgressNow();
            stopPlaybackAndService();
        }
    };

    private void registerNetworkCallback() {
        if (networkCallback != null || Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return;
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return;
            ConnectivityManager.NetworkCallback cb = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(Network network) {
                    handler.post(() -> {
                        if (paused || playing || !buffering) return;
                        if (!ignoreRingerMode && !isNormalRingerMode(MorningQuranService.this)) {
                            stopPlaybackAndService();
                            return;
                        }
                        handler.removeCallbacks(networkRetryRunnable);
                        networkRetryCount = 0;
                        unregisterNetworkCallback();
                        refreshNotification();
                        beginStreaming(activeReciter, activeSurah, activePositionMs, false);
                    });
                }
            };
            cm.registerNetworkCallback(
                new NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    .build(),
                cb
            );
            networkCallback = cb;
        } catch (Exception ignored) {
        }
    }

    private void unregisterNetworkCallback() {
        ConnectivityManager.NetworkCallback cb = networkCallback;
        networkCallback = null;
        if (cb != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm != null) cm.unregisterNetworkCallback(cb);
            } catch (Exception ignored) {
            }
        }
    }

    private void scheduleNetworkRetry() {
        registerNetworkCallback();
        handler.removeCallbacks(networkRetryRunnable);
        handler.postDelayed(networkRetryRunnable, 3_000L);
    }

    private final Runnable prepareTimeoutRunnable = () -> {
        if (buffering) {
            if (streamAttempt == 0 && isNetworkAvailable(MorningQuranService.this)) {
                streamAttempt = 1;
                beginStreaming(activeReciter, activeSurah, activePositionMs, true);
            } else if (mirrorCycleCount < 1 && isNetworkAvailable(MorningQuranService.this)) {
                mirrorCycleCount++;
                streamAttempt = 0;
                handler.postDelayed(() -> {
                    if (!paused && buffering && isNetworkAvailable(MorningQuranService.this)) {
                        beginStreaming(activeReciter, activeSurah, activePositionMs, false);
                    }
                }, 1_500L);
            } else {
                saveProgressNow();
                stopPlaybackAndService();
            }
        }
    };

    private final Runnable progressTickRunnable = new Runnable() {
        @Override
        public void run() {
            if (!ignoreRingerMode && !isNormalRingerMode(MorningQuranService.this)) {
                saveProgressNow();
                stopPlaybackAndService();
                return;
            }
            if (exoPlayer != null && playing) {
                saveProgressNow();
                updateMediaSessionState();
                handler.postDelayed(this, 4000L);
            }
        }
    };

    private final BroadcastReceiver ringerReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (!ignoreRingerMode && !isNormalRingerMode(context)) {
                saveProgressNow();
                stopPlaybackAndService();
            }
        }
    };

    private final Player.Listener playerListener = new Player.Listener() {
        @Override
        public void onPlaybackStateChanged(int playbackState) {
            if (playbackState == Player.STATE_BUFFERING) {
                buffering = true;
                updateMediaSessionState();
            } else if (playbackState == Player.STATE_READY) {
                handler.removeCallbacks(prepareTimeoutRunnable);
                if (!ignoreRingerMode && !isNormalRingerMode(MorningQuranService.this)) {
                    stopPlaybackAndService();
                    return;
                }
                if (exoPlayer != null) {
                    long dur = exoPlayer.getDuration();
                    if (dur > 0 && dur != C.TIME_UNSET) {
                        activeDurationMs = (int) dur;
                        if (!metadataHasDuration) {
                            metadataHasDuration = true;
                            updateMediaSessionMetadata();
                        }
                    }
                    buffering = false;
                    boolean actuallyPlaying = exoPlayer.getPlayWhenReady() && !paused;
                    playing = actuallyPlaying;
                    updateMediaSessionState();
                    refreshNotification();
                    handler.removeCallbacks(progressTickRunnable);
                    if (actuallyPlaying) {
                        handler.postDelayed(progressTickRunnable, 4000L);
                    }
                }
            } else if (playbackState == Player.STATE_ENDED) {
                handler.removeCallbacks(prepareTimeoutRunnable);
                handler.removeCallbacks(progressTickRunnable);
                mirrorCycleCount = 0;
                int nextSurah = activeSurah >= 114 ? 1 : activeSurah + 1;
                persistResume(MorningQuranService.this, nextSurah, 0);
                if (isNetworkAvailable(MorningQuranService.this) && (ignoreRingerMode || isNormalRingerMode(MorningQuranService.this))) {
                    beginStreaming(activeReciter, nextSurah, 0, false);
                } else {
                    stopPlaybackAndService();
                }
            }
        }

        @Override
        public void onIsPlayingChanged(boolean isPlaying) {
            if (paused && !isPlaying) return;
            playing = isPlaying;
            if (isPlaying) {
                buffering = false;
                handler.removeCallbacks(prepareTimeoutRunnable);
                updateMediaSessionState();
                refreshNotification();
            }
        }

        @Override
        public void onPlayerError(PlaybackException error) {
            handler.removeCallbacks(prepareTimeoutRunnable);
            if (streamAttempt == 0 && isNetworkAvailable(MorningQuranService.this)) {
                beginStreaming(activeReciter, activeSurah, activePositionMs, true);
                return;
            }
            if (mirrorCycleCount < 1) {
                mirrorCycleCount++;
                streamAttempt = 0;
                if (isNetworkAvailable(MorningQuranService.this)) {
                    handler.postDelayed(() -> {
                        if (!paused && isNetworkAvailable(MorningQuranService.this)) {
                            beginStreaming(activeReciter, activeSurah, activePositionMs, false);
                        } else if (!paused) {
                            networkRetryCount = 0;
                            scheduleNetworkRetry();
                        }
                    }, 1_500L);
                } else {
                    networkRetryCount = 0;
                    scheduleNetworkRetry();
                }
                return;
            }
            saveProgressNow();
            stopPlaybackAndService();
        }
    };

    public static boolean isCurrentlyPlaying() {
        return playing;
    }

    public static boolean isCurrentlyBuffering() {
        return buffering;
    }

    public static int getCurrentSurah() {
        return activeSurah;
    }

    public static int getCurrentPositionMs() {
        return activePositionMs;
    }

    public static long getEndsAtMs() {
        return activeEndsAtMs;
    }

    public static String getCurrentReciter() {
        return activeReciter;
    }

    private static String getSurahNameAr(int surahNum) {
        int idx = Math.max(1, Math.min(SURAH_NAMES.length, surahNum)) - 1;
        return SURAH_NAMES[idx];
    }

    private static String normalizeReciterId(String reciterId) {
        if ("ar.mahermuaiqly".equals(reciterId)) return "ar.mahermuaiqly";
        if ("ar.sudais".equals(reciterId)) return "ar.sudais";
        if ("ar.khalidaljalil".equals(reciterId)) return "ar.khalidaljalil";
        return "ar.yasserdosari";
    }

    private static String getReciterLabelAr(String reciterId) {
        if ("ar.mahermuaiqly".equals(reciterId)) return "ماهر المعيقلي";
        if ("ar.sudais".equals(reciterId)) return "عبد الرحمن السديس";
        if ("ar.khalidaljalil".equals(reciterId)) return "خالد الجليل";
        return "ياسر الدوسري";
    }

    public static void dispatchControlAction(Context ctx, String action) {
        MorningQuranService inst = activeInstance;
        if (inst != null) {
            inst.handler.post(() -> inst.handleControlAction(action));
            return;
        }
        Intent svc = new Intent(ctx, MorningQuranService.class);
        svc.setAction(action);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) {
        }
    }

    public static String getRingerBlockReason(Context ctx) {
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return "silent";
        int mode = am.getRingerMode();
        if (mode == AudioManager.RINGER_MODE_VIBRATE) return "vibrate";
        if (mode != AudioManager.RINGER_MODE_NORMAL) return "silent";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                int filter = nm.getCurrentInterruptionFilter();
                // Only block on Total Silence (INTERRUPTION_FILTER_NONE), NOT Bedtime/Priority mode
                if (filter == NotificationManager.INTERRUPTION_FILTER_NONE) {
                    return "silent";
                }
            }
        }
        return null;
    }

    public static boolean isNormalRingerMode(Context ctx) {
        return getRingerBlockReason(ctx) == null;
    }

    public static boolean isNetworkAvailable(Context ctx) {
        ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Network net = cm.getActiveNetwork();
            if (net == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(net);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        }
        NetworkInfo info = cm.getActiveNetworkInfo();
        return info != null && info.isConnected();
    }

    public static void persistResume(Context ctx, int surah, int posMs) {
        int safeSurah = Math.max(1, Math.min(114, surah));
        int safePos = Math.max(0, posMs);
        activeSurah = safeSurah;
        activePositionMs = safePos;
        SharedPreferences sp = ctx.getSharedPreferences(MorningQuranReceiver.PREFS, Context.MODE_PRIVATE);
        sp.edit()
            .putInt("resumeSurah", safeSurah)
            .putInt("resumePositionMs", safePos)
            .apply();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = this;
        ensureChannel();
        initMediaSession();
        ensureExoPlayer();
        if (cachedArtwork == null || cachedArtwork.isRecycled()) {
            new Thread(() -> {
                Bitmap art = buildMushafArtworkBitmap();
                if (art != null) {
                    handler.post(() -> {
                        updateMediaSessionMetadata();
                        refreshNotification();
                    });
                }
            }).start();
        }
        IntentFilter filter = new IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION);
        filter.addAction("android.media.INTERNAL_RINGER_MODE_CHANGED_ACTION");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            filter.addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(ringerReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(ringerReceiver, filter);
        }
        ringerReceiverRegistered = true;
    }

    private ExoPlayer ensureExoPlayer() {
        if (exoPlayer != null) return exoPlayer;
        DefaultLoadControl loadControl = new DefaultLoadControl.Builder()
            .setBufferDurationsMs(
                8_000,   // minBufferMs
                30_000,  // maxBufferMs
                400,     // bufferForPlaybackMs (instant start ~0.4s!)
                1_200    // bufferForPlaybackAfterRebufferMs
            )
            .setPrioritizeTimeOverSizeThresholds(true)
            .build();

        DefaultHttpDataSource.Factory httpFactory = new DefaultHttpDataSource.Factory()
            .setConnectTimeoutMs(6_000)
            .setReadTimeoutMs(10_000)
            .setAllowCrossProtocolRedirects(true)
            .setUserAgent("ElMoshaf/1.1");

        AudioAttributes audioAttrs = new AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH)
            .build();

        exoPlayer = new ExoPlayer.Builder(this)
            .setMediaSourceFactory(new DefaultMediaSourceFactory(httpFactory))
            .setLoadControl(loadControl)
            .setAudioAttributes(audioAttrs, true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build();
        exoPlayer.addListener(playerListener);
        return exoPlayer;
    }

    private void initMediaSession() {
        mediaSession = new MediaSessionCompat(this, "ElMoshafQuranSession");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                resumePlayback();
            }

            @Override
            public void onPause() {
                pausePlayback();
            }

            @Override
            public void onSeekTo(long pos) {
                long target = Math.max(0L, pos);
                activePositionMs = (int) target;
                if (exoPlayer != null) {
                    try {
                        exoPlayer.seekTo(target);
                    } catch (Exception ignored) {
                    }
                }
                persistResume(MorningQuranService.this, activeSurah, activePositionMs);
                updateMediaSessionState();
            }

            @Override
            public void onStop() {
                saveProgressNow();
                stopPlaybackAndService();
            }
        });
        mediaSession.setActive(true);
    }

    private Bitmap buildMushafArtworkBitmap() {
        Bitmap existing = cachedArtwork;
        if (existing != null && !existing.isRecycled()) {
            return existing;
        }
        try {
            int size = 512;
            Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bmp);

            Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            bgPaint.setShader(new LinearGradient(
                0f, 0f, size, size,
                0xFF0E533E, 0xFF041D15,
                Shader.TileMode.CLAMP
            ));
            canvas.drawRect(0f, 0f, size, size, bgPaint);

            Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            ringPaint.setStyle(Paint.Style.STROKE);
            ringPaint.setStrokeWidth(4f);
            ringPaint.setColor(0x55D9B974);
            canvas.drawCircle(size / 2f, size / 2f, 196f, ringPaint);

            int iconId = getResources().getIdentifier("ic_splash_mushaf", "drawable", getPackageName());
            if (iconId == 0) iconId = getApplicationInfo().icon;
            Drawable d = ContextCompat.getDrawable(this, iconId);
            if (d != null) {
                int pad = 76;
                d.setBounds(pad, pad, size - pad, size - pad);
                d.draw(canvas);
            }
            cachedArtwork = bmp;
            return bmp;
        } catch (Exception ignored) {
            return null;
        }
    }

    private void updateMediaSessionMetadata() {
        if (mediaSession == null) return;
        String surahTitle = "سورة " + getSurahNameAr(activeSurah);
        String artist = "الشيخ " + getReciterLabelAr(activeReciter);
        MediaMetadataCompat.Builder mb = new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, surahTitle)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "المصحف الشريف")
            .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_TITLE, surahTitle)
            .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_SUBTITLE, artist)
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, activeDurationMs > 0 ? activeDurationMs : -1L);
        Bitmap art = cachedArtwork;
        if (art != null && !art.isRecycled()) {
            mb.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, art);
            mb.putBitmap(MediaMetadataCompat.METADATA_KEY_ART, art);
        }
        mediaSession.setMetadata(mb.build());
    }

    private void updateMediaSessionState() {
        if (mediaSession == null) return;
        int state;
        float speed;
        if (buffering) {
            state = PlaybackStateCompat.STATE_BUFFERING;
            speed = 0f;
        } else if (playing && !paused) {
            state = PlaybackStateCompat.STATE_PLAYING;
            speed = 1f;
        } else if (paused) {
            state = PlaybackStateCompat.STATE_PAUSED;
            speed = 0f;
        } else {
            state = PlaybackStateCompat.STATE_STOPPED;
            speed = 0f;
        }

        long pos = activePositionMs;
        if (exoPlayer != null) {
            try {
                long cur = exoPlayer.getCurrentPosition();
                if (cur >= 0) pos = cur;
            } catch (Exception ignored) {
            }
        }

        long actions = PlaybackStateCompat.ACTION_PLAY
            | PlaybackStateCompat.ACTION_PAUSE
            | PlaybackStateCompat.ACTION_PLAY_PAUSE
            | PlaybackStateCompat.ACTION_STOP
            | PlaybackStateCompat.ACTION_SEEK_TO;

        PlaybackStateCompat ps = new PlaybackStateCompat.Builder()
            .setActions(actions)
            .setState(state, pos, speed)
            .build();
        mediaSession.setPlaybackState(ps);
    }

    private void refreshNotification() {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_ID, buildNotification());
        } catch (Exception ignored) {
        }
    }

    private void handleControlAction(String action) {
        if (ACTION_STOP.equals(action)) {
            saveProgressNow();
            stopPlaybackAndService();
        } else if (ACTION_PAUSE.equals(action)) {
            pausePlayback();
        } else if (ACTION_RESUME.equals(action)) {
            resumePlayback();
        } else if (ACTION_TOGGLE_PAUSE.equals(action)) {
            if (paused || !playing) resumePlayback();
            else pausePlayback();
        } else if (ACTION_NEXT.equals(action)) {
            skipToSurah(activeSurah >= 114 ? 1 : activeSurah + 1);
        } else if (ACTION_PREV.equals(action)) {
            skipToSurah(activeSurah <= 1 ? 114 : activeSurah - 1);
        }
    }

    private void pausePlayback() {
        if (exoPlayer != null) {
            try {
                exoPlayer.pause();
            } catch (Exception ignored) {
            }
        }
        handler.removeCallbacks(progressTickRunnable);
        paused = true;
        playing = false;
        buffering = false;
        saveProgressNow();
        updateMediaSessionState();
        refreshNotification();
        releaseWakeLockStatic();
    }

    private void resumePlayback() {
        if (!ignoreRingerMode && !isNormalRingerMode(this)) {
            stopPlaybackAndService();
            return;
        }
        acquirePlaybackWakeLock();
        if (!isNetworkAvailable(this)) {
            paused = false;
            buffering = true;
            playing = false;
            networkRetryCount = 0;
            updateMediaSessionState();
            refreshNotification();
            scheduleNetworkRetry();
            return;
        }
        if (exoPlayer != null && paused && exoPlayer.getMediaItemCount() > 0) {
            try {
                paused = false;
                exoPlayer.play();
                playing = exoPlayer.isPlaying();
                buffering = exoPlayer.getPlaybackState() == Player.STATE_BUFFERING;
                updateMediaSessionState();
                refreshNotification();
                handler.removeCallbacks(progressTickRunnable);
                handler.postDelayed(progressTickRunnable, 4000L);
                return;
            } catch (Exception ignored) {
            }
        }
        paused = false;
        beginStreaming(activeReciter, activeSurah, activePositionMs, false);
    }

    private void skipToSurah(int targetSurah) {
        int safe = Math.max(1, Math.min(114, targetSurah));
        paused = false;
        mirrorCycleCount = 0;
        activeDurationMs = 0;
        metadataHasDuration = false;
        persistResume(this, safe, 0);
        if (isNetworkAvailable(this) && (ignoreRingerMode || isNormalRingerMode(this))) {
            acquirePlaybackWakeLock();
            beginStreaming(activeReciter, safe, 0, false);
        } else {
            stopPlaybackAndService();
        }
    }

    public static void snapshotProgressNow(Context ctx) {
        MorningQuranService inst = activeInstance;
        if (inst != null) {
            inst.saveProgressNow();
        } else {
            persistResume(ctx, activeSurah, activePositionMs);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Call startForeground immediately on cold start from killed RAM so Android 14+ never hits the 5s FGS timeout
        if (!startInForegroundSafe(buildNotification())) {
            releaseWakeLockStatic();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (intent != null) {
            if (Intent.ACTION_MEDIA_BUTTON.equals(intent.getAction()) && mediaSession != null) {
                MediaButtonReceiver.handleIntent(mediaSession, intent);
                return START_NOT_STICKY;
            }
            String act = intent.getAction();
            if (ACTION_STOP.equals(act)
                || ACTION_PAUSE.equals(act)
                || ACTION_RESUME.equals(act)
                || ACTION_TOGGLE_PAUSE.equals(act)
                || ACTION_NEXT.equals(act)
                || ACTION_PREV.equals(act)) {
                handleControlAction(act);
                return START_NOT_STICKY;
            }
        }

        SharedPreferences sp = getSharedPreferences(MorningQuranReceiver.PREFS, Context.MODE_PRIVATE);
        int defaultDuration = sp.getInt("durationMinutes", 30);
        int defaultSurah = sp.getInt("resumeSurah", 1);
        int defaultPosMs = sp.getInt("resumePositionMs", 0);
        String defaultReciter = sp.getString("reciterId", "ar.yasserdosari");

        int durationMin = defaultDuration;
        int seekMs = defaultPosMs;

        if (intent != null) {
            String reciter = intent.getStringExtra(EXTRA_RECITER);
            if (reciter != null && !reciter.isEmpty()) {
                activeReciter = normalizeReciterId(reciter);
            } else {
                activeReciter = normalizeReciterId(defaultReciter);
            }
            activeSurah = Math.max(1, Math.min(114, intent.getIntExtra(EXTRA_SURAH, defaultSurah)));
            seekMs = Math.max(0, intent.getIntExtra(EXTRA_POSITION_MS, defaultPosMs));
            durationMin = Math.max(5, Math.min(180, intent.getIntExtra(EXTRA_DURATION_MIN, defaultDuration)));
            ignoreRingerMode = intent.getBooleanExtra(EXTRA_IGNORE_RINGER_MODE, false);
        } else {
            activeReciter = normalizeReciterId(defaultReciter);
            activeSurah = Math.max(1, Math.min(114, defaultSurah));
            ignoreRingerMode = false;
        }

        activeDurationMin = durationMin;
        paused = false;
        activeDurationMs = 0;
        metadataHasDuration = false;
        activePositionMs = seekMs;
        buffering = true;
        playing = false;
        networkRetryCount = 0;
        mirrorCycleCount = 0;

        acquirePlaybackWakeLock();
        updateMediaSessionMetadata();
        updateMediaSessionState();
        refreshNotification();

        if (!ignoreRingerMode && !isNormalRingerMode(this)) {
            stopPlaybackAndService();
            return START_NOT_STICKY;
        }

        scheduleSessionTimer(durationMin);
        if (!isNetworkAvailable(this)) {
            // Device may have just woken from Doze; wait up to 45s or until NetworkCallback fires
            scheduleNetworkRetry();
            return START_REDELIVER_INTENT;
        }

        beginStreaming(activeReciter, activeSurah, seekMs, false);
        return START_REDELIVER_INTENT;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        saveProgressNow();
        // Always ensure tomorrow's morning alarm survives task swipe/removal from RAM
        MorningQuranReceiver.rescheduleIfEnabled(getApplicationContext());
        super.onTaskRemoved(rootIntent);
    }

    private void scheduleSessionTimer(int durationMinutes) {
        handler.removeCallbacks(timerStopRunnable);
        long delayMs = Math.max(5, Math.min(180, durationMinutes)) * 60_000L;
        activeEndsAtMs = System.currentTimeMillis() + delayMs;
        handler.postDelayed(timerStopRunnable, delayMs);
    }

    private void saveProgressNow() {
        if (exoPlayer != null) {
            try {
                long pos = exoPlayer.getCurrentPosition();
                if (pos > 0) {
                    activePositionMs = (int) pos;
                }
            } catch (Exception ignored) {
            }
        }
        persistResume(this, activeSurah, activePositionMs);
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "مشغل التلاوة بالإنترنت",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("عرض مشغل التلاوة الصوتية وأزرار التحكم في الخلفية");
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private boolean startInForegroundSafe(Notification notif) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIF_ID, notif);
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private PendingIntent makeActionPendingIntent(String action, int reqCode) {
        Intent i = new Intent(this, MorningQuranReceiver.class);
        i.setAction(action);
        return PendingIntent.getBroadcast(
            this,
            reqCode,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private int resolveDrawable(String name, int fallback) {
        int res = getResources().getIdentifier(name, "drawable", getPackageName());
        return res != 0 ? res : fallback;
    }

    private Notification buildNotification() {
        String reciterLabel = getReciterLabelAr(activeReciter);
        String surahTitle = "سورة " + getSurahNameAr(activeSurah);

        Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (openIntent == null) openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        boolean isPausedOrStopped = paused || (!playing && !buffering);
        PendingIntent togglePi = makeActionPendingIntent(isPausedOrStopped ? ACTION_RESUME : ACTION_PAUSE, 12);
        PendingIntent stopPi = makeActionPendingIntent(ACTION_STOP, 14);

        int statIcon = resolveDrawable("ic_stat_elmoshaf", getApplicationInfo().icon);
        int toggleIcon = isPausedOrStopped
            ? resolveDrawable("ic_media_play", android.R.drawable.ic_media_play)
            : resolveDrawable("ic_media_pause", android.R.drawable.ic_media_pause);
        int stopIcon = resolveDrawable("ic_media_stop", android.R.drawable.ic_menu_close_clear_cancel);

        String subtitle = "الشيخ " + reciterLabel;
        if (buffering && !playing) {
            subtitle = "الشيخ " + reciterLabel + " · جاري الاتصال...";
        } else if (paused) {
            subtitle = "الشيخ " + reciterLabel + " · متوقف مؤقتاً";
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(statIcon)
            .setLargeIcon(cachedArtwork)
            .setContentTitle(surahTitle)
            .setContentText(subtitle)
            .setSubText("تلاوة الصباح · المصحف الشريف")
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setColor(0xFF093B2C)
            .setColorized(true)
            .setShowWhen(false)
            .setOnlyAlertOnce(true)
            .setOngoing((playing || buffering) && !paused)
            .setContentIntent(contentPi)
            .setDeleteIntent(stopPi)
            .addAction(toggleIcon, isPausedOrStopped ? "تشغيل" : "إيقاف مؤقت", togglePi)
            .addAction(stopIcon, "إيقاف", stopPi);

        if (mediaSession != null) {
            builder.setStyle(
                new androidx.media.app.NotificationCompat.MediaStyle()
                    .setMediaSession(mediaSession.getSessionToken())
                    .setShowActionsInCompactView(0, 1)
                    .setShowCancelButton(true)
                    .setCancelButtonIntent(stopPi)
            );
        }

        return builder.build();
    }

    private String buildStreamUrl(String reciter, int surah, boolean useBackupMirror) {
        String padded = String.format(java.util.Locale.US, "%03d", surah);
        if (useBackupMirror) {
            if ("ar.khalidaljalil".equals(reciter)) {
                // islamic.network mirror uses unpadded Surah numbers (1.mp3..114.mp3)
                return "https://cdn.islamic.network/quran/audio-surah/128/ar.khalidaljalil/" + surah + ".mp3";
            }
            String backupBase = "ar.mahermuaiqly".equals(reciter)
                ? "https://download.quranicaudio.com/quran/maher_256/"
                : ("ar.sudais".equals(reciter)
                    ? "https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays/"
                    : "https://download.quranicaudio.com/quran/yasser_ad-dussary/");
            return backupBase + padded + ".mp3";
        }
        String primaryBase = "ar.mahermuaiqly".equals(reciter)
            ? "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/"
            : ("ar.sudais".equals(reciter)
                ? "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/"
                : ("ar.khalidaljalil".equals(reciter)
                    ? "https://cdn.mp3quran.net/audio/khalid-jalil/r1/"
                    : "https://cdn.mp3quran.net/audio/yasser-dosari/r1/"));
        return primaryBase + padded + ".mp3";
    }

    private void beginStreaming(String reciter, int surah, int seekMs, boolean isRetry) {
        handler.removeCallbacks(progressTickRunnable);
        handler.removeCallbacks(prepareTimeoutRunnable);
        buffering = true;
        playing = false;
        paused = false;
        activeSurah = surah;
        activePositionMs = Math.max(0, seekMs);
        activeDurationMs = 0;
        metadataHasDuration = false;
        streamAttempt = isRetry ? 1 : 0;

        if ((!ignoreRingerMode && !isNormalRingerMode(this)) || !isNetworkAvailable(this)) {
            stopPlaybackAndService();
            return;
        }

        try {
            ExoPlayer p = ensureExoPlayer();
            long startPos = seekMs > 1500 ? seekMs : 0L;
            String url = buildStreamUrl(reciter, surah, isRetry);
            p.setMediaItem(MediaItem.fromUri(url), startPos);
            p.prepare();
            p.play();
            // Switch quickly to BunnyCDN backup if primary mirror stalls (>7s)
            handler.postDelayed(prepareTimeoutRunnable, 7_000L);
        } catch (Exception e) {
            handler.removeCallbacks(prepareTimeoutRunnable);
            if (streamAttempt == 0 && isNetworkAvailable(this)) {
                beginStreaming(activeReciter, activeSurah, activePositionMs, true);
            } else {
                stopPlaybackAndService();
            }
        }
    }

    private void releasePlayer() {
        if (exoPlayer != null) {
            try {
                exoPlayer.removeListener(playerListener);
                exoPlayer.stop();
                exoPlayer.release();
            } catch (Exception ignored) {
            }
            exoPlayer = null;
        }
    }

    private void stopPlaybackAndService() {
        handler.removeCallbacks(timerStopRunnable);
        handler.removeCallbacks(progressTickRunnable);
        handler.removeCallbacks(prepareTimeoutRunnable);
        handler.removeCallbacks(networkRetryRunnable);
        unregisterNetworkCallback();
        playing = false;
        paused = false;
        buffering = false;
        activeEndsAtMs = 0L;
        if (exoPlayer != null) {
            try {
                exoPlayer.stop();
                exoPlayer.clearMediaItems();
            } catch (Exception ignored) {
            }
        }
        updateMediaSessionState();
        releaseWakeLockStatic();
        stopForeground(true);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        saveProgressNow();
        if (activeInstance == this) {
            activeInstance = null;
        }
        handler.removeCallbacks(timerStopRunnable);
        handler.removeCallbacks(progressTickRunnable);
        handler.removeCallbacks(prepareTimeoutRunnable);
        handler.removeCallbacks(networkRetryRunnable);
        unregisterNetworkCallback();
        if (ringerReceiverRegistered) {
            try {
                unregisterReceiver(ringerReceiver);
            } catch (Exception ignored) {
            }
            ringerReceiverRegistered = false;
        }
        playing = false;
        paused = false;
        buffering = false;
        activeEndsAtMs = 0L;
        releasePlayer();
        if (mediaSession != null) {
            try {
                mediaSession.setActive(false);
                mediaSession.release();
            } catch (Exception ignored) {
            }
            mediaSession = null;
        }
        releaseWakeLockStatic();
        super.onDestroy();
    }
}
`,
    'utf8',
  );

  // 7b. Generate MorningQuranReceiver.java (Daily morning AlarmManager, media action routing, boot reschedule + WorkManager schedule)
  fs.writeFileSync(
    path.join(pkgDir, 'MorningQuranReceiver.java'),
    `package ${pkgName};

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.util.Calendar;

public class MorningQuranReceiver extends BroadcastReceiver {
    public static final String ACTION_ALARM = "${pkgName}.MORNING_QURAN_ALARM";
    public static final String ACTION_NIGHT_UPDATE_CHECK = "${pkgName}.NIGHT_UPDATE_CHECK";
    public static final String PREFS = "elmoshaf_morning_quran";
    private static final int ALARM_REQ_CODE = 4102;
    private static final int ALARM_NIGHT_REQ_CODE = 4215;
    private static final int FALLBACK_NOTIF_ID = 4109;
    private static final String FALLBACK_CHANNEL_ID = "elmoshaf_morning_fallback";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_NIGHT_UPDATE_CHECK.equals(action)) {
            scheduleNightUpdateCheck(context.getApplicationContext());
            UpdateCheckWorker.enqueueOneTimeNow(context.getApplicationContext());
            return;
        }
        if (MorningQuranService.ACTION_STOP.equals(action)
            || MorningQuranService.ACTION_PAUSE.equals(action)
            || MorningQuranService.ACTION_RESUME.equals(action)
            || MorningQuranService.ACTION_TOGGLE_PAUSE.equals(action)
            || MorningQuranService.ACTION_NEXT.equals(action)
            || MorningQuranService.ACTION_PREV.equals(action)) {
            MorningQuranService.acquireBootWakeLock(context.getApplicationContext(), 20_000L);
            MorningQuranService.dispatchControlAction(context, action);
            return;
        }

        SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean enabled = sp.getBoolean("enabled", true);
        int hour = Math.max(0, Math.min(23, sp.getInt("hour", 8)));
        int minute = Math.max(0, Math.min(59, sp.getInt("minute", 0)));
        int durationMinutes = Math.max(5, Math.min(180, sp.getInt("durationMinutes", 30)));
        String reciterId = sp.getString("reciterId", "ar.yasserdosari");
        int resumeSurah = sp.getInt("resumeSurah", 1);
        int resumePositionMs = sp.getInt("resumePositionMs", 0);

        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_REBOOT.equals(action)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
            || "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(action)
            || "android.intent.action.QUICKBOOT_POWERON".equals(action)
            || "com.htc.intent.action.QUICKBOOT_POWERON".equals(action)) {
            if (enabled) {
                scheduleNext(context, hour, minute);
            }
            scheduleNightUpdateCheck(context.getApplicationContext());
            UpdateCheckWorker.schedule(context.getApplicationContext());
            return;
        }

        // Only trigger playback on our scheduled alarm action
        if (action != null && !ACTION_ALARM.equals(action)) {
            return;
        }

        if (enabled) {
            scheduleNext(context, hour, minute);
            if (MorningQuranService.isNormalRingerMode(context)) {
                MorningQuranService.acquireBootWakeLock(context.getApplicationContext(), 45_000L);
                Intent svc = new Intent(context, MorningQuranService.class);
                svc.setAction(MorningQuranService.ACTION_PLAY);
                svc.putExtra(MorningQuranService.EXTRA_RECITER, reciterId);
                svc.putExtra(MorningQuranService.EXTRA_SURAH, resumeSurah);
                svc.putExtra(MorningQuranService.EXTRA_POSITION_MS, resumePositionMs);
                svc.putExtra(MorningQuranService.EXTRA_DURATION_MIN, durationMinutes);
                svc.putExtra(MorningQuranService.EXTRA_IGNORE_RINGER_MODE, false);
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        context.startForegroundService(svc);
                    } else {
                        context.startService(svc);
                    }
                } catch (Exception e) {
                    MorningQuranService.releaseWakeLockStatic();
                    showFallbackNotification(context);
                }
            }
        }
    }

    private static void showFallbackNotification(Context context) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel ch = new NotificationChannel(
                    FALLBACK_CHANNEL_ID,
                    "تنبيه تلاوة الصباح",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("تنبيه لتشغيل تلاوة الصباح عند تقييد التشغيل التلقائي من النظام");
                nm.createNotificationChannel(ch);
            }
            Intent openIntent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            if (openIntent == null) openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openPi = PendingIntent.getActivity(
                context,
                FALLBACK_NOTIF_ID,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            int iconId = context.getResources().getIdentifier("ic_stat_elmoshaf", "drawable", context.getPackageName());
            if (iconId == 0) iconId = context.getApplicationInfo().icon;
            NotificationCompat.Builder b = new NotificationCompat.Builder(context, FALLBACK_CHANNEL_ID)
                .setSmallIcon(iconId)
                .setContentTitle("حان وقت تلاوة الصباح")
                .setContentText("اضغط لبدء التلاوة (يرجى ضبط البطارية على: لا توجد قيود)")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(openPi);
            nm.notify(FALLBACK_NOTIF_ID, b.build());
        } catch (Exception ignored) {
        }
    }

    public static void rescheduleIfEnabled(Context context) {
        try {
            SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            boolean enabled = sp.getBoolean("enabled", true);
            if (enabled) {
                int hour = Math.max(0, Math.min(23, sp.getInt("hour", 8)));
                int minute = Math.max(0, Math.min(59, sp.getInt("minute", 0)));
                scheduleNext(context, hour, minute);
            }
        } catch (Exception ignored) {
        }
    }

    public static void scheduleNext(Context context, int hour, int minute) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, Math.max(0, Math.min(23, hour)));
        cal.set(Calendar.MINUTE, Math.max(0, Math.min(59, minute)));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 5000L) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        Intent i = new Intent(context, MorningQuranReceiver.class);
        i.setAction(ACTION_ALARM);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            ALARM_REQ_CODE,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        long triggerAt = cal.getTimeInMillis();
        // Use setAlarmClock as primary on API 21+: highest priority wake-up exemption across Doze & OEM RAM killers
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            try {
                boolean canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
                if (canExact) {
                    Intent showIntent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
                    if (showIntent == null) showIntent = new Intent(context, MainActivity.class);
                    showIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                    PendingIntent showPi = PendingIntent.getActivity(
                        context,
                        ALARM_REQ_CODE + 1,
                        showIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                    );
                    AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAt, showPi);
                    am.setAlarmClock(info, pi);
                    return;
                }
            } catch (SecurityException ignored) {
            } catch (Exception ignored) {
            }
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
        } catch (SecurityException se) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
        }
    }

    public static void cancelAlarm(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(context, MorningQuranReceiver.class);
        i.setAction(ACTION_ALARM);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            ALARM_REQ_CODE,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        am.cancel(pi);
    }

    public static void scheduleNightUpdateCheck(Context context) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            Calendar cal = Calendar.getInstance();
            cal.set(Calendar.HOUR_OF_DAY, 0);
            cal.set(Calendar.MINUTE, 5);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            if (cal.getTimeInMillis() <= System.currentTimeMillis() + 60_000L) {
                cal.add(Calendar.DAY_OF_YEAR, 1);
            }

            Intent i = new Intent(context, MorningQuranReceiver.class);
            i.setAction(ACTION_NIGHT_UPDATE_CHECK);
            PendingIntent pi = PendingIntent.getBroadcast(
                context,
                ALARM_NIGHT_REQ_CODE,
                i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            long triggerAt = cal.getTimeInMillis();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
        } catch (Exception ignored) {
        }
    }
}
`,
    'utf8',
  );

  // 7c. Generate MorningQuranPlugin.java (Capacitor JS <-> Native Bridge)
  fs.writeFileSync(
    path.join(pkgDir, 'MorningQuranPlugin.java'),
    `package ${pkgName};

import android.Manifest;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MorningQuran")
public class MorningQuranPlugin extends Plugin {
    @PluginMethod
    public void syncSchedule(PluginCall call) {
        Context ctx = getContext();
        boolean enabled = !Boolean.FALSE.equals(call.getBoolean("enabled", true));
        int hour = Math.max(0, Math.min(23, call.getInt("hour", 8)));
        int minute = Math.max(0, Math.min(59, call.getInt("minute", 0)));
        int durationMinutes = Math.max(5, Math.min(180, call.getInt("durationMinutes", 30)));
        String reciterId = call.getString("reciterId", "ar.yasserdosari");
        int resumeSurah = call.getInt("resumeSurah", 1);
        int resumePositionMs = call.getInt("resumePositionMs", 0);
        boolean forceResetResume = Boolean.TRUE.equals(call.getBoolean("forceResetResume", false));

        SharedPreferences sp = ctx.getSharedPreferences(MorningQuranReceiver.PREFS, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = sp.edit()
            .putBoolean("enabled", enabled)
            .putInt("hour", hour)
            .putInt("minute", minute)
            .putInt("durationMinutes", durationMinutes)
            .putString("reciterId", reciterId);

        if (forceResetResume || !sp.contains("resumeSurah")) {
            ed.putInt("resumeSurah", Math.max(1, Math.min(114, resumeSurah)));
            ed.putInt("resumePositionMs", Math.max(0, resumePositionMs));
        }
        ed.apply();

        if (enabled) {
            MorningQuranReceiver.scheduleNext(ctx, hour, minute);
        } else {
            MorningQuranReceiver.cancelAlarm(ctx);
        }
        call.resolve();
    }

    @PluginMethod
    public void playNow(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        boolean ignoreRingerMode = !Boolean.FALSE.equals(call.getBoolean("ignoreRingerMode", true));
        if (!ignoreRingerMode) {
            String ringerBlock = MorningQuranService.getRingerBlockReason(ctx);
            if (ringerBlock != null) {
                ret.put("started", false);
                ret.put("reason", ringerBlock);
                call.resolve(ret);
                return;
            }
        }
        if (!MorningQuranService.isNetworkAvailable(ctx)) {
            ret.put("started", false);
            ret.put("reason", "offline");
            call.resolve(ret);
            return;
        }
        SharedPreferences sp = ctx.getSharedPreferences(MorningQuranReceiver.PREFS, Context.MODE_PRIVATE);
        String reciterId = call.getString("reciterId", sp.getString("reciterId", "ar.yasserdosari"));
        int surahNumber = call.getInt("surahNumber", sp.getInt("resumeSurah", 1));
        int positionMs = call.getInt("positionMs", sp.getInt("resumePositionMs", 0));
        int durationMinutes = call.getInt("durationMinutes", sp.getInt("durationMinutes", 30));

        MorningQuranService.persistResume(ctx, surahNumber, positionMs);
        MorningQuranService.acquireBootWakeLock(ctx.getApplicationContext(), 30_000L);

        Intent svc = new Intent(ctx, MorningQuranService.class);
        svc.setAction(MorningQuranService.ACTION_PLAY);
        svc.putExtra(MorningQuranService.EXTRA_RECITER, reciterId);
        svc.putExtra(MorningQuranService.EXTRA_SURAH, surahNumber);
        svc.putExtra(MorningQuranService.EXTRA_POSITION_MS, positionMs);
        svc.putExtra(MorningQuranService.EXTRA_DURATION_MIN, durationMinutes);
        svc.putExtra(MorningQuranService.EXTRA_IGNORE_RINGER_MODE, ignoreRingerMode);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception e) {
            MorningQuranService.releaseWakeLockStatic();
            ret.put("started", false);
            ret.put("reason", "fgs_blocked");
            call.resolve(ret);
            return;
        }

        ret.put("started", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopNow(PluginCall call) {
        Context ctx = getContext();
        MorningQuranService.snapshotProgressNow(ctx);
        ctx.stopService(new Intent(ctx, MorningQuranService.class));
        SharedPreferences sp = ctx.getSharedPreferences(MorningQuranReceiver.PREFS, Context.MODE_PRIVATE);
        JSObject ret = new JSObject();
        ret.put("surahNumber", sp.getInt("resumeSurah", MorningQuranService.getCurrentSurah()));
        ret.put("positionMs", sp.getInt("resumePositionMs", MorningQuranService.getCurrentPositionMs()));
        call.resolve(ret);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences sp = ctx.getSharedPreferences(MorningQuranReceiver.PREFS, Context.MODE_PRIVATE);
        boolean active = MorningQuranService.isCurrentlyPlaying() || MorningQuranService.isCurrentlyBuffering();
        JSObject ret = new JSObject();
        ret.put("isPlaying", MorningQuranService.isCurrentlyPlaying());
        ret.put("isBuffering", MorningQuranService.isCurrentlyBuffering());
        ret.put("surahNumber", active ? MorningQuranService.getCurrentSurah() : sp.getInt("resumeSurah", 1));
        ret.put("positionMs", active ? MorningQuranService.getCurrentPositionMs() : sp.getInt("resumePositionMs", 0));
        ret.put("reciterId", active ? MorningQuranService.getCurrentReciter() : sp.getString("reciterId", "ar.yasserdosari"));
        ret.put("endsAtMs", MorningQuranService.getEndsAtMs());
        call.resolve(ret);
    }

    @PluginMethod
    public void getReliabilityStatus(PluginCall call) {
        Context ctx = getContext();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);

        boolean exactAlarmGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.S
            || (am != null && am.canScheduleExactAlarms());
        boolean batteryIgnored = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
            || (pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName()));

        boolean notifGranted = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifGranted = notifGranted
                && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
        }

        JSObject ret = new JSObject();
        ret.put("exactAlarmGranted", exactAlarmGranted);
        ret.put("batteryOptimizationIgnored", batteryIgnored);
        ret.put("notificationGranted", notifGranted);
        ret.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "");
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        Context ctx = getContext();
        boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.S;
        boolean opened = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            granted = am != null && am.canScheduleExactAlarms();
            if (!granted) {
                try {
                    Intent i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                    i.setData(Uri.parse("package:" + ctx.getPackageName()));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(i);
                    opened = true;
                } catch (Exception e) {
                    opened = openAppDetailsFallback(ctx);
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        ret.put("opened", opened);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBatteryOptimization(PluginCall call) {
        Context ctx = getContext();
        boolean opened = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            boolean ignored = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
            if (!ignored) {
                try {
                    Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    i.setData(Uri.parse("package:" + ctx.getPackageName()));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(i);
                    opened = true;
                } catch (Exception e) {
                    try {
                        Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                        fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(fallback);
                        opened = true;
                    } catch (Exception e2) {
                        opened = openAppDetailsFallback(ctx);
                    }
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("opened", opened);
        call.resolve(ret);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        boolean opened = openAppDetailsFallback(getContext());
        JSObject ret = new JSObject();
        ret.put("opened", opened);
        call.resolve(ret);
    }

    private boolean openAppDetailsFallback(Context ctx) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            i.setData(Uri.parse("package:" + ctx.getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }
}
`,
    'utf8',
  );

  // 7d. Generate UpdateInstallReceiver.java (Handles PackageInstaller callbacks & notification install tap)
  fs.writeFileSync(
    path.join(pkgDir, 'UpdateInstallReceiver.java'),
    `package ${pkgName};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.io.File;

public class UpdateInstallReceiver extends BroadcastReceiver {
    public static final String ACTION_OPEN_INSTALLER = "${pkgName}.ACTION_OPEN_APK_INSTALLER";
    private static final int CONFIRM_NOTIF_ID = 4210;

    @SuppressWarnings("deprecation")
    private static Intent extractConfirmIntent(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class);
        }
        return intent.getParcelableExtra(Intent.EXTRA_INTENT);
    }

    private static void postInstallNotification(Context ctx, String title, String body, PendingIntent pi) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel ch = new NotificationChannel(
                    UpdateCheckWorker.ALERT_CHANNEL_ID,
                    "إشعارات توفر تحديث جديد",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
            int iconRes = ctx.getResources().getIdentifier("ic_stat_elmoshaf", "drawable", ctx.getPackageName());
            if (iconRes == 0) iconRes = ctx.getApplicationInfo().icon;
            Notification notif = new NotificationCompat.Builder(ctx, UpdateCheckWorker.ALERT_CHANNEL_ID)
                .setSmallIcon(iconRes)
                .setContentTitle(title)
                .setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
            nm.notify(CONFIRM_NOTIF_ID, notif);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        File outFile = new File(new File(context.getCacheDir(), "updates"), "app-update.apk");

        if (ACTION_OPEN_INSTALLER.equals(intent.getAction())) {
            if (outFile.exists()) {
                AppUpdaterPlugin.installApkFile(context.getApplicationContext(), outFile);
            } else {
                UpdateDownloadService.notifyInstallError("تعذر تشغيل المثبّت: ملف APK غير موجود في ذاكرة التطبيق المؤقتة.");
            }
            return;
        }

        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirmIntent = extractConfirmIntent(intent);
            if (confirmIntent != null) {
                confirmIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    PendingIntent confirmPi = PendingIntent.getActivity(
                        context,
                        215,
                        confirmIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                    );
                    postInstallNotification(
                        context,
                        "تحديث المصحف الشريف جاهز للتثبيت",
                        "اضغط هنا لإكمال التثبيت الآن دون إعادة التحميل",
                        confirmPi
                    );
                } catch (Exception ignored) {
                }
                try {
                    context.startActivity(confirmIntent);
                } catch (Exception ignored) {
                }
            }
            return;
        }

        if (status == PackageInstaller.STATUS_SUCCESS) {
            if (outFile.exists()) outFile.delete();
            UpdateCheckWorker.cancelAvailableAlert(context);
            Intent openIntent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            if (openIntent == null) openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openPi = PendingIntent.getActivity(
                context,
                216,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            postInstallNotification(
                context,
                "تم تحديث المصحف الشريف بنجاح",
                "تم تثبيت أحدث إصدار تلقائياً · اضغط للفتح",
                openPi
            );
            return;
        }

        if (status == PackageInstaller.STATUS_FAILURE
            || status == PackageInstaller.STATUS_FAILURE_BLOCKED
            || status == PackageInstaller.STATUS_FAILURE_INVALID) {
            if (outFile.exists()) {
                AppUpdaterPlugin.launchLegacyApkInstaller(context, outFile);
            } else {
                UpdateDownloadService.notifyInstallError("فشل تثبيت التحديث: ملف APK غير موجود.");
            }
            return;
        }

        if (status == PackageInstaller.STATUS_FAILURE_CONFLICT
            || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE
            || status == PackageInstaller.STATUS_FAILURE_STORAGE) {
            String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            String arMsg = status == PackageInstaller.STATUS_FAILURE_STORAGE
                ? "فشل التثبيت: مساحة التخزين غير كافية."
                : status == PackageInstaller.STATUS_FAILURE_CONFLICT
                    ? "فشل التثبيت: تعارض في توقيع التطبيق المثبت."
                    : "فشل التثبيت: التحديث غير متوافق مع هذا الجهاز.";
            if (msg != null && !msg.trim().isEmpty()) {
                arMsg = arMsg + " (" + msg.trim() + ")";
            }
            UpdateDownloadService.notifyInstallError(arMsg);
        }
    }
}
`,
    'utf8',
  );

  // 7d-2. Generate UpdateDownloadService.java (Background Foreground Service with heads-up popup on leave + minimal delta & patch OTA installer)
  fs.writeFileSync(
    path.join(pkgDir, 'UpdateDownloadService.java'),
    `package ${pkgName};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.AssetManager;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import com.getcapacitor.plugin.WebView;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

public class UpdateDownloadService extends Service {
    public static final String ACTION_START = "${pkgName}.ACTION_START_UPDATE_DOWNLOAD";
    public static final String EXTRA_URL = "url";
    public static final String EXTRA_MODE = "mode";
    public static final String EXTRA_VERSION_CODE = "versionCode";
    public static final String EXTRA_VERSION_NAME = "versionName";
    public static final String OTA_PREFS = "elmoshaf_ota_prefs";

    private static final String CHANNEL_ID = "elmoshaf_app_update_v2";
    private static final int NOTIF_ID = 4208;
    private static final ExecutorService DOWNLOAD_EXECUTOR = Executors.newSingleThreadExecutor();

    public interface Listener {
        void onProgress(int progress, long downloadedBytes, long totalBytes);
        void onStateChanged(String status, String mode, long versionCode, String versionName, String otaPath, String errorMessage);
    }

    private static volatile Listener activeListener = null;
    private static volatile UpdateDownloadService activeInstance = null;
    private static volatile String currentStatus = "idle"; // idle | downloading | installing | patch_ready | error
    private static volatile String currentMode = "apk";
    private static volatile long currentVersionCode = 0L;
    private static volatile String currentVersionName = "";
    private static volatile int currentProgress = 0;
    private static volatile long currentDownloadedBytes = 0L;
    private static volatile long currentTotalBytes = 0L;
    private static volatile String currentOtaPath = "";
    private static volatile String currentError = "";
    private static volatile boolean downloadRunning = false;
    private static volatile boolean headsUpSentThisLeave = false;

    public static void setListener(Listener listener) {
        activeListener = listener;
    }

    public static String getCurrentStatus() { return currentStatus; }
    public static String getCurrentMode() { return currentMode; }
    public static long getCurrentVersionCode() { return currentVersionCode; }
    public static String getCurrentVersionName() { return currentVersionName; }
    public static int getCurrentProgress() { return currentProgress; }
    public static long getCurrentDownloadedBytes() { return currentDownloadedBytes; }
    public static long getCurrentTotalBytes() { return currentTotalBytes; }
    public static String getCurrentOtaPath() { return currentOtaPath; }
    public static String getCurrentError() { return currentError; }

    public static boolean isDownloadActive() {
        return downloadRunning || "downloading".equals(currentStatus);
    }

    public static void notifyInstallError(String message) {
        currentStatus = "error";
        currentError = (message != null && !message.trim().isEmpty())
            ? message.trim()
            : "تعذر تثبيت التحديث. يرجى إعادة المحاولة.";
        Listener listener = activeListener;
        if (listener != null) {
            listener.onStateChanged(currentStatus, currentMode, currentVersionCode, currentVersionName, currentOtaPath, currentError);
        }
    }

    public static void clearPatchReadyState() {
        if ("patch_ready".equals(currentStatus)) {
            currentStatus = "idle";
            currentProgress = 0;
            currentDownloadedBytes = 0L;
            currentTotalBytes = 0L;
            currentError = "";
        }
    }

    public static void resetBackgroundAlertFlag() {
        headsUpSentThisLeave = false;
    }

    public static void promoteHeadsUpPopup(Context ctx) {
        if (!isDownloadActive() || headsUpSentThisLeave || ctx == null) return;
        headsUpSentThisLeave = true;
        UpdateDownloadService inst = activeInstance;
        try {
            ensureChannelStatic(ctx);
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification notif = inst != null
                ? inst.buildProgressNotification(currentProgress, currentDownloadedBytes, currentTotalBytes, true)
                : buildStaticProgressNotification(ctx, currentProgress, currentDownloadedBytes, currentTotalBytes, true);
            nm.notify(NOTIF_ID, notif);
        } catch (Exception ignored) {
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = this;
        ensureChannelStatic(this);
    }

    @Override
    public void onDestroy() {
        if (activeInstance == this) activeInstance = null;
        super.onDestroy();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }

        String url = intent.getStringExtra(EXTRA_URL);
        String mode = intent.getStringExtra(EXTRA_MODE);
        if (!"patch".equals(mode) && !"delta".equals(mode)) mode = "apk";
        long vCode = intent.getLongExtra(EXTRA_VERSION_CODE, 0L);
        String vName = intent.getStringExtra(EXTRA_VERSION_NAME);
        if (vName == null) vName = "";

        currentMode = mode;
        currentVersionCode = vCode;
        currentVersionName = vName;
        currentStatus = "downloading";
        currentProgress = 0;
        currentDownloadedBytes = 0L;
        currentTotalBytes = 0L;
        currentError = "";
        currentOtaPath = "";
        headsUpSentThisLeave = false;

        UpdateCheckWorker.cancelAvailableAlert(this);
        startForegroundCompat(buildProgressNotification(0, 0L, 0L, false));

        if (url == null || !url.startsWith("https://")) {
            failDownload("رابط التحديث غير صالح");
            return START_NOT_STICKY;
        }

        if (downloadRunning) {
            notifyState();
            return START_NOT_STICKY;
        }

        downloadRunning = true;
        final String finalUrl = url;
        final String finalMode = mode;
        final long finalVCode = vCode;
        final String finalVName = vName;

        notifyState();

        DOWNLOAD_EXECUTOR.execute(() -> {
            try {
                if ("delta".equals(finalMode)) {
                    runOtaDownloadAndApply(finalUrl, finalVCode, finalVName, true);
                } else if ("patch".equals(finalMode)) {
                    runOtaDownloadAndApply(finalUrl, finalVCode, finalVName, false);
                } else {
                    runApkDownloadAndInstall(finalUrl);
                }
            } catch (Exception e) {
                failDownload("تعذر تحميل التحديث: " + (e.getMessage() != null ? e.getMessage() : "خطأ غير معروف"));
            } finally {
                downloadRunning = false;
                headsUpSentThisLeave = false;
            }
        });

        return START_NOT_STICKY;
    }

    private static void ensureChannelStatic(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "تنزيل التحديثات (إشعار منبثق)",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("عرض نافذة تقدم التحديث عند الخروج من التطبيق");
            ch.enableVibration(false);
            ch.setShowBadge(true);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void startForegroundCompat(Notification notif) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        } else {
            startForeground(NOTIF_ID, notif);
        }
    }

    private static PendingIntent createOpenAppPendingIntent(Context ctx) {
        Intent openIntent = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (openIntent == null) openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(
            ctx,
            201,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static int resolveNotifIcon(Context ctx) {
        int iconRes = ctx.getResources().getIdentifier("ic_stat_elmoshaf", "drawable", ctx.getPackageName());
        if (iconRes == 0) iconRes = ctx.getApplicationInfo().icon;
        return iconRes;
    }

    private static String formatMb(long bytes) {
        if (bytes <= 0) return "0.0";
        return String.format(Locale.US, "%.1f", bytes / (1024.0 * 1024.0));
    }

    private static String formatSizeLabel(long downloaded, long total) {
        if (total > 0 && total < 1024 * 1024) {
            long dlKb = Math.max(1L, downloaded / 1024L);
            long totKb = Math.max(1L, total / 1024L);
            return dlKb + " / " + totKb + " KB";
        }
        return formatMb(downloaded) + " / " + formatMb(total) + " MB";
    }

    private Notification buildProgressNotification(int pct, long downloaded, long total, boolean forcePopup) {
        return buildStaticProgressNotification(this, pct, downloaded, total, forcePopup);
    }

    private static Notification buildStaticProgressNotification(Context ctx, int pct, long downloaded, long total, boolean forcePopup) {
        String verLabel = currentVersionName.isEmpty() ? "" : (" v" + currentVersionName);
        String title = "delta".equals(currentMode)
            ? "جاري تنزيل التغييرات الجديدة فقط" + verLabel
            : ("patch".equals(currentMode)
                ? "جاري تنزيل التحديث الخفيف" + verLabel
                : "جاري تنزيل تحديث المصحف" + verLabel);
        String body = total > 0
            ? (pct + "% · " + formatSizeLabel(downloaded, total))
            : "جاري الاتصال بخادم التحديثات...";

        return new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(resolveNotifIcon(ctx))
            .setContentTitle(title)
            .setContentText(body)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setPriority(forcePopup ? NotificationCompat.PRIORITY_MAX : NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setSilent(!forcePopup)
            .setOnlyAlertOnce(!forcePopup)
            .setProgress(100, Math.max(0, Math.min(100, pct)), total <= 0)
            .setContentIntent(createOpenAppPendingIntent(ctx))
            .build();
    }

    private void updateProgress(long downloaded, long total) {
        int pct = total > 0 ? (int) Math.min(100L, Math.round((downloaded * 100.0) / total)) : 0;
        currentProgress = pct;
        currentDownloadedBytes = downloaded;
        currentTotalBytes = total;

        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(NOTIF_ID, buildProgressNotification(pct, downloaded, total, false));
            }
        } catch (Exception ignored) {
        }

        Listener l = activeListener;
        if (l != null) {
            l.onProgress(pct, downloaded, total);
        }
    }

    private void notifyState() {
        Listener l = activeListener;
        if (l != null) {
            l.onStateChanged(currentStatus, currentMode, currentVersionCode, currentVersionName, currentOtaPath, currentError);
        }
    }

    private void stopForegroundDetach(boolean removeNotif) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(removeNotif ? STOP_FOREGROUND_REMOVE : STOP_FOREGROUND_DETACH);
        } else {
            stopForeground(removeNotif);
        }
    }

    private static void showFinalNotificationStatic(Context ctx, String title, String body, PendingIntent pi) {
        try {
            ensureChannelStatic(ctx);
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                Notification done = new NotificationCompat.Builder(ctx, CHANNEL_ID)
                    .setSmallIcon(resolveNotifIcon(ctx))
                    .setContentTitle(title)
                    .setContentText(body)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setOngoing(false)
                    .setOnlyAlertOnce(false)
                    .setAutoCancel(true)
                    .setContentIntent(pi)
                    .build();
                nm.notify(NOTIF_ID, done);
            }
        } catch (Exception ignored) {
        }
    }

    private void showFinalNotification(String title, String body, PendingIntent pi) {
        showFinalNotificationStatic(this, title, body, pi);
    }

    private void failDownload(String message) {
        currentStatus = "error";
        currentError = message;
        stopForegroundDetach(false);
        showFinalNotification(
            "تعذر إكمال التحديث",
            "اضغط لفتح التطبيق وإعادة المحاولة",
            createOpenAppPendingIntent(this)
        );
        notifyState();
        stopSelf();
    }

    private static void downloadUrlToFileStatic(String rawUrl, File tempFile, UpdateDownloadService serviceForProgress) throws Exception {
        HttpURLConnection conn = null;
        try {
            String currentUrl = rawUrl;
            for (int hop = 0; hop < 8; hop++) {
                URL url = new URL(currentUrl);
                String host = url.getHost() != null ? url.getHost().toLowerCase(Locale.US) : "";
                if (!host.endsWith("github.com") && !host.endsWith("githubusercontent.com")) {
                    throw new SecurityException("Untrusted update download host: " + host);
                }
                conn = (HttpURLConnection) url.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setUseCaches(false);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                conn.setRequestProperty("Cache-Control", "no-cache");
                conn.setRequestProperty("User-Agent", "Android-InApp-Updater/1.0");
                conn.connect();

                int code = conn.getResponseCode();
                if (code == HttpURLConnection.HTTP_MOVED_TEMP
                    || code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_SEE_OTHER
                    || code == 307
                    || code == 308) {
                    String location = conn.getHeaderField("Location");
                    conn.disconnect();
                    conn = null;
                    if (location == null || location.isEmpty()) {
                        throw new RuntimeException("إعادة التوجيه تفتقد رابط التحميل (Location)");
                    }
                    currentUrl = new URL(url, location).toString();
                    continue;
                }
                if (code < 200 || code >= 300) {
                    throw new RuntimeException("فشل الخادم أثناء التنزيل (HTTP " + code + ")");
                }
                break;
            }

            if (conn == null) {
                throw new RuntimeException("Too many redirects while downloading update");
            }

            long totalBytes = conn.getContentLengthLong();
            long downloaded = 0L;
            long lastNotifyAt = 0L;

            try (InputStream in = new BufferedInputStream(conn.getInputStream());
                 FileOutputStream fos = new FileOutputStream(tempFile)) {
                byte[] buf = new byte[16384];
                int read;
                while ((read = in.read(buf)) != -1) {
                    fos.write(buf, 0, read);
                    downloaded += read;
                    if (serviceForProgress != null) {
                        long now = System.currentTimeMillis();
                        if (now - lastNotifyAt >= 250L) {
                            lastNotifyAt = now;
                            serviceForProgress.updateProgress(downloaded, totalBytes);
                        }
                    } else {
                        currentDownloadedBytes = downloaded;
                        currentTotalBytes = totalBytes;
                        currentProgress = totalBytes > 0 ? (int) Math.min(100L, Math.round((downloaded * 100.0) / totalBytes)) : 0;
                    }
                }
                fos.getFD().sync();
            }
            if (serviceForProgress != null) {
                serviceForProgress.updateProgress(downloaded, totalBytes > 0 ? totalBytes : downloaded);
            } else {
                currentDownloadedBytes = downloaded;
                currentTotalBytes = totalBytes > 0 ? totalBytes : downloaded;
                currentProgress = 100;
            }
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void downloadUrlToFile(String rawUrl, File tempFile) throws Exception {
        downloadUrlToFileStatic(rawUrl, tempFile, this);
    }

    /**
     * Runs safely on WorkManager's background thread during 00:00-04:59 on Wi-Fi
     * without calling startForegroundService() (avoids ForegroundServiceStartNotAllowedException on Android 12+).
     */
    public static boolean performSilentNightUpdate(
        Context ctx,
        String rawUrl,
        String mode,
        long targetVersionCode,
        String targetVersionName
    ) {
        if (ctx == null || rawUrl == null || !rawUrl.startsWith("https://") || downloadRunning) {
            return false;
        }
        downloadRunning = true;
        currentMode = mode;
        currentVersionCode = targetVersionCode;
        currentVersionName = targetVersionName != null ? targetVersionName : "";
        currentStatus = "downloading";
        currentProgress = 0;
        currentDownloadedBytes = 0L;
        currentTotalBytes = 0L;
        currentError = "";
        try {
            if ("delta".equals(mode) || "patch".equals(mode)) {
                boolean isDelta = "delta".equals(mode);
                File updatesDir = new File(ctx.getCacheDir(), "updates");
                if (!updatesDir.exists()) updatesDir.mkdirs();
                File zipTemp = new File(updatesDir, "web-patch.zip.tmp");
                if (zipTemp.exists()) zipTemp.delete();

                downloadUrlToFileStatic(rawUrl, zipTemp, null);

                File stagingDir = new File(ctx.getFilesDir(), "ota_staging_" + targetVersionCode);
                deleteRecursive(stagingDir);
                if (!stagingDir.mkdirs()) throw new IOException("Cannot prepare OTA directory");

                copyBundledStaticTree(ctx, stagingDir);
                if (isDelta) copyPreservedVendorBundles(ctx, stagingDir);
                unzipSafely(zipTemp, stagingDir);
                if (zipTemp.exists()) zipTemp.delete();

                File indexFile = new File(stagingDir, "index.html");
                File quranFile = new File(stagingDir, "data/quran-pages.json");
                if (!indexFile.exists() || !quranFile.exists()) {
                    deleteRecursive(stagingDir);
                    throw new IOException("Incomplete patch bundle");
                }
                if (isDelta && !hasAnyVendorJs(new File(stagingDir, "assets"))) {
                    deleteRecursive(stagingDir);
                    throw new IOException("Missing local vendor bundle for delta update");
                }

                File finalDir = new File(ctx.getFilesDir(), "ota_v" + targetVersionCode);
                deleteRecursive(finalDir);
                if (!stagingDir.renameTo(finalDir)) throw new IOException("Failed to activate OTA bundle");

                SharedPreferences capPrefs = ctx.getSharedPreferences(WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE);
                capPrefs.edit().putString(WebView.CAP_SERVER_PATH, finalDir.getAbsolutePath()).apply();

                SharedPreferences otaPrefs = ctx.getSharedPreferences(OTA_PREFS, Context.MODE_PRIVATE);
                otaPrefs.edit()
                    .putLong("ota_version_code", targetVersionCode)
                    .putString("ota_version_name", currentVersionName)
                    .putInt("ota_native_code", BuildConfig.VERSION_CODE)
                    .putString("ota_path", finalDir.getAbsolutePath())
                    .apply();

                File[] children = ctx.getFilesDir().listFiles();
                if (children != null) {
                    for (File f : children) {
                        if (f.isDirectory() && f.getName().startsWith("ota_v") && !f.getName().equals(finalDir.getName())) {
                            deleteRecursive(f);
                        }
                    }
                }

                currentOtaPath = finalDir.getAbsolutePath();
                currentStatus = "patch_ready";
                UpdateCheckWorker.cancelAvailableAlert(ctx);
                String verLabel = currentVersionName.isEmpty() ? "" : (" v" + currentVersionName);
                showFinalNotificationStatic(
                    ctx,
                    "تم تحديث المصحف الشريف تلقائياً" + verLabel,
                    isDelta ? "تم تحميل التغييرات الجديدة فقط وتثبيتها ليلاً عبر الواي فاي" : "تم تثبيت التحديث ليلاً عبر الواي فاي",
                    createOpenAppPendingIntent(ctx)
                );
                return true;
            }

            // APK silent night download & PackageInstaller commit (uses USER_ACTION_NOT_REQUIRED on Android 12+)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
                currentStatus = "idle";
                return false;
            }
            File updatesDir = new File(ctx.getCacheDir(), "updates");
            if (!updatesDir.exists()) updatesDir.mkdirs();
            File tempFile = new File(updatesDir, "app-update.apk.tmp");
            File outFile = new File(updatesDir, "app-update.apk");
            if (tempFile.exists()) tempFile.delete();
            if (outFile.exists()) outFile.delete();

            downloadUrlToFileStatic(rawUrl, tempFile, null);
            if (!tempFile.renameTo(outFile)) throw new IOException("Failed to prepare downloaded APK");

            currentStatus = "installing";
            UpdateCheckWorker.cancelAvailableAlert(ctx);
            Intent installAction = new Intent(ctx, UpdateInstallReceiver.class);
            installAction.setAction(UpdateInstallReceiver.ACTION_OPEN_INSTALLER);
            PendingIntent installPi = PendingIntent.getBroadcast(
                ctx,
                202,
                installAction,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            String verLabel = currentVersionName.isEmpty() ? "" : (" v" + currentVersionName);
            showFinalNotificationStatic(
                ctx,
                "اكتمل التحميل الليلي للتحديث" + verLabel,
                "جاري تثبيت التحديث تلقائياً · اضغط هنا إذا لم يبدأ",
                installPi
            );
            AppUpdaterPlugin.installApkFile(ctx, outFile);
            return true;
        } catch (Exception e) {
            currentStatus = "idle";
            currentError = e.getMessage() != null ? e.getMessage() : "";
            return false;
        } finally {
            downloadRunning = false;
        }
    }

    private void runApkDownloadAndInstall(String rawUrl) throws Exception {
        Context ctx = getApplicationContext();
        File updatesDir = new File(ctx.getCacheDir(), "updates");
        if (!updatesDir.exists() && !updatesDir.mkdirs()) {
            throw new RuntimeException("تعذر إنشاء مجلد التحديثات داخل cacheDir.");
        }
        File tempFile = new File(updatesDir, "app-update.apk.tmp");
        File outFile = new File(updatesDir, "app-update.apk");
        if (tempFile.exists()) tempFile.delete();
        if (outFile.exists()) outFile.delete();

        downloadUrlToFile(rawUrl, tempFile);
        if (!tempFile.exists() || tempFile.length() < 1024L) {
            if (tempFile.exists()) tempFile.delete();
            throw new RuntimeException("ملف APK المحمّل فارغ أو غير مكتمل.");
        }
        if (!tempFile.renameTo(outFile)) {
            throw new RuntimeException("تعذر تجهيز ملف APK داخل cacheDir.");
        }

        currentStatus = "installing";
        stopForegroundDetach(false);

        Intent installAction = new Intent(ctx, UpdateInstallReceiver.class);
        installAction.setAction(UpdateInstallReceiver.ACTION_OPEN_INSTALLER);
        PendingIntent installPi = PendingIntent.getBroadcast(
            ctx,
            202,
            installAction,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String verLabel = currentVersionName.isEmpty() ? "" : (" v" + currentVersionName);
        showFinalNotification(
            "اكتمل تحميل التحديث" + verLabel,
            "اضغط هنا لإتمام تثبيت المصحف الشريف",
            installPi
        );
        notifyState();
        AppUpdaterPlugin.installApkFile(ctx, outFile);
        stopSelf();
    }

    private void runOtaDownloadAndApply(String rawUrl, long targetVersionCode, String targetVersionName, boolean isDelta) throws Exception {
        Context ctx = getApplicationContext();
        File updatesDir = new File(ctx.getCacheDir(), "updates");
        if (!updatesDir.exists() && !updatesDir.mkdirs()) {
            throw new IOException("تعذر إنشاء مجلد التحديثات داخل cacheDir.");
        }
        File zipTemp = new File(updatesDir, "web-patch.zip.tmp");
        if (zipTemp.exists()) zipTemp.delete();

        downloadUrlToFile(rawUrl, zipTemp);
        if (!zipTemp.exists() || zipTemp.length() < 512L) {
            if (zipTemp.exists()) zipTemp.delete();
            throw new IOException("ملف التحديث الفوري المحمّل فارغ أو غير مكتمل.");
        }

        File stagingDir = new File(ctx.getFilesDir(), "ota_staging_" + targetVersionCode);
        deleteRecursive(stagingDir);
        if (!stagingDir.mkdirs()) {
            throw new IOException("Cannot prepare OTA directory");
        }

        // Preserve unchanged large static directories (Quran JSON, Tafsir JSON, Fonts, icons)
        copyBundledStaticTree(ctx, stagingDir);

        // If minimal delta mode, also preserve stable vendor-*.js locally without re-downloading!
        if (isDelta) {
            copyPreservedVendorBundles(ctx, stagingDir);
        }

        // Overlay new delta/patch files cleanly
        unzipSafely(zipTemp, stagingDir);
        if (zipTemp.exists()) zipTemp.delete();

        File indexFile = new File(stagingDir, "index.html");
        File quranFile = new File(stagingDir, "data/quran-pages.json");
        if (!indexFile.exists() || !quranFile.exists()) {
            deleteRecursive(stagingDir);
            throw new IOException("Incomplete patch bundle");
        }

        if (isDelta && !hasAnyVendorJs(new File(stagingDir, "assets"))) {
            deleteRecursive(stagingDir);
            throw new IOException("Missing local vendor bundle for delta update");
        }

        File finalDir = new File(ctx.getFilesDir(), "ota_v" + targetVersionCode);
        deleteRecursive(finalDir);
        if (!stagingDir.renameTo(finalDir)) {
            throw new IOException("Failed to activate OTA bundle");
        }

        // Persist active Capacitor serverBasePath + OTA metadata
        SharedPreferences capPrefs = ctx.getSharedPreferences(WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE);
        capPrefs.edit().putString(WebView.CAP_SERVER_PATH, finalDir.getAbsolutePath()).apply();

        SharedPreferences otaPrefs = ctx.getSharedPreferences(OTA_PREFS, Context.MODE_PRIVATE);
        otaPrefs.edit()
            .putLong("ota_version_code", targetVersionCode)
            .putString("ota_version_name", targetVersionName)
            .putInt("ota_native_code", BuildConfig.VERSION_CODE)
            .putString("ota_path", finalDir.getAbsolutePath())
            .apply();

        // Clean older ota_v* folders cleanly
        File[] children = ctx.getFilesDir().listFiles();
        if (children != null) {
            for (File f : children) {
                if (f.isDirectory() && f.getName().startsWith("ota_v") && !f.getName().equals(finalDir.getName())) {
                    deleteRecursive(f);
                }
            }
        }

        currentOtaPath = finalDir.getAbsolutePath();
        currentStatus = "patch_ready";
        stopForegroundDetach(false);

        String verLabel = targetVersionName.isEmpty() ? "" : (" v" + targetVersionName);
        showFinalNotification(
            "تم تحديث المصحف الشريف" + verLabel,
            isDelta
                ? "تم تنزيل التغييرات الجديدة فقط وتطبيقها بنجاح · اضغط لفتح المصحف"
                : "تم تثبيت التحديث الخفيف بنجاح · اضغط لفتح المصحف",
            createOpenAppPendingIntent(ctx)
        );
        notifyState();
        stopSelf();
    }

    private static boolean hasAnyVendorJs(File assetsDir) {
        File[] files = assetsDir.listFiles();
        if (files == null) return false;
        for (File f : files) {
            if (f.isFile() && f.getName().startsWith("vendor-") && f.getName().endsWith(".js")) {
                return true;
            }
        }
        return false;
    }

    private static void copyPreservedVendorBundles(Context ctx, File stagingDir) throws IOException {
        File stagingAssets = new File(stagingDir, "assets");
        if (!stagingAssets.exists()) stagingAssets.mkdirs();

        // 1. Copy vendor-*.js from APK bundled public/assets/
        AssetManager am = ctx.getAssets();
        String[] bundledAssets = am.list("public/assets");
        if (bundledAssets != null) {
            for (String name : bundledAssets) {
                if (name.startsWith("vendor-") && name.endsWith(".js")) {
                    copySingleAsset(am, "public/assets/" + name, new File(stagingAssets, name));
                }
            }
        }

        // 2. Also copy vendor-*.js from currently active previous OTA directory (in case vendor changed once)
        SharedPreferences otaPrefs = ctx.getSharedPreferences(OTA_PREFS, Context.MODE_PRIVATE);
        int otaNative = otaPrefs.getInt("ota_native_code", -1);
        String prevOtaPath = otaPrefs.getString("ota_path", "");
        if (otaNative == BuildConfig.VERSION_CODE && prevOtaPath != null && !prevOtaPath.isEmpty()) {
            File prevAssets = new File(prevOtaPath, "assets");
            File[] prevFiles = prevAssets.listFiles();
            if (prevFiles != null) {
                for (File f : prevFiles) {
                    if (f.isFile() && f.getName().startsWith("vendor-") && f.getName().endsWith(".js")) {
                        copyFile(f, new File(stagingAssets, f.getName()));
                    }
                }
            }
        }
    }

    private static void copyFile(File src, File dst) throws IOException {
        File parent = dst.getParentFile();
        if (parent != null && !parent.exists()) parent.mkdirs();
        try (InputStream in = new BufferedInputStream(new FileInputStream(src));
             FileOutputStream fos = new FileOutputStream(dst)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) {
                fos.write(buf, 0, n);
            }
        }
    }

    private static void copyBundledStaticTree(Context ctx, File targetDir) throws IOException {
        AssetManager am = ctx.getAssets();
        copyAssetSubtree(am, "public/data", new File(targetDir, "data"));
        copyAssetSubtree(am, "public/fonts", new File(targetDir, "fonts"));
        String[] topEntries = am.list("public");
        if (topEntries != null) {
            for (String name : topEntries) {
                if ("data".equals(name) || "fonts".equals(name) || "assets".equals(name) || "index.html".equals(name)) {
                    continue;
                }
                String[] sub = am.list("public/" + name);
                if (sub == null || sub.length == 0) {
                    copySingleAsset(am, "public/" + name, new File(targetDir, name));
                }
            }
        }
    }

    private static void copyAssetSubtree(AssetManager am, String assetPath, File outDir) throws IOException {
        String[] entries = am.list(assetPath);
        if (entries == null || entries.length == 0) return;
        if (!outDir.exists()) outDir.mkdirs();
        for (String name : entries) {
            String childAsset = assetPath + "/" + name;
            File childOut = new File(outDir, name);
            String[] nested = am.list(childAsset);
            if (nested != null && nested.length > 0) {
                copyAssetSubtree(am, childAsset, childOut);
            } else {
                copySingleAsset(am, childAsset, childOut);
            }
        }
    }

    private static void copySingleAsset(AssetManager am, String assetPath, File outFile) throws IOException {
        File parent = outFile.getParentFile();
        if (parent != null && !parent.exists()) parent.mkdirs();
        try (InputStream in = am.open(assetPath);
             FileOutputStream fos = new FileOutputStream(outFile)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) {
                fos.write(buf, 0, n);
            }
        }
    }

    private static void unzipSafely(File zipFile, File destDir) throws IOException {
        String destCanonical = destDir.getCanonicalPath() + File.separator;
        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            byte[] buf = new byte[16384];
            while ((entry = zis.getNextEntry()) != null) {
                File target = new File(destDir, entry.getName());
                String canonical = target.getCanonicalPath();
                if (!canonical.startsWith(destCanonical) && !canonical.equals(destDir.getCanonicalPath())) {
                    throw new SecurityException("Blocked unsafe zip path: " + entry.getName());
                }
                if (entry.isDirectory()) {
                    target.mkdirs();
                } else {
                    File parent = target.getParentFile();
                    if (parent != null && !parent.exists()) parent.mkdirs();
                    try (FileOutputStream fos = new FileOutputStream(target)) {
                        int n;
                        while ((n = zis.read(buf)) != -1) {
                            fos.write(buf, 0, n);
                        }
                    }
                }
                zis.closeEntry();
            }
        }
    }

    public static void deleteRecursive(File fileOrDir) {
        if (fileOrDir == null || !fileOrDir.exists()) return;
        if (fileOrDir.isDirectory()) {
            File[] children = fileOrDir.listFiles();
            if (children != null) {
                for (File c : children) {
                    deleteRecursive(c);
                }
            }
        }
        fileOrDir.delete();
    }
}
`,
    'utf8',
  );

  // 7d-3. Generate UpdateCheckWorker.java (Periodic background WorkManager job that notifies user out-of-app when a new update is released)
  fs.writeFileSync(
    path.join(pkgDir, 'UpdateCheckWorker.java'),
    `package ${pkgName};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import com.getcapacitor.JSObject;
import java.util.Calendar;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

public class UpdateCheckWorker extends Worker {
    public static final String ALERT_CHANNEL_ID = "elmoshaf_app_update_alert_v1";
    private static final int ALERT_NOTIF_ID = 4209;
    private static final String UNIQUE_WORK_NAME = "ElMoshafUpdateCheckWork";
    private static final String UNIQUE_ONCE_WORK_NAME = "ElMoshafNightUpdateCheckOnce";
    private static final long NIGHT_RETRY_COOLDOWN_MS = 30L * 60L * 1000L;

    public UpdateCheckWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    public static boolean isNightAutoUpdateWindow() {
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        return hour >= 0 && hour < 5;
    }

    @SuppressWarnings("deprecation")
    public static boolean isWifiConnected(Context ctx) {
        if (ctx == null) return false;
        try {
            ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network net = cm.getActiveNetwork();
                if (net == null) return false;
                NetworkCapabilities caps = cm.getNetworkCapabilities(net);
                return caps != null
                    && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
            }
            NetworkInfo info = cm.getActiveNetworkInfo();
            return info != null && info.isConnected() && info.getType() == ConnectivityManager.TYPE_WIFI;
        } catch (Exception ignored) {
            return false;
        }
    }

    public static void schedule(Context ctx) {
        try {
            Context appCtx = ctx.getApplicationContext();
            Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();
            PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(
                UpdateCheckWorker.class,
                15,
                TimeUnit.MINUTES
            )
                .setConstraints(constraints)
                .build();
            WorkManager.getInstance(appCtx).enqueueUniquePeriodicWork(
                UNIQUE_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                req
            );
            MorningQuranReceiver.scheduleNightUpdateCheck(appCtx);
        } catch (Exception ignored) {
        }
    }

    public static void enqueueOneTimeNow(Context ctx) {
        try {
            Context appCtx = ctx.getApplicationContext();
            Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();
            OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(UpdateCheckWorker.class)
                .setConstraints(constraints)
                .build();
            WorkManager.getInstance(appCtx).enqueueUniqueWork(
                UNIQUE_ONCE_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                req
            );
        } catch (Exception ignored) {
        }
    }

    public static void cancelAvailableAlert(Context ctx) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(ALERT_NOTIF_ID);
        } catch (Exception ignored) {
        }
    }

    private static String formatCompactBytes(long bytes) {
        if (bytes <= 0) return "";
        if (bytes < 1024L * 1024L) {
            return Math.max(1L, Math.round(bytes / 1024.0)) + " KB";
        }
        return String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0));
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        if (UpdateDownloadService.isDownloadActive()) {
            return Result.success();
        }
        try {
            long effectiveCode = AppUpdaterPlugin.resolveEffectiveVersion(ctx).versionCode;
            JSObject found = AppUpdaterPlugin.fetchVersionJson(ctx, BuildConfig.UPDATE_VERSION_URL, effectiveCode);
            if (found == null || !found.optBoolean("found", false)) {
                return Result.success();
            }

            long latestCode = found.optLong("versionCode", 0L);
            String latestName = found.optString("versionName", "").trim();
            String mode = found.optString("updateMode", "apk");
            long expectedBytes = "delta".equals(mode)
                ? found.optLong("deltaSizeBytes", 0L)
                : ("patch".equals(mode) ? found.optLong("patchSizeBytes", 0L) : found.optLong("apkSizeBytes", 0L));

            if (latestCode <= effectiveCode || latestName.isEmpty()) {
                return Result.success();
            }

            SharedPreferences otaPrefs = ctx.getSharedPreferences(UpdateDownloadService.OTA_PREFS, Context.MODE_PRIVATE);

            // Night window (12:00 AM -> 4:59 AM) on Wi-Fi: automatically download & install
            if (isNightAutoUpdateWindow() && isWifiConnected(ctx)) {
                long lastApplied = otaPrefs.getLong("last_night_auto_applied_code", 0L);
                long lastFailCode = otaPrefs.getLong("last_night_auto_fail_code", 0L);
                long lastFailAt = otaPrefs.getLong("last_night_auto_fail_at", 0L);
                boolean inCooldown = lastFailCode == latestCode && (System.currentTimeMillis() - lastFailAt) < NIGHT_RETRY_COOLDOWN_MS;
                boolean canInstallApk = !"apk".equals(mode)
                    || Build.VERSION.SDK_INT < Build.VERSION_CODES.O
                    || ctx.getPackageManager().canRequestPackageInstalls();

                if (lastApplied < latestCode && !inCooldown && canInstallApk) {
                    String targetUrl = "delta".equals(mode)
                        ? found.optString("deltaUrl", "")
                        : ("patch".equals(mode) ? found.optString("patchUrl", "") : found.optString("apkUrl", ""));
                    if (targetUrl.startsWith("https://")) {
                        boolean ok = UpdateDownloadService.performSilentNightUpdate(ctx, targetUrl, mode, latestCode, latestName);
                        if (ok) {
                            otaPrefs.edit()
                                .putLong("last_night_auto_applied_code", latestCode)
                                .putLong("last_notified_update_code", latestCode)
                                .apply();
                            return Result.success();
                        }
                        otaPrefs.edit()
                            .putLong("last_night_auto_fail_code", latestCode)
                            .putLong("last_night_auto_fail_at", System.currentTimeMillis())
                            .apply();
                        return Result.success();
                    }
                }
            }

            // Daytime (5:00 AM -> 11:59 PM) or non-Wi-Fi: manual update only -> notify user even if app is killed/removed from RAM
            long lastNotified = otaPrefs.getLong("last_notified_update_code", 0L);
            if (lastNotified >= latestCode) {
                return Result.success();
            }
            otaPrefs.edit().putLong("last_notified_update_code", latestCode).apply();

            showUpdateAvailablePopup(ctx, latestName, mode, expectedBytes);
        } catch (Exception ignored) {
        }
        return Result.success();
    }

    private static void showUpdateAvailablePopup(Context ctx, String versionName, String mode, long expectedBytes) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                ALERT_CHANNEL_ID,
                "إشعارات توفر تحديث جديد",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("تنبيه فوري عند صدور تحديث جديد للمصحف الشريف");
            ch.enableVibration(true);
            ch.setShowBadge(true);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }

        Intent openIntent = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (openIntent == null) openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            ctx,
            210,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconRes = ctx.getResources().getIdentifier("ic_stat_elmoshaf", "drawable", ctx.getPackageName());
        if (iconRes == 0) iconRes = ctx.getApplicationInfo().icon;

        String sizeTxt = formatCompactBytes(expectedBytes);
        String body = ("delta".equals(mode)
            ? "يتوفر تحديث سريع للتغييرات الجديدة فقط"
            : ("patch".equals(mode) ? "يتوفر تحديث خفيف جديد" : "يتوفر إصدار جديد من المصحف الشريف"))
            + (sizeTxt.isEmpty() ? "" : (" (" + sizeTxt + ")"))
            + " · اضغط للتحديث الآن";

        Notification notif = new NotificationCompat.Builder(ctx, ALERT_CHANNEL_ID)
            .setSmallIcon(iconRes)
            .setContentTitle("تحديث جديد متوفر · المصحف الشريف v" + versionName)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_RECOMMENDATION)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setOnlyAlertOnce(false)
            .setContentIntent(openPi)
            .addAction(iconRes, "تحديث الآن", openPi)
            .build();

        nm.notify(ALERT_NOTIF_ID, notif);
    }
}
`,
    'utf8',
  );

  // 7e. Generate AppUpdaterPlugin.java (Checks version.json + Release fallback + Background UpdateDownloadService + Minimal Delta & Patch OTA)
  fs.writeFileSync(
    path.join(pkgDir, 'AppUpdaterPlugin.java'),
    `package ${pkgName};

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final ExecutorService CHECK_EXECUTOR = Executors.newCachedThreadPool();

    public static class EffectiveVersion {
        public long versionCode;
        public String versionName;
    }

    public static EffectiveVersion resolveEffectiveVersion(Context ctx) {
        EffectiveVersion ev = new EffectiveVersion();
        ev.versionCode = BuildConfig.VERSION_CODE;
        ev.versionName = BuildConfig.VERSION_NAME;
        try {
            SharedPreferences sp = ctx.getSharedPreferences(UpdateDownloadService.OTA_PREFS, Context.MODE_PRIVATE);
            int otaNative = sp.getInt("ota_native_code", -1);
            long otaCode = sp.getLong("ota_version_code", 0L);
            String otaName = sp.getString("ota_version_name", "");
            String otaPath = sp.getString("ota_path", "");
            if (otaNative == BuildConfig.VERSION_CODE
                && otaCode > BuildConfig.VERSION_CODE
                && otaName != null && !otaName.isEmpty()
                && otaPath != null && !otaPath.isEmpty()) {
                File idx = new File(otaPath, "index.html");
                File dataFile = new File(otaPath, "data/quran-pages.json");
                if (idx.exists() && dataFile.exists()) {
                    ev.versionCode = otaCode;
                    ev.versionName = otaName;
                }
            }
        } catch (Exception ignored) {
        }
        return ev;
    }

    private static boolean hasLocalBundleAsset(Context ctx, String relPath) {
        if (relPath == null || relPath.isEmpty()) return false;
        String cleanRel = relPath.startsWith("/") ? relPath.substring(1) : relPath;
        try {
            SharedPreferences sp = ctx.getSharedPreferences(UpdateDownloadService.OTA_PREFS, Context.MODE_PRIVATE);
            int otaNative = sp.getInt("ota_native_code", -1);
            String otaPath = sp.getString("ota_path", "");
            if (otaNative == BuildConfig.VERSION_CODE && otaPath != null && !otaPath.isEmpty()) {
                File f = new File(otaPath, cleanRel);
                if (f.exists() && f.isFile()) return true;
            }
        } catch (Exception ignored) {
        }
        try (InputStream is = ctx.getAssets().open("public/" + cleanRel)) {
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private void attachServiceListener() {
        UpdateDownloadService.setListener(new UpdateDownloadService.Listener() {
            @Override
            public void onProgress(int progress, long downloadedBytes, long totalBytes) {
                JSObject data = new JSObject();
                data.put("progress", progress);
                data.put("downloadedBytes", downloadedBytes);
                data.put("totalBytes", totalBytes);
                notifyListeners("downloadProgress", data);
            }

            @Override
            public void onStateChanged(String status, String mode, long versionCode, String versionName, String otaPath, String errorMessage) {
                JSObject data = new JSObject();
                data.put("status", status);
                data.put("mode", mode);
                data.put("versionCode", versionCode);
                data.put("versionName", versionName);
                data.put("error", errorMessage);
                notifyListeners("downloadState", data);

                if ("patch_ready".equals(status) && otaPath != null && !otaPath.isEmpty()) {
                    applyOtaServerPath(otaPath);
                }
            }
        });
    }

    private void applyOtaServerPath(String otaPath) {
        if (otaPath == null || otaPath.isEmpty()) return;
        if (getActivity() != null && getBridge() != null) {
            getActivity().runOnUiThread(() -> {
                try {
                    getBridge().setServerBasePath(otaPath);
                    getBridge().reload();
                    UpdateDownloadService.clearPatchReadyState();
                } catch (Exception e) {
                    UpdateDownloadService.notifyInstallError("تعذر تفعيل التحديث الفوري. أعد فتح التطبيق لإكماله.");
                }
            });
        }
    }

    @PluginMethod
    public void applyPendingOta(PluginCall call) {
        String otaPath = UpdateDownloadService.getCurrentOtaPath();
        if (otaPath == null || otaPath.isEmpty()) {
            try {
                SharedPreferences sp = getContext().getSharedPreferences(UpdateDownloadService.OTA_PREFS, Context.MODE_PRIVATE);
                int otaNative = sp.getInt("ota_native_code", -1);
                if (otaNative == BuildConfig.VERSION_CODE) {
                    otaPath = sp.getString("ota_path", "");
                }
            } catch (Exception ignored) {
            }
        }
        JSObject ret = new JSObject();
        if (otaPath != null && !otaPath.isEmpty() && new File(otaPath, "index.html").exists()) {
            applyOtaServerPath(otaPath);
            ret.put("applied", true);
        } else {
            ret.put("applied", false);
        }
        call.resolve(ret);
    }

    @Override
    public void load() {
        super.load();
        attachServiceListener();
        UpdateCheckWorker.schedule(getContext().getApplicationContext());
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        UpdateDownloadService.promoteHeadsUpPopup(getContext().getApplicationContext());
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        UpdateDownloadService.resetBackgroundAlertFlag();
        UpdateCheckWorker.cancelAvailableAlert(getContext().getApplicationContext());
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        Context ctx = getContext().getApplicationContext();
        EffectiveVersion ev = resolveEffectiveVersion(ctx);
        JSObject ret = new JSObject();
        ret.put("versionCode", ev.versionCode);
        ret.put("versionName", ev.versionName);
        ret.put("nativeVersionCode", BuildConfig.VERSION_CODE);
        ret.put("nativeVersionName", BuildConfig.VERSION_NAME);
        ret.put("supportsPatch", true);
        ret.put("supportsDelta", true);
        ret.put("updateVersionUrl", BuildConfig.UPDATE_VERSION_URL);
        ret.put("githubRepo", BuildConfig.GITHUB_REPO);
        call.resolve(ret);
    }

    @PluginMethod
    public void hasLocalAsset(PluginCall call) {
        String relPath = call.getString("path", "");
        JSObject ret = new JSObject();
        ret.put("exists", hasLocalBundleAsset(getContext().getApplicationContext(), relPath));
        call.resolve(ret);
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", UpdateDownloadService.getCurrentStatus());
        ret.put("mode", UpdateDownloadService.getCurrentMode());
        ret.put("versionCode", UpdateDownloadService.getCurrentVersionCode());
        ret.put("versionName", UpdateDownloadService.getCurrentVersionName());
        ret.put("progress", UpdateDownloadService.getCurrentProgress());
        ret.put("downloadedBytes", UpdateDownloadService.getCurrentDownloadedBytes());
        ret.put("totalBytes", UpdateDownloadService.getCurrentTotalBytes());
        ret.put("error", UpdateDownloadService.getCurrentError());
        call.resolve(ret);
    }

    public static JSObject fetchVersionJson(Context ctx, String baseUrl, long effectiveCode) {
        HttpURLConnection conn = null;
        try {
            String currentUrl = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "t=" + System.currentTimeMillis();
            for (int hop = 0; hop < 6; hop++) {
                URL url = new URL(currentUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setUseCaches(false);
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                conn.setRequestProperty("Cache-Control", "no-cache, no-store, max-age=0");
                conn.setRequestProperty("Pragma", "no-cache");
                conn.setRequestProperty("User-Agent", "Android-InApp-Updater/1.0");
                conn.connect();

                int code = conn.getResponseCode();
                if (code == HttpURLConnection.HTTP_MOVED_TEMP
                    || code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_SEE_OTHER
                    || code == 307
                    || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    conn = null;
                    if (loc == null || loc.isEmpty()) break;
                    currentUrl = new URL(url, loc).toString();
                    continue;
                }

                if (code >= 200 && code < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(conn.getInputStream(), "UTF-8")
                    )) {
                        String line;
                        while ((line = reader.readLine()) != null) {
                            sb.append(line);
                        }
                    }
                    conn.disconnect();
                    conn = null;

                    JSONObject json = new JSONObject(sb.toString());
                    long latestCode = json.optLong("latest_version_code", 0L);
                    String latestName = json.optString("latest_version_name", "").trim();
                    String apkUrl = json.optString("download_url", "").trim();
                    String patchUrl = json.optString("patch_url", "").trim();
                    String deltaUrl = json.optString("delta_url", "").trim();
                    String vendorAsset = json.optString("vendor_asset", "").trim();
                    long minNativeCode = json.optLong("min_native_version_code", latestCode);
                    long patchSizeBytes = json.optLong("patch_size_bytes", 0L);
                    long deltaSizeBytes = json.optLong("delta_size_bytes", 0L);
                    long apkSizeBytes = json.optLong("apk_size_bytes", 0L);

                    JSArray changelog = new JSArray();
                    JSONArray notesArr = json.optJSONArray("changelog");
                    if (notesArr != null) {
                        for (int i = 0; i < notesArr.length(); i++) {
                            String item = notesArr.optString(i, "").trim();
                            if (!item.isEmpty()) changelog.put(item);
                        }
                    } else {
                        String notesText = json.optString("changelog", "").trim();
                        if (!notesText.isEmpty()) {
                            for (String line : notesText.split("\\r?\\n")) {
                                String clean = line.trim();
                                if (!clean.isEmpty()) changelog.put(clean);
                            }
                        }
                    }

                    if (latestCode > 0 && !latestName.isEmpty() && apkUrl.startsWith("https://")) {
                        boolean nativeCompatible = BuildConfig.VERSION_CODE >= minNativeCode;
                        boolean useDelta = nativeCompatible
                            && deltaUrl.startsWith("https://")
                            && !vendorAsset.isEmpty()
                            && hasLocalBundleAsset(ctx, vendorAsset);
                        boolean usePatch = !useDelta && nativeCompatible && patchUrl.startsWith("https://");
                        String updateMode = useDelta ? "delta" : (usePatch ? "patch" : "apk");

                        JSObject ret = new JSObject();
                        ret.put("found", latestCode > effectiveCode);
                        ret.put("currentVersionCode", effectiveCode);
                        ret.put("nativeVersionCode", BuildConfig.VERSION_CODE);
                        ret.put("minNativeVersionCode", minNativeCode);
                        ret.put("updateMode", updateMode);
                        ret.put("versionCode", latestCode);
                        ret.put("versionName", latestName);
                        ret.put("apkUrl", apkUrl);
                        if (patchUrl.startsWith("https://")) ret.put("patchUrl", patchUrl);
                        if (deltaUrl.startsWith("https://")) ret.put("deltaUrl", deltaUrl);
                        if (!vendorAsset.isEmpty()) ret.put("vendorAsset", vendorAsset);
                        if (patchSizeBytes > 0) ret.put("patchSizeBytes", patchSizeBytes);
                        if (deltaSizeBytes > 0) ret.put("deltaSizeBytes", deltaSizeBytes);
                        if (apkSizeBytes > 0) ret.put("apkSizeBytes", apkSizeBytes);
                        ret.put("changelog", changelog);
                        ret.put("tagName", "v" + latestName + "+" + latestCode);
                        return ret;
                    } else {
                        JSObject bad = new JSObject();
                        bad.put("found", false);
                        bad.put("fetchFailed", true);
                        bad.put("error", "ملف version.json غير مكتمل (code=" + latestCode + ", name=" + latestName + ").");
                        return bad;
                    }
                } else {
                    JSObject httpErr = new JSObject();
                    httpErr.put("found", false);
                    httpErr.put("fetchFailed", true);
                    httpErr.put("error", "تعذر جلب version.json من الخادم (HTTP " + code + ").");
                    return httpErr;
                }
            }
        } catch (Exception e) {
            JSObject exErr = new JSObject();
            exErr.put("found", false);
            exErr.put("fetchFailed", true);
            exErr.put("error", "خطأ عند جلب version.json: " + (e.getMessage() != null ? e.getMessage() : "تعذر الاتصال"));
            return exErr;
        } finally {
            if (conn != null) conn.disconnect();
        }
        JSObject fallbackErr = new JSObject();
        fallbackErr.put("found", false);
        fallbackErr.put("fetchFailed", true);
        fallbackErr.put("error", "تعذر قراءة استجابة version.json بعد عدة تحويلات.");
        return fallbackErr;
    }

    @PluginMethod
    public void checkLatestRelease(PluginCall call) {
        Context ctx = getContext().getApplicationContext();
        long effectiveCode = resolveEffectiveVersion(ctx).versionCode;
        CHECK_EXECUTOR.execute(() -> {
            try {
                // Strictly check the public diablsolo11-downloads raw el-moshaf/version.json (no token/auth header)
                JSObject fromRaw = fetchVersionJson(ctx, BuildConfig.UPDATE_VERSION_URL, effectiveCode);
                if (fromRaw != null) {
                    call.resolve(fromRaw);
                    return;
                }
                JSObject errRet = new JSObject();
                errRet.put("found", false);
                errRet.put("fetchFailed", true);
                errRet.put("error", "تعذر جلب معلومات التحديث من الخادم.");
                call.resolve(errRet);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("found", false);
                ret.put("fetchFailed", true);
                ret.put("error", "تعذر التحقق من التحديثات حالياً: " + (e.getMessage() != null ? e.getMessage() : ""));
                call.resolve(ret);
            }
        });
    }

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        boolean allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.O
            || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject ret = new JSObject();
        ret.put("allowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void isWifiConnected(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("connected", UpdateCheckWorker.isWifiConnected(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String rawUrl = call.getString("url", "");
        String mode = call.getString("mode", "apk");
        long versionCode = call.getInt("versionCode", 0);
        String versionName = call.getString("versionName", "");

        if (rawUrl == null || !rawUrl.startsWith("https://")) {
            call.reject("Invalid update download URL");
            return;
        }

        Context ctx = getContext().getApplicationContext();
        boolean isOta = "patch".equals(mode) || "delta".equals(mode);

        if (!isOta
            && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !ctx.getPackageManager().canRequestPackageInstalls()) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("permissionRequired", true);
            call.resolve(ret);
            return;
        }

        attachServiceListener();

        Intent svc = new Intent(ctx, UpdateDownloadService.class);
        svc.setAction(UpdateDownloadService.ACTION_START);
        svc.putExtra(UpdateDownloadService.EXTRA_URL, rawUrl);
        svc.putExtra(UpdateDownloadService.EXTRA_MODE, "delta".equals(mode) ? "delta" : ("patch".equals(mode) ? "patch" : "apk"));
        svc.putExtra(UpdateDownloadService.EXTRA_VERSION_CODE, versionCode);
        svc.putExtra(UpdateDownloadService.EXTRA_VERSION_NAME, versionName);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ctx.startForegroundService(svc);
        } else {
            ctx.startService(svc);
        }

        JSObject ret = new JSObject();
        ret.put("started", true);
        ret.put("background", true);
        call.resolve(ret);
    }

    public static void installApkFile(Context ctx, File outFile) {
        PackageInstaller.Session session = null;
        try {
            PackageInstaller packageInstaller = ctx.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL
            );
            params.setAppPackageName(ctx.getPackageName());
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                params.setInstallReason(PackageManager.INSTALL_REASON_USER);
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                params.setRequestUpdateOwnership(true);
            }

            int sessionId = packageInstaller.createSession(params);
            session = packageInstaller.openSession(sessionId);
            long sizeBytes = outFile.length();

            try (InputStream in = new FileInputStream(outFile);
                 OutputStream out = session.openWrite("elmoshaf_update", 0, sizeBytes)) {
                byte[] buffer = new byte[32768];
                int n;
                while ((n = in.read(buffer)) != -1) {
                    out.write(buffer, 0, n);
                }
                session.fsync(out);
            }

            Intent callbackIntent = new Intent(ctx, UpdateInstallReceiver.class);
            callbackIntent.setAction(ctx.getPackageName() + ".ACTION_INSTALL_COMMIT");
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                flags |= PendingIntent.FLAG_MUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(ctx, sessionId, callbackIntent, flags);
            session.commit(pi.getIntentSender());
            session.close();
            session = null;
        } catch (Throwable t) {
            if (session != null) {
                try {
                    session.abandon();
                } catch (Exception ignored) {
                }
                try {
                    session.close();
                } catch (Exception ignored) {
                }
            }
            launchLegacyApkInstaller(ctx, outFile);
        }
    }

    public static void launchLegacyApkInstaller(Context ctx, File outFile) {
        try {
            Uri apkUri = FileProvider.getUriForFile(
                ctx,
                ctx.getPackageName() + ".fileprovider",
                outFile
            );
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ctx.startActivity(installIntent);
        } catch (Exception e) {
            UpdateDownloadService.notifyInstallError("تعذر فتح مثبّت التطبيق. تأكد من صلاحية تثبيت التطبيقات.");
        }
    }
}
`,
    'utf8',
  );

  if (!java.includes('MorningQuranPlugin')) {
    if (/public\s+void\s+onCreate\s*\(/.test(java)) {
      java = java.replace(
        /(super\.onCreate\s*\([^)]*\)\s*;)/,
        'registerPlugin(MorningQuranPlugin.class);\n        $1',
      );
    } else {
      const lastBrace = java.lastIndexOf('}');
      if (lastBrace !== -1) {
        const onCreateMethod = [
          '',
          '    @Override',
          '    public void onCreate(android.os.Bundle savedInstanceState) {',
          '        registerPlugin(MorningQuranPlugin.class);',
          '        super.onCreate(savedInstanceState);',
          '    }',
          '',
        ].join('\n');
        java = java.slice(0, lastBrace) + onCreateMethod + java.slice(lastBrace);
      }
    }
  }

  if (!java.includes('AppUpdaterPlugin')) {
    if (/public\s+void\s+onCreate\s*\(/.test(java)) {
      java = java.replace(
        /(super\.onCreate\s*\([^)]*\)\s*;)/,
        'registerPlugin(AppUpdaterPlugin.class);\n        $1',
      );
    } else {
      const lastBrace = java.lastIndexOf('}');
      if (lastBrace !== -1) {
        const onCreateMethod = [
          '',
          '    @Override',
          '    public void onCreate(android.os.Bundle savedInstanceState) {',
          '        registerPlugin(AppUpdaterPlugin.class);',
          '        super.onCreate(savedInstanceState);',
          '    }',
          '',
        ].join('\n');
        java = java.slice(0, lastBrace) + onCreateMethod + java.slice(lastBrace);
      }
    }
  }

  if (!java.includes('CAP_SERVER_PATH')) {
    const otaGuard = [
      '        try {',
      '            android.content.SharedPreferences capSp = getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, MODE_PRIVATE);',
      '            String otaPath = capSp.getString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, null);',
      '            if (otaPath != null && !otaPath.isEmpty()) {',
      '                android.content.SharedPreferences otaSp = getSharedPreferences(UpdateDownloadService.OTA_PREFS, MODE_PRIVATE);',
      '                int otaNative = otaSp.getInt("ota_native_code", -1);',
      '                java.io.File idx = new java.io.File(otaPath, "index.html");',
      '                java.io.File qf = new java.io.File(otaPath, "data/quran-pages.json");',
      '                if (otaNative != BuildConfig.VERSION_CODE || !idx.exists() || !qf.exists()) {',
      '                    capSp.edit().remove(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH).apply();',
      '                }',
      '            }',
      '        } catch (Exception ignored) {}',
    ].join('\n');
    java = java.replace(
      /(super\.onCreate\s*\([^)]*\)\s*;)/,
      `${otaGuard}\n        $1`,
    );
  }

  if (!java.includes('UpdateCheckWorker.schedule')) {
    java = java.replace(
      /(super\.onCreate\s*\([^)]*\)\s*;)/,
      `$1\n        UpdateCheckWorker.schedule(getApplicationContext());\n        MorningQuranReceiver.rescheduleIfEnabled(getApplicationContext());`,
    );
  }

  if (!java.includes('onUserLeaveHint')) {
    const lastBrace = java.lastIndexOf('}');
    if (lastBrace !== -1) {
      const leaveMethod = [
        '',
        '    @Override',
        '    public void onUserLeaveHint() {',
        '        super.onUserLeaveHint();',
        '        UpdateDownloadService.promoteHeadsUpPopup(getApplicationContext());',
        '    }',
        '',
      ].join('\n');
      java = java.slice(0, lastBrace) + leaveMethod + java.slice(lastBrace);
    }
  }

  if (!java.includes('WindowInsetsCompat')) {
    const nativeSetup = [
      '        try {',
      '            android.view.Window win = getWindow();',
      '            win.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);',
      '            androidx.core.view.WindowCompat.setDecorFitsSystemWindows(win, false);',
      '            int barColor = android.graphics.Color.parseColor("#093b2c");',
      '            win.setStatusBarColor(barColor);',
      '            win.setNavigationBarColor(barColor);',
      '            androidx.core.view.WindowInsetsControllerCompat controller =',
      '                androidx.core.view.WindowCompat.getInsetsController(win, win.getDecorView());',
      '            if (controller != null) {',
      '                controller.setAppearanceLightStatusBars(false);',
      '                controller.setAppearanceLightNavigationBars(false);',
      '            }',
      '            android.view.View content = findViewById(android.R.id.content);',
      '            if (content != null) {',
      '                content.setBackgroundColor(barColor);',
      '                androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {',
      '                    androidx.core.graphics.Insets insets = windowInsets.getInsets(',
      '                        androidx.core.view.WindowInsetsCompat.Type.systemBars()',
      '                        | androidx.core.view.WindowInsetsCompat.Type.displayCutout()',
      '                        | androidx.core.view.WindowInsetsCompat.Type.ime()',
      '                    );',
      '                    v.setPadding(insets.left, insets.top, insets.right, insets.bottom);',
      '                    return androidx.core.view.WindowInsetsCompat.CONSUMED;',
      '                });',
      '            }',
      '        } catch (Exception ignored) {}',
      '        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {',
      '            @Override',
      '            public void handleOnBackPressed() {',
      '                if (bridge != null && bridge.getWebView() != null) {',
      '                    bridge.getWebView().evaluateJavascript(',
      '                        "(function(){return window.__handleAndroidBack ? window.__handleAndroidBack() : false;})()",',
      '                        val -> {',
      '                            if (!"true".equals(val)) {',
      '                                moveTaskToBack(true);',
      '                            }',
      '                        }',
      '                    );',
      '                } else {',
      '                    moveTaskToBack(true);',
      '                }',
      '            }',
      '        });',
    ].join('\n');

    java = java.replace(/(super\.onCreate\s*\([^)]*\)\s*;)/, `$1\n${nativeSetup}`);
  }

  if (!java.includes('setTextZoom(100)')) {
    const webViewSetup = [
      '        if (this.bridge != null && this.bridge.getWebView() != null) {',
      '            android.webkit.WebView wv = this.bridge.getWebView();',
      '            android.webkit.WebSettings ws = wv.getSettings();',
      '            ws.setTextZoom(100);',
      '            ws.setSupportZoom(false);',
      '            ws.setBuiltInZoomControls(false);',
      '            ws.setDisplayZoomControls(false);',
      '            ws.setDomStorageEnabled(true);',
      '            ws.setDatabaseEnabled(true);',
      '            ws.setGeolocationEnabled(true);',
      '            ws.setMediaPlaybackRequiresUserGesture(false);',
      '            if (!ws.getUserAgentString().contains("ElMoshafNative")) {',
      '                ws.setUserAgentString(ws.getUserAgentString() + " ElMoshafNative/1");',
      '            }',
      '            wv.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);',
      '            wv.setBackgroundColor(android.graphics.Color.parseColor("#093b2c"));',
      '            wv.evaluateJavascript("document.documentElement.dataset.nativeInsets=\'1\';", null);',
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
  }

  fs.writeFileSync(mainActivityPath, java, 'utf8');
}

console.log('Android resources, permissions, MainActivity, morning audio service, and release signing config patched successfully.');
