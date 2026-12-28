/**
 * arabic-money-js — zero-dependency formatting and parsing of money amounts
 * for Arabic-speaking contexts (EGP, SAR, AED, USD, KWD, BHD, OMR).
 *
 * Amounts are always represented as integer minor units (piastres, halalas,
 * fils, cents) so arithmetic never accumulates floating-point error:
 * `123456` minor units of EGP is 1,234.56 EGP.
 */

export type CurrencyCode = "EGP" | "SAR" | "AED" | "USD" | "KWD" | "BHD" | "OMR" | "QAR";

/** `western` = 0123456789, `eastern` = ٠١٢٣٤٥٦٧٨٩ (Arabic-Indic). */
export type DigitSystem = "western" | "eastern";

/**
 * How a value with more precision than the target scale is rounded.
 * - `half-up`: round half away from zero (the usual commercial rule).
 * - `half-even`: banker's rounding.
 * - `down`: toward zero (truncate). `up`: away from zero.
 * - `floor`: toward -Infinity. `ceil`: toward +Infinity.
 */
export type RoundingMode =
  | "half-up"
  | "half-even"
  | "down"
  | "up"
  | "floor"
  | "ceil";

export interface CurrencyInfo {
  readonly code: CurrencyCode;
  /** Number of fraction digits; minor unit = 10^-exponent of the major unit. */
  readonly exponent: 2 | 3;
  readonly symbol: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly minorNameAr: string;
  readonly minorNameEn: string;
  readonly symbolPosition: "before" | "after";
}

export const CURRENCIES: Readonly<Record<CurrencyCode, CurrencyInfo>> =
  Object.freeze({
    EGP: Object.freeze({
      code: "EGP",
      exponent: 2,
      symbol: "ج.م.",
      nameAr: "جنيه مصري",
      nameEn: "Egyptian pound",
      minorNameAr: "قرش",
      minorNameEn: "piastre",
      symbolPosition: "after",
    }),
    SAR: Object.freeze({
      code: "SAR",
      exponent: 2,
      symbol: "ر.س.",
      nameAr: "ريال سعودي",
      nameEn: "Saudi riyal",
      minorNameAr: "هللة",
      minorNameEn: "halala",
      symbolPosition: "after",
    }),
    AED: Object.freeze({
      code: "AED",
      exponent: 2,
      symbol: "د.إ.",
      nameAr: "درهم إماراتي",
      nameEn: "UAE dirham",
      minorNameAr: "فلس",
      minorNameEn: "fils",
      symbolPosition: "after",
    }),
    USD: Object.freeze({
      code: "USD",
      exponent: 2,
      symbol: "$",
      nameAr: "دولار أمريكي",
      nameEn: "US dollar",
      minorNameAr: "سنت",
      minorNameEn: "cent",
      symbolPosition: "before",
    }),
    KWD: Object.freeze({
      code: "KWD",
      exponent: 3,
      symbol: "د.ك.",
      nameAr: "دينار كويتي",
      nameEn: "Kuwaiti dinar",
      minorNameAr: "فلس",
      minorNameEn: "fils",
      symbolPosition: "after",
    }),
    BHD: Object.freeze({
      code: "BHD",
      exponent: 3,
      symbol: "د.ب.",
      nameAr: "دينار بحريني",
      nameEn: "Bahraini dinar",
      minorNameAr: "فلس",
      minorNameEn: "fils",
      symbolPosition: "after",
    }),
    OMR: Object.freeze({
      code: "OMR",
      exponent: 3,
      symbol: "ر.ع.",
      nameAr: "ريال عماني",
      nameEn: "Omani rial",
      minorNameAr: "بيسة",
      minorNameEn: "baisa",
      symbolPosition: "after",
    }),
    QAR: Object.freeze({
      code: "QAR",
      exponent: 2,
      symbol: "ر.ق",
      nameAr: "ريال قطري",
      nameEn: "Qatari riyal",
      minorNameAr: "درهم",
      minorNameEn: "dirham",
      symbolPosition: "after",
    }),
  });

export interface Money {
  /** Integer amount in minor units, e.g. 123456 = 1,234.56 major units. */
  readonly minorUnits: number;
  readonly currency: CurrencyCode;
}

export interface FormatOptions {
  /** Required in practice when formatting a bare number; defaults to EGP. */
  currency?: CurrencyCode;
  /** Digit system for the number. Default `"western"`. */
  digits?: DigitSystem;
  /** How the currency is shown. Default `"symbol"`. */
  currencyDisplay?: "symbol" | "code" | "name" | "none";
  /** Fraction digits to show (0–6). Default: the currency exponent. */
  fractionDigits?: number;
  /**
   * `always` (default) pads to `fractionDigits`; `auto` drops an all-zero
   * fraction; `never` shows no fraction (rounding the amount).
   */
  showFraction?: "always" | "auto" | "never";
  /** Rounding used when fewer fraction digits than the exponent are shown. */
  rounding?: RoundingMode;
  /** Group thousands. Default `true`. */
  useGrouping?: boolean;
  /** Override the thousands separator (default `,` western, `٬` eastern). */
  thousandsSeparator?: string;
  /** Override the decimal separator (default `.` western, `٫` eastern). */
  decimalSeparator?: string;
  /** Override where the symbol/code/name goes relative to the number. */
  symbolPosition?: "before" | "after";
  /** Show negatives in parentheses, e.g. `(1,234.56 ج.م.)`. Default `false`. */
  accounting?: boolean;
  /**
   * `"standard"` (default) shows the full amount. `"compact"` abbreviates
   * large amounts with ألف / مليون / مليار, e.g. `"1.2 ألف ج.م."`.
   */
  notation?: "standard" | "compact";
}

