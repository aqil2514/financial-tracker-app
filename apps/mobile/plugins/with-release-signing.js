// Config plugin: sign release APKs with Kantong Warna's own keystore when CI provides one.
//
// The keystore path and passwords are read from environment variables at Gradle build time,
// so `expo prebuild` never needs the secrets and nothing secret is written to the project.
// Without KANTONG_WARNA_KEYSTORE the release build keeps the Expo template's default
// (the public debug key), which is what every APK built before this plugin used.
//
// Android only installs an update over the existing app when both APKs are signed with the
// same key, so once the release key is in use it must never change or get lost.
// See docs/release-android.md.
const { withAppBuildGradle } = require("expo/config-plugins");

const MARKER = "// kantong-warna: release signing";

const RELEASE_SIGNING_CONFIG = `
        release { ${MARKER}
            def kwKeystore = System.getenv("KANTONG_WARNA_KEYSTORE")
            if (kwKeystore) {
                storeFile file(kwKeystore)
                storePassword System.getenv("KANTONG_WARNA_KEYSTORE_PASSWORD")
                keyAlias System.getenv("KANTONG_WARNA_KEY_ALIAS")
                keyPassword System.getenv("KANTONG_WARNA_KEY_PASSWORD")
            }
        }`;

function applyReleaseSigning(gradle) {
  if (gradle.includes(MARKER)) return gradle;

  const withConfig = gradle.replace(/signingConfigs\s*\{/, (match) => `${match}${RELEASE_SIGNING_CONFIG}`);
  if (withConfig === gradle) throw new Error("with-release-signing: signingConfigs block not found in app/build.gradle");

  // Only the release *buildType* (the one carrying the template's "Caution!" comment) switches key.
  const releaseBuildType = /(\n\s*release \{\s*\n(?:\s*\/\/[^\n]*\n)*\s*)signingConfig signingConfigs\.debug/;
  if (!releaseBuildType.test(withConfig)) {
    throw new Error("with-release-signing: release buildType signingConfig not found in app/build.gradle");
  }
  return withConfig.replace(
    releaseBuildType,
    `$1signingConfig System.getenv("KANTONG_WARNA_KEYSTORE") ? signingConfigs.release : signingConfigs.debug`
  );
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      throw new Error("with-release-signing: only Groovy build.gradle is supported");
    }
    mod.modResults.contents = applyReleaseSigning(mod.modResults.contents);
    return mod;
  });
};

module.exports.applyReleaseSigning = applyReleaseSigning;
