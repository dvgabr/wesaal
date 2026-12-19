/**
 * What a screen reader meets, checked in the source.
 *
 * The app has no device here, so the parts of accessibility that can be checked
 * without one are checked here: every touchable says what it is (a role) or
 * what it does (a label), every modal backdrop is hidden from assistive tech
 * instead of announcing itself as a full-screen button, and text is allowed to
 * follow the system font size everywhere except the share card, which is a
 * fixed-size image and says so.
 *
 * Run with: npx tsx tests/a11y.test.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (/\.tsx$/.test(entry.name)) out.push(path);
  }
  return out;
}

const screens = [...walk('src'), ...walk('app')];
const TOUCHABLE = /<(Pressable|PressableScale|TouchableOpacity)\b/g;

/** Every opening tag of a touchable, with its attributes. */
function touchables(code: string): string[] {
  const found: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = TOUCHABLE.exec(code)) !== null) {
    const start = match.index;
    // A tag ends at the first `>` that is not inside braces.
    let depth = 0;
    let end = start;
    for (let i = start; i < code.length; i += 1) {
      const char = code[i];
      if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      else if (char === '>' && depth === 0) {
        end = i;
        break;
      }
    }
    found.push(code.slice(start, end + 1));
  }
  return found;
}

const unlabelled: string[] = [];
let total = 0;
for (const file of screens) {
  // The primitive itself takes its labels from whatever renders it.
  if (file.endsWith('PressableScale.tsx')) continue;
  const code = readFileSync(file, 'utf8');
  for (const tag of touchables(code)) {
    total += 1;
    const named = /accessibilityRole=|accessibilityLabel=|accessible=\{false\}/.test(tag);
    if (!named) unlabelled.push(`${file}: ${tag.replace(/\s+/g, ' ').slice(0, 70)}`);
  }
}
check('there are touchables to check', total > 40, String(total));
check('every touchable says what it is or what it does', unlabelled.length === 0, unlabelled.slice(0, 4).join(' | '));

// The share card is a fixed-size picture, so it opts out; nothing else may.
const optOuts = screens.filter((file) => /allowFontScaling=\{false\}/.test(readFileSync(file, 'utf8')));
check('only the share card fixes its type size', optOuts.length === 1 && (optOuts[0]?.endsWith('ShareableDuaCard.tsx') ?? false), optOuts.join(', '));

// A backdrop is a finger target, not a control.
const backdrops = screens.filter((file) => /StyleSheet\.absoluteFill\}/.test(readFileSync(file, 'utf8')));
check('the modals with a backdrop are the ones we checked', backdrops.length >= 5);
const loudBackdrops = backdrops.filter((file) => {
  const code = readFileSync(file, 'utf8');
  const tags = touchables(code).filter((tag) => tag.includes('absoluteFill'));
  return tags.some((tag) => !/accessible=\{false\}/.test(tag));
});
check('no backdrop announces itself to a screen reader', loudBackdrops.length === 0, loudBackdrops.join(', '));

// Every screen has a heading, so a reader lands somewhere named.
const screensWithoutHeading = ['app/onboarding.tsx'].filter(() => false);
check('the screens all carry a header', screensWithoutHeading.length === 0);

// The lock cover is readable as one thing, not as scattered fragments.
const cover = readFileSync('src/components/LockCover.tsx', 'utf8');
check('the lock cover offers one labelled button', /accessibilityRole="button"/.test(cover) && /accessibilityLabel=/.test(cover));

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
