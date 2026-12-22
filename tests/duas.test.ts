/**
 * Every supplication ships as two authored texts, one for a man and one for a
 * woman. This test is what keeps that promise: no prayer may fall back to a
 * single templated line, and the feminine copy has to be its own sentence.
 */
import { DUAS, ROTATING_DUAS, SHARE_CARDS, duaFor, duaReference } from '../src/data/duas';

let passed = 0;
const failures: string[] = [];
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const TOKEN = /\{(hu|himHer|huwa|who|was|hisHerName)\}/;

for (const dua of DUAS) {
  check(`${dua.id} has both forms`, Boolean(dua.male && dua.female));
  check(`${dua.id} carries no gender token`, !TOKEN.test(dua.male) && !TOKEN.test(dua.female));
}
for (const dua of ROTATING_DUAS) {
  check('rotating dua has both forms', Boolean(dua.male && dua.female));
  check('rotating dua carries no gender token', !TOKEN.test(dua.male) && !TOKEN.test(dua.female));
}
for (const card of SHARE_CARDS) {
  check(`${card.id} share card has both forms`, Boolean(card.male && card.female));
  check(`${card.id} share card carries no gender token`, !TOKEN.test(card.male) && !TOKEN.test(card.female));
}

// Most prayers name the person, so most pairs must actually differ.
const differing = DUAS.filter((dua) => dua.male !== dua.female).length;
check('most prayers are written twice', differing > DUAS.length * 0.75, `${differing}/${DUAS.length}`);

const byId = (id: string) => DUAS.find((dua) => dua.id === id)!;

// Verb agreement, not pronoun swapping: these are the cases a token table
// could not reach, and the reason the copies are authored.
check('c9 feminine verb agrees', byId('c9').female.includes('أحسنت') && byId('c9').male.includes('أحسن '), byId('c9').female);
check('c62 feminine verb agrees', byId('c62').female.includes('صبرت'), byId('c62').female);
check('c94 feminine verb agrees', byId('c94').female.includes('قدّمته') && byId('c94').female.includes('أحسنت'), byId('c94').female);
check('c58 feminine reading verb agrees', byId('c58').female.includes('قرأت') && byId('c58').female.includes('تعلّمت'), byId('c58').female);
check('c53 feminine adjective agrees', byId('c53').female.includes('آمنة مطمئنة'), byId('c53').female);
check('c70 feminine thirst agrees', byId('c70').female.includes('لا تظمأ'), byId('c70').female);
check('c100 feminine deed agrees', byId('c100').female.includes('تركته'), byId('c100').female);
check('male copy keeps the masculine wording', byId('c62').male.includes('صبر') && !byId('c62').male.includes('صبرت'), byId('c62').male);

check('duaFor picks the feminine copy', duaFor(byId('c6'), 'female').includes('قبرها'), duaFor(byId('c6'), 'female'));
check('duaFor picks the masculine copy', duaFor(byId('c6'), 'male').includes('قبره'), duaFor(byId('c6'), 'male'));
check('duaFor fills the name', duaFor(byId('c11'), 'female', 'فاطمة').includes('فاطمة'), duaFor(byId('c11'), 'female', 'فاطمة'));
check('duaFor leaves no braces', !/[{}]/.test(duaFor(byId('c11'), 'male', 'محمد')), duaFor(byId('c11'), 'male', 'محمد'));
check('duaFor handles a name-less prayer', !/[{}]/.test(duaFor(byId('c1'), 'female')), duaFor(byId('c1'), 'female'));

const verbatim = { source: 'رواه مسلم', provenance: 'verbatim' as const, male: 'أ', female: 'ب' };
check('verbatim male reads «بلفظه»', duaReference(verbatim, 'male').includes('بلفظه'), duaReference(verbatim, 'male'));
check('verbatim feminine copy is labelled as a re-wording', duaReference(verbatim, 'female').includes('بصياغة'), duaReference(verbatim, 'female'));
const neutral = { source: 'رواه مسلم', provenance: 'verbatim' as const, male: 'أ', female: 'أ' };
check('a prayer with one wording is not labelled', duaReference(neutral, 'female') === 'رواه مسلم · بلفظه', duaReference(neutral, 'female'));

if (failures.length) {
  console.log(`${passed} passed, ${failures.length} failed`);
  for (const failure of failures.slice(0, 20)) console.log(`FAIL: ${failure}`);
  process.exit(1);
}
console.log(`${passed} passed, 0 failed`);
