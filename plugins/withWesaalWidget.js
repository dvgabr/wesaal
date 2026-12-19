/**
 * Adds the Wesaal home-screen widget to a native build.
 *
 * Everything a widget needs lives outside JavaScript: an iOS WidgetKit
 * extension target with its own bundle id and App Group, and an Android
 * AppWidgetProvider with a manifest receiver and RemoteViews layouts. This
 * plugin writes both at prebuild time so the repo itself stays a managed Expo
 * app.
 *
 * READ IT BEFORE RUNNING IT. This file has never been executed: the machine
 * that wrote it has no Xcode and no Android SDK, so `expo prebuild` has not run
 * against it. The shape follows the public config-plugin API, but the Xcode
 * project surgery in particular is the kind of code that needs one real run
 * (and probably one small fix) on a machine with Xcode.
 */
const fs = require('fs');
const path = require('path');

const {
  withXcodeProject,
  withEntitlementsPlist,
  withDangerousMod,
  withAndroidManifest,
  withAppBuildGradle,
} = require('@expo/config-plugins');

const WIDGET_NAME = 'WesaalWidget';
const APP_GROUP = 'group.com.gabrwesaal.memorial';
const IOS_SOURCES = 'targets/widget';
const FONTS = 'plugins/widget/fonts';
/** The Cairo cuts the card actually uses, by weight. */
const FONT_FILES = ['cairo_400.ttf', 'cairo_500.ttf', 'cairo_600.ttf', 'cairo_700.ttf'];
const ANDROID_SOURCES = 'plugins/widget/android';

function withIosWidget(config) {
  // The App Group is how the app and the widget share one file. Without it the
  // widget can only show a placeholder.
  config = withEntitlementsPlist(config, (cfg) => {
    const groups = cfg.modResults['com.apple.security.application-groups'] ?? [];
    if (!groups.includes(APP_GROUP)) groups.push(APP_GROUP);
    cfg.modResults['com.apple.security.application-groups'] = groups;
    return cfg;
  });

  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const bundleId = `${cfg.ios?.bundleIdentifier ?? 'com.gabrwesaal.memorial'}.widget`;
    const appTarget = project.getFirstTarget();
    if (!appTarget) return cfg;

    // A second target of type app-extension, so Xcode builds the widget beside
    // the app and embeds the .appex into it.
    const target = project.addTarget(WIDGET_NAME, 'app_extension', WIDGET_NAME, bundleId);
    if (!target) return cfg;

    project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);

    // A group of its own first: `addSourceFile` looks the group up by id, and a
    // name that is not in the project makes the xcode library fall through to a
    // variant-group lookup that does not exist yet.
    const group = project.addPbxGroup([], WIDGET_NAME, WIDGET_NAME);
    for (const file of ['WesaalWidget.swift', 'WidgetSnapshot.swift']) {
      project.addSourceFile(`${WIDGET_NAME}/${file}`, { target: target.uuid }, group.uuid);
    }
    // Cairo, so the card is the app's typography and not the system's. The
    // files are copied beside the sources below and registered here, and the
    // extension's Info.plist lists them under UIAppFonts.
    for (const font of FONT_FILES) {
      project.addResourceFile(`${WIDGET_NAME}/${font}`, { target: target.uuid }, group.uuid);
    }

    const settings = {
      INFOPLIST_FILE: `${WIDGET_NAME}/Info.plist`,
      PRODUCT_BUNDLE_IDENTIFIER: bundleId,
      PRODUCT_NAME: WIDGET_NAME,
      CODE_SIGN_ENTITLEMENTS: `${WIDGET_NAME}/${WIDGET_NAME}.entitlements`,
      IPHONEOS_DEPLOYMENT_TARGET: '16.0',
      SWIFT_VERSION: '5.0',
      SKIP_INSTALL: 'YES',
      TARGETED_DEVICE_FAMILY: '1,2',
      GENERATE_INFOPLIST_FILE: 'NO',
      CURRENT_PROJECT_VERSION: '1',
      MARKETING_VERSION: '1.0',
    };
    for (const [key, value] of Object.entries(settings)) {
      project.addBuildProperty(key, value, target.uuid);
    }

    // Embed the extension inside the app, which is what makes it install.
    project.addBuildPhase(
      [],
      'PBXCopyFilesBuildPhase',
      'Embed Foundation Extensions',
      appTarget.uuid,
      'app_extension',
    );
    return cfg;
  });
}

