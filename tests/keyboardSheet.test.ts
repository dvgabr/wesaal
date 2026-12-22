/**
 * A sheet with text fields has to survive the keyboard.
 *
 * The memory editor once collapsed to nothing the moment the keyboard opened:
 * the form was a flex-shrink child with no floor height inside the padded
 * wrapper, so it shrank to zero and left the header and the save button alone
 * on screen. These checks read the sheet sources so that shape cannot come
 * back silently.
 *
 * Run with: npx tsx tests/keyboardSheet.test.ts
 */
import { readFileSync } from 'node:fs';

let passed = 0;
const failures: string[] = [];
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const sheets = ['MemoryModal', 'AddMemorialModal', 'LetterModal'];

for (const name of sheets) {
  const source = readFileSync(`src/components/${name}.tsx`, 'utf8');

  check(
    `${name} pads for the keyboard on every platform`,
    source.includes('behavior="padding"'),
    'KeyboardAvoidingView must use behavior="padding", not undefined on Android',
  );
  check(
    `${name} does not disable keyboard avoidance on Android`,
    !source.includes("behavior={Platform.OS === 'ios' ? 'padding' : undefined}"),
  );
  check(
    `${name} keeps taps while the keyboard is up`,
    source.includes('keyboardShouldPersistTaps="handled"'),
  );
  check(
    `${name} lets the keyboard wrapper hold the sheet`,
    /sheetWrap: \{[^}]*flex: 1/s.test(source) && /sheetWrap: \{[^}]*justifyContent: 'flex-end'/s.test(source),
  );
  check(
    `${name} never collapses the form`,
    /scroll: \{[^}]*minHeight: \d+/s.test(source),
    'the scrolling form needs a minHeight, or it shrinks to zero when the keyboard opens',
  );
  check(
    `${name} scrolls the focused field into view`,
    source.includes('automaticallyAdjustKeyboardInsets'),
  );
}

const memory = readFileSync('src/components/MemoryModal.tsx', 'utf8');
check(
  'the photo picker is opened with the keyboard out of the way',
  /pickImage = async \(\) => \{[\s\S]{0,200}Keyboard\.dismiss\(\)/.test(memory),
);
check(
  'the save button sits outside the scrolling form',
  /<\/ScrollView>\s*\n\s*<View style=\{styles\.footer\}>/.test(memory),
);

const appConfig = JSON.parse(readFileSync('app.json', 'utf8'));
check(
  'the Android window resizes for the keyboard',
  appConfig.expo?.android?.softwareKeyboardLayoutMode === 'resize',
  String(appConfig.expo?.android?.softwareKeyboardLayoutMode),
);

if (failures.length) {
  console.log(`${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.log(`FAIL: ${failure}`);
  process.exit(1);
}
console.log(`${passed} passed, 0 failed`);
