/**
 * Direction, checked in the source rather than at runtime.
 *
 * The theme used to hand `direction: 'rtl'` to every screen, and
 * react-native-web rejects that property outright: the app printed
 * `Invalid style property of "direction". Did you mean "writingDirection"?`
 * on the device. The property is a native View style and the web build takes
 * its direction from the document root, so the token must carry it on a device
 * and be empty on the web.
 *
 * These checks read the source, because the theme imports react-native and
 * cannot be loaded here.
 *
 * Run with: npx tsx tests/rtl.test.ts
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
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(path);
  }
  return out;
}

/** Source without its comments, so a note about `direction` is not a style. */
const code = (text: string): string =>
  text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sources = [...walk('src'), ...walk('app')];
const theme = code(readFileSync('src/theme/index.ts', 'utf8'));

const declaring = sources.filter((file) => /direction\s*:/.test(code(readFileSync(file, 'utf8'))));
check(
  'the theme is the only place a direction is declared',
  declaring.length === 1 && declaring[0] === 'src/theme/index.ts',
  declaring.join(', '),
);
check('the rtl token is exported', /export const rtl\s*:\s*ViewStyle/.test(theme));
check(
  'the rtl token asks the platform',
  /Platform\.OS === 'web'\s*\?\s*\{\}\s*:\s*\{\s*direction:\s*'rtl'\s*\}/.test(theme),
);
check('a direction is declared once in the theme', (theme.match(/direction\s*:/g) ?? []).length === 1);

// A Text that took the View token would print the same warning on a device.
const offenders: string[] = [];
for (const file of sources) {
  const code = readFileSync(file, 'utf8');
  const tags = code.match(/<Text\b[^<>]*>/g) ?? [];
  for (const tag of tags) {
    if (/\brtl\b/.test(tag)) offenders.push(`${file}: ${tag.trim().slice(0, 60)}`);
  }
}
check('no Text is handed the View-only direction token', offenders.length === 0, offenders.join(' | '));

// Text direction, where it is stated, is stated the way Text accepts it.
const textDirection = sources.filter((file) => /writingDirection:\s*'rtl'/.test(readFileSync(file, 'utf8')));
check('text styles that set a direction use writingDirection', textDirection.length > 0);

// The web build pins the document itself, which is what the empty token relies on.
const rtlUtil = readFileSync('src/utils/rtl.ts', 'utf8');
check('the web document is pinned to rtl', /root\.style\.direction = 'rtl'/.test(rtlUtil) && /setAttribute\('dir', 'rtl'\)/.test(rtlUtil));

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
