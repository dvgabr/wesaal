import type { Gender } from '../utils/text';

export interface RelationshipOption {
  label: string;
  /** The same relationship in English, for the English UI. The stored value stays `label`. */
  labelEn: string;
  /** Gender of the deceased implied by this relationship, if any. */
  gender: Gender | null;
}

/**
 * Picking a relationship sets the pronoun the whole app uses, which is why
 * each option carries the gender it implies. «أخرى» carries none, so the
 * onboarding step asks for it explicitly in that case.
 */
export const RELATIONSHIPS: RelationshipOption[] = [
  { label: 'أب', labelEn: 'father', gender: 'male' },
  { label: 'أم', labelEn: 'mother', gender: 'female' },
  { label: 'أخ', labelEn: 'brother', gender: 'male' },
  { label: 'أخت', labelEn: 'sister', gender: 'female' },
  { label: 'عم', labelEn: "uncle (father's side)", gender: 'male' },
  { label: 'عمة', labelEn: "aunt (father's side)", gender: 'female' },
  { label: 'خال', labelEn: "uncle (mother's side)", gender: 'male' },
  { label: 'خالة', labelEn: "aunt (mother's side)", gender: 'female' },
  { label: 'صديق', labelEn: 'friend (male)', gender: 'male' },
  { label: 'صديقة', labelEn: 'friend (female)', gender: 'female' },
  { label: 'جد', labelEn: 'grandfather', gender: 'male' },
  { label: 'جدة', labelEn: 'grandmother', gender: 'female' },
  { label: 'أخرى', labelEn: 'other', gender: null },
];

export const RELATIONSHIP_LABELS = RELATIONSHIPS.map((item) => item.label);

export function genderForRelationship(label: string | undefined | null): Gender | null {
  if (!label) return null;
  return RELATIONSHIPS.find((item) => item.label === label)?.gender ?? null;
}
