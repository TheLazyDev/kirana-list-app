// Adds <queries><package android:name="com.whatsapp" /></queries> to
// AndroidManifest.xml so that Linking.canOpenURL('whatsapp://') works
// correctly on Android 11+ (API 30+).
const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withWhatsAppQuery(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    if (!manifest.queries) manifest.queries = [];
    const already = manifest.queries.some(
      (q) => q.package?.[0]?.['$']?.['android:name'] === 'com.whatsapp'
    );
    if (!already) {
      manifest.queries.push({
        package: [{ $: { 'android:name': 'com.whatsapp' } }],
      });
    }
    return config;
  });
};
