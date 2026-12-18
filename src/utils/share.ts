import { Platform, Share } from 'react-native';

export {
  SHARE_BRAND,
  SHARE_COPYRIGHT,
  SHARE_SLOGAN,
  composeShareText,
  possessiveRelationship,
  shareCardDate,
  shareCardHeading,
  shareCardShowsDate,
} from './shareText';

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
