/**
 * What a shared dua says, kept free of React Native so it can be tested
 * without a device.
 */
export const SHARE_BRAND = 'وصال';
export const SHARE_SLOGAN = 'حتى لا ينقطع أثرهم';
export const SHARE_COPYRIGHT = '© وصال';

/**
 * The prayer, its reference when it has one, and the app's copyright, so text
 * that travels keeps its source.
 */
export function composeShareText(text: string, source?: string): string {
  return [text, source, `${SHARE_BRAND} · ${SHARE_COPYRIGHT}`]
    .filter((part): part is string => Boolean(part))
    .join('\n\n');
}
