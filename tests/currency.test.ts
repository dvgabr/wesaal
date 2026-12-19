/**
 * The money the app counts in.
 *
 * The amount is always a plain number; only the label changes, and it starts at
 * the Egyptian pound. These checks are the ones a wrong choice would break:
 * what is printed by default, what a chosen currency prints, and what a backup
 * file from before the choice restores as.
 *
 * Run with: npx tsx tests/currency.test.ts
 */
import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  activeCurrencyCode,
  currencyFor,
  currencyLabel,
  isCurrencyCode,
  readCurrency,
  setActiveCurrency,
} from '../src/utils/currency';
import { formatAmount } from '../src/utils/sadaqah';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

setActiveCurrency(undefined);
check('the default currency is the Egyptian pound', DEFAULT_CURRENCY === 'EGP');
check('and it prints «ج.م»', currencyLabel() === 'ج.م');
check('an amount prints the label after the number', formatAmount(150) === '150 ج.م');
check('a fractional amount keeps two decimals', formatAmount(200.5) === '200.50 ج.م' && formatAmount(12.345) === '12.35 ج.م');

setActiveCurrency('SAR');
check('a chosen currency is used', currencyLabel() === 'ر.س' && formatAmount(150) === '150 ر.س');
check('and the code is readable', activeCurrencyCode() === 'SAR');

setActiveCurrency('USD');
check('a non-Arabic label still prints after the number', formatAmount(40) === '40 $');

setActiveCurrency('not-a-currency');
check('an unknown code falls back to the pound', currencyLabel() === 'ج.م' && activeCurrencyCode() === 'EGP');

setActiveCurrency(null);
check('a missing code falls back too', currencyLabel() === 'ج.م');

check('every currency has a label and a name', CURRENCIES.every((currency) => currency.label.length > 0 && currency.name.length > 0));
check('no two currencies share a code', new Set(CURRENCIES.map((currency) => currency.code)).size === CURRENCIES.length);
check('the pound is first, where a picker starts', CURRENCIES[0]?.code === 'EGP');
check('the pound is a known code', isCurrencyCode('EGP') && !isCurrencyCode('XYZ'));
check('an unknown code reads back as the default', readCurrency('XYZ') === DEFAULT_CURRENCY && readCurrency(undefined) === DEFAULT_CURRENCY);
check('a real code in a file is kept', readCurrency('AED') === 'AED');
check('an unknown code resolves to a real currency object', currencyFor('nope').code === 'EGP');

// The amount itself is untouched by the choice: only the label moves.
setActiveCurrency('EGP');
const before = formatAmount(99.5);
setActiveCurrency('KWD');
const after = formatAmount(99.5);
check('the number is the same whatever the currency', before.startsWith('99.5') && after.startsWith('99.5'));
setActiveCurrency('EGP');

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
