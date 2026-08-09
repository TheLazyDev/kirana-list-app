// Injects a production `release` signingConfig into android/app/build.gradle
// during `expo prebuild`. The actual keystore + passwords are NOT stored in
// this repo — each developer runs scripts/setup-android-signing.sh once,
// which writes MYAPP_UPLOAD_* into the global ~/.gradle/gradle.properties.
//
// When those properties are absent (e.g. CI without secrets, or a fresh
// checkout that hasn't run the script), the release build falls back to the
// debug keystore so the project still builds.
//
// See: https://reactnative.dev/docs/signed-apk-android
const { withAppBuildGradle } = require('@expo/config-plugins');

const MARKER = '// >>> withAndroidSigning >>>';

const RELEASE_SIGNING_CONFIG = `
        release {
            ${MARKER}
            // Production credentials live in ~/.gradle/gradle.properties
            // (written by scripts/setup-android-signing.sh). Fallback to the
            // debug keystore keeps the project buildable without secrets.
            if (project.hasProperty('MYAPP_UPLOAD_STORE_FILE')) {
                storeFile file(MYAPP_UPLOAD_STORE_FILE)
                storePassword MYAPP_UPLOAD_STORE_PASSWORD
                keyAlias MYAPP_UPLOAD_KEY_ALIAS
                keyPassword MYAPP_UPLOAD_KEY_PASSWORD
            } else {
                storeFile file('debug.keystore')
                storePassword 'android'
                keyAlias 'androiddebugkey'
                keyPassword 'android'
            }
        }`;

module.exports = function withAndroidSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;

    // Already patched — nothing to do.
    if (src.includes(MARKER)) return cfg;

    // 1) Add a `release` block inside `signingConfigs { ... }`, right after the
    //    closing brace of the `debug { ... }` block.
    src = src.replace(
      /(\n    signingConfigs \{\n        debug \{[\s\S]*?\n        \}\n)(    \})/,
      `$1${RELEASE_SIGNING_CONFIG}\n$2`
    );

    // 2) Point the `release` buildType at the release signingConfig instead of
    //    the debug one.
    src = src.replace(
      /(\n        release \{\n            \/\/ Caution![^\n]*\n            \/\/ see [^\n]*\n            )signingConfig signingConfigs\.debug/,
      '$1signingConfig signingConfigs.release'
    );

    cfg.modResults.contents = src;
    return cfg;
  });
};