export interface ParseOptions {
  /** Currency assumed when the string names none. Default `"EGP"`. */
  defaultCurrency?: CurrencyCode;
  /**
   * Rounding applied when the string has more fraction digits than the currency exponent,
   * e.g. `"1.005 EGP"` → 101 minor units with the default `"half-up"`.
   */
  rounding?: RoundingMode;
}

export interface ToMinorUnitsOptions {
  rounding?: RoundingMode;
  /** Currency whose exponent determines the minor unit; defaults to EGP. */
  currency?: CurrencyCode;
}

/* ------------------------------------------------------------------ */
/* Validation helpers                                                  */
/* ------------------------------------------------------------------ */

function assertCurrency(currency: CurrencyCode): CurrencyInfo {
  // Own-property check only: a plain `CURRENCIES[currency]` lookup would
  // resolve inherited Object.prototype members ("constructor", "toString",
  // "__proto__", ...) and wrongly accept them as currencies.
  const info = Object.hasOwn(CURRENCIES, currency)
    ? CURRENCIES[currency]
    : undefined;
  if (!info) {
    throw new RangeError(
      `Unsupported currency: ${String(currency)}. Expected one of EGP, SAR, AED, USD, KWD, BHD, OMR, QAR.`,
    );
  }
  return info;
}

function assertMinorUnits(minorUnits: number): void {
  if (!Number.isSafeInteger(minorUnits)) {
    throw new RangeError(
      `minorUnits must be a safe integer, got ${String(minorUnits)}.`,
    );
  }
}

function assertMoney(value: Money): Money {
  if (value === null || typeof value !== "object") {
    throw new TypeError("Expected a Money object { minorUnits, currency }.");
  }
  assertMinorUnits(value.minorUnits);
  assertCurrency(value.currency);
  return value;
}

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new TypeError(
      `Currency mismatch: ${a.currency} vs ${b.currency}. Convert explicitly before combining amounts.`,
    );
  }
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function bigintToSafeNumber(value: bigint, what: string): number {
  if (value > MAX_SAFE || value < -MAX_SAFE) {
    throw new RangeError(
      `${what} is outside the safe integer range (±${Number.MAX_SAFE_INTEGER} minor units).`,
    );
  }
  return Number(value);
}

/* ------------------------------------------------------------------ */
/* Digits                                                              */
/* ------------------------------------------------------------------ */

const EASTERN_DIGITS = "٠١٢٣٤٥٦٧٨٩"; // U+0660–U+0669
const EXTENDED_DIGITS = "۰۱۲۳۴۵۶۷۸۹"; // U+06F0–U+06F9 (Persian/Urdu forms)

/** Convert every Arabic-Indic / extended Arabic-Indic digit to 0–9. */
export function normalizeDigits(input: string): string {
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const eastern = EASTERN_DIGITS.indexOf(ch);
    if (eastern !== -1) return String(eastern);
    return String(EXTENDED_DIGITS.indexOf(ch));
  });
}

/** Convert all digits in `input` to the requested digit system. */
export function convertDigits(input: string, to: DigitSystem): string {
  const western = normalizeDigits(input);
  if (to === "western") return western;
  return western.replace(/[0-9]/g, (ch) => EASTERN_DIGITS[Number(ch)] ?? ch);
}

/* ------------------------------------------------------------------ */
/* Exact decimal handling (BigInt-backed, no float error)              */
/* ------------------------------------------------------------------ */

interface DecimalParts {
  /** 1 or -1 */
  sign: 1 | -1;
  /** Unsigned coefficient; value = sign * coefficient / 10^scale. */
  coefficient: bigint;
  scale: number;
}

/**
 * Round `sign * coefficient / 10^scale` to an integer count of
 * 10^-targetScale units, exactly.
 */
function roundToScale(
  parts: DecimalParts,
  targetScale: number,
  mode: RoundingMode,
): bigint {
  const { sign, coefficient, scale } = parts;
  if (coefficient === 0n) return 0n;
  if (scale <= targetScale) {
    return BigInt(sign) * coefficient * 10n ** BigInt(targetScale - scale);
  }
  const divisor = 10n ** BigInt(scale - targetScale);
  const quotient = coefficient / divisor;
  const remainder = coefficient % divisor;
  let increment = false;
  if (remainder !== 0n) {
    switch (mode) {
      case "down":
        increment = false;
        break;
      case "up":
        increment = true;
        break;
      case "floor":
        increment = sign < 0;
        break;
      case "ceil":
        increment = sign > 0;
        break;
      case "half-up":
        increment = remainder * 2n >= divisor;
        break;
      case "half-even":
        increment =
          remainder * 2n > divisor ||
          (remainder * 2n === divisor && quotient % 2n === 1n);
        break;
    }
  }
  return BigInt(sign) * (quotient + (increment ? 1n : 0n));
}

/**
 * Parse a plain decimal string (western or eastern digits, `.`/`٫` decimal
 * separator, optional grouping with `,`/`٬`/spaces, optional exponent for
 * values coming from JS numbers such as `1e-7`). Returns null when invalid.
 */
