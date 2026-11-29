/* global BigInt */
// Exact arithmetic on fractions of BigInts, so decimals are never rounded off
// by floating point (0.1 + 0.2 is exactly 0.3).
// Note: avoid the ** operator here, the build turns it into Math.pow,
// which does not work with BigInt.

// Decimal places shown for results that never end, such as 1 / 3
const REPEATING_PLACES = 20;

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const FIVE = BigInt(5);
const TEN = BigInt(10);
const HUNDRED = BigInt(100);

const abs = (a) => (a < ZERO ? -a : a);
const gcd = (a, b) => (b === ZERO ? a : gcd(b, a % b));

// Fraction n / d in lowest terms, with the sign kept on n
const fraction = (n, d) => {
  if (d === ZERO) {
    throw new RangeError("Division by zero");
  }
  const sign = d < ZERO ? -ONE : ONE;
  const g = gcd(abs(n), abs(d));
  return { n: (sign * n) / g, d: (sign * d) / g };
};

const parseNumber = (text) => {
  const [whole, decimals = ""] = text.split(".");
  return fraction(
    BigInt(whole + decimals),
    BigInt("1" + "0".repeat(decimals.length))
  );
};

const operations = {
  "+": (a, b) => fraction(a.n * b.d + b.n * a.d, a.d * b.d),
  "-": (a, b) => fraction(a.n * b.d - b.n * a.d, a.d * b.d),
  "*": (a, b) => fraction(a.n * b.n, a.d * b.d),
  "/": (a, b) => fraction(a.n * b.d, a.d * b.n),
  // "200%10" means 10 percent of 200
  "%": (a, b) => fraction(a.n * b.n, a.d * b.d * HUNDRED),
};

// Evaluates an expression such as "-2+3*4". `previous` is the last answer
// ({ text, value }); it keeps full precision when the expression starts with it.
// Returns null when there is no number to evaluate.
export const evaluate = (expression, previous = null) => {
  const tokens = expression.match(/\d+(\.\d*)?|[+\-*/%]/g) || [];

  // A trailing "%" divides the last number by 100; other trailing operators are ignored
  const last = tokens[tokens.length - 1];
  const endsWithPercent = last === "%";
  if (last && last in operations) {
    tokens.pop();
  }

  const negative = tokens[0] === "-";
  if (negative) {
    tokens.shift();
  }
  if (tokens.length === 0) {
    return null;
  }

  const firstText = (negative ? "-" : "") + tokens[0];
  let first;
  if (previous && previous.text === firstText) {
    first = previous.value;
  } else {
    first = parseNumber(tokens[0]);
    if (negative) {
      first.n = -first.n;
    }
  }

  // *, / and % bind tighter than + and -
  const terms = [first];
  const additions = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const operator = tokens[i];
    const number = parseNumber(tokens[i + 1]);
    if (operator === "+" || operator === "-") {
      additions.push(operator);
      terms.push(number);
    } else {
      terms.push(operations[operator](terms.pop(), number));
    }
  }
  if (endsWithPercent) {
    terms.push(operations["%"](terms.pop(), parseNumber("1")));
  }

  return additions.reduce(
    (total, operator, i) => operations[operator](total, terms[i + 1]),
    terms[0]
  );
};

// A decimal ends only if the denominator has no prime factors besides 2 and 5
const isTerminating = (d) => {
  while (d % TWO === ZERO) d /= TWO;
  while (d % FIVE === ZERO) d /= FIVE;
  return d === ONE;
};

// Writes a fraction in plain decimal notation, never in exponent form
export const format = ({ n, d }) => {
  const sign = n < ZERO ? "-" : "";
  const whole = abs(n) / d;
  let remainder = abs(n) % d;
  const endless = !isTerminating(d);

  let decimals = "";
  let counted = 0; // leading zeros of a tiny number do not count
  while (remainder !== ZERO && !(endless && counted === REPEATING_PLACES)) {
    remainder *= TEN;
    const digit = remainder / d;
    remainder %= d;
    decimals += digit.toString();
    if (whole !== ZERO || counted > 0 || digit !== ZERO) {
      counted += 1;
    }
  }

  return sign + whole.toString() + (decimals ? "." + decimals : "");
};
