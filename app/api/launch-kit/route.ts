import { generateText } from "ai";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { fetchAuthMutation, fetchAuthQuery, getToken } from "@/lib/auth-server";
import { describeProviderError, getAiModel, getAiProvider } from "@/lib/ai";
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

  try {
    if (!getAiProvider().apiKey) {
      return jsonError(
        "The Launch Kit is not configured (missing AI provider key).",
        500,
      );
    }

    const body = (await req.json()) as RequestBody;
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

    const limit = await fetchAuthQuery(api.plans.checkTokenLimit, {});
    if (!limit.allowed) {
      return jsonError(
        limit.reason === "Not authenticated"
          ? "Sign in to use the Launch Kit."
          : "You have used all the tokens on your current plan. Upgrade to keep going.",
        limit.reason === "Not authenticated" ? 401 : 402,
      );
    }

    /**
     * Reserve a generation slot before the model runs. The plan limit is
     * enforced inside the Convex mutation, so the allowance cannot be
     * bypassed by calling this endpoint directly.
     */
    let begun: { kitId: Id<"launch_kits"> };
    try {
      begun = await fetchAuthMutation(api.launchKit.beginGeneration, {
        product,
        audience,
        idea,
      });
    } catch (err) {
      // The mutation rejects when the plan's document allowance is spent —
      // that is a plan limit, not a provider failure.
      const message =
        err instanceof Error ? err.message : "Couldn't start the generation.";
      if (/design document|not authenticated/i.test(message)) {
        return jsonError(message, /not authenticated/i.test(message) ? 401 : 402);
      }
      throw err;
    }
    kitId = begun.kitId;

    const provider = getAiProvider();
    const model = getAiModel(provider);

    let tokens = 0;

    // 1. Choose the style that best fits the idea.
    let style = isDesignStyleId(body.style) ? body.style : null;
    let styleReason = "";

    if (!style) {
      const pick = await generateText({
        model,
        system: PICK_STYLE_SYSTEM,
        prompt: buildPickerPrompt(idea, DESIGN_STYLES),
        maxOutputTokens: 200,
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
      await fetchAuthMutation(api.launchKit.cancelGeneration, { kitId });
      kitId = null;
      return jsonError("Unknown design style.", 400);
    }

    // 2. Write the document using that style as the aesthetic reference.
    const reference = await readReference(chosen.referenceFile);
    const generated = await generateText({
      model,
      system: DESIGN_SYSTEM,
      prompt: buildDesignPrompt(idea, chosen, reference),
      maxOutputTokens: 32000,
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
        await fetchAuthMutation(api.launchKit.cancelGeneration, { kitId });
      } catch (cancelErr) {
        console.error("[/api/launch-kit] failed to release slot:", cancelErr);
      }
    }

    const message =
      err instanceof Error ? err.message : "Couldn't generate the document.";
    console.error("[/api/launch-kit]", err);
    const described = describeProviderError(err);
    return jsonError(described.status === 502 ? message : described.message, described.status);
  }
}
