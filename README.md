# arabic-money-js

[![npm version](https://img.shields.io/npm/v/%40mohmad-dev%2Farabic-money-js)](https://www.npmjs.com/package/@mohmad-dev/arabic-money-js) [![npm downloads](https://img.shields.io/npm/dm/%40mohmad-dev%2Farabic-money-js)](https://www.npmjs.com/package/@mohmad-dev/arabic-money-js) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency TypeScript library to **format and parse money amounts in
Arabic-speaking contexts** — Egyptian pounds, Saudi riyals, UAE dirhams,
US dollars, Qatari riyals, Kuwaiti and Bahraini dinars, and Omani rials — with western (`0123`) or eastern Arabic-Indic (`٠١٢٣`) digits,
Arabic thousands/decimal separators (`٬` / `٫`), and exact integer
minor-unit arithmetic (no floating-point money bugs).

```bash
npm install @mohmad-dev/arabic-money-js
```

Works in Node ≥ 18 and browsers, as ESM or CommonJS, with full TypeScript
types. No runtime dependencies.

## Core idea: integer minor units

Amounts are stored as an integer count of minor units — piastres (قرش),
halalas (هللة), fils (فلس), baisa (بيسة), dirhams (درهم) or cents — never as a float:

```ts
import { money, formatMoney } from "@mohmad-dev/arabic-money-js";

const price = money(123456, "EGP"); // 1,234.56 EGP
formatMoney(price); // "1,234.56 ج.م."
```

Converting a decimal amount rounds **exactly** (via decimal-string parsing,
not `amount * 100`), so the classic float trap disappears:

```ts
import { toMinorUnits, moneyFromAmount } from "@mohmad-dev/arabic-money-js";

toMinorUnits(1.005); // 101  (Math.round(1.005 * 100) === 100)
toMinorUnits("١٢٫٣٤"); // 1234
moneyFromAmount(12.34, "SAR"); // { minorUnits: 1234, currency: "SAR" }
toMinorUnits("1.2345", { currency: "KWD" }); // 1235 (half-fils rounded up)
```

For KWD, BHD and OMR, one major unit is 1,000 minor units.
The other currencies and default EGP conversions retain 100 minor units
per major unit. For reverse conversions, pass a currency explicitly:

```ts
import { fromMinorUnits, minorToDecimalString } from "@mohmad-dev/arabic-money-js";

fromMinorUnits(1234, "KWD"); // 1.234 (number)
minorToDecimalString(1234, { currency: "KWD" }); // "1.234" (exact)
minorToDecimalString(1234, { currency: "KWD", fractionDigits: 2 }); // "1.23"
```

## Formatting

```ts
import { formatMoney, money } from "@mohmad-dev/arabic-money-js";

formatMoney(123456, { currency: "EGP" }); // "1,234.56 ج.م."
formatMoney(123456, { currency: "EGP", digits: "eastern" }); // "١٬٢٣٤٫٥٦ ج.م."
formatMoney(123456, { currency: "USD" }); // "$1,234.56"
formatMoney(money(1200, "SAR"), { showFraction: "auto" }); // "12 ر.س."
formatMoney(-123456, { currency: "AED", accounting: true }); // "(1,234.56 د.إ.)"
formatMoney(123456, { currency: "EGP", currencyDisplay: "code" }); // "1,234.56 EGP"
formatMoney(123456, { currency: "EGP", currencyDisplay: "name" }); // "1,234.56 جنيه مصري"
formatMoney(123456, { currency: "EGP", showFraction: "never" }); // "1,235 ج.م."
formatMoney(123456, { currency: "QAR" }); // "1,234.56 ر.ق"
```

Options: `digits` (`"western"` | `"eastern"`), `currencyDisplay`
(`"symbol"` | `"code"` | `"name"` | `"none"`), `fractionDigits` (0–6),
`showFraction` (`"always"` | `"auto"` | `"never"`), `rounding`,
`useGrouping`, `thousandsSeparator`, `decimalSeparator`, `symbolPosition`,
`accounting`, `notation`.

### Compact notation

`notation: "compact"` is opt-in and abbreviates large amounts with the Arabic
scale words ألف / مليون / مليار; default output is unchanged:

```ts
formatMoney(123456, { currency: "EGP", notation: "compact" }); // "1.2 ألف ج.م."
formatMoney(123456, {
  currency: "EGP", notation: "compact", digits: "eastern",
}); // "١٫٢ ألف ج.م."
formatMoney(1_000_000, { currency: "EGP", notation: "compact" }); // "10 ألف ج.م."
formatMoney(-123456, { currency: "EGP", notation: "compact" }); // "-1.2 ألف ج.م."
```

Rules: below 1,000 major units the exact amount is shown, dropping all-zero
piastres (`999` minor units → `"9.99"`, `1,000` → `"10"`). From 1,000 up, the
value uses the largest unit that keeps it at least 1 and is rounded to one
decimal with `rounding` (default half-up, ties away from zero); a zero
fraction is dropped. Rounding never produces `"1,000 ألف"`: `999,999.99` EGP
becomes `"1 مليون"`.

### Differences from `Intl.NumberFormat`

The number itself — digits, grouping, decimal separator, fraction digits and
sign — matches `Intl.NumberFormat("en-EG"` / `"ar-EG", { style: "currency" })`
after normalizing Arabic-Indic digits. The tests cross-check this for EGP, SAR,
AED and USD.

The display deliberately differs in three ways:

| | `Intl.NumberFormat` | `formatMoney` |
| --- | --- | --- |
| EGP / SAR / AED symbol | ISO code before the number (`EGP 1,234.56`) | Arabic symbol after the number (`1,234.56 ج.م.`) |
| USD in `ar-EG` | `US$` after the number | `$` before the number |
| Spacing and direction marks | no-break space, ALM/RTL marks | a regular space, no direction marks |

Negative amounts put the sign before the number (`-1,234.56 ج.م.`), while
`Intl` puts it before the code (`-EGP 1,234.56`); `accounting: true` gives the
parenthesised form.

## Parsing

`parseMoney` accepts symbols, ISO codes and Arabic currency names, in either
digit system, including minor-unit phrases. It returns `null` for anything
that is not exactly one amount instead of guessing:

```ts
import { parseMoney } from "@mohmad-dev/arabic-money-js";

parseMoney("1,234.56 ج.م."); // { minorUnits: 123456, currency: "EGP" }
parseMoney("١٬٢٣٤٫٥٦ جنيه"); // { minorUnits: 123456, currency: "EGP" }
parseMoney("12 جنيه و25 قرش"); // { minorUnits: 1225, currency: "EGP" }
parseMoney("25 قرش"); // { minorUnits: 25, currency: "EGP" }
parseMoney("$1,234.56"); // { minorUnits: 123456, currency: "USD" }
parseMoney("500 ريال سعودي"); // { minorUnits: 50000, currency: "SAR" }
parseMoney("(50.00) SAR"); // { minorUnits: -5000, currency: "SAR" }
parseMoney("12.5"); // { minorUnits: 1250, currency: "EGP" } (default currency)
parseMoney("12.5", { defaultCurrency: "AED" }); // { minorUnits: 1250, currency: "AED" }
parseMoney("not money"); // null
parseMoney("12,34 EGP"); // null — invalid grouping is rejected, not guessed
```

Extra fraction digits are rounded exactly (`"1.005 EGP"` → 101 piastres with
the default half-up rule; pass `{ rounding: "down" }` etc. to change it).

For three-decimal currencies, the third decimal is retained and additional
digits are rounded. Bare `فلس` continues to mean AED for compatibility;
a preceding explicit KWD/BHD major-unit label or qualified minor label
(`فلس كويتي` / `فلس بحريني`) disambiguates fils.

```ts
parseMoney("1.234 KWD"); // { minorUnits: 1234, currency: "KWD" }
parseMoney("١٢ دينار بحريني و٢٥ فلس"); // { minorUnits: 12025, currency: "BHD" }
parseMoney("1.234 OMR"); // { minorUnits: 1234, currency: "OMR" }
```
QAR supports both standard and compact amount parsing:

```ts
parseMoney("١٬٢٣٤٫٥٦ ر.ق"); // { minorUnits: 123456, currency: "QAR" }
parseMoney("1.2 ألف ر.ق"); // { minorUnits: 120000, currency: "QAR" }
```

Compact parsing currently supports QAR. Because compact formatting may
round amounts, parsing returns the displayed value rather than recovering
the original precision.

## Arithmetic

All operations are exact in minor units and refuse to mix currencies
silently — convert explicitly first if you need to:

```ts
import {
  money, addMoney, multiplyMoney, splitMoney, allocateMoney,
} from "@mohmad-dev/arabic-money-js";

addMoney(money(10000, "EGP"), money(250, "EGP")); // 10250 (102.50 EGP)
multiplyMoney(money(10000, "EGP"), "0.14"); // 1400 — 14% VAT on 100 EGP
splitMoney(money(100, "EGP"), 3); // [34, 33, 33] piastres — nothing lost
allocateMoney(money(10000, "EGP"), [70, 30]); // [7000, 3000]
```

Also available: `subtractMoney`, `divideMoney`, `negateMoney`,
`compareMoney`, `equalsMoney`, `isZero`, `sumMoney`.

## API summary

| Function | Purpose |
| --- | --- |
| `money(minorUnits, currency)` | Create a validated, frozen `Money` |
| `moneyFromAmount(amount, currency, options?)` | Decimal amount → `Money` |
| `toMinorUnits(amount, options?)` | Decimal amount → integer minor units |
| `fromMinorUnits(minorUnits, currency?)` | Minor units → major-unit number |
| `minorToDecimalString(minorUnits, fractionDigitsOrOptions?, rounding?)` | Exact decimal string |
| `formatMoney(moneyOrMinorUnits, options?)` | Display string |
| `parseMoney(text, options?)` | String → `Money \| null` |
| `addMoney` / `subtractMoney` / `sumMoney` | Same-currency addition |
| `multiplyMoney` / `divideMoney` | Exact decimal factor/divisor |
| `splitMoney(money, parts)` | Equal shares, remainder distributed |
| `allocateMoney(money, ratios)` | Proportional shares (largest remainder) |
| `compareMoney` / `equalsMoney` / `isZero` / `negateMoney` | Comparisons |
| `convertDigits(text, to)` / `normalizeDigits(text)` | Digit-system conversion |
| `CURRENCIES` | Metadata for EGP, SAR, AED, USD, QAR, KWD, BHD, OMR |

Rounding modes everywhere: `"half-up"` (default, half away from zero),
`"half-even"`, `"down"`, `"up"`, `"floor"`, `"ceil"`.

## Limitations

- Currencies: EGP, SAR, AED, USD, QAR (2 fraction digits); KWD, BHD, OMR
  (3 fraction digits). No exchange rates or cross-currency conversion —
  that is deliberately out of scope.
- Amounts must fit in a safe integer of minor units
  (±9,007,199,254,740,991), i.e. about ±90 trillion major units at 2 decimals or ±9 trillion at 3 decimals.
- Amounts written as Arabic words ("خمسة جنيه") are not parsed.
- A comma is always a thousands separator, never a decimal comma;
  ambiguous input like `"12,34"` is rejected rather than guessed.

## Development

```bash
npm install
npm run typecheck
npm test   # builds ESM + CJS, then runs the node:test suite
```

## Real-world integration: checkout totals

```ts
import { money, formatMoney, parseMoney } from "@mohmad-dev/arabic-money-js";

// Keep totals as integer minor units end-to-end (no float rounding):
const subtotal = money(123456, "EGP");           // 1,234.56 EGP
formatMoney(subtotal);                            // "1,234.56 ج.م."
formatMoney(subtotal, { digits: "eastern" });     // "١٬٢٣٤٫٥٦ ج.م."

// Parse what a cashier/admin typed, in either digit system:
parseMoney("١٬٢٣٤٫٥٦ ج.م.");                      // exact minor units back
```

## Related packages

Part of a small stack of zero-dependency libraries for Arabic/Egyptian apps:

- [`@mohmad-dev/egypt-id-js`](https://www.npmjs.com/package/@mohmad-dev/egypt-id-js) — Egyptian national ID parsing and validation
- [`@mohmad-dev/eg-phone-js`](https://www.npmjs.com/package/@mohmad-dev/eg-phone-js) — Egyptian mobile validation, formatting and operator detection
- [`@mohmad-dev/arabic-money-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-money-js) — Arabic money formatting/parsing with exact minor units
- [`@mohmad-dev/arabic-slug-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-slug-js) — Arabic text to URL-safe slugs
- [`@mohmad-dev/arabic-amount-words-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-amount-words-js) — Arabic number words and tafqeet (تفقيط) for invoices/cheques
- [`@mohmad-dev/arabic-kit`](https://www.npmjs.com/package/@mohmad-dev/arabic-kit) — one install for the whole stack (subpath imports)
- [`@mohmad-dev/arabic-helpers-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-helpers-js) — Arabic dates, digits, text and phone helpers

## License

MIT © Mohamed Ahmed Marai Omar
