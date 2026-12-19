/**
 * The bridge to the native widget.
 *
 * It is deliberately forgiving: the widget is an optional extra, so a build
 * without it (the web build, Expo Go, a device where prebuild never ran) simply
 * gets nothing. A failure here must never break the app.
 */
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

import type { WidgetSnapshot } from './widgetSnapshot';

interface WesaalWidgetNativeModule {
  setSnapshot: (json: string) => void;
  clearSnapshot: () => void;
}

const nativeModule =
  Platform.OS === 'web'
    ? null
    : requireOptionalNativeModule<WesaalWidgetNativeModule>('WesaalWidget');

/** Whether this build actually carries the widget bridge. */
export const widgetBridgeAvailable = nativeModule !== null;

/** Hands the widget its next snapshot. Returns false when there is no widget. */
export function pushWidgetSnapshot(snapshot: WidgetSnapshot): boolean {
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
  if (!nativeModule) return false;
  try {
    nativeModule.clearSnapshot();
    return true;
  } catch {
    return false;
  }
}
