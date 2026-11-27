import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

/**
 * The AI provider used by the chat and by the Launch Kit.
 *
 * Resolution order (per request):
 *   1. The signed-in user's BYOK config, when they chose to use it for the
 *      feature making the request.
 *   2. The platform env config: AI_BASE_URL / AI_API_KEY / AI_MODEL, falling
 *      back to the older CLEANAPIS_* variables.
 *
 * Everything is env-overridable so a dead platform key can be swapped without
 * a code change.
 */

export type AiProvider = {
  name: string;
  baseURL: string;
  apiKey: string;
  model: string;
  /** "user" when the request runs on the caller's own key. */
  source: "user" | "platform";
};

export class AiProviderError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AiProviderError";
    this.status = status;
  }
}

export type AiFeature = "chat" | "launch-kit";

export type UserAiConfig = {
  baseURL: string;
  apiKey: string;
  model: string;
  useForChat: boolean;
  useForLaunchKit: boolean;
} | null;

export function getPlatformAiProvider(): AiProvider | null {
  const baseURL =
    process.env.AI_BASE_URL?.trim() || "https://cleanapis.com/v1";
  const apiKey =
    process.env.AI_API_KEY?.trim() || process.env.CLEANAPIS_API_KEY?.trim() || "";
  const model =
    process.env.AI_MODEL?.trim() ||
    process.env.CLEANAPIS_MODEL?.trim() ||
    "gemini-3.7-flash";

  if (!apiKey) return null;
  return { name: "ai", baseURL, apiKey, model, source: "platform" };
}

export function getAiProvider(): AiProvider {
  const platform = getPlatformAiProvider();
  if (platform) return platform;
  // Return a placeholder so callers can inspect configuration state; model
  // construction will throw a clear error when the key is missing.
  return {
    name: "ai",
    baseURL: process.env.AI_BASE_URL?.trim() || "https://cleanapis.com/v1",
    apiKey: "",
    model:
      process.env.AI_MODEL?.trim() ||
      process.env.CLEANAPIS_MODEL?.trim() ||
      "gemini-3.7-flash",
    source: "platform",
  };
}

/** Resolve which provider to use for a feature, honoring the user's choice. */
export function resolveAiProvider(
  feature: AiFeature,
  userConfig: UserAiConfig,
): AiProvider | null {
  if (userConfig) {
    const wants =
      feature === "chat" ? userConfig.useForChat : userConfig.useForLaunchKit;
    if (wants && userConfig.apiKey) {
      return {
        name: "ai",
        baseURL: userConfig.baseURL || "https://api.openai.com/v1",
        apiKey: userConfig.apiKey,
        model: userConfig.model || "gpt-4o-mini",
        source: "user",
      };
    }
  }
  return getPlatformAiProvider();
}

/** True when the platform provider has everything it needs to serve a request. */
export function isAiConfigured(): boolean {
  return getPlatformAiProvider() !== null;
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
 * Groq's gpt-oss models spend output tokens on hidden reasoning. Low effort
 * keeps chat and the style picker responsive; the long-form Launch Kit
 * generation deliberately leaves the model at its default effort.
 */
export function getGroqReasoningOptions(provider: AiProvider) {
  if (!provider.baseURL.includes("groq.com")) return undefined;
  return { ai: { reasoningEffort: "low" } };
}

/**
 * Turns a provider failure into a message a user can act on.
 *
 * When the request ran on the caller's own key, the message must point at
 * their key/settings — not at "our" platform.
 */
export function describeProviderError(
  error: unknown,
  source: AiProvider["source"] = "platform",
): {
  message: string;
  status: number;
} {
  const raw =
    error instanceof Error ? error.message : "The AI provider is unavailable.";
  const statusCode =
    typeof (error as { statusCode?: number })?.statusCode === "number"
      ? (error as { statusCode?: number }).statusCode!
      : undefined;

  const yours = source === "user";

  // Some providers publish a per-minute token cap and mention their billing
  // page in the rejection. Match that before the billing patterns below so a
  // big-but-affordable request isn't reported as an empty account.
  if (/tokens per minute|\bTPM\b|request too large/i.test(raw)) {
    return {
      message: yours
        ? "Your AI provider's per-minute token limit was reached. Shorten the request or wait a minute, then try again."
        : "The platform AI's per-minute token limit was reached. Shorten the request or wait a minute, then try again.",
      status: 413,
    };
  }

  if (/insufficient_quota|insufficient_funds|billing/i.test(raw)) {
    return {
      message: yours
        ? "Your AI provider account is out of credit or billing needs attention. Check your provider account or update your key in Settings."
        : "The AI provider's account has run out of credit, so requests are being rejected. Please try again shortly.",
      status: 503,
    };
  }

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    /invalid_api_key|invalid or revoked|api key expired|unauthorized|forbidden/i.test(
      raw,
    )
  ) {
    return {
      message: yours
        ? "Your API key was rejected by the provider. Check the key, base URL, and model in Settings."
        : "The AI provider rejected our credentials. This is a temporary outage — please try again shortly.",
      status: 503,
    };
  }

  if (statusCode === 429 || /rate limit|too many requests/i.test(raw)) {
    return {
      message: yours
        ? "Your AI provider is rate limiting requests. Wait a moment and try again, or switch models/keys in Settings."
        : "The AI provider is rate limiting us right now. Please try again in a moment.",
      status: 503,
    };
  }

  return {
    message: yours
      ? "Your AI provider couldn't complete the request. Check your key and model in Settings, then try again."
      : "The AI provider could not complete the request. Please try again.",
    status: 502,
  };
}
