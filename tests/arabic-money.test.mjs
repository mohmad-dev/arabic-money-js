import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  CURRENCIES,
  addMoney,
  allocateMoney,
  compareMoney,
  convertDigits,
  divideMoney,
  equalsMoney,
  formatMoney,
  fromMinorUnits,
  isZero,
  minorToDecimalString,
  money,
  moneyFromAmount,
  multiplyMoney,
  negateMoney,
  normalizeDigits,
  parseMoney,
  splitMoney,
  subtractMoney,
  sumMoney,
  toMinorUnits,
} from "../dist/esm/index.js";

describe("toMinorUnits — exact decimal rounding", () => {
  test("converts major units to integer minor units", () => {
    assert.equal(toMinorUnits(12.34), 1234);
    assert.equal(toMinorUnits("12.34"), 1234);
    assert.equal(toMinorUnits(0), 0);
    assert.equal(toMinorUnits(-0.01), -1);
    assert.equal(toMinorUnits("1,234.56"), 123456);
    assert.equal(toMinorUnits("١٢٫٣٤"), 1234);
  });

  test("does not suffer float error: 1.005 -> 101, 2.675 -> 268", () => {
    // Math.round(1.005 * 100) === 100 in plain JS.
    assert.equal(toMinorUnits(1.005), 101);
    assert.equal(toMinorUnits(2.675), 268);
    assert.equal(toMinorUnits("1.004"), 100);
    assert.equal(toMinorUnits(-1.005), -101); // half away from zero
  });

  test("supports rounding modes", () => {
    assert.equal(toMinorUnits("1.005", "half-even"), 100);
    assert.equal(toMinorUnits("1.015", "half-even"), 102);
    assert.equal(toMinorUnits("1.009", "down"), 100);
    assert.equal(toMinorUnits("-1.009", "down"), -100);
    assert.equal(toMinorUnits("1.001", "up"), 101);
    assert.equal(toMinorUnits("-1.001", "floor"), -101);
    assert.equal(toMinorUnits("-1.009", "ceil"), -100);
  });

  test("rejects invalid amounts", () => {
    assert.throws(() => toMinorUnits(Number.NaN), RangeError);
    assert.throws(() => toMinorUnits(Number.POSITIVE_INFINITY), RangeError);
    assert.throws(() => toMinorUnits("12 EGP"), RangeError);
    assert.throws(() => toMinorUnits("1,5"), RangeError); // ambiguous grouping
    assert.throws(() => toMinorUnits("99999999999999999999"), RangeError);
  });
});

describe("money / conversions", () => {
  test("money() validates and freezes", () => {
    const value = money(123456, "EGP");
    assert.deepEqual(value, { minorUnits: 123456, currency: "EGP" });
    assert.ok(Object.isFrozen(value));
    assert.throws(() => money(12.5, "EGP"), RangeError);
    assert.throws(() => money(100, "GBP"), RangeError);
  });

  test("moneyFromAmount / fromMinorUnits / minorToDecimalString", () => {
    assert.deepEqual(moneyFromAmount(12.34, "SAR"), money(1234, "SAR"));
    assert.equal(fromMinorUnits(123456), 1234.56);
    assert.equal(minorToDecimalString(123456), "1234.56");
    assert.equal(minorToDecimalString(-5), "-0.05");
    assert.equal(minorToDecimalString(123456, 0), "1235");
    assert.equal(minorToDecimalString(123450, 3), "1234.500");
  });
});

