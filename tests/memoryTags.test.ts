/**
 * The user's own tags, and a memory marked as a favourite.
 *
 * A tag is typed by hand, so it arrives with stray spaces, a repeated word, a
 * different alef, and sometimes one tag too many. These checks pin what the
 * app stores and what a backup file brings back.
 *
 * Run with: npx tsx tests/memoryTags.test.ts
 */
import {
  MAX_TAGS_PER_MEMORY,
  MAX_TAG_LENGTH,
  allTagsOf,
  hasTag,
  tagCountsOf,
  normalizeTag,
  normalizeTags,
  tagKey,
} from '../src/utils/memoryTags';
import { validateBackupPayload } from '../src/utils/backupSchema';
import { MAX_BOOK_PHOTOS, buildMemoryBookHtml } from '../src/utils/memoryBookHtml';
import { filterByYear, sortByDate, yearsOf } from '../src/utils/memoryTimeline';
import { MAX_AUDIO_MS, formatDuration } from '../src/utils/audio';
import type { Memory } from '../src/store/types';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

// ── one tag ────────────────────────────────────────────────────────────────
check('spaces are collapsed and trimmed', normalizeTag('  أيام   العيد ') === 'أيام العيد');
check('an empty tag is empty', normalizeTag('   ') === '');
check('a long tag is cut to the limit', normalizeTag('ا'.repeat(60)).length === MAX_TAG_LENGTH);
check(
  'two spellings of the same word fold together',
  tagKey('أمي') === tagKey('امي') && tagKey('ذكرى') === tagKey('ذكرا') === false,
);
check('the folding keeps different words apart', tagKey('صوته') !== tagKey('صورته'));