function withIosSources(config) {
  return withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const from = path.join(cfg.modRequest.projectRoot, IOS_SOURCES);
      const to = path.join(cfg.modRequest.platformProjectRoot, WIDGET_NAME);
      await fs.promises.rm(to, { recursive: true, force: true });
      await fs.promises.cp(from, to, { recursive: true });
      // The same Cairo cuts the app loads, beside the widget's own sources.
      for (const font of FONT_FILES) {
        await fs.promises.cp(
          path.join(cfg.modRequest.projectRoot, FONTS, font),
          path.join(to, font),
          { force: true },
        );
      }
      // The entitlements file names the same App Group the app declares.
      const entitlements = path.join(to, `${WIDGET_NAME}.entitlements`);
      const body = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.application-groups</key>
  <array>
    <string>${APP_GROUP}</string>
  </array>
</dict>
</plist>
`;
      await fs.promises.writeFile(entitlements, body, 'utf8');
      return cfg;
    },
  ]);
}

/** The provider anywhere under the app's java sources. */
function findProvider(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const candidate = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findProvider(candidate);
      if (found) return found;
    } else if (entry.name === 'WesaalWidgetProvider.kt') {
      return candidate;
    }
  }
  return null;
}

function withAndroidWidget(config) {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application) return cfg;
    application.receiver = application.receiver ?? [];
    const already = application.receiver.some(
      (item) => item.$?.['android:name'] === `${cfg.android?.package ?? 'com.gabrwesaal.memorial'}.widget.WesaalWidgetProvider`,
    );
    if (!already) {
      application.receiver.push({
        $: {
          'android:name': `${cfg.android?.package ?? 'com.gabrwesaal.memorial'}.widget.WesaalWidgetProvider`,
          'android:exported': 'true',
          'android:label': '@string/wesaal_widget_label',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/wesaal_widget_info',
            },
          },
        ],
      });
    }
    return cfg;
  });

  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const applicationId = cfg.android?.package;
      if (!applicationId) {
        throw new Error('withWesaalWidget: android.package is required for the widget.');
      }
      const from = path.join(cfg.modRequest.projectRoot, ANDROID_SOURCES);
      const to = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main');
      for (const folder of ['java', 'res']) {
        await fs.promises.cp(path.join(from, folder), path.join(to, folder), {
          recursive: true,
          force: true,
        });
      }

      // Cairo, in the app's font resources; the layout names each weight.
      const fontDir = path.join(to, 'res', 'font');
      await fs.promises.mkdir(fontDir, { recursive: true });
      for (const font of FONT_FILES) {
        await fs.promises.cp(
          path.join(cfg.modRequest.projectRoot, FONTS, font),
          path.join(fontDir, font),
          { force: true },
        );
      }

      // The Kotlin sits in `<package>.widget`, but `R` is generated in the app's
      // own namespace, so both the package line and the R import are written
      // from the real applicationId here rather than trusted to the checked-in
      // file — and the file is moved to that package's folder, so renaming the
      // app's package does not leave the provider in a package it no longer
      // belongs to.
      const javaRoot = path.join(to, 'java');
      const copied = findProvider(javaRoot);
      if (!copied) {
        throw new Error('withWesaalWidget: the widget provider was not copied.');
      }
      const source = await fs.promises.readFile(copied, 'utf8');
      const rewritten = source
        .replace(/^package\s+\S+\s*$/m, `package ${applicationId}.widget`)
        .replace(/^import\s+\S+\.R\s*$/m, `import ${applicationId}.R`);
      if (rewritten === source) {
        throw new Error('withWesaalWidget: could not find the package or R import to rewrite.');
      }
      const wanted = path.join(javaRoot, ...applicationId.split('.'), 'widget');
      await fs.promises.mkdir(wanted, { recursive: true });
      const target = path.join(wanted, 'WesaalWidgetProvider.kt');
      await fs.promises.writeFile(target, rewritten, 'utf8');
      if (path.resolve(target) !== path.resolve(copied)) {
        await fs.promises.rm(path.dirname(copied), { recursive: true, force: true });
      }
      return cfg;
    },
  ]);
}

module.exports = function withWesaalWidget(config) {
  config = withIosWidget(config);
  config = withIosSources(config);
  config = withAndroidWidget(config);
  return config;
};

module.exports.APP_GROUP = APP_GROUP;
module.exports.WIDGET_NAME = WIDGET_NAME;