describe("formatMoney", () => {
  test("formats each currency with its symbol", () => {
    assert.equal(formatMoney(123456, { currency: "EGP" }), "1,234.56 ج.م.");
    assert.equal(formatMoney(123456, { currency: "SAR" }), "1,234.56 ر.س.");
    assert.equal(formatMoney(123456, { currency: "AED" }), "1,234.56 د.إ.");
    assert.equal(formatMoney(123456, { currency: "USD" }), "$1,234.56");
    assert.equal(formatMoney(money(123456, "EGP")), "1,234.56 ج.م.");
    assert.equal(formatMoney(0, { currency: "EGP" }), "0.00 ج.م.");
    assert.equal(formatMoney(5, { currency: "EGP" }), "0.05 ج.م.");
    assert.equal(
      formatMoney(123456789, { currency: "EGP" }),
      "1,234,567.89 ج.م.",
    );
  });

  test("eastern digits use Arabic thousands/decimal separators", () => {
    assert.equal(
      formatMoney(123456, { currency: "EGP", digits: "eastern" }),
      "١٬٢٣٤٫٥٦ ج.م.",
    );
    assert.equal(
      formatMoney(-123456, { currency: "SAR", digits: "eastern" }),
      "-١٬٢٣٤٫٥٦ ر.س.",
    );
  });

  test("negatives and accounting style", () => {
    assert.equal(formatMoney(-123456, { currency: "EGP" }), "-1,234.56 ج.م.");
    assert.equal(formatMoney(-123456, { currency: "USD" }), "-$1,234.56");
    assert.equal(
      formatMoney(-123456, { currency: "EGP", accounting: true }),
      "(1,234.56 ج.م.)",
    );
  });

  test("currency display variants", () => {
    assert.equal(
      formatMoney(123456, { currency: "EGP", currencyDisplay: "code" }),
      "1,234.56 EGP",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", currencyDisplay: "name" }),
      "1,234.56 جنيه مصري",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", currencyDisplay: "none" }),
      "1,234.56",
    );
    assert.equal(
      formatMoney(123456, { currency: "USD", symbolPosition: "after" }),
      "1,234.56 $",
    );
  });

  test("fraction options", () => {
    assert.equal(
      formatMoney(1200, { currency: "SAR", showFraction: "auto" }),
      "12 ر.س.",
    );
    assert.equal(
      formatMoney(1250, { currency: "SAR", showFraction: "auto" }),
      "12.50 ر.س.",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", showFraction: "never" }),
      "1,235 ج.م.",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", fractionDigits: 0, rounding: "down" }),
      "1,234 ج.م.",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", fractionDigits: 3 }),
      "1,234.560 ج.م.",
    );
    assert.throws(
      () => formatMoney(100, { currency: "EGP", fractionDigits: 7 }),
      RangeError,
    );
  });

  test("grouping can be disabled or customized", () => {
    assert.equal(
      formatMoney(123456, { currency: "EGP", useGrouping: false }),
      "1234.56 ج.م.",
    );
    assert.equal(
      formatMoney(123456, {
        currency: "EGP",
        thousandsSeparator: " ",
        decimalSeparator: ",",
      }),
      "1 234,56 ج.م.",
    );
  });

  test("rejects a currency that contradicts the Money value", () => {
    assert.throws(
      () => formatMoney(money(100, "EGP"), { currency: "USD" }),
      TypeError,
    );
  });
});

