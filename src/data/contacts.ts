/**
 * Who to write to, and where.
 *
 * Kept as data rather than typed into a screen, so the same four ways to reach
 * him are used by every screen that offers them and a test can pin the exact
 * links. The WhatsApp link is the documented username form (`wa.me/<name>`),
 * which opens the chat without putting a phone number in the URL.
 */
export const SUPPORT_CONTACTS = {
  whatsappHandle: 'ahmdgbr',
  phone: '+201120223494',
  email: 'ahmdgabrr@gmail.com',
  linkedinHandle: 'dvgabr',
} as const;

export const SUPPORT_LINKS = {
  whatsapp: `https://wa.me/${SUPPORT_CONTACTS.whatsappHandle}`,
  call: `tel:${SUPPORT_CONTACTS.phone}`,
  email: `mailto:${SUPPORT_CONTACTS.email}`,
  linkedin: `https://www.linkedin.com/in/${SUPPORT_CONTACTS.linkedinHandle}`,
} as const;

/**
 * Why the app exists, in his own words. Only the spelling of one verb was set
 * right for print («وأسكنها» rather than «واسكتنها»); nothing else changed.
 */
export const DEDICATION =
  'صدقة جارية عن أمي وحبيبة قلبي إحسان محمد إبراهيم، رحمها الله وأسكنها فسيح جناته.';
