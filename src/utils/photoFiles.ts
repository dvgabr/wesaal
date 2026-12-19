/**
 * Reading and writing a memory's photo, as bytes.
 *
 * Kept apart from `photoBackup.ts` so the arithmetic stays testable: this file
 * is the only one that touches the file system, and it is the only one that has
 * to be believed on a device.
 *
 * On the web there is no app directory to read from and a picked picture is a
 * blob URL, so photos are reported as unavailable rather than silently dropped:
 * the screen says the photo travels on the phone only.
 */
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

export const photosAvailable = Platform.OS !== 'web';

/** The folder restored photos are written into, inside the app's own storage. */
const PHOTOS_DIR = `${FileSystem.documentDirectory ?? ''}memories/`;

/** `image/jpeg` for a `.jpg` path, and so on; a guess, but a stable one. */
export function photoMimeFromUri(uri: string): string {
  const clean = uri.split('?')[0] ?? uri;
  const extension = clean.slice(clean.lastIndexOf('.') + 1).toLowerCase();
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'heic' || extension === 'heif') return 'image/heic';
  if (extension === 'gif') return 'image/gif';
  return 'image/jpeg';
}

export function photoExtension(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/heic') return 'heic';
  if (mime === 'image/gif') return 'gif';
  return 'jpg';
}

/** The file's size in bytes, or null when it cannot be read. */
export async function photoSize(uri: string): Promise<number | null> {
  if (!photosAvailable) return null;
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) return null;
    const size = (info as { size?: number }).size;
    return typeof size === 'number' && Number.isFinite(size) ? size : null;
  } catch {
    return null;
  }
}

/** The file's bytes as base64, or null when it cannot be read. */
export async function readPhotoBase64(uri: string): Promise<string | null> {
  if (!photosAvailable) return null;
  try {
    return await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  } catch {
    return null;
  }
}

/**
 * Writes a restored photo into the app's own folder and returns the new path.
 * A restored backup must not point at a path that belonged to another phone.
 */
export async function savePhotoBase64(memoryId: string, mime: string, data: string): Promise<string | null> {
  if (!photosAvailable) return null;
  try {
    await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true }).catch(() => undefined);
    const uri = `${PHOTOS_DIR}${memoryId}.${photoExtension(mime)}`;
    await FileSystem.writeAsStringAsync(uri, data, { encoding: FileSystem.EncodingType.Base64 });
    return uri;
  } catch {
    return null;
  }
}