function parseDecimalString(
  raw: string,
  allowExponent = false,
): DecimalParts | null {
  let text = normalizeDigits(raw.trim())
    .replace(/٫/g, ".")
    .replace(/٬/g, ",")
    .replace(/[\u00A0\u202F\u2009]/g, " ")
    .replace(/−/g, "-");
  if (text === "") return null;

  let exponent = 0;
  const expMatch = allowExponent
    ? /^([+-]?[\d., ]+)[eE]([+-]?\d+)$/.exec(text)
    : null;
  if (expMatch) {
    text = expMatch[1] ?? "";
    exponent = Number(expMatch[2]);
    if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1000) {
      return null;
    }
  }

  let sign: 1 | -1 = 1;
  if (text.startsWith("+") || text.startsWith("-")) {
    sign = text.startsWith("-") ? -1 : 1;
    text = text.slice(1).trim();
  }
  if (text === "" || !/^[\d., ]+$/.test(text)) return null;

  const dotParts = text.split(".");
  if (dotParts.length > 2) return null;
  const intRaw = (dotParts[0] ?? "").trim();
  const fracRaw = dotParts.length === 2 ? (dotParts[1] ?? "").trim() : "";
  if (dotParts.length === 2 && !/^\d+$/.test(fracRaw)) return null;
  if (intRaw === "" && fracRaw === "") return null;

  let intDigits = "";
  if (intRaw !== "") {
    const hasComma = intRaw.includes(",");
    const hasSpace = intRaw.includes(" ");
    if (hasComma && hasSpace) return null; // mixed grouping separators
    if (hasComma || hasSpace) {
      const groups = intRaw.split(hasComma ? "," : " ");
      // Strict grouping: first group 1–3 digits, the rest exactly 3.
      // This rejects ambiguous input such as "1,5" instead of guessing.
      if (!/^\d{1,3}$/.test(groups[0] ?? "")) return null;
      for (const group of groups.slice(1)) {
        if (!/^\d{3}$/.test(group)) return null;
      }
      intDigits = groups.join("");
    } else {
      if (!/^\d+$/.test(intRaw)) return null;
      intDigits = intRaw;
    }
  }

  const digits = (intDigits + fracRaw).replace(/^0+(?=\d)/, "");
  let scale = fracRaw.length - exponent;
  let coefficient = BigInt(digits === "" ? "0" : digits);
  if (scale < 0) {
    coefficient *= 10n ** BigInt(-scale);
    scale = 0;
  }
  return { sign, coefficient, scale };
}

function decimalFromAmount(amount: number | string): DecimalParts {
  if (typeof amount === "number") {
    if (!Number.isFinite(amount)) {
      throw new RangeError(`Amount must be finite, got ${String(amount)}.`);
    }
    // String(number) gives the shortest round-trip decimal, so 1.005 is
    // treated as exactly 1.005 rather than its binary approximation.
    const parts = parseDecimalString(String(amount), true);
    if (!parts) throw new RangeError(`Cannot parse amount: ${amount}`);
    return parts;
  }
  if (typeof amount === "string") {
    const parts = parseDecimalString(amount);
    if (!parts) {
      throw new RangeError(
        `Cannot parse amount: ${JSON.stringify(amount)}. Use parseMoney() for strings that include a currency.`,
      );
    }
    return parts;
  }
  throw new TypeError("Amount must be a number or a decimal string.");
}

/* ------------------------------------------------------------------ */
/* Construction and conversion                                         */
/* ------------------------------------------------------------------ */

/** Create a validated, frozen Money value from integer minor units. */
export function money(minorUnits: number, currency: CurrencyCode): Money {
  assertMinorUnits(minorUnits);
  assertCurrency(currency);
  return Object.freeze({ minorUnits, currency });
}

/**
 * Convert a major-unit amount (e.g. `12.34` or `"١٢٫٣٤"`) to integer minor
 * units with exact decimal rounding — `toMinorUnits(1.005)` is `101`,
 * where `Math.round(1.005 * 100)` famously gives `100`.
 */
export function toMinorUnits(
  amount: number | string,
  options: RoundingMode | ToMinorUnitsOptions = {},
): number {
  const opts: ToMinorUnitsOptions =
    typeof options === "string" ? { rounding: options } : options;
  const exponent = assertCurrency(opts.currency ?? "EGP").exponent;
  const parts = decimalFromAmount(amount);
  return bigintToSafeNumber(
    roundToScale(parts, exponent, opts.rounding ?? "half-up"),
    "Amount",
  );
}

/** Create Money from a major-unit amount, e.g. `moneyFromAmount(12.34, "EGP")`. */
export function moneyFromAmount(
  amount: number | string,
  currency: CurrencyCode,
  options: RoundingMode | ToMinorUnitsOptions = {},
): Money {
  assertCurrency(currency);
  const opts: ToMinorUnitsOptions =
    typeof options === "string" ? { rounding: options } : options;
  return money(toMinorUnits(amount, { ...opts, currency }), currency);
}

/**
 * Minor units as a plain major-unit number (`123456` → `1234.56`).
 * Note the result is a float; prefer {@link minorToDecimalString} or
 * {@link formatMoney} when exactness matters.
 */
export function fromMinorUnits(minorUnits: number, currency: CurrencyCode = "EGP"): number {
  assertMinorUnits(minorUnits);
  return minorUnits / 10 ** assertCurrency(currency).exponent;
}

/** Options for converting minor units to an exact decimal display string. */
export interface MinorToDecimalStringOptions extends ToMinorUnitsOptions {
  /** Display precision (0–6); defaults to the currency exponent. */
  fractionDigits?: number;
}

