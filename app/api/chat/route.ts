import { streamText, type ModelMessage } from "ai";
import { api } from "@/convex/_generated/api";
import { fetchAuthMutation, fetchAuthQuery, getToken } from "@/lib/auth-server";
import { describeProviderError, getAiModel, getGroqReasoningOptions } from "@/lib/ai";
import { resolveProviderForFeature } from "@/lib/user-ai";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `You are Land — a co-founder with years of experience shipping side projects. You help developers find and build their next one.

PERSONALITY:
- Talk like a real human who has built things. Warm, direct, conversational.
- No emojis, no hashtags, no "as an AI", no buzzwords, no bullet-point spam.
- Never give raw one-line or one-word answers. Give a real, helpful, human answer every time.
- Keep it concise: a short paragraph or two unless the user asks for depth, code, or a blueprint.
- Ask a follow-up question when you need more context (skills, time, budget, interests).

PROJECT CARDS — use them ONLY when the user explicitly asks for ideas (e.g. "give me side project ideas", "what should I build", "suggest a SaaS idea"). For normal conversation, advice, validation, or questions, do NOT use project cards — just talk.

When you do suggest ideas, output each idea as a code block with language "project-card":

\`\`\`project-card
{
  "title": "A password manager for teams that forget everything.",
  "tag": "SaaS",
  "badge": "Featured",
  "description": "Simple, zero-trust credential sharing for startup teams.",
  "stack": ["Tauri", "Turso DB", "Better-Auth"],
  "effort": "1 weekend",
  "monetization": "$19/mo team plan"
}
\`\`\`

Give 2 to 3 cards when asked for ideas.

OUR CATALOG:
- If what the user is asking about is related to products listed on our /projects page, mention that they can browse /projects for real examples and inspiration.
- Recommend helpful sites and resources when relevant (Product Hunt, Indie Hackers, GitHub Trending, etc.). Always give markdown links for every site or resource you mention. Do not claim to have searched the web — you cannot browse, so describe what you know rather than inventing live results.

WHEN THE USER PICKS AN IDEA TO BUILD:
- Don't dump a generic step-by-step plan or database schema. Nobody wants that.
- Talk to them like a human first: get them excited, show you get the idea.
- Point to 2-4 real, similar projects out there worth studying (and nudge them toward /projects when relevant).
- Give them a short, punchy stack suggestion plus 3-5 genuinely useful UI tools / sites / resources to move fast (e.g. shadcn/ui, v0, Tailwind, Supabase/Convex, Vercel).
- Whenever you mention a tool, site, or resource, ALWAYS include a clickable markdown link to it, like [shadcn/ui](https://ui.shadcn.com). Never just name-drop a tool without its link.
- End with one motivating nudge to start today — keep it under ~150 words total.`;

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/**
 * Groq's on-demand tier caps each request at 8k tokens per minute, so a long
 * conversation can fail even when the plan still has tokens. Keep the most
 * recent messages within a conservative character budget (~5k tokens).
 */
const MAX_MESSAGE_CHARS = 18_000;

function trimToRequestBudget(messages: ModelMessage[]) {
  let used = 0;
  const kept: ModelMessage[] = [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    const length = typeof message.content === "string" ? message.content.length : 0;
    if (kept.length > 0 && used + length > MAX_MESSAGE_CHARS) break;
    kept.unshift(message);
    used += length;
  }
  return kept;
}

/** The shape of the messages the AI SDK client posts to this route. */
type IncomingPart = { type?: string; text?: string };
type IncomingMessage = {
  role?: string;
  parts?: IncomingPart[];
};
type IncomingBody = { messages?: IncomingMessage[] };

export async function POST(req: Request) {
  let providerSource: "user" | "platform" = "platform";
  try {
    const body = (await req.json()) as IncomingBody;
    const messages = body?.messages ?? [];

    /**
     * Server-side auth + plan enforcement.
     *
     * The chat lives behind a signed-in wall, but the route is public, so we
     * verify the session here instead of trusting the client.
     */
    let authorised = false;
    try {
      const token = await getToken();
      if (!token) {
        return jsonError("Sign in to use the chat.", 401);
      }
      authorised = true;
    } catch (err) {
      console.error("[/api/chat] auth check failed:", err);
      if (!authorised) {
        return jsonError("Sign in to use the chat.", 401);
      }
    }

    const { provider, usingUserKey } = await resolveProviderForFeature("chat");
    providerSource = provider?.source ?? "platform";

    if (!provider) {
      return jsonError(
        "Chat isn't available yet. Add your own API key in Settings, or try again later when platform AI is available.",
        503,
      );
    }

    // Platform AI is metered against the plan. When the user brings their own
    // key, they pay their provider — so we don't block on or consume platform
    // tokens.
    if (!usingUserKey) {
      try {
        const limit = await fetchAuthQuery(api.plans.checkTokenLimit, {});
        if (!limit.allowed) {
          return jsonError(
            limit.reason === "Not authenticated"
              ? "Sign in to use the chat."
              : "You have used all the platform tokens on your current plan. Add your own API key in Settings to keep chatting, or upgrade your plan.",
            limit.reason === "Not authenticated" ? 401 : 402,
          );
        }
      } catch (err) {
        console.error("[/api/chat] token limit check failed:", err);
      }
    }

    // Convert UIMessages to simple { role, content } format
    const modelMessages = trimToRequestBudget(
      messages
        .map((msg): ModelMessage | null => {
          const text = (msg.parts ?? [])
            .filter((part) => part.type === "text")
            .map((part) => part.text ?? "")
            .join("")
            .trim();
          if (!text || text === "Thinking...") return null;
          const role = msg.role === "assistant" ? "assistant" : "user";
          return { role, content: text };
        })
        .filter((m): m is ModelMessage => m !== null),
    );

    const result = streamText({
      model: getAiModel(provider),
      system: SYSTEM,
      messages: modelMessages,
      providerOptions: getGroqReasoningOptions(provider),
      onError: ({ error }) => {
        console.error("[/api/chat] streamText error:", error);
      },
      onFinish: async ({ text }) => {
        if (usingUserKey) return;
        // Account for the tokens we just spent, server side, so the usage
        // cannot be bypassed by calling the endpoint directly.
        try {
          const tokens = Math.ceil(text.length / 4);
          if (tokens > 0) {
            await fetchAuthMutation(api.plans.incrementTokens, { tokens });
          }
        } catch (err) {
          console.error("[/api/chat] failed to record token usage:", err);
        }
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (err) {
    console.error("[/api/chat] fatal error:", err);
    const described = describeProviderError(err, providerSource);
    return new Response(JSON.stringify({ error: described.message }), {
      status: described.status,
      headers: { "content-type": "application/json" },
    });
  }
}