// ── a list of tags ────────────────────────────────────────────────────────
const list = normalizeTags([' صوته ', 'صوته', 'المطبخ', '', '  ', 'أيام العيد']);
check('a repeated tag is kept once', list.length === 3, list.join(' | '));
check('and the first spelling is the one kept', list[0] === 'صوته');
check('empty entries are dropped', !list.includes(''));
const folded = normalizeTags(['أمي', 'امي']);
check('two spellings of one tag become one', folded.length === 1 && folded[0] === 'أمي');
const many = normalizeTags(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
check('a memory keeps at most six tags', many.length === MAX_TAGS_PER_MEMORY);

// ── every tag in the list ────────────────────────────────────────────────
const memory = (id: string, tags: string[], favorite = false): Memory => ({
  id,
  memorialId: 'm1',
  title: id,
  body: '',
  createdAt: '2026-12-01T09:00:00.000Z',
  tag: 'other',
  favorite,
  customTags: tags,
});
const memories = [memory('a', ['صوته', 'المطبخ']), memory('b', ['المطبخ', 'أيام العيد'])];
const tags = allTagsOf(memories);
check('each tag appears once across the memories', tags.length === 3, tags.join(' | '));
check('and the list is sorted in Arabic', tags.join('|') === [...tags].sort((x, y) => x.localeCompare(y, 'ar')).join('|'));
check('a memory matches its tag however it was typed', hasTag(memory('c', ['أمي']), 'امي'));
check('and does not match another tag', !hasTag(memory('d', ['أمي']), 'أبيه'));
check('a memory with no tags matches nothing', !hasTag(memory('e', []), 'أي شيء'));

// ── the filter rail's counts ─────────────────────────────────────────────
const counted = tagCountsOf([memory('a', ['صوته', 'المطبخ']), memory('b', ['المطبخ']), memory('c', [])]);
check('a tag counts every memory that carries it', counted.find((e) => e.tag === 'المطبخ')?.count === 2, JSON.stringify(counted));
check('a tag on one memory counts once', counted.find((e) => e.tag === 'صوته')?.count === 1);
check('a memory with no tags adds no tag to the rail', counted.length === 2, JSON.stringify(counted));
check('the same tag twice on one memory counts once', tagCountsOf([memory('d', ['أمي', 'امي'])]).length === 1);
check('the rail lists the same tags the cards print', counted.map((e) => e.tag).join('|') === allTagsOf([memory('a', ['صوته', 'المطبخ']), memory('b', ['المطبخ']), memory('c', [])]).join('|'));

// ── through a backup file ────────────────────────────────────────────────
const payload = {
  app: 'dhikra',
  schemaVersion: 1,
  exportedAt: '2026-12-18T10:00:00.000Z',
  state: {
    onboardingCompleted: true,
    user: { name: 'أحمد', gender: 'male' },
    memorials: [
      {
        id: 'm1',
        name: 'فاطمة',
        relationship: 'أم',
        gender: 'female',
        dateOfDeath: '2024-11-29',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    activeMemorialId: 'm1',
    tasbihByMemorial: { m1: { session: 0, overall: 0 } },
    memories: [
      {
        id: 'x1',
        memorialId: 'm1',
        title: 'صوته',
        body: 'كان يفتح النافذة',
        createdAt: '2026-12-01T09:00:00.000Z',
        tag: 'moment',
        favorite: true,
        customTags: [' صوته ', 'صوته', 'المطبخ'],
      },
      {
        id: 'x2',
        memorialId: 'm1',
        title: 'قديمة',
        body: 'من غير وسوم',
        createdAt: '2026-11-01T09:00:00.000Z',
        tag: 'other',
      },
    ],
    letters: [],
    sadaqah: [],
    duaFavorites: {},
    readTotal: 0,
    readById: {},
    notifications: { enabled: true, thresholdDays: 2, permission: 'granted' },
    theme: 'light',
    lastOpenedAt: null,
    remembranceDays: {},
  },
};

const restored = validateBackupPayload(payload);
check('a file with favourites and tags validates', restored.ok, restored.ok ? '' : restored.errors.join(' | '));
if (restored.ok) {
  const [first, second] = restored.value.state.memories;
  check('the favourite mark survives the file', first?.favorite === true);
  check('the tags survive, cleaned', first?.customTags?.join(' | ') === 'صوته | المطبخ');
  check('a memory written before tags restores with none', second?.favorite === false && (second?.customTags ?? []).length === 0);
}

// ── browsing by date ──────────────────────────────────────────────────────
const dated = [
  { ...memory('old', []), createdAt: '2024-03-02T09:00:00.000Z' },
  { ...memory('new', []), createdAt: '2026-12-01T09:00:00.000Z' },
  { ...memory('mid', []), createdAt: '2026-01-15T09:00:00.000Z' },
];
check('the years come back newest first, once each', yearsOf(dated).join(',') === '2026,2024');
check('a year narrows the list', filterByYear(dated, 2026).map((m) => m.id).join(',') === 'new,mid');
check('every year keeps everything', filterByYear(dated, null).length === 3);
check('a year with nothing in it is empty', filterByYear(dated, 2020).length === 0);
check(
  'newest first is the default order',
  sortByDate(dated, 'newest').map((m) => m.id).join(',') === 'new,mid,old',
);
check('and the other end is one tap away', sortByDate(dated, 'oldest').map((m) => m.id).join(',') === 'old,mid,new');
check('sorting does not change the list it was given', dated.map((m) => m.id).join(',') === 'old,new,mid');

// ── the memory book page ─────────────────────────────────────────────────
const book = buildMemoryBookHtml({
  memorial: {
    id: 'm1',
    name: 'فاطمة',
    relationship: 'أم',
    gender: 'female',
    dateOfDeath: '2024-11-29',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  memories: [
    { ...memory('x1', ['صوته']), title: 'صوته <script>alert(1)</script>', body: 'سطر\nوسطر', favorite: true },
    { ...memory('x2', []), title: '', body: 'بلا عنوان' },
  ],
  userName: 'أحمد',
  printedOn: '19/12/2026',
  format: (value) => String(value),
  photos: { x1: 'data:image/jpeg;base64,AAAA' },
});
check('the page is right to left and Arabic', book.includes('dir="rtl"') && book.includes('lang="ar"'));
check('every memory is on the page', (book.match(/<article class="memory">/g) ?? []).length === 2);
check('a memory title is escaped, not markup', book.includes('&lt;script&gt;') && !book.includes('<script>'));
check('a line break in the body stays a line break', book.includes('سطر<br />وسطر'));
check('a favourite is marked', book.includes('memory-star'));
check('a photo goes in when there is one', book.includes('data:image/jpeg;base64,AAAA'));
check('and the person and the date are on the cover', book.includes('دفتر ذكريات فاطمة') && book.includes('19/12/2026'));
check('the count of memories is written', book.includes('2 ذكريات'));
check('the book caps how many photos it carries', MAX_BOOK_PHOTOS === 12);

// ── how long a voice note is ─────────────────────────────────────────────
check('a short note reads m:ss', formatDuration(9_000) === '0:09');
check('a minute and a quarter reads 1:15', formatDuration(75_000) === '1:15');
check('the seconds are padded', formatDuration(65_000) === '1:05');
check('a note never reads a negative time', formatDuration(-5_000) === '0:00');
check('the digits go through the formatter', formatDuration(75_000, (v) => `[${v}]`) === '[1]:[15]');
check('the cap is five minutes', MAX_AUDIO_MS === 300_000);

run();
function run() {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log('FAIL:', failure);
  if (failures.length > 0) process.exit(1);
}
