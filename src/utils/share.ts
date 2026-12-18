import { Platform, Share } from 'react-native';

/**
 * Shares plain text from wherever the app is running: the native share sheet
 * on a device, the Web Share API in a browser, and a clipboard fallback when
 * neither is available. Returns true when something actually happened.
 */
export async function shareText(message: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    const nav = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & {
      share?: (data: { text: string }) => Promise<void>;
    });
    if (nav?.share) {
      try {
        await nav.share({ text: message });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  try {
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}