/** Exact decimal string for minor units, e.g. `123456` → `"1234.56"`. */
export function minorToDecimalString(
  minorUnits: number,
  digitsOrOptions: number | MinorToDecimalStringOptions = {},
  rounding: RoundingMode = "half-up",
): string {
  assertMinorUnits(minorUnits);
  const options = typeof digitsOrOptions === "number"
    ? { fractionDigits: digitsOrOptions, rounding }
    : digitsOrOptions;
  const exponent = assertCurrency(options.currency ?? "EGP").exponent;
  const fractionDigits = options.fractionDigits ?? exponent;
  if (
    !Number.isInteger(fractionDigits) ||
    fractionDigits < 0 ||
    fractionDigits > 6
  ) {
    throw new RangeError("fractionDigits must be an integer between 0 and 6.");
  }
  const scaled = roundToScale(
    {
      sign: minorUnits < 0 ? -1 : 1,
      coefficient: BigInt(Math.abs(minorUnits)),
      scale: exponent,
    },
    fractionDigits,
    options.rounding ?? rounding,
  );
  const negative = scaled < 0n;
  const abs = (negative ? -scaled : scaled)
    .toString()
    .padStart(fractionDigits + 1, "0");
  const intPart =
    fractionDigits === 0 ? abs : abs.slice(0, -fractionDigits);
  const fracPart = fractionDigits === 0 ? "" : abs.slice(-fractionDigits);
  return `${negative ? "-" : ""}${intPart}${fracPart ? `.${fracPart}` : ""}`;
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

function groupThousands(intPart: string, separator: string): string {
  if (separator === "" || intPart.length <= 3) return intPart;
  const groups: string[] = [];
  let rest = intPart;
  while (rest.length > 3) {
    groups.unshift(rest.slice(-3));
    rest = rest.slice(0, -3);
  }
  groups.unshift(rest);
  return groups.join(separator);
}

const COMPACT_SCALES = [
  { power: 9, word: "مليار" },
  { power: 6, word: "مليون" },
  { power: 3, word: "ألف" },
] as const;

/**
 * Compact number text without sign or currency.
 *
 * Rules (exact, BigInt-backed):
 * - Below 1,000 major units the exact amount is shown, dropping all-zero
 *   piastres: 999 minor units → `"9.99"`, 1,000 → `"10"`.
 * - At or above 1,000 major units the amount is expressed in the largest
 *   unit (ألف / مليون / مليار) that keeps it >= 1, rounded to one decimal
 *   with `rounding`. A zero fraction is dropped.
 * - If rounding reaches 1,000 of a unit (e.g. 999,999.99 EGP), the next
 *   unit is used, so output never says `"1,000 ألف"`.
 */
function formatCompactNumber(
  minorUnits: number,
  exponent: number,
  digits: DigitSystem,
  thousandsSeparator: string,
  decimalSeparator: string,
  rounding: RoundingMode,
): string {
  const sign: 1 | -1 = minorUnits < 0 ? -1 : 1;
  const magnitude = BigInt(Math.abs(minorUnits));

  const assemble = (whole: string, fraction: string, word = ""): string => {
    const intPart = groupThousands(whole, thousandsSeparator);
    const base = fraction === ""
      ? intPart
      : `${intPart}${decimalSeparator}${fraction}`;
    const text = word === "" ? base : `${base} ${word}`;
    return convertDigits(text, digits);
  };

  // 1,000 major units expressed in the currency's own minor units.
  if (magnitude < 10n ** BigInt(exponent + 3)) {
    const padded = magnitude.toString().padStart(exponent + 1, "0");
    const whole = padded.slice(0, -exponent);
    const fraction = padded.slice(-exponent).replace(/0+$/, "");
    return assemble(whole, fraction);
  }

  let scaleIndex = COMPACT_SCALES.findIndex(
    ({ power }) => magnitude >= 10n ** BigInt(exponent + power),
  );
  if (scaleIndex === -1) scaleIndex = COMPACT_SCALES.length - 1;

  for (;;) {
    const { power, word } = COMPACT_SCALES[scaleIndex] as {
      power: number;
      word: string;
    };
    // Tenths of the scaled unit: minor / 10^(exponent + power), rounded to 1 dp.
    const tenths = roundToScale(
      { sign, coefficient: magnitude, scale: exponent + power },
      1,
      rounding,
    );
    const absTenths = tenths < 0n ? -tenths : tenths;
    if (absTenths < 10_000n || scaleIndex === 0) {
      const whole = (absTenths / 10n).toString();
      const fraction =
        absTenths % 10n === 0n ? "" : (absTenths % 10n).toString();
      return assemble(whole, fraction, word);
    }
    scaleIndex -= 1;
  }
}

/**
 * Format minor units (or a Money value) for display.
 *
 * ```ts
 * formatMoney(123456, { currency: "EGP" })                    // "1,234.56 ج.م."
 * formatMoney(123456, { currency: "EGP", digits: "eastern" }) // "١٬٢٣٤٫٥٦ ج.م."
 * formatMoney(123456, { currency: "USD" })                    // "$1,234.56"
 * formatMoney(money(1200, "SAR"), { showFraction: "auto" })   // "12 ر.س."
 * ```
 */
export function formatMoney(
  input: Money | number,
  options: FormatOptions = {},
): string {
  const value: Money =
    typeof input === "number"
      ? money(input, options.currency ?? "EGP")
      : assertMoney(input);
  const info = assertCurrency(options.currency ?? value.currency);
  if (typeof input !== "number" && options.currency !== undefined && options.currency !== value.currency) {
    throw new TypeError(
      `Currency mismatch: Money is ${value.currency} but options.currency is ${options.currency}.`,
    );
  }

  const digits = options.digits ?? "western";
  const showFraction = options.showFraction ?? "always";
  let fractionDigits = options.fractionDigits ?? info.exponent;
  if (
    !Number.isInteger(fractionDigits) ||
    fractionDigits < 0 ||
    fractionDigits > 6
  ) {
    throw new RangeError("fractionDigits must be an integer between 0 and 6.");
  }
  if (showFraction === "never") fractionDigits = 0;

  const thousandsSeparator =
    options.thousandsSeparator ??
    (options.useGrouping === false ? "" : digits === "eastern" ? "٬" : ",");
  const decimalSeparator =
    options.decimalSeparator ?? (digits === "eastern" ? "٫" : ".");
  const rounding = options.rounding ?? "half-up";

  let negative: boolean;
  let numberText: string;
  if (options.notation === "compact") {
    negative = value.minorUnits < 0;
    numberText = formatCompactNumber(
      value.minorUnits,
      info.exponent,
      digits,
      thousandsSeparator,
      decimalSeparator,
      rounding,
    );
  } else {
    const scaled = roundToScale(
      {
        sign: value.minorUnits < 0 ? -1 : 1,
        coefficient: BigInt(Math.abs(value.minorUnits)),
        scale: info.exponent,
      },
      fractionDigits,
      rounding,
    );
    negative = scaled < 0n;
    const abs = (negative ? -scaled : scaled)
      .toString()
      .padStart(fractionDigits + 1, "0");
    let intPart = fractionDigits === 0 ? abs : abs.slice(0, -fractionDigits);
    let fracPart = fractionDigits === 0 ? "" : abs.slice(-fractionDigits);
    if (showFraction === "auto" && /^0*$/.test(fracPart)) fracPart = "";

    intPart = groupThousands(intPart, thousandsSeparator);
    numberText = fracPart
      ? `${intPart}${decimalSeparator}${fracPart}`
      : intPart;
    numberText = convertDigits(numberText, digits);
  }

  const display = options.currencyDisplay ?? "symbol";
  let label = "";
  if (display === "symbol") label = info.symbol;
  else if (display === "code") label = info.code;
  else if (display === "name") label = info.nameAr;

  let body = numberText;
  if (label !== "") {
    const position =
      options.symbolPosition ??
      (display === "symbol" ? info.symbolPosition : "after");
    if (position === "before") {
      // "$1,234.56" has no space; a word/code before the number gets one.
      body = display === "symbol" && label.length <= 2
        ? `${label}${numberText}`
        : `${label} ${numberText}`;
    } else {
      body = `${numberText} ${label}`;
    }
  }

  if (!negative) return body;
  return options.accounting ? `(${body})` : `-${body}`;
}

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

interface Alias {
  text: string;
  currency: CurrencyCode;
  kind: "major" | "minor";
}

const ALIASES: Alias[] = (
  [
    // EGP — major
    ["جنيه مصري", "EGP", "major"],
    ["جنيهات", "EGP", "major"],
    ["جنيه", "EGP", "major"],
    ["جنية", "EGP", "major"],
    ["جنيها", "EGP", "major"],
    ["ج.م.", "EGP", "major"],
    ["ج.م", "EGP", "major"],
    ["جم", "EGP", "major"],
    ["egp", "EGP", "major"],
    ["l.e.", "EGP", "major"],
    ["le", "EGP", "major"],
    ["e£", "EGP", "major"],
    // EGP — minor (piastre)
    ["قروش", "EGP", "minor"],
    ["قرشا", "EGP", "minor"],
    ["قرش", "EGP", "minor"],
    ["piastres", "EGP", "minor"],
    ["piastre", "EGP", "minor"],
    // SAR — major
    ["ريال سعودي", "SAR", "major"],
    ["ريالات", "SAR", "major"],
    ["ريالا", "SAR", "major"],
    ["ريال", "SAR", "major"],
    ["ر.س.", "SAR", "major"],
    ["ر.س", "SAR", "major"],
    ["رس", "SAR", "major"],
    ["﷼", "SAR", "major"],
    ["sar", "SAR", "major"],
    // SAR — minor (halala)
    ["هللات", "SAR", "minor"],
    ["هللة", "SAR", "minor"],
    ["هلله", "SAR", "minor"],
    ["halalas", "SAR", "minor"],
    ["halala", "SAR", "minor"],
    // AED — major
    ["درهم إماراتي", "AED", "major"],
    ["درهم اماراتي", "AED", "major"],
    ["دراهم", "AED", "major"],
    ["درهما", "AED", "major"],
    ["درهم", "AED", "major"],
    ["د.إ.", "AED", "major"],
    ["د.إ", "AED", "major"],
    ["aed", "AED", "major"],
    // AED — minor (fils)
    ["أفلس", "AED", "minor"],
    ["فلسا", "AED", "minor"],
    ["فلس", "AED", "minor"],
    ["fils", "AED", "minor"],
    // USD — major
    ["دولار أمريكي", "USD", "major"],
    ["دولار امريكي", "USD", "major"],
    ["دولارات", "USD", "major"],
    ["دولارا", "USD", "major"],
    ["دولار", "USD", "major"],
    ["us$", "USD", "major"],
    ["usd", "USD", "major"],
    ["$", "USD", "major"],
    // USD — minor (cent)
    ["سنتات", "USD", "minor"],
    ["سنتا", "USD", "minor"],
    ["سنت", "USD", "minor"],
    ["cents", "USD", "minor"],
    ["cent", "USD", "minor"],
    ["¢", "USD", "minor"],
    // Gulf currencies: explicit names avoid guessing from a bare dinar or rial.
    ["دينار كويتي", "KWD", "major"],
    ["د.ك.", "KWD", "major"],
    ["د.ك", "KWD", "major"],
    ["kwd", "KWD", "major"],
    ["دينار بحريني", "BHD", "major"],
    ["د.ب.", "BHD", "major"],
    ["د.ب", "BHD", "major"],
    ["bhd", "BHD", "major"],
    ["ريال عماني", "OMR", "major"],
    ["ر.ع.", "OMR", "major"],
    ["ر.ع", "OMR", "major"],
    ["omr", "OMR", "major"],
    ["بيسة", "OMR", "minor"],
    ["بيسات", "OMR", "minor"],
    ["baisa", "OMR", "minor"],
    ["baisas", "OMR", "minor"],
    // Qualified fils aliases are unambiguous; the unqualified ones stay AED.
    ["فلس كويتي", "KWD", "minor"],
    ["فلس بحريني", "BHD", "minor"],
    // QAR — major
    ["ريال قطري", "QAR", "major"],
    ["ر.ق.", "QAR", "major"],
    ["ر.ق", "QAR", "major"],
    ["qar", "QAR", "major"],
    // QAR — qualified minor unit
    ["درهم قطري", "QAR", "minor"],
  ] as Array<[string, CurrencyCode, "major" | "minor"]>
)
  .map(([text, currency, kind]) => ({ text, currency, kind }))
  // Longest first so "جنيه مصري" wins over "جنيه" and "us$" over "$".
  .sort((a, b) => b.text.length - a.text.length);

interface AliasMatch extends Alias {
  start: number;
  end: number;
}

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z\u0600-\u06FF]/.test(ch);
}

