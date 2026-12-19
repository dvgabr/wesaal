/**
 * A card made from the user's own text: a prayer they wrote, a line they
 * copied, something they want to send as a picture.
 *
 * Nothing here reads a memorial: the text is the whole content, and the only
 * rules are that it is trimmed, that it fits on a card, and that an empty card
 * cannot be shared.
 */

/** As much as a card can hold at a readable size; the card shrinks its type, it does not clip. */
export const MAX_TEXT_CARD = 400;

/** What the card is called when the user gave it no title. */
export const DEFAULT_TEXT_CARD_TITLE = 'كارت';

/** The text as the card will draw it: no leading or trailing whitespace, never longer than the card. */
export function normalizeCardText(input: string): string {
  return input.trim().slice(0, MAX_TEXT_CARD);
}

/** The title as the card will draw it: the user's own words, or «كارت». */
export function cardTextTitle(title: string): string {
  const trimmed = title.trim().slice(0, 60);
  return trimmed.length > 0 ? trimmed : DEFAULT_TEXT_CARD_TITLE;
}

/** An empty card is not a card: the share button stays off until there is something to say. */
export function canShareCardText(input: string): boolean {
  return normalizeCardText(input).length > 0;
}

/** The card as plain text, for copying or for a device that cannot take a picture. */
export function cardTextAsPlainText(title: string, text: string): string {
  const body = normalizeCardText(text);
  if (!body) return '';
  const heading = cardTextTitle(title);
  return heading === DEFAULT_TEXT_CARD_TITLE ? body : `${heading}\n\n${body}`;
}
