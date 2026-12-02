"use client";
import { useState } from "react";

export function QuantitySelector({
  stock,
  value: controlledValue,
  onChange,
}: {
  stock: number;
  value?: number;
  onChange?: (value: number) => void;
}) {
  const [internalValue, setInternalValue] = useState(1);
  const value = controlledValue !== undefined ? controlledValue : internalValue;

  const handleUpdate = (next: number) => {
    const clamped = Math.max(1, Math.min(stock, next));
    if (controlledValue === undefined) {
      setInternalValue(clamped);
    }
    onChange?.(clamped);
  };

  return (
    <div>
      <span className="mb-2 block text-xs sm:text-sm font-semibold text-[var(--text)]">Quantity</span>
      <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-white shadow-xs">
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={value <= 1}
          onClick={() => handleUpdate(value - 1)}
          className="grid size-10 place-items-center text-lg font-medium text-[var(--text)] hover:bg-[var(--muted-surface)] disabled:opacity-40 active:scale-95 transition"
        >
          −
        </button>
        <output
          className="grid min-w-10 px-2 place-items-center font-bold text-sm text-[var(--text)]"
          aria-label="Current quantity"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label="Increase quantity"
          disabled={value >= stock}
          onClick={() => handleUpdate(value + 1)}
          className="grid size-10 place-items-center text-lg font-medium text-[var(--text)] hover:bg-[var(--muted-surface)] disabled:opacity-40 active:scale-95 transition"
        >
          +
        </button>
      </div>
    </div>
  );
}
