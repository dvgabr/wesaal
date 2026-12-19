/**
 * A card made from the user's own text.
 *
 * The checks are about the two ways this can go wrong: an empty card that can
 * still be shared, and a text that is silently cut or padded.
 *
 * Run with: npx tsx tests/textCard.test.ts
 */
import {
  DEFAULT_TEXT_CARD_TITLE,
  MAX_TEXT_CARD,
  canShareCardText,
  cardTextAsPlainText,
  cardTextTitle,
  normalizeCardText,
} from '../src/utils/textCard';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

// ── the text ─────────────────────────────────────────────────────────────
check('the text is trimmed', normalizeCardText('  دعاء  ') === 'دعاء');
check('a long text stops at the card', normalizeCardText('ط'.repeat(500)).length === MAX_TEXT_CARD);
check('a short text is left as it is', normalizeCardText('اللهم ارحمها') === 'اللهم ارحمها');
check('an empty text is empty', normalizeCardText('   ') === '');

// ── what can be shared ───────────────────────────────────────────────────
check('an empty card cannot be shared', canShareCardText('') === false);
check('whitespace is still empty', canShareCardText('   \n  ') === false);
check('a word is enough to share', canShareCardText('اللهم') === true);

// ── the title ────────────────────────────────────────────────────────────
check('no title falls back to «كارت»', cardTextTitle('') === DEFAULT_TEXT_CARD_TITLE);
check('a title is trimmed', cardTextTitle('  دعاء لأمي  ') === 'دعاء لأمي');
check('a long title is cut', cardTextTitle('ط'.repeat(80)).length === 60);

// ── the plain text ───────────────────────────────────────────────────────
check('without a title the text is the whole card', cardTextAsPlainText('', 'اللهم ارحمها') === 'اللهم ارحمها');
check(
  'with a title it sits above the text',
  cardTextAsPlainText('دعاء لأمي', 'اللهم ارحمها') === 'دعاء لأمي\n\nاللهم ارحمها',
);
check('an empty card has no plain text', cardTextAsPlainText('دعاء لأمي', '   ') === '');

if (failures.length > 0) {
  console.log(`\n${failures.length} failed:`);
  for (const failure of failures) console.log(`  ✗ ${failure}`);
}
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length > 0 ? 1 : 0);
