/**
 * The small facts about a voice note that do not need a device: how long it is,
 * written the way the rest of the app writes numbers, and how long a note may
 * get before the app stops it.
 */
export const MAX_AUDIO_MS = 5 * 60 * 1000;

/** `m:ss` in the user's digits: 75 000 ms is «1:15». */
export function formatDuration(
  ms: number,
  format: (value: number | string) => string = String,
): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${format(minutes)}:${format(seconds.toString().padStart(2, '0'))}`;
}

/**
 * Takes a recording off the device.
 *
 * A voice note is a file; deleting the memory that points at it has to delete
 * the file too, or the phone fills up with recordings nothing can play. A file
 * that is already gone is not an error.
 */
export async function removeAudioFile(uri: string | null | undefined): Promise<void> {
  if (!uri) return;
  try {
    const FileSystem = await import('expo-file-system/legacy');
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Nothing to do: the row is the record, and it is going either way.
  }
}
