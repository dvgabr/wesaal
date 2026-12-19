/**
 * Nothing sits under the phone's navigation bar.
 *
 * A sheet anchored to the bottom of the screen (its overlay ends with
 * `flex-end`) draws its buttons at the very bottom, where Android's navigation
 * bar and the iPhone's home indicator live. One of them did, on a real phone,
 * and the last row of buttons came out half hidden. These checks read the
 * source: every bottom-anchored sheet has to ask for the bottom inset.
 *
 * Run with: npx tsx tests/safeArea.test.ts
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

const sources = [...walk('src'), ...walk('app')];
const sheets = sources.filter((file) => /justifyContent:\s*'flex-end'/.test(readFileSync(file, 'utf8')));

check('there are bottom-anchored sheets to check', sheets.length >= 4, `${sheets.length}`);
for (const file of sheets) {
  const source = readFileSync(file, 'utf8');
  check(`${file} clears the bottom inset`, /insets\.bottom/.test(source));
}

// The reading pages run to the bottom of the screen too: their last card has to
// clear the same bar.
const page = readFileSync('src/components/SettingsPage.tsx', 'utf8');
check('the reading pages clear the bottom inset', /insets\.bottom/.test(page));

run();
function run() {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log('FAIL:', failure);
  if (failures.length > 0) process.exit(1);
}