function findAliases(text: string): AliasMatch[] {
  const lower = text.toLowerCase();
  const matches: AliasMatch[] = [];
  for (let i = 0; i < text.length; i++) {
    if (matches.some((m) => i >= m.start && i < m.end)) continue;
    for (const alias of ALIASES) {
      if (!lower.startsWith(alias.text, i)) continue;
      const before = text[i - 1];
      const after = text[i + alias.text.length];
      // A letter glued to either side means this is part of a longer word,
      // e.g. the "le" in "sale" or "جم" inside another word.
      if (isWordChar(before) || isWordChar(after)) continue;
      matches.push({ ...alias, start: i, end: i + alias.text.length });
      i = i + alias.text.length - 1;
      break;
    }
  }
  return matches;
}

/**
 * Parse a money string in western or eastern digits, with an optional
 * currency symbol/code/Arabic name, e.g.:
 *
 * ```ts
 * parseMoney("1,234.56 ج.م.")        // { minorUnits: 123456, currency: "EGP" }
 * parseMoney("١٬٢٣٤٫٥٦ جنيه")         // { minorUnits: 123456, currency: "EGP" }
 * parseMoney("$1,234.56")             // { minorUnits: 123456, currency: "USD" }
 * parseMoney("12 جنيه و25 قرش")       // { minorUnits: 1225, currency: "EGP" }
 * parseMoney("25 قرش")                // { minorUnits: 25, currency: "EGP" }
 * parseMoney("(50.00) SAR")           // { minorUnits: -5000, currency: "SAR" }
 * parseMoney("not money")             // null
 * ```
 *
 * Returns `null` for anything that is not exactly one amount (plus an
 * optional minor-unit phrase of the same currency). Amounts written as
 * Arabic words ("خمسة جنيه") are not supported.
 */
