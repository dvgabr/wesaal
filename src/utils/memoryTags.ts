/**
 * The user's own tags on a memory.
 *
 * A tag is whatever the user calls it: «صوته», «المطبخ», «أيام العيد». It is
 * stored as it was typed, but compared folded, so «أمي» and «امي» are one tag
 * and not two chips that look the same. Nothing here touches the fixed
 * categories in `MEMORY_TAGS`; those are the app's five and stay separate.
 */
import type { Memory } from '../store/types';

export const MAX_TAGS_PER_MEMORY = 6;
export const MAX_TAG_LENGTH = 24;

/** The tag as it is stored: one line, no stray spaces, a sane length. */
export function normalizeTag(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LENGTH).trim();
}

/**
 * The form two tags are compared in: no tatweel, alef and hamza folded to one
 * alef, ta marbuta to ha, alef maqsura to ya, and case ignored. It is a key,
 * never shown.
 */
export function tagKey(raw: string): string {
  return raw
    .replace(/\u0640/g, '')
    .replace(/[\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064a')
    .trim()
    .toLocaleLowerCase();
}

/** A typed list, cleaned: trimmed, de-duplicated, capped. Order is kept. */
export function normalizeTags(raw: string[]): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const entry of raw) {
    const tag = normalizeTag(entry);
    if (tag.length === 0) continue;
    const key = tagKey(tag);
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= MAX_TAGS_PER_MEMORY) break;
  }
  return tags;
}

/** Every tag used on these memories, once each, in Arabic alphabetical order. */
export function allTagsOf(memories: Memory[]): string[] {
  const byKey = new Map<string, string>();
  for (const memory of memories) {
    for (const tag of memory.customTags ?? []) {
      const clean = normalizeTag(tag);
      if (clean.length === 0) continue;
      const key = tagKey(clean);
      if (!byKey.has(key)) byKey.set(key, clean);
    }
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'ar'));
}

/** True when the memory carries this tag, however it was typed. */
export function hasTag(memory: Memory, tag: string): boolean {
  const key = tagKey(tag);
  return (memory.customTags ?? []).some((entry) => tagKey(entry) === key);
}
