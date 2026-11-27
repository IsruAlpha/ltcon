import { generateText } from "ai";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { fetchAuthMutation, fetchAuthQuery, getToken } from "@/lib/auth-server";
import { describeProviderError, getAiModel, getGroqReasoningOptions } from "@/lib/ai";
import { resolveProviderForFeature } from "@/lib/user-ai";
import { getDesignStyle, isDesignStyleId, DESIGN_STYLES } from "@/lib/design-styles";
import {
  buildDesignPrompt,
  buildPickerPrompt,
  DESIGN_SYSTEM,
  PICK_STYLE_SYSTEM,
} from "@/lib/design-prompt";

export const runtime = "nodejs";
export const maxDuration = 120;

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** Rough token count when the provider does not report usage. */
function estimateTokens(text: string) {
  return Math.ceil(text.length / 4);
}

/**
 * The style references are full design systems (20k+ characters). Groq's
 * on-demand tier allows 8k tokens per minute per request, so sending a whole
 * reference can push a generation over the limit before it starts. About 5k
 * characters carry the colours, type, spacing and component guidance the
 * model needs; the rest is depth we can trade for a working request.
 */
const MAX_REFERENCE_CHARS = 5_000;

/** Output budget that fits the reference, skeleton and a full document under
 * Groq's per-minute ceiling. Other providers get a larger document. */
const GROQ_MAX_OUTPUT_TOKENS = 6_000;

function compactReference(text: string) {
  if (text.length <= MAX_REFERENCE_CHARS) return text;
  // Prefer cutting at a section heading so the reference keeps complete
  // tables and component specs instead of ending mid-row.
  const slice = text.slice(0, MAX_REFERENCE_CHARS);
  const cut = slice.lastIndexOf("\n## ");
  const kept = cut > 0 ? slice.slice(0, cut) : slice;
  return `${kept.trimEnd()}\n\n[Reference truncated to stay within the provider's request limit.]`;
}

/**
 * Models like to wrap a whole document in a ```markdown fence even when told
 * not to. Strip it so the download is a clean `design.md`.
 */
