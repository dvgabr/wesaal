import type { Gender } from '../utils/text';

export interface RelationshipOption {
  label: string;
  /** Gender of the deceased implied by this relationship, if any. */
  gender: Gender | null;
}

/**
 * Picking a relationship sets the pronoun the whole app uses, which is why
 * each option carries the gender it implies. «أخرى» carries none, so the
 * onboarding step asks for it explicitly in that case.
 */
export const RELATIONSHIPS: RelationshipOption[] = [
  { label: 'أب', gender: 'male' },
  { label: 'أم', gender: 'female' },
  { label: 'أخ', gender: 'male' },
  { label: 'أخت', gender: 'female' },
  { label: 'عم', gender: 'male' },
  { label: 'عمة', gender: 'female' },
  { label: 'خال', gender: 'male' },
  { label: 'خالة', gender: 'female' },
  { label: 'صديق', gender: 'male' },
  { label: 'صديقة', gender: 'female' },
  { label: 'جد', gender: 'male' },
  { label: 'جدة', gender: 'female' },
  { label: 'أخرى', gender: null },
];

export const RELATIONSHIP_LABELS = RELATIONSHIPS.map((item) => item.label);

export function genderForRelationship(label: string | undefined | null): Gender | null {
  if (!label) return null;
  return RELATIONSHIPS.find((item) => item.label === label)?.gender ?? null;
}
