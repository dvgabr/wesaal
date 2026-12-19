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

/**
 * The relationships the app stores, said the way a card should say them:
 * «أم» becomes «أمي», not «أم». Anything the app does not know, including
 * «أخرى», returns null so the card falls back to the name.
 */
const POSSESSIVE_RELATIONSHIP: Record<string, string> = {
  أب: 'أبي',
  والد: 'والدي',
  والدة: 'والدتي',
  زوج: 'زوجي',
  زوجة: 'زوجتي',
  ابن: 'ابني',
  ابنة: 'ابنتي',
  حفيد: 'حفيدي',
  حفيدة: 'حفيدتي',
  أم: 'أمي',
  أخ: 'أخي',
  أخت: 'أختي',
  عم: 'عمي',
  عمة: 'عمتي',
  خال: 'خالي',
  خالة: 'خالتي',
  صديق: 'صديقي',
  صديقة: 'صديقتي',
  جد: 'جدي',
  جدة: 'جدتي',
};

export function possessiveRelationship(relationship?: string | null): string | null {
  const key = relationship?.trim();
  if (!key) return null;
  return POSSESSIVE_RELATIONSHIP[key] ?? null;
}

/**
 * The relationship the way the person sharing it would say it: «أم» is «أمي»,
 * «أخت» is «أختي». A relationship the app does not know comes back exactly as
 * the user typed it — a possessive invented for their own words would be the
 * app putting words in their mouth.
 */
export function relationshipWithPronoun(relationship?: string | null): string | null {
  const key = relationship?.trim();
  if (!key) return null;
  return POSSESSIVE_RELATIONSHIP[key] ?? key;
}

/**
 * The heading on the card: «دعاء لأمي» — the relationship of the person the
 * card is for, and the name only when the relationship is not one the app
 * knows. A ready-made card («لأبي»، «لمن أحب») carries its own wording.
 */
export function shareCardHeading(input: {
  relationship?: string | null;
  name?: string | null;
  cardLabel?: string | null;
}): string {
  const label = input.cardLabel?.trim();
  if (label) return `دعاء ${label}`;
  const possessive = possessiveRelationship(input.relationship);
  if (possessive) return `دعاء ل${possessive}`;
  const name = input.name?.trim();
  return name ? `دعاء ل${name}` : 'دعاء';
}

/**
 * The date of passing as the card writes it, `dd/mm/yyyy`. Read from the ISO
 * string the store keeps, so no time zone can move it a day either way.
 */
export function shareCardDate(isoDate?: string | null): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate ?? '');
  if (!match) return '';
  const year = match[1] ?? '';
  const month = match[2] ?? '';
  const day = match[3] ?? '';
  return `${day}/${month}/${year}`;
}

/**
 * A ready-made card belongs to a relationship, not to a person, so the date of
 * passing printed on it must be that same relationship's: «لأبي» never carries
 * the date of the user's mother.
 */
const CARD_RELATIONSHIP: Record<string, string> = {
  mother: 'أم',
  father: 'أب',
  brother: 'أخ',
  sister: 'أخت',
};

export function shareCardShowsDate(cardId: string, relationship?: string | null): boolean {
  const wanted = CARD_RELATIONSHIP[cardId];
  const known = relationship?.trim();
  return Boolean(wanted && known && wanted === known);
}
