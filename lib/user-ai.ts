import "server-only";

import { api } from "@/convex/_generated/api";
import { fetchAuthQuery } from "@/lib/auth-server";
import { decryptSecret } from "@/lib/byok-crypto";
import type { AiFeature, AiProvider, UserAiConfig } from "@/lib/ai";
import { resolveAiProvider } from "@/lib/ai";

/**
 * Loads the signed-in user's BYOK config (decrypted) for server-side use.
 * Returns null when the user has no key configured or decryption fails.
 */
export async function getUserAiConfig(): Promise<UserAiConfig> {
  try {
    const material = await fetchAuthQuery(api.byok.getMyAiKeyMaterial, {});
    if (!material) return null;
    const apiKey = decryptSecret({
      ciphertext: material.encryptedKey,
      iv: material.keyIv,
      tag: material.keyTag,
    });
    return {
      baseURL: material.baseURL,
      apiKey,
      model: material.model,
      useForChat: material.useForChat,
      useForLaunchKit: material.useForLaunchKit,
    };
  } catch (err) {
    console.error("[user-ai] failed to load BYOK config:", err);
    return null;
  }
}

/**
 * Resolve the provider for a feature: user BYOK (if chosen) → platform key.
 */
export async function resolveProviderForFeature(
  feature: AiFeature,
): Promise<{ provider: AiProvider | null; usingUserKey: boolean }> {
  const userConfig = await getUserAiConfig();
  const provider = resolveAiProvider(feature, userConfig);
  return { provider, usingUserKey: provider?.source === "user" };
}
