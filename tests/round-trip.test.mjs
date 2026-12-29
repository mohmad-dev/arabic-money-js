import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney, parseMoney } from "../dist/esm/index.js";

const currencies = ["EGP", "SAR", "AED", "USD", "KWD", "BHD", "OMR", "QAR"];
const edgeAmounts = [
  0,
  1,
  -1,
  5,
  99,
  100,
  999,
  1000,
  123456,
  -123456,
  123456789012345,
  -123456789012345,
];

function seededAmounts(count) {
  let state = 0x2f6e2b1;
  const amounts = [];
  for (let i = 0; i < count; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const magnitude = state % 1000000000000;
    amounts.push(i % 3 === 0 ? -magnitude : magnitude);
  }
  return amounts;
}

for (const currency of currencies) {
  for (const digits of ["western", "eastern"]) {
    test(`parseMoney(formatMoney(x)) round-trips ${currency} with ${digits} digits`, () => {
      for (const minorUnits of [...edgeAmounts, ...seededAmounts(40)]) {
        const formatted = formatMoney(minorUnits, { currency, digits });
        assert.deepEqual(
          parseMoney(formatted),
          { minorUnits, currency },
          `${currency} ${digits} ${minorUnits} formatted as ${formatted}`,
        );
      }
    });
  }
}
