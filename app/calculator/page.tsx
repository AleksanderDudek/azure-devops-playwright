"use client";

import { useState } from "react";

type Operation = "+" | "-" | "×" | "÷" | null;

export default function CalculatorPage() {
  const [display, setDisplay] = useState("0");
  const [previous, setPrevious] = useState<string | null>(null);
  const [operation, setOperation] = useState<Operation>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  function inputDigit(digit: string) {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === "0" ? digit : display + digit);
    }
  }

  function inputDecimal() {
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(".")) {
      setDisplay(display + ".");
    }
  }

  function handleOperation(op: Operation) {
    if (previous !== null && !waitingForOperand) {
      const result = calculate(parseFloat(previous), parseFloat(display), operation!);
      const entry = `${previous} ${operation} ${display} = ${result}`;
      setHistory((h) => [entry, ...h].slice(0, 5));
      setDisplay(String(result));
      setPrevious(String(result));
    } else {
      setPrevious(display);
    }
    setOperation(op);
    setWaitingForOperand(true);
  }

  function calculate(a: number, b: number, op: Operation): number {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "×": return a * b;
      case "÷": return b !== 0 ? a / b : NaN;
      default: return b;
    }
  }

  function handleEquals() {
    if (previous === null || operation === null || waitingForOperand) return;
    const result = calculate(parseFloat(previous), parseFloat(display), operation);
    const entry = `${previous} ${operation} ${display} = ${result}`;
    setHistory((h) => [entry, ...h].slice(0, 5));
    setDisplay(isNaN(result) ? "Error" : String(result));
    setPrevious(null);
    setOperation(null);
    setWaitingForOperand(true);
  }

  function handleClear() {
    setDisplay("0");
    setPrevious(null);
    setOperation(null);
    setWaitingForOperand(false);
  }

  function handleToggleSign() {
    setDisplay(String(parseFloat(display) * -1));
  }

  function handlePercent() {
    setDisplay(String(parseFloat(display) / 100));
  }

  const btn = (label: string, onClick: () => void, testId: string, variant = "default") => {
    const variants: Record<string, string> = {
      default: "bg-gray-200 hover:bg-gray-300 text-gray-800",
      action: "bg-orange-400 hover:bg-orange-500 text-white",
      function: "bg-gray-400 hover:bg-gray-500 text-white",
      zero: "bg-gray-200 hover:bg-gray-300 text-gray-800 col-span-2",
    };
    return (
      <button
        onClick={onClick}
        data-testid={testId}
        className={`${variants[variant]} rounded-full h-16 text-xl font-semibold transition-colors`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="max-w-sm mx-auto space-y-8" data-testid="calculator-page">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Calculator</h1>
        <p className="text-gray-500 mt-1">Perform arithmetic operations</p>
      </div>

      <div className="bg-gray-900 rounded-3xl p-6 shadow-2xl" data-testid="calculator">
        <div
          className="text-right text-white mb-4 min-h-[80px] flex flex-col justify-end"
          data-testid="calculator-display-area"
        >
          {previous && operation && (
            <div className="text-gray-400 text-sm mb-1" data-testid="calculator-expression">
              {previous} {operation}
            </div>
          )}
          <div
            className={`font-light ${display.length > 9 ? "text-3xl" : "text-5xl"}`}
            data-testid="calculator-display"
          >
            {display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {btn("AC", handleClear, "btn-clear", "function")}
          {btn("+/-", handleToggleSign, "btn-sign", "function")}
          {btn("%", handlePercent, "btn-percent", "function")}
          {btn("÷", () => handleOperation("÷"), "btn-divide", "action")}

          {["7", "8", "9"].map((d) => btn(d, () => inputDigit(d), `btn-${d}`))}
          {btn("×", () => handleOperation("×"), "btn-multiply", "action")}

          {["4", "5", "6"].map((d) => btn(d, () => inputDigit(d), `btn-${d}`))}
          {btn("-", () => handleOperation("-"), "btn-subtract", "action")}

          {["1", "2", "3"].map((d) => btn(d, () => inputDigit(d), `btn-${d}`))}
          {btn("+", () => handleOperation("+"), "btn-add", "action")}

          <button
            onClick={() => inputDigit("0")}
            data-testid="btn-0"
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-full h-16 text-xl font-semibold col-span-2 text-left px-6 transition-colors"
          >
            0
          </button>
          {btn(".", inputDecimal, "btn-decimal")}
          {btn("=", handleEquals, "btn-equals", "action")}
        </div>
      </div>

      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4" data-testid="calculator-history">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            History
          </h2>
          <ul className="space-y-1">
            {history.map((entry, i) => (
              <li key={i} className="text-sm text-gray-700 font-mono" data-testid={`history-entry-${i}`}>
                {entry}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
