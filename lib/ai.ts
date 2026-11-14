import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

/**
 * The AI provider used by the chat and by the Launch Kit.
 *
 * Everything is env-overridable so a dead key can be swapped without a code
 * change:
 *
 *   AI_BASE_URL  — OpenAI-compatible base URL (defaults to CleanAPIS)
 *   AI_API_KEY   — the key for that provider
 *   AI_MODEL     — the model id
 *
 * The older `CLEANAPIS_*` variables are still honoured as a fallback.
 */

export type AiProvider = {
  name: string;
  baseURL: string;
  apiKey: string;
  model: string;
};

export class AiProviderError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AiProviderError";
    this.status = status;
  }
}

export function getAiProvider(): AiProvider {
  const baseURL =
    process.env.AI_BASE_URL?.trim() || "https://cleanapis.com/v1";
  const apiKey =
    process.env.AI_API_KEY?.trim() || process.env.CLEANAPIS_API_KEY?.trim() || "";
  const model =
    process.env.AI_MODEL?.trim() ||
    process.env.CLEANAPIS_MODEL?.trim() ||
    "gemini-3.7-flash";

  return { name: "ai", baseURL, apiKey, model };
}

/** True when the provider has everything it needs to serve a request. */
export function isAiConfigured(): boolean {
  return getAiProvider().apiKey.length > 0;
}

/**
 * Builds the model. The installed `ai` and `@ai-sdk/openai-compatible`
 * packages resolve different copies of `@ai-sdk/provider`, so their model
 * types do not line up — the runtime objects are compatible.
 */
export function getAiModel(provider = getAiProvider()): LanguageModel {
  if (!provider.apiKey) {
    throw new AiProviderError(
      "The AI provider is not configured (missing API key).",
      500,
    );
  }

  const client = createOpenAICompatible({
    name: provider.name,
    baseURL: provider.baseURL,
    apiKey: provider.apiKey,
  });

  return client(provider.model) as unknown as LanguageModel;
}

/**
 * Turns a provider failure into a message a user can act on.
 *
 * A revoked key or an exhausted balance is an operational problem, not
 * something the user did — it must not read like "you used too many
 * tokens", and it must not leak the provider's raw error text.
 */
export function describeProviderError(error: unknown): {
  message: string;
  status: number;
} {
  const raw =
    error instanceof Error ? error.message : "The AI provider is unavailable.";
  const statusCode =
    typeof (error as { statusCode?: number })?.statusCode === "number"
      ? (error as { statusCode?: number }).statusCode!
      : undefined;

  if (/insufficient_quota|insufficient_funds|billing/i.test(raw)) {
    return {
      message:
        "The AI provider's account has run out of credit, so requests are being rejected. Please try again shortly.",
      status: 503,
    };
  }

  if (
    statusCode === 401 ||
    /invalid_api_key|invalid or revoked|api key expired|unauthorized/i.test(raw)
  ) {
    return {
      message:
        "The AI provider rejected our credentials. This is a temporary outage — please try again shortly.",
      status: 503,
    };
  }

  if (statusCode === 429 || /rate limit|too many requests/i.test(raw)) {
    return {
      message:
        "The AI provider is rate limiting us right now. Please try again in a moment.",
      status: 503,
    };
  }

  return {
    message: "The AI provider could not complete the request. Please try again.",
    status: 502,
  };
}