describe("formatMoney compact notation", () => {
  test("is opt-in and leaves standard output unchanged", () => {
    assert.equal(formatMoney(123456, { currency: "EGP" }), "1,234.56 ج.م.");
    assert.equal(
      formatMoney(123456, { currency: "EGP", notation: "standard" }),
      "1,234.56 ج.م.",
    );
  });

  test("keeps exact piastres below 1,000 major units", () => {
    assert.equal(
      formatMoney(999, { currency: "EGP", notation: "compact" }),
      "9.99 ج.م.",
    );
    assert.equal(
      formatMoney(1_000, { currency: "EGP", notation: "compact" }),
      "10 ج.م.",
    );
    assert.equal(
      formatMoney(5, { currency: "EGP", notation: "compact" }),
      "0.05 ج.م.",
    );
  });

  test("scales at 1,000 / 1,000,000 major-unit boundaries", () => {
    assert.equal(
      formatMoney(100_000, { currency: "EGP", notation: "compact" }),
      "1 ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_000_000, { currency: "EGP", notation: "compact" }),
      "10 ألف ج.م.",
    );
    assert.equal(
      formatMoney(100_000_000, { currency: "EGP", notation: "compact" }),
      "1 مليون ج.م.",
    );
  });

  test("rounds 999,949 minor units up to 10 ألف", () => {
    assert.equal(
      formatMoney(999_949, { currency: "EGP", notation: "compact" }),
      "10 ألف ج.م.",
    );
    // 999,999.99 EGP would round to 1,000 ألف, so it promotes to مليون.
    assert.equal(
      formatMoney(99_999_999, {
        currency: "EGP",
        notation: "compact",
      }),
      "1 مليون ج.م.",
    );
  });

  test("supports negatives and accounting style", () => {
    assert.equal(
      formatMoney(-123_456, { currency: "EGP", notation: "compact" }),
      "-1.2 ألف ج.م.",
    );
    assert.equal(
      formatMoney(-999_949, { currency: "EGP", notation: "compact" }),
      "-10 ألف ج.م.",
    );
    assert.equal(
      formatMoney(-123_456, {
        currency: "EGP",
        notation: "compact",
        accounting: true,
      }),
      "(1.2 ألف ج.م.)",
    );
  });

  test("works with eastern digits and every currency display", () => {
    assert.equal(
      formatMoney(123_456, {
        currency: "EGP",
        notation: "compact",
        digits: "eastern",
      }),
      "١٫٢ ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_000_000, {
        currency: "EGP",
        notation: "compact",
        digits: "eastern",
      }),
      "١٠ ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_234_560, { currency: "USD", notation: "compact" }),
      "$12.3 ألف",
    );
    assert.equal(
      formatMoney(1_234_560, {
        currency: "EGP",
        notation: "compact",
        currencyDisplay: "code",
      }),
      "12.3 ألف EGP",
    );
    assert.equal(
      formatMoney(1_234_560, {
        currency: "EGP",
        notation: "compact",
        currencyDisplay: "none",
      }),
      "12.3 ألف",
    );
  });

  test("honours the rounding mode at the one-decimal boundary", () => {
    // 10,550 EGP is exactly 10.55 ألف.
    assert.equal(
      formatMoney(1_055_000, { currency: "EGP", notation: "compact" }),
      "10.6 ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_055_000, {
        currency: "EGP",
        notation: "compact",
        rounding: "down",
      }),
      "10.5 ألف ج.م.",
    );
    // 10,450 EGP is 10.45 ألف; half-even keeps the even tenth (10.4).
    assert.equal(
      formatMoney(1_045_000, {
        currency: "EGP",
        notation: "compact",
        rounding: "half-even",
      }),
      "10.4 ألف ج.م.",
    );
  });

  test("groups very large values while capped at مليار", () => {
    assert.equal(
      formatMoney(150_000_000_000_000, {
        currency: "EGP",
        notation: "compact",
        currencyDisplay: "none",
      }),
      "1,500 مليار",
    );
  });
});

