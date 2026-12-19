/**
 * The bridge to the native widget.
 *
 * It is deliberately forgiving: the widget is an optional extra, so a build
 * without it (the web build, Expo Go, a device where prebuild never ran) simply
 * gets nothing. A failure here must never break the app.
 *
 * iOS goes through the small Expo module in `modules/wesaal-widget`, which
 * writes into the shared App Group. Android has no module to load: the app
 * writes one JSON file into its own files directory and the widget provider
 * reads it from there, so nothing has to be registered or linked.
 */
import { File, Paths } from 'expo-file-system';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

import type { WidgetSnapshot } from './widgetSnapshot';

interface WesaalWidgetNativeModule {
  setSnapshot: (json: string) => void;
  clearSnapshot: () => void;
}

const nativeModule =
  Platform.OS === 'web' || Platform.OS === 'android'
    ? null
    : requireOptionalNativeModule<WesaalWidgetNativeModule>('WesaalWidget');

/** The file the Android provider reads; its name is the contract. */
export const ANDROID_SNAPSHOT_FILE = 'wesaal-widget.json';

/** Whether this build actually carries a widget the app can feed. */
export const widgetBridgeAvailable = nativeModule !== null || Platform.OS === 'android';

function androidSnapshot(): File | null {
  try {
    return new File(Paths.document, ANDROID_SNAPSHOT_FILE);
  } catch {
    return null;
  }
}

/** Hands the widget its next snapshot. Returns false when there is no widget. */
export function pushWidgetSnapshot(snapshot: WidgetSnapshot): boolean {
  if (Platform.OS === 'android') {
    const file = androidSnapshot();
    if (!file) return false;
    try {
      file.write(JSON.stringify(snapshot));
      return true;
    } catch {
      return false;
    }
  }
  if (!nativeModule) return false;
  try {
    nativeModule.setSnapshot(JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

/** Used when the memorial is deleted, so the widget does not keep a name. */
export function clearWidgetSnapshot(): boolean {
  if (Platform.OS === 'android') {
    const file = androidSnapshot();
    if (!file) return false;
    try {
      if (file.exists) file.delete();
      return true;
    } catch {
      return false;
    }
  }
  if (!nativeModule) return false;
  try {
    nativeModule.clearSnapshot();
    return true;
  } catch {
    return false;
  }
}
