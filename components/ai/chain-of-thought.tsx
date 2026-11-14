"use client";

import { useState } from "react";
import { ChevronDown, Brain } from "lucide-react";

interface ChainOfThoughtProps {
  title?: string;
  content: string;
  defaultOpen?: boolean;
}

export function ChainOfThought({
  title = "Reasoning",
  content,
  defaultOpen = false,
}: ChainOfThoughtProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="cot">
      <button
        className="cot__trigger"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="cot__icon">
          <Brain size={14} />
        </span>
        <span className="cot__label">{title}</span>
        <ChevronDown
          size={14}
          className={`cot__chevron${open ? " cot__chevron--open" : ""}`}
        />
      </button>
      {open && (
        <div className="cot__body">
          <div className="cot__content">{content}</div>
        </div>
      )}
    </div>
  );
}
