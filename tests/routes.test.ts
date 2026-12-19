/**
 * Every screen belongs to one of the two guard groups.
 *
 * The root layout keeps two lists: what a new user may see (onboarding) and
 * what a user who has finished it may see. A route that is in neither list is
 * still reachable, and the router opens the first route it can find when the
 * current one is guarded off — which is how a first launch came to open Help
 * instead of onboarding. These checks read the layout source, because it
 * imports react-native and cannot be loaded here.
 *
 * Run with: npx tsx tests/routes.test.ts
 */
import { readFileSync, readdirSync } from 'node:fs';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const layout = readFileSync('app/_layout.tsx', 'utf8');

/** Every screen file under app/, at any depth, as the name the layout uses. */
function routeFiles(dir = 'app', prefix = ''): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      // A group like (tabs) is declared once, as the group itself.
      if (/^\(.+\)$/.test(entry.name)) continue;
      routes.push(...routeFiles(`${dir}/${entry.name}`, `${prefix}${entry.name}/`));
      continue;
    }
    if (!entry.name.endsWith('.tsx') || entry.name === '_layout.tsx') continue;
    routes.push(`${prefix}${entry.name.replace(/\.tsx$/, '')}`);
  }
  return routes;
}

const screens = routeFiles();

const declared = new Set(
  [...(layout.match(/<Stack\.Screen name="([^"]+)"/g) ?? [])].map((line) => line.split('"')[1]),
);

check('the layout declares the tabs group', declared.has('(tabs)'));
for (const screen of screens) {
  check(`the layout declares the "${screen}" screen`, declared.has(screen));
}

const onboardingAt = layout.indexOf('name="onboarding"');
const doneAt = layout.indexOf('guard={onboardingCompleted}');
check('onboarding is declared', onboardingAt > 0);
check('onboarding sits under the not-finished guard', onboardingAt < doneAt);
check('the app itself sits under the finished guard', layout.indexOf('name="(tabs)"') > doneAt);

for (const screen of ['about', 'help', 'privacy', 'settings', 'backup']) {
  const at = layout.indexOf(`name="${screen}"`);
  check(`"${screen}" sits under the finished guard`, at > doneAt, `at ${at}, guard at ${doneAt}`);
}

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