function parseMajorAmount(
  text: string,
  currency: CurrencyCode,
): DecimalParts | null {
  if (currency === "QAR") {
    const scale = COMPACT_SCALES.find(({ word }) =>
      text.endsWith(` ${word}`),
    );

    if (scale) {
      const number = text.slice(0, -scale.word.length).trim();
      const parts = parseDecimalString(number);

      if (!parts) return null;

      return {
        ...parts,
        coefficient: parts.coefficient * 10n ** BigInt(scale.power),
      };
    }
  }

  return parseDecimalString(text);
}

export function parseMoney(
  input: string,
  options: ParseOptions = {},
): Money | null {
  if (typeof input !== "string") return null;
  const defaultCurrency = options.defaultCurrency ?? "EGP";
  assertCurrency(defaultCurrency);
  const rounding = options.rounding ?? "half-up";

  let text = normalizeDigits(input)
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "") // bidi controls
    .replace(/[\u064B-\u065F\u0670]/g, "") // Arabic diacritics (tanwin etc.)
    .replace(/ـ/g, "") // tatweel
    .replace(/٫/g, ".")
    .replace(/٬/g, ",")
    .replace(/[\u00A0\u202F\u2009]/g, " ")
    .replace(/−/g, "-")
    .trim();
  if (text === "") return null;

  // Sign: accounting parentheses, or a leading/trailing + or -.
  // Parentheses may wrap the whole string ("(50.00 SAR)") or just the
  // number ("(50.00) SAR", "SAR (50.00)").
  let sign: 1 | -1 = 1;
  let signSeen = false;
  if (text.includes("(") || text.includes(")")) {
    const paren = /^(.*?)\(([^()]*)\)(.*?)$/.exec(text);
    if (!paren) return null;
    const [, before = "", inner = "", after = ""] = paren;
    // Only a currency name may sit outside the parentheses, never digits.
    if (/\d/.test(before) || /\d/.test(after)) return null;
    sign = -1;
    signSeen = true;
    text = `${before} ${inner} ${after}`.trim();
  }
  if (text.startsWith("+") || text.startsWith("-")) {
    if (signSeen && text.startsWith("-")) return null;
    sign = text.startsWith("-") ? -1 : sign;
    signSeen = true;
    text = text.slice(1).trim();
  } else if (text.endsWith("-") || text.endsWith("+")) {
    if (signSeen) return null;
    sign = text.endsWith("-") ? -1 : 1;
    signSeen = true;
    text = text.slice(0, -1).trim();
  }
  if (text === "") return null;

  const matches = findAliases(text);
  if (matches.length > 2) return null;

  const toResult = (minor: bigint, currency: CurrencyCode): Money | null => {
    const signed = BigInt(sign) * minor;
    if (signed > MAX_SAFE || signed < -MAX_SAFE) return null;
    return money(Number(signed), currency);
  };

  // The legacy two-decimal parser rounds the magnitude first. For the new
  // three-decimal currencies, apply directional rounding to the signed
  // amount while retaining the existing sign handling and legacy behavior.
  const roundMagnitude = (parts: DecimalParts, scale: number, currency: CurrencyCode): bigint => {
    const directed = sign < 0 && assertCurrency(currency).exponent === 3
      ? rounding === "floor" ? "ceil" : rounding === "ceil" ? "floor" : rounding
      : rounding;
    return roundToScale(parts, scale, directed);
  };

  if (matches.length === 0) {
    const parts = parseMajorAmount(text, defaultCurrency);
    if (!parts || parts.sign < 0) return null;
    return toResult(roundMagnitude(parts, assertCurrency(defaultCurrency).exponent, defaultCurrency), defaultCurrency);
  }

  if (matches.length === 1) {
    const match = matches[0] as AliasMatch;
    const rest = `${text.slice(0, match.start)} ${text.slice(match.end)}`.trim();
    const parts =
      match.kind === "major"
        ? parseMajorAmount(rest, match.currency)
        : parseDecimalString(rest);
    if (!parts || parts.sign < 0) return null;
    // A minor-unit phrase ("25 قرش") counts minor units directly.
    const minor =
      match.kind === "minor"
        ? roundMagnitude(parts, 0, match.currency)
        : roundMagnitude(parts, assertCurrency(match.currency).exponent, match.currency);
    return toResult(minor, match.currency);
  }

  // Two matches: only "<amount> <major> و <amount> <minor>" of one currency.
  const [first, second] = matches as [AliasMatch, AliasMatch];
  if (first.kind !== "major" || second.kind !== "minor") return null;
  const sharedFils = second.currency === "AED" &&
    (first.currency === "KWD" || first.currency === "BHD");
  if (first.currency !== second.currency && !sharedFils) return null;
  const majorText = text.slice(0, first.start).trim();
  const between = text.slice(first.end, second.start).trim();
  const after = text.slice(second.end).trim();
  if (after !== "") return null;
  // Between the two phrases: a number, optionally preceded by و ("and").
  const minorText = between.replace(/^و\s*/, "").trim();
  const majorParts = parseDecimalString(majorText);
  const minorParts = parseDecimalString(minorText);
  if (!majorParts || !minorParts) return null;
  if (majorParts.sign < 0 || minorParts.sign < 0) return null;
  // "12.50 جنيه و25 قرش" would double-count the fraction; reject it.
  if (majorParts.scale > 0 && majorParts.coefficient % 10n ** BigInt(majorParts.scale) !== 0n) {
    return null;
  }
  const total =
    roundMagnitude(majorParts, assertCurrency(first.currency).exponent, first.currency) +
    roundMagnitude(minorParts, 0, first.currency);
  return toResult(total, first.currency);
}

