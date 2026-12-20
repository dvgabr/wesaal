/**
 * The memory book on a device: photos into the page, the page into a PDF, the
 * PDF into the share sheet.
 *
 * The page itself is built in `memoryBookHtml.ts`, which is pure and tested.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { translate, type Language } from '../i18n/strings';
import type { Memory } from '../store/types';
import { MAX_BOOK_PHOTOS, buildMemoryBookHtml, type MemoryBookInput } from './memoryBookHtml';

export { buildMemoryBookHtml, MAX_BOOK_PHOTOS, type MemoryBookInput };

async function readPhotos(memories: Memory[]): Promise<Record<string, string>> {
  const photos: Record<string, string> = {};
  let taken = 0;
  for (const memory of memories) {
    if (taken >= MAX_BOOK_PHOTOS) break;
    const uri = memory.imageUri;
    if (!uri) continue;
    try {
      // The legacy module is the one with a plain base64 read in this SDK.
      const FileSystem = await import('expo-file-system/legacy');
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      photos[memory.id] = `data:image/jpeg;base64,${base64}`;
      taken += 1;
    } catch {
      // A photo that cannot be read is left out; the words still print.
    }
  }
  return photos;
}

/**
 * Makes the PDF and opens the share sheet with it.
 *
 * On the web there is no system PDF printer behind this, so it says so instead
 * of failing silently.
 */
export async function exportMemoryBook(
  input: Omit<MemoryBookInput, 'photos'>,
  language: Language = 'ar',
): Promise<{
  ok: boolean;
  message: string;
}> {
  if (Platform.OS === 'web') {
    return { ok: false, message: translate(language, 'memoryBook.webOnly') };
  }
  try {
    const photos = await readPhotos(input.memories);
    const html = buildMemoryBookHtml({ ...input, photos });
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: translate(language, 'memoryBook.shareTitle'),
      });
      return { ok: true, message: translate(language, 'memoryBook.ready') };
    }
    return { ok: true, message: translate(language, 'memoryBook.saved', { uri }) };
  } catch {
    return { ok: false, message: translate(language, 'memoryBook.failed') };
  }
}
