"use client";

import { useState } from "react";
import { ChevronDown, Coins, Clock, Cpu } from "lucide-react";

interface ContextProps {
  tokens?: number;
  model?: string;
  latencyMs?: number;
  cost?: string;
  plan?: string;
  tokensUsed?: number;
  tokensLimit?: number;
}

export function Context({
  tokens,
  model = "gemini-3.7-flash",
  latencyMs,
  cost,
  plan,
  tokensUsed,
  tokensLimit,
}: ContextProps) {
  const [open, setOpen] = useState(false);

  const formattedTokens = tokens ? tokens.toLocaleString() : "—";
  const formattedLatency = latencyMs ? `${(latencyMs / 1000).toFixed(1)}s` : "—";
  const used = tokensUsed ?? 0;
  const limit = tokensLimit ?? 1000;
  const percentage = Math.min(100, Math.round((used / limit) * 100));

  return (
    <div className="ctx">
      <button
        className="ctx__trigger"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="ctx__badge">
          <Coins size={12} />
          <span>{used.toLocaleString()} / {limit.toLocaleString()}</span>
        </span>
        <ChevronDown
          size={12}
          className={`ctx__chevron${open ? " ctx__chevron--open" : ""}`}
        />
      </button>
      {open && (
        <div className="ctx__body">
          {plan && (
            <div className="ctx__row">
              <Cpu size={12} />
              <span className="ctx__label">Plan</span>
              <span className="ctx__value">{plan}</span>
            </div>
          )}
          <div className="ctx__row">
            <Coins size={12} />
            <span className="ctx__label">Tokens used</span>
            <span className="ctx__value">{used.toLocaleString()} / {limit.toLocaleString()}</span>
          </div>
          <div className="ctx__row">
            <div className="ctx__progress">
              <div
                className="ctx__progress-bar"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
          {tokens !== undefined && (
            <div className="ctx__row">
              <Coins size={12} />
              <span className="ctx__label">Last message</span>
              <span className="ctx__value">{formattedTokens} tokens</span>
            </div>
          )}
          {latencyMs !== undefined && (
            <div className="ctx__row">
              <Clock size={12} />
              <span className="ctx__label">Latency</span>
              <span className="ctx__value">{formattedLatency}</span>
            </div>
          )}
          {cost && (
            <div className="ctx__row">
              <Coins size={12} />
              <span className="ctx__label">Cost</span>
              <span className="ctx__value">{cost}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