/* ------------------------------------------------------------------ */
/* Arithmetic (same-currency only; no silent conversion)               */
/* ------------------------------------------------------------------ */

export function addMoney(a: Money, b: Money): Money {
  assertMoney(a);
  assertMoney(b);
  assertSameCurrency(a, b);
  return money(
    bigintToSafeNumber(
      BigInt(a.minorUnits) + BigInt(b.minorUnits),
      "Result",
    ),
    a.currency,
  );
}

export function subtractMoney(a: Money, b: Money): Money {
  assertMoney(a);
  assertMoney(b);
  assertSameCurrency(a, b);
  return money(
    bigintToSafeNumber(
      BigInt(a.minorUnits) - BigInt(b.minorUnits),
      "Result",
    ),
    a.currency,
  );
}

export function negateMoney(value: Money): Money {
  assertMoney(value);
  return money(-value.minorUnits, value.currency);
}

export function compareMoney(a: Money, b: Money): -1 | 0 | 1 {
  assertMoney(a);
  assertMoney(b);
  assertSameCurrency(a, b);
  if (a.minorUnits < b.minorUnits) return -1;
  if (a.minorUnits > b.minorUnits) return 1;
  return 0;
}

export function equalsMoney(a: Money, b: Money): boolean {
  assertMoney(a);
  assertMoney(b);
  return a.currency === b.currency && a.minorUnits === b.minorUnits;
}

export function isZero(value: Money): boolean {
  assertMoney(value);
  return value.minorUnits === 0;
}