function stripFence(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)\n?```$/);
  return fenced ? fenced[1].trim() : trimmed;
}

function readUsage(usage: unknown, fallbackText: string) {
  const u = usage as
    | { inputTokens?: number; outputTokens?: number; totalTokens?: number }
    | undefined;
  if (u?.totalTokens && Number.isFinite(u.totalTokens)) return u.totalTokens;
  const input = u?.inputTokens ?? 0;
  const output = u?.outputTokens ?? estimateTokens(fallbackText);
  return input + output;
}

/** Reads one of the bundled style references from disk. */
async function readReference(fileName: string) {
  const filePath = path.join(process.cwd(), "design-references", fileName);
  return readFile(filePath, "utf8");
}

type RequestBody = {
  product?: string;
  audience?: string;
  idea?: string;
  /** Force a specific style instead of letting the model pick one. */
  style?: string;
};

export async function POST(req: Request) {
  let kitId: Id<"launch_kits"> | null = null;
  let tokens = 0;
  let providerSource: "user" | "platform" = "platform";
  let usingUserKey = false;

  try {
    let body: RequestBody;
    try {
      body = (await req.json()) as RequestBody;
    } catch {
      return jsonError("Invalid request.", 400);
    }

    const product = (body.product ?? "").trim();
    const audience = (body.audience ?? "").trim();

    if (!product || !audience) {
      return jsonError("Tell us what to build and who it is for.", 400);
    }

    const idea = (
      body.idea?.trim() || `Build a ${product} for ${audience}.`
    ).replace(/\s+/g, " ");

    /**
     * Server-side auth + plan enforcement. The route is public, so the
     * session is verified here instead of trusting the client.
     */
    const token = await getToken();
    if (!token) {
      return jsonError("Sign in to use the Launch Kit.", 401);
    }

    const resolved = await resolveProviderForFeature("launch-kit");
    const provider = resolved.provider;
    usingUserKey = resolved.usingUserKey;
    providerSource = provider?.source ?? "platform";

    if (!provider) {
      return jsonError(
        "Launch Kit generation isn't available yet. Add your own API key in Settings (and choose to use it for Launch Kit), or try again later when platform AI is available.",
        503,
      );
    }

    // Platform AI is metered. When the user brings their own key, they pay
    // their provider — so platform token limits and document allowances don't
    // apply.
    if (!usingUserKey) {
      const limit = await fetchAuthQuery(api.plans.checkTokenLimit, {});
      if (!limit.allowed) {
        return jsonError(
          limit.reason === "Not authenticated"
            ? "Sign in to use the Launch Kit."
            : "You have used all the platform tokens on your current plan. Add your own API key in Settings to keep generating, or upgrade your plan.",
          limit.reason === "Not authenticated" ? 401 : 402,
        );
      }
    }

    /**
     * Reserve a generation slot before the model runs. Platform generations are
     * enforced against the plan allowance; BYOK generations run on the caller's
     * own key and don't consume the platform allowance.
     */
    try {
      if (usingUserKey) {
        const begun = await fetchAuthMutation(api.launchKit.beginGenerationByok, {
          product,
          audience,
          idea,
        });
        kitId = begun.kitId;
      } else {
        const begun = await fetchAuthMutation(api.launchKit.beginGeneration, {
          product,
          audience,
          idea,
        });
        kitId = begun.kitId;
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Couldn't start the generation.";
      if (/design document|not authenticated/i.test(message)) {
        return jsonError(
          message,
          /not authenticated/i.test(message) ? 401 : 402,
        );
      }
      throw err;
    }

    const model = getAiModel(provider);

    // 1. Choose the style that best fits the idea.
    let style = isDesignStyleId(body.style) ? body.style : null;
    let styleReason = "";

    if (!style) {
      const pickerPrompt = buildPickerPrompt(idea, DESIGN_STYLES);
      const pick = await generateText({
        model,
        system: PICK_STYLE_SYSTEM,
        prompt: pickerPrompt,
        maxOutputTokens: 200,
        providerOptions: getGroqReasoningOptions(provider),
      });
      tokens += readUsage(pick.usage, pick.text);

      try {
        const parsed = JSON.parse(
          pick.text.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim(),
        ) as { style?: string; reason?: string };
        if (isDesignStyleId(parsed.style)) {
          style = parsed.style;
          styleReason = typeof parsed.reason === "string" ? parsed.reason : "";
        }
      } catch {
        // Fall through to the deterministic pick below.
      }
    }

    if (!style) {
      // Deterministic fallback so a failed picker never blocks a generation.
      style = product.toLowerCase().includes("dashboard") ? "linear" : "vercel";
    }

    const chosen = getDesignStyle(style);
    if (!chosen) {
      await fetchAuthMutation(
        usingUserKey ? api.launchKit.cancelByokGeneration : api.launchKit.cancelGeneration,
        { kitId },
      );
      kitId = null;
      return jsonError("Unknown design style.", 400);
    }

    // 2. Write the document using that style as the aesthetic reference.
    const reference = compactReference(await readReference(chosen.referenceFile));
    const designPrompt = buildDesignPrompt(idea, chosen, reference);
    const isGroq = provider.baseURL.includes("groq.com");
    const generated = await generateText({
      model,
      system: DESIGN_SYSTEM,
      prompt: designPrompt,
      maxOutputTokens: isGroq ? GROQ_MAX_OUTPUT_TOKENS : 32_000,
      providerOptions: getGroqReasoningOptions(provider),
    });
    tokens += readUsage(generated.usage, generated.text);

    const content = stripFence(generated.text);
    if (content.length < 200) {
      throw new Error("The generated document came back empty.");
    }

    const title = content.match(/^#\s+(.+)$/m)?.[1]?.trim();

    // If storing fails, the outer handler releases the reserved slot and
    // deletes the pending document, so the allowance is not consumed.
    await fetchAuthMutation(api.launchKit.completeGeneration, {
      kitId,
      style: chosen.id,
      styleReason: styleReason || undefined,
      title,
      content,
      tokens,
      chargeTokens: !usingUserKey,
    });
    kitId = null;

    return new Response(
      JSON.stringify({
        ok: true,
        style: chosen.id,
        styleName: chosen.name,
        styleMood: chosen.mood,
        styleReason,
        title: title ?? `${product} — Design System`,
        content,
        tokens,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  } catch (err) {
    // Give the reserved slot back — a failed generation must not cost the
    // user one of their plan's documents.
    if (kitId) {
      try {
        await fetchAuthMutation(
          usingUserKey ? api.launchKit.cancelByokGeneration : api.launchKit.cancelGeneration,
          { kitId },
        );
      } catch (cancelErr) {
        console.error("[/api/launch-kit] failed to release slot:", cancelErr);
      }
    }

    const message =
      err instanceof Error ? err.message : "Couldn't generate the document.";
    console.error("[/api/launch-kit]", err);
    const described = describeProviderError(err, providerSource);
    return jsonError(
      described.status === 502 && !/missing|not configured|Sign in|allowance|tokens/i.test(message)
        ? message
        : described.message,
      described.status,
    );
  }
}
