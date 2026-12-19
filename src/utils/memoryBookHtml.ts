/**
 * The memory book as one self-contained HTML page.
 *
 * Pure on purpose: no device, no modules, no reading of files. The device half
 * that turns this page into a PDF is `memoryBook.ts`, and this half is what the
 * tests can check — the right-to-left layout, the escaping of a memory's own
 * words, and what a book looks like with photos and without.
 */
import { MEMORY_TAGS, type Memorial, type Memory } from '../store/types';

/** At most this many photos go into one book; the rest stay on the device. */
export const MAX_BOOK_PHOTOS = 12;

export interface MemoryBookInput {
  memorial: Memorial | null;
  memories: Memory[];
  userName: string;
  /** The day the book was made, already written the way the app writes dates. */
  printedOn: string;
  /** Formats a figure the way the user reads numbers (٠١٢٣ or 0123). */
  format?: (value: number | string) => string;
  /** Memory id -> data URI, for the photos that fit in the file. */
  photos?: Record<string, string>;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function formatDate(iso: string, format: (value: number | string) => string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '';
  const date = new Date(parsed);
  return format(`${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`);
}

/** One page, right to left, with a cover and then a memory per block. */
export function buildMemoryBookHtml(input: MemoryBookInput): string {
  const format = input.format ?? ((value: number | string) => String(value));
  const who = input.memorial?.name?.trim() || 'من تحب';
  const relationship = input.memorial?.relationship?.trim() || '';
  const count = input.memories.length;

  const memories = input.memories
    .map((memory) => {
      const tags = (memory.customTags ?? []).map((tag) => escapeHtml(tag));
      const category = MEMORY_TAGS.find((item) => item.key === memory.tag)?.label;
      const chips = [category, ...tags].filter(Boolean).join(' · ');
      const photo = input.photos?.[memory.id];
      return `<article class="memory">
        <div class="memory-head">
          <span class="memory-date">${escapeHtml(formatDate(memory.createdAt, format))}</span>
          ${memory.favorite ? '<span class="memory-star">★</span>' : ''}
        </div>
        ${memory.title.trim() ? `<h2>${escapeHtml(memory.title)}</h2>` : ''}
        ${chips ? `<p class="memory-tags">${escapeHtml(chips)}</p>` : ''}
        ${photo ? `<img class="memory-photo" src="${photo}" alt="" />` : ''}
        <p class="memory-body">${escapeHtml(memory.body).replace(/\n/g, '<br />')}</p>
      </article>`;
    })
    .join('\n');

  return `<!doctype html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8" />
<title>دفتر ذكريات ${escapeHtml(who)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Cairo', 'Amiri', 'Noto Naskh Arabic', 'Geeza Pro', serif;
    color: #22302b;
    background: #ffffff;
    text-align: right;
  }
  .cover { padding-bottom: 14mm; border-bottom: 1px solid #d8cfae; margin-bottom: 10mm; }
  .brand { font-size: 11pt; letter-spacing: 2px; color: #8a7b3f; }
  .cover h1 { font-size: 26pt; margin: 6mm 0 2mm; line-height: 1.35; }
  .cover p { margin: 0; font-size: 11pt; color: #5a665f; line-height: 1.9; }
  .memory { page-break-inside: avoid; padding: 6mm 0; border-bottom: 1px solid #eee6cf; }
  .memory-head { display: flex; justify-content: space-between; font-size: 9.5pt; color: #8a7b3f; }
  .memory h2 { font-size: 14pt; margin: 2mm 0 1mm; line-height: 1.6; }
  .memory-tags { font-size: 9pt; color: #7a857e; margin: 0 0 2mm; }
  .memory-body { font-size: 11.5pt; line-height: 2; margin: 0; color: #33403a; }
  .memory-photo { width: 100%; max-height: 95mm; object-fit: cover; border-radius: 4mm; margin: 2mm 0; }
  footer { margin-top: 10mm; font-size: 9pt; color: #8a8f8b; text-align: center; }
</style>
</head>
<body>
  <header class="cover">
    <div class="brand">وصال</div>
    <h1>دفتر ذكريات ${escapeHtml(who)}</h1>
    <p>${relationship ? `${escapeHtml(relationship)} · ` : ''}${escapeHtml(format(count))} ${
      count === 1 ? 'ذكرى' : 'ذكريات'
    } · ${escapeHtml(input.userName)}</p>
    <p>${escapeHtml(input.printedOn)}</p>
  </header>
  ${memories}
  <footer>اللهم اجعلها في ميزان حسناتهم، واجمعنا بهم في جنات النعيم.</footer>
</body>
</html>`;
}