/** Sum a list of same-currency amounts. Empty lists need `currency`. */
export function sumMoney(values: Money[], currency?: CurrencyCode): Money {
  if (values.length === 0) {
    if (currency === undefined) {
      throw new TypeError("sumMoney([]) needs an explicit currency.");
    }
    return money(0, currency);
  }
  return values.reduce((acc, value) => addMoney(acc, value));
}

/**
 * Multiply by an exact decimal factor (tax, discount, quantity…):
 * `multiplyMoney(money(10000, "EGP"), "0.14")` is 14.00 EGP of VAT,
 * rounded to the nearest piastre.
 */
export function multiplyMoney(
  value: Money,
  factor: number | string,
  rounding: RoundingMode = "half-up",
): Money {
  assertMoney(value);
  const parts = decimalFromAmount(factor);
  const product: DecimalParts = {
    sign: (value.minorUnits < 0 ? -1 : 1) * parts.sign === -1 ? -1 : 1,
    coefficient: BigInt(Math.abs(value.minorUnits)) * parts.coefficient,
    scale: parts.scale,
  };
  return money(
    bigintToSafeNumber(roundToScale(product, 0, rounding), "Result"),
    value.currency,
  );
}

/** Divide by a non-zero decimal divisor, rounding to whole minor units. */
export function divideMoney(
  value: Money,
  divisor: number | string,
  rounding: RoundingMode = "half-up",
): Money {
  assertMoney(value);
  const parts = decimalFromAmount(divisor);
  if (parts.coefficient === 0n) {
    throw new RangeError("Cannot divide money by zero.");
  }
  // minorUnits / (sign * coefficient / 10^scale)
  //   = minorUnits * 10^scale / (sign * coefficient), rounded exactly.
  const numerator = BigInt(Math.abs(value.minorUnits)) * 10n ** BigInt(parts.scale);
  const denominator = parts.coefficient;
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const sign: 1 | -1 =
    (value.minorUnits < 0 ? -1 : 1) * parts.sign === -1 ? -1 : 1;
  let increment = false;
  if (remainder !== 0n) {
    switch (rounding) {
      case "down":
        increment = false;
        break;
      case "up":
        increment = true;
        break;
      case "floor":
        increment = sign < 0;
        break;
      case "ceil":
        increment = sign > 0;
        break;
      case "half-up":
        increment = remainder * 2n >= denominator;
        break;
      case "half-even":
        increment =
          remainder * 2n > denominator ||
          (remainder * 2n === denominator && quotient % 2n === 1n);
        break;
    }
  }
  return money(
    bigintToSafeNumber(
      BigInt(sign) * (quotient + (increment ? 1n : 0n)),
      "Result",
    ),
    value.currency,
  );
}

/**
 * Split into `parts` shares that differ by at most one minor unit and sum
 * back to the original amount: splitting 100 piastres 3 ways gives
 * [34, 33, 33], never 33+33+33 with a piastre lost.
 */
export function splitMoney(value: Money, parts: number): Money[] {
  assertMoney(value);
  if (!Number.isInteger(parts) || parts < 1 || parts > 100_000) {
    throw new RangeError("parts must be an integer between 1 and 100000.");
  }
  const base = Math.trunc(value.minorUnits / parts);
  const remainder = value.minorUnits - base * parts;
  const step = remainder > 0 ? 1 : -1;
  return Array.from({ length: parts }, (_, i) =>
    money(base + (i < Math.abs(remainder) ? step : 0), value.currency),
  );
}

/**
 * Allocate proportionally to `ratios` using the largest-remainder method,
 * so the shares always sum exactly to the original amount.
 * `allocateMoney(money(100, "EGP"), [1, 1, 1])` → [34, 33, 33] piastres.
 */
export function allocateMoney(value: Money, ratios: number[]): Money[] {
  assertMoney(value);
  if (!Array.isArray(ratios) || ratios.length === 0) {
    throw new RangeError("ratios must be a non-empty array.");
  }
  const parts = ratios.map((ratio) => {
    if (typeof ratio !== "number" || !Number.isFinite(ratio) || ratio < 0) {
      throw new RangeError(`Ratios must be finite numbers >= 0, got ${String(ratio)}.`);
    }
    return decimalFromAmount(ratio);
  });
  const maxScale = Math.max(...parts.map((p) => p.scale));
  const weights = parts.map(
    (p) => p.coefficient * 10n ** BigInt(maxScale - p.scale),
  );
  const totalWeight = weights.reduce((acc, w) => acc + w, 0n);
  if (totalWeight === 0n) {
    throw new RangeError("At least one ratio must be greater than zero.");
  }

  const sign = value.minorUnits < 0 ? -1n : 1n;
  const total = BigInt(Math.abs(value.minorUnits));
  const shares = weights.map((w) => (total * w) / totalWeight);
  const remainders = weights.map((w) => (total * w) % totalWeight);
  let leftover = total - shares.reduce((acc, s) => acc + s, 0n);
  const order = remainders
    .map((remainder, index) => ({ remainder, index }))
    .sort((a, b) =>
      a.remainder === b.remainder
        ? a.index - b.index
        : a.remainder > b.remainder
          ? -1
          : 1,
    );
  for (const { index } of order) {
    if (leftover === 0n) break;
    shares[index] = (shares[index] as bigint) + 1n;
    leftover -= 1n;
  }
  return shares.map((share) =>
    money(bigintToSafeNumber(sign * share, "Share"), value.currency),
  );
}
