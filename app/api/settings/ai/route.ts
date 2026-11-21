import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { fetchAuthMutation, getToken } from "@/lib/auth-server";
import { encryptSecret, keyHint } from "@/lib/byok-crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function normalizeBaseURL(value: unknown): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "https://api.openai.com/v1";
  // Strip trailing slashes for consistency.
  return raw.replace(/\/+$/, "");
}

export async function POST(req: Request) {
  try {
    const token = await getToken();
    if (!token) return jsonError("Sign in to manage your AI key.", 401);

    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid request.", 400);
    }

    const apiKey = typeof body?.apiKey === "string" ? body.apiKey.trim() : "";
    const baseURL = normalizeBaseURL(body?.baseURL);
    const model =
      typeof body?.model === "string" && body.model.trim()
        ? body.model.trim()
        : "gpt-4o-mini";
    const useForChat = body?.useForChat !== false;
    const useForLaunchKit = body?.useForLaunchKit !== false;

    if (!apiKey) {
      return jsonError("Enter your API key.", 400);
    }
    if (!/^https?:\/\//i.test(baseURL)) {
      return jsonError("Enter a valid base URL (http or https).", 400);
    }
    if (!useForChat && !useForLaunchKit) {
      return jsonError("Choose at least one place to use your key (Chat or Launch Kit).", 400);
    }

    let encrypted;
    try {
      encrypted = encryptSecret(apiKey);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Couldn't save your key.";
      return jsonError(message, 500);
    }

    await fetchAuthMutation(api.byok.saveAiSettings, {
      provider: "openai-compatible",
      baseURL,
      model,
      encryptedKey: encrypted.ciphertext,
      keyIv: encrypted.iv,
      keyTag: encrypted.tag,
      keyHint: keyHint(apiKey),
      useForChat,
      useForLaunchKit,
    });

    return NextResponse.json({ ok: true, keyHint: keyHint(apiKey) });
  } catch (err) {
    console.error("[/api/settings/ai] POST failed:", err);
    const message = err instanceof Error ? err.message : "Couldn't save your key.";
    return jsonError(message, 500);
  }
}

export async function DELETE() {
  try {
    const token = await getToken();
    if (!token) return jsonError("Sign in to manage your AI key.", 401);
    await fetchAuthMutation(api.byok.removeAiSettings, {});
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/settings/ai] DELETE failed:", err);
    const message = err instanceof Error ? err.message : "Couldn't remove your key.";
    return jsonError(message, 500);
  }
}
