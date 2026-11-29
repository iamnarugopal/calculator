import React, { useState } from "react";
import { evaluate, format } from "../utils/calculate";

const DIVIDE_BY_ZERO = "Can't divide by 0";
const initialState = {
  expression: "",
  answer: null, // set after "=" until the next key press
  previous: null, // last answer at full precision
};

// Adds a digit, decimal point or operator to the expression
const append = (expression, key) => {
  const number = expression.match(/[\d.]*$/)[0]; // number being typed

  if (key === ".") {
    if (number.includes(".")) return expression;
    return expression + (number ? "." : "0.");
  }
  if (/\d/.test(key)) {
    // no leading zeros such as "05"
    return number === "0" ? expression.slice(0, -1) + key : expression + key;
  }
  // an operator replaces a trailing operator or decimal point
  const base = expression.replace(/[+\-*/%.]$/, "");
  if (!base) return key === "-" ? key : "";
  return base + key;
};

const press = (state, key) => {
  const { expression, answer, previous } = state;
  const failed = answer === DIVIDE_BY_ZERO;

  if (key === "C") return initialState;

  if (key === "del") {
    if (failed) return initialState;
    const next = (answer ?? expression).slice(0, -1);
    const keep = answer === null && previous && next.startsWith(previous.text);
    return { expression: next, answer: null, previous: keep ? previous : null };
  }

  if (key === "=") {
    if (answer !== null) return state;
    try {
      const value = evaluate(expression, previous);
      if (value === null) return state;
      const text = format(value);
      return { expression, answer: text, previous: { text, value } };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return { expression, answer: DIVIDE_BY_ZERO, previous: null };
    }
  }

  if (answer === null) {
    return { ...state, expression: append(expression, key) };
  }
  // After "=": an operator continues from the answer, a number starts afresh
  const isOperator = /[+\-*/%]/.test(key);
  const base = isOperator && !failed ? answer : "";
  return {
    expression: append(base, key),
    answer: null,
    previous: base ? previous : null,
  };
};

const Calculator = () => {
  const [{ expression, answer }, setState] = useState(initialState);

  const clickHandler = (e) => {
    const key = e.target.value;
    setState((state) => press(state, key));
  };

  const char = [
    "C",
    "del",
    "%",
    "/",
    "7",
    "8",
    "9",
    "*",
    "4",
    "5",
    "6",
    "-",
    "1",
    "2",
    "3",
    "+",
    "0",
    ".",
    "=",
  ];

  return (
    <div className="caldiv">
      <div className="caltop">
        <div className="caltoptext1">{expression}</div>
        <div className={`caltoptext2${answer !== null ? " is-answer" : ""}`}>
          {answer ?? expression}
        </div>
      </div>
      <div className="calbot">
        <div className="calbotinn">
          <ul>
            {char?.map((item, i) => {
              return (
                <li key={i}>
                  <input
                    onClick={clickHandler}
                    type="button"
                    value={item}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Calculator;
