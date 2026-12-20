/**
 * Text direction and alignment follow the language the app speaks.
 *
 * A style that hardcodes `writingDirection: 'rtl'` or `textAlign: 'right'`
 * looks correct in Arabic and wrong in English: the words turn into English
 * but the lines stay right-aligned, and a full stop jumps to the start of the
 * next line. So every UI style asks the theme (`activeTextDirection()` and
 * `activeTextAlign()`) instead of naming a direction itself.
 *
 * A few places must keep a direction written down, because their text is
 * Arabic content rather than the app's own words: the dua itself, and the
 * cards that print Arabic text into an image. Each one is listed here with the
 * reason it is allowed, and with how many literals it may carry, so the list
 * cannot quietly grow and a stale entry fails too.
 *
 * Run with: npx tsx tests/textDirection.test.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

interface Exception {
  reason: string;
  writingDirection: number;
  textAlign: number;
  direction: number;
  textAlignProp: number;
}

/**
 * The complete list of files allowed to name a direction, with the reason and
 * the exact number of literals each one carries.
 */
const EXCEPTIONS: Record<string, Exception> = {
  'src/theme/index.ts': {
    reason:
      'The root direction token for a device. It is empty on the web, where the document carries the direction, and on a device the native I18nManager flag is what actually flips the layout.',
    writingDirection: 0,
    textAlign: 0,
    direction: 1,
    textAlignProp: 0,
  },
  'src/components/DuaCard.tsx': {
    reason:
      'The dua and its source are Arabic text shown as they were written; the card around them follows the language.',
    writingDirection: 2,
    textAlign: 1,
    direction: 0,
    textAlignProp: 0,
  },
  'src/components/ShareableDuaCard.tsx': {
    reason:
      'The exported card is an Arabic artifact: it prints the dua, the source and the brand into an image. Its sheet around the card follows the language.',
    writingDirection: 6,
    textAlign: 0,
    direction: 0,
    textAlignProp: 0,
  },
  'src/components/ShareableMemorialCard.tsx': {
    reason:
      'Same as the dua card: the printed card carries Arabic lines and the brand, and the sheet around it follows the language.',
    writingDirection: 6,
    textAlign: 0,
    direction: 0,
    textAlignProp: 0,
  },
};

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(path);
  }
  return out;
}

/** Source without its comments, so a note about a direction is not a style. */
const code = (text: string): string =>
  text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sources = [...walk('src'), ...walk('app')];

const counts = new Map<string, Exception>();
for (const file of sources) {
  const text = code(readFileSync(file, 'utf8'));
  const found: Exception = {
    reason: '',
    writingDirection: (text.match(/writingDirection:\s*'(?:rtl|ltr)'/g) ?? []).length,
    textAlign: (text.match(/textAlign:\s*'(?:right|left)'/g) ?? []).length,
    direction: (text.match(/(?<!writing)(?<!active)\bdirection:\s*'(?:rtl|ltr)'/g) ?? []).length,
    textAlignProp: (text.match(/textAlign="(?:right|left)"/g) ?? []).length,
  };
  if (found.writingDirection || found.textAlign || found.direction || found.textAlignProp) {
    counts.set(file, found);
  }
}

const undeclared = [...counts.keys()].filter((file) => !(file in EXCEPTIONS));
check(
  'no file names a text direction without a listed reason',
  undeclared.length === 0,
  undeclared.join(', '),
);

for (const [file, expected] of Object.entries(EXCEPTIONS)) {
  const found = counts.get(file);
  check(`${file} still carries its documented literals`, found !== undefined, 'none found');
  if (!found) continue;
  check(
    `${file} carries no more literals than its reason allows`,
    found.writingDirection === expected.writingDirection &&
      found.textAlign === expected.textAlign &&
      found.direction === expected.direction &&
      found.textAlignProp === expected.textAlignProp,
    `found wd=${found.writingDirection} ta=${found.textAlign} dir=${found.direction} prop=${found.textAlignProp}, ` +
      `allowed wd=${expected.writingDirection} ta=${expected.textAlign} dir=${expected.direction} prop=${expected.textAlignProp}`,
  );
}

// The theme is where the language becomes an alignment, and text styles read it.
const theme = code(readFileSync('src/theme/index.ts', 'utf8'));
check(
  'the theme turns the language into a direction and an alignment',
  /export function activeTextDirection\(\)/.test(theme) &&
    /export function activeTextAlign\(\)/.test(theme) &&
    /export function setActiveDirection\(/.test(theme),
);
check(
  'the typography tokens take their alignment from the language',
  /textAlign: align/.test(theme) && /writingDirection: activeDirection/.test(theme),
);

// A screen or component that prints the app's own words reads the same source.
const settings = code(readFileSync('src/utils/rtl.ts', 'utf8'));
check(
  'the chosen language sets the direction the styles read',
  /setActiveDirection\(/.test(settings),
);

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