describe("parseMoney", () => {
  test("parses symbols, codes and Arabic names", () => {
    assert.deepEqual(parseMoney("1,234.56 ج.م."), money(123456, "EGP"));
    assert.deepEqual(parseMoney("EGP 1,234.56"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("1234.56 جنيه"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("1234.56 جنيه مصري"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("500 ر.س."), money(50000, "SAR"));
    assert.deepEqual(parseMoney("500 ريال سعودي"), money(50000, "SAR"));
    assert.deepEqual(parseMoney("250.75 د.إ."), money(25075, "AED"));
    assert.deepEqual(parseMoney("250 درهم"), money(25000, "AED"));
    assert.deepEqual(parseMoney("$1,234.56"), money(123456, "USD"));
    assert.deepEqual(parseMoney("99.99 USD"), money(9999, "USD"));
    assert.deepEqual(parseMoney("99 دولار"), money(9900, "USD"));
  });

  test("parses eastern digits and Arabic separators", () => {
    assert.deepEqual(parseMoney("١٬٢٣٤٫٥٦ جنيه"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("٥٠٠ ر.س"), money(50000, "SAR"));
    assert.deepEqual(parseMoney("۱۲٫۵۰ درهم"), money(1250, "AED")); // extended digits
    assert.deepEqual(parseMoney("١٢٣٤"), money(123400, "EGP"));
  });

  test("parses minor-unit phrases", () => {
    assert.deepEqual(parseMoney("25 قرش"), money(25, "EGP"));
    assert.deepEqual(parseMoney("12 جنيه و25 قرش"), money(1225, "EGP"));
    assert.deepEqual(parseMoney("١٢ جنيه و ٢٥ قرشًا"), money(1225, "EGP"));
    assert.deepEqual(parseMoney("50 هللة"), money(50, "SAR"));
    assert.deepEqual(parseMoney("3 ريال و50 هللة"), money(350, "SAR"));
    assert.deepEqual(parseMoney("75 فلس"), money(75, "AED"));
    assert.deepEqual(parseMoney("99 سنت"), money(99, "USD"));
  });

  test("signs, parentheses and defaults", () => {
    assert.deepEqual(parseMoney("-50.25 ج.م"), money(-5025, "EGP"));
    assert.deepEqual(parseMoney("(50.00) SAR"), money(-5000, "SAR"));
    assert.deepEqual(parseMoney("(50.00 SAR)"), money(-5000, "SAR"));
    assert.deepEqual(parseMoney("SAR (50.00)"), money(-5000, "SAR"));
    assert.deepEqual(parseMoney("+12.5"), money(1250, "EGP"));
    assert.deepEqual(
      parseMoney("12.5", { defaultCurrency: "AED" }),
      money(1250, "AED"),
    );
    assert.deepEqual(parseMoney("1 234.56 EGP"), money(123456, "EGP"));
  });

  test("rounds extra fraction digits exactly", () => {
    assert.deepEqual(parseMoney("1.005 EGP"), money(101, "EGP"));
    assert.deepEqual(
      parseMoney("1.005 EGP", { rounding: "down" }),
      money(100, "EGP"),
    );
    assert.deepEqual(parseMoney("12.5 جنيه"), money(1250, "EGP"));
  });

  test("round-trips with formatMoney", () => {
    for (const currency of ["EGP", "SAR", "AED", "USD"]) {
      for (const digits of ["western", "eastern"]) {
        const original = money(-1234567, currency);
        assert.deepEqual(
          parseMoney(formatMoney(original, { digits })),
          original,
        );
      }
    }
  });

  test("returns null for non-money input", () => {
    for (const bad of [
      "",
      "   ",
      "not money",
      "جنيه",
      "1.2.3 EGP",
      "12,34 EGP", // invalid grouping, not guessed as a decimal comma
      "12 EGP USD", // two currencies
      "12 جنيه و25 هللة", // major/minor currency mismatch
      "12.50 جنيه و25 قرش", // fraction plus minor phrase double-counts
      "sale 50", // "le" inside a word is not the EGP alias
      "--50 EGP",
      "50%",
      "1e3 EGP",
    ]) {
      assert.equal(parseMoney(bad), null, JSON.stringify(bad));
    }
    assert.equal(parseMoney(42), null);
    assert.equal(parseMoney(null), null);
  });
});

describe("arithmetic", () => {
  test("add / subtract / negate / compare / equals / isZero / sum", () => {
    const a = money(123456, "EGP");
    const b = money(44, "EGP");
    assert.deepEqual(addMoney(a, b), money(123500, "EGP"));
    assert.deepEqual(subtractMoney(a, b), money(123412, "EGP"));
    assert.deepEqual(negateMoney(a), money(-123456, "EGP"));
    assert.equal(compareMoney(a, b), 1);
    assert.equal(compareMoney(b, a), -1);
    assert.equal(compareMoney(a, money(123456, "EGP")), 0);
    assert.ok(equalsMoney(a, money(123456, "EGP")));
    assert.ok(!equalsMoney(a, money(123456, "USD")));
    assert.ok(isZero(money(0, "SAR")));
    assert.deepEqual(sumMoney([a, b, money(500, "EGP")]), money(124000, "EGP"));
    assert.deepEqual(sumMoney([], "AED"), money(0, "AED"));
    assert.throws(() => sumMoney([]), TypeError);
  });

  test("refuses to mix currencies silently", () => {
    assert.throws(
      () => addMoney(money(100, "EGP"), money(100, "USD")),
      TypeError,
    );
    assert.throws(
      () => compareMoney(money(100, "EGP"), money(100, "SAR")),
      TypeError,
    );
  });

  test("multiply / divide with exact decimal factors", () => {
    // 14% VAT on 100.00 EGP.
    assert.deepEqual(
      multiplyMoney(money(10000, "EGP"), "0.14"),
      money(1400, "EGP"),
    );
    assert.deepEqual(multiplyMoney(money(333, "EGP"), 3), money(999, "EGP"));
    assert.deepEqual(
      multiplyMoney(money(101, "EGP"), "0.5"),
      money(51, "EGP"), // 50.5 rounds half-up
    );
    assert.deepEqual(divideMoney(money(10000, "EGP"), 3), money(3333, "EGP"));
    assert.deepEqual(
      divideMoney(money(-100, "EGP"), 3, "floor"),
      money(-34, "EGP"),
    );
    assert.throws(() => divideMoney(money(100, "EGP"), 0), RangeError);
  });

  test("splitMoney loses no minor units", () => {
    assert.deepEqual(
      splitMoney(money(100, "EGP"), 3).map((m) => m.minorUnits),
      [34, 33, 33],
    );
    assert.deepEqual(
      splitMoney(money(-100, "EGP"), 3).map((m) => m.minorUnits),
      [-34, -33, -33],
    );
    assert.deepEqual(
      splitMoney(money(1000, "SAR"), 4).map((m) => m.minorUnits),
      [250, 250, 250, 250],
    );
    assert.throws(() => splitMoney(money(100, "EGP"), 0), RangeError);
  });

  test("allocateMoney uses largest remainders and sums exactly", () => {
    assert.deepEqual(
      allocateMoney(money(100, "EGP"), [1, 1, 1]).map((m) => m.minorUnits),
      [34, 33, 33],
    );
    assert.deepEqual(
      allocateMoney(money(10000, "EGP"), [70, 30]).map((m) => m.minorUnits),
      [7000, 3000],
    );
    const shares = allocateMoney(money(999, "AED"), [1, 2, 3, 0]);
    assert.equal(
      shares.reduce((acc, m) => acc + m.minorUnits, 0),
      999,
    );
    assert.equal(shares[3].minorUnits, 0);
    assert.throws(() => allocateMoney(money(100, "EGP"), [0, 0]), RangeError);
    assert.throws(() => allocateMoney(money(100, "EGP"), []), RangeError);
  });
});

describe("digit conversion", () => {
  test("normalizeDigits and convertDigits", () => {
    assert.equal(normalizeDigits("١٢٣٤٥٦٧٨٩٠"), "1234567890");
    assert.equal(normalizeDigits("۱۲۳"), "123");
    assert.equal(convertDigits("Order 123", "eastern"), "Order ١٢٣");
    assert.equal(convertDigits("طلب ١٢٣", "western"), "طلب 123");
  });
});

describe("formatMoney — cross-check against Intl.NumberFormat", () => {
  const symbols = { EGP: "ج.م.", SAR: "ر.س.", AED: "د.إ.", USD: "$" };
  const cases = [
    ["EGP", 0],
    ["EGP", 5],
    ["EGP", 123456],
    ["EGP", -123456],
    ["EGP", 123456789],
    ["SAR", 123456],
    ["SAR", -123456],
    ["AED", 123456],
    ["AED", -123456],
    ["USD", 5],
    ["USD", 123456],
    ["USD", -123456],
  ];

  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  const westernize = (text) =>
    text
      .replace(/[٠-٩]/g, (digit) => String(arabicDigits.indexOf(digit)))
      .replace(/٬/g, ",")
      .replace(/٫/g, ".");

  // Pull the numeric part out of an Intl string: bidi marks and symbols are
  // documented differences, the digits, separators, sign and grouping are not.
  function intlNumber(text) {
    const clean = text.replace(/[\u061c\u200e\u200f\u00a0]/g, "");
    const firstDigit = clean.search(/[0-9٠-٩]/);
    const negative = clean.slice(0, firstDigit).includes("-");
    const match = clean.slice(firstDigit).match(/[0-9٠-٩][0-9٠-٩٬٫,.]*/);
    assert.ok(match, `no number in ${JSON.stringify(text)}`);
    return (negative ? "-" : "") + westernize(match[0]);
  }

  function ourNumber(text, currency) {
    return text.split(symbols[currency]).join("").replace(/\s+/g, "");
  }

  for (const [currency, amount] of cases) {
    test(`${currency} ${amount} keeps the en-EG and ar-EG number shape`, () => {
      const value = amount / 100;
      const ours = ourNumber(formatMoney(amount, { currency }), currency);
      const en = new Intl.NumberFormat("en-EG", { style: "currency", currency }).format(value);
      const ar = new Intl.NumberFormat("ar-EG", { style: "currency", currency }).format(value);
      assert.equal(ours, intlNumber(en));
      assert.equal(ours, intlNumber(ar));
    });
  }

  test("documents the intentional symbol and spacing differences", () => {
    assert.equal(formatMoney(123456, { currency: "EGP" }), "1,234.56 ج.م.");
    assert.equal(formatMoney(123456, { currency: "USD" }), "$1,234.56");

    const en = new Intl.NumberFormat("en-EG", { style: "currency", currency: "EGP" }).format(1234.56);
    assert.ok(en.includes("EGP"), "Intl puts the ISO code in the string");
    assert.ok(!en.includes("ج.م."), "Intl does not use the library Arabic symbol");

    const arUsd = new Intl.NumberFormat("ar-EG", { style: "currency", currency: "USD" }).format(1234.56);
    assert.ok(arUsd.includes("US$"), "ar-EG Intl spells USD as US$");
  });
});

describe("three-decimal Gulf currencies", () => {
  const currencies = [
    ["KWD", "د.ك.", "دينار كويتي", "فلس"],
    ["BHD", "د.ب.", "دينار بحريني", "فلس"],
    ["OMR", "ر.ع.", "ريال عماني", "بيسة"],
  ];

  for (const [currency, symbol, name, minorName] of currencies) {
    test(`${currency} uses 1,000 minor units and round-trips in both digit systems`, () => {
      assert.equal(CURRENCIES[currency].exponent, 3);
      assert.equal(toMinorUnits("1.234", { currency }), 1234);
      assert.equal(toMinorUnits("١٫٢٣٤", { currency }), 1234);
      assert.deepEqual(moneyFromAmount("1.234", currency), money(1234, currency));
      assert.equal(fromMinorUnits(1234, currency), 1.234);
      assert.equal(minorToDecimalString(1234, { currency }), "1.234");
      assert.equal(minorToDecimalString(5, { currency }), "0.005");
      assert.equal(formatMoney(1234567, { currency }), `1,234.567 ${symbol}`);
      assert.equal(formatMoney(5, { currency, digits: "eastern" }), `٠٫٠٠٥ ${symbol}`);
      for (const minorUnits of [0, 1, -1, 1234567, -1234567, Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER]) {
        const value = money(minorUnits, currency);
        for (const digits of ["western", "eastern"]) {
          for (const currencyDisplay of ["symbol", "code", "name"]) {
            const text = formatMoney(value, { digits, currencyDisplay, accounting: true });
            assert.deepEqual(parseMoney(text), value);
          }
        }
        assert.equal(toMinorUnits(minorToDecimalString(minorUnits, { currency }), { currency }), minorUnits);
      }
      assert.deepEqual(parseMoney("1.234", { defaultCurrency: currency }), money(1234, currency));
      assert.deepEqual(parseMoney(`١٢ ${name} و ٢٥ ${minorName}`), money(12025, currency));
      assert.deepEqual(parseMoney(`-12 ${name} و25 ${minorName}`), money(-12025, currency));
      assert.equal(parseMoney(`12.1 ${name} و25 ${minorName}`), null);
      assert.equal(parseMoney(`12.345 ${currency} USD`), null);
      assert.equal(parseMoney(`12.345 sale${currency}`), null);
    });

    test(`${currency} rounds half of a minor unit exactly, including signs`, () => {
      for (const [rounding, positive, negative] of [
        ["half-up", 1001, -1001],
        ["half-even", 1000, -1000],
        ["down", 1000, -1000],
        ["up", 1001, -1001],
        ["floor", 1000, -1001],
        ["ceil", 1001, -1000],
      ]) {
        assert.equal(toMinorUnits("1.0005", { currency, rounding }), positive);
        assert.equal(toMinorUnits("-1.0005", { currency, rounding }), negative);
        assert.equal(toMinorUnits(1.0005, { currency, rounding }), positive);
        assert.deepEqual(parseMoney(`١٫٠٠٠٥ ${currency}`, { rounding }), money(positive, currency));
        assert.deepEqual(parseMoney(`(١٫٠٠٠٥ ${currency})`, { rounding }), money(negative, currency));
      }
      assert.equal(toMinorUnits("1.0015", { currency, rounding: "half-even" }), 1002);
      assert.equal(toMinorUnits("0.0005", { currency }), 1);
      assert.equal(toMinorUnits("-0.0005", { currency }), -1);
      assert.equal(formatMoney(1005, { currency, fractionDigits: 2, currencyDisplay: "none" }), "1.01");
      assert.equal(minorToDecimalString(1005, { currency, fractionDigits: 2, rounding: "half-even" }), "1.00");
      assert.equal(formatMoney(-1005, { currency, fractionDigits: 2, rounding: "floor", currencyDisplay: "none" }), "-1.01");
      assert.equal(formatMoney(1000, { currency, showFraction: "auto", currencyDisplay: "none" }), "1");
      assert.throws(() => toMinorUnits("9007199254740.992", { currency }), RangeError);
      assert.equal(parseMoney(`9007199254740.992 ${currency}`), null);
    });

    test(`${currency} compact notation uses major-unit thresholds`, () => {
      const options = { currency, notation: "compact", currencyDisplay: "none" };
      assert.equal(formatMoney(999999, options), "999.999");
      assert.equal(formatMoney(1000000, options), "1 ألف");
      assert.equal(formatMoney(1250000, options), "1.3 ألف");
      assert.equal(formatMoney(999999999, options), "1 مليون");
      assert.equal(formatMoney(1000000000000, options), "1 مليار");
      assert.equal(formatMoney(1250000, { ...options, digits: "eastern" }), "١٫٣ ألف");
    });
  }

  test("shared minor-unit names preserve bare AED and explicit currency context", () => {
    assert.deepEqual(parseMoney("75 فلس"), money(75, "AED"));
    assert.deepEqual(parseMoney("75 فلس كويتي"), money(75, "KWD"));
    assert.deepEqual(parseMoney("75 فلس بحريني"), money(75, "BHD"));
    assert.deepEqual(parseMoney("75 بيسة"), money(75, "OMR"));
    assert.equal(parseMoney("12 KWD و25 فلس بحريني"), null);
    assert.equal(parseMoney("12 OMR و25 فلس"), null);
    assert.equal(parseMoney("12 KWD و25 هللة"), null);
    assert.equal(parseMoney("12 دينار"), null);
  });

  test("positional conversion arguments and EGP default are unchanged", () => {
    assert.equal(minorToDecimalString(123450, 3), "1234.500");
    assert.equal(minorToDecimalString(150, undefined, "floor"), "1.50");
    assert.equal(minorToDecimalString(125, 1, "half-even"), "1.2");
    assert.equal(fromMinorUnits(1234), 12.34);
    assert.equal(toMinorUnits("1.234"), 123);
  });
});

  describe("Qatari riyal (QAR)", () => {
  test("uses two fraction digits and the correct symbol", () => {
    assert.equal(CURRENCIES.QAR.exponent, 2);
    assert.equal(CURRENCIES.QAR.symbol, "ر.ق");
    assert.equal(toMinorUnits("12.34", { currency: "QAR" }), 1234);
    assert.equal(
      formatMoney(123456, { currency: "QAR" }),
      "1,234.56 ر.ق",
    );
    assert.equal(
      formatMoney(123456, { currency: "QAR", digits: "eastern" }),
      "١٬٢٣٤٫٥٦ ر.ق",
    );
  });

  test("round-trips in both digit systems", () => {
    for (const digits of ["western", "eastern"]) {
      for (const currencyDisplay of ["symbol", "code", "name"]) {
        for (const minorUnits of [0, 1, -1, 123456, -123456]) {
          const value = money(minorUnits, "QAR");
          const text = formatMoney(value, { digits, currencyDisplay });
          assert.deepEqual(parseMoney(text), value);
        }
      }
    }
  });

  test("recognizes qualified QAR aliases without changing SAR or AED", () => {
    assert.deepEqual(parseMoney("12 QAR"), money(1200, "QAR"));
    assert.deepEqual(parseMoney("12 ريال قطري"), money(1200, "QAR"));
    assert.deepEqual(parseMoney("25 درهم قطري"), money(25, "QAR"));
    assert.deepEqual(parseMoney("12 ريال"), money(1200, "SAR"));
    assert.deepEqual(parseMoney("12 درهم"), money(1200, "AED"));
    assert.equal(parseMoney("12 saleQAR"), null);
  });
    test("supports compact round-trips in both digit systems", () => {
    const cases = [
      [999, "9.99 ر.ق", "٩٫٩٩ ر.ق"],
      [120000, "1.2 ألف ر.ق", "١٫٢ ألف ر.ق"],
      [100000000, "1 مليون ر.ق", "١ مليون ر.ق"],
      [100000000000, "1 مليار ر.ق", "١ مليار ر.ق"],
    ];

    for (const [minorUnits, western, eastern] of cases) {
      for (const [digits, expected] of [
        ["western", western],
        ["eastern", eastern],
      ]) {
        const value = money(minorUnits, "QAR");
        const text = formatMoney(value, {
          notation: "compact",
          digits,
        });

        assert.equal(text, expected);
        assert.deepEqual(parseMoney(text), value);
      }
    }

    assert.equal(parseMoney("1.2 ألف SAR"), null);
  });
});

describe("prototype-lookup regression — inherited keys are not currencies", () => {
  // Regression: `CURRENCIES[currency]` resolved Object.prototype members,
  // so money(100, "constructor") was accepted as a currency.
  const inheritedKeys = [
    "constructor",
    "toString",
    "toLocaleString",
    "hasOwnProperty",
    "isPrototypeOf",
    "propertyIsEnumerable",
    "valueOf",
    "__proto__",
    "__defineGetter__",
    "__defineSetter__",
    "__lookupGetter__",
    "__lookupSetter__",
  ];

  test("money() rejects every inherited Object.prototype key", () => {
    for (const key of inheritedKeys) {
      assert.throws(() => money(100, key), RangeError, key);
      assert.throws(() => money(100, key), /Unsupported currency/, key);
    }
  });

  test("other currency-taking entry points reject inherited keys too", () => {
    for (const key of inheritedKeys) {
      assert.throws(() => moneyFromAmount(1, key), RangeError, key);
      assert.throws(() => formatMoney(100, { currency: key }), RangeError, key);
      assert.throws(() => toMinorUnits(1, { currency: key }), RangeError, key);
      assert.throws(
        () => formatMoney({ minorUnits: 100, currency: key }),
        RangeError,
        key,
      );
    }
  });

  test("real currencies still work and Object.prototype is untouched", () => {
    assert.deepEqual(money(100, "EGP"), { minorUnits: 100, currency: "EGP" });
    assert.deepEqual(money(100, "QAR"), { minorUnits: 100, currency: "QAR" });
    assert.equal({}.polluted, undefined);
    assert.equal(Object.getPrototypeOf(CURRENCIES), Object.prototype);
  });
});
