import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { components } from "./_generated/api";
import { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { betterAuth } from "better-auth";
import authConfig from "./auth.config";

export const authComponent = createClient<DataModel>(components.betterAuth, {
  verbose: true,
});

const siteUrl =
  process.env.SITE_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

const trustedOrigins = [
  siteUrl,
  "https://useland.space",
  "https://www.useland.space",
  "http://localhost:3000",
];

export const createAuth = (ctx: GenericCtx<DataModel> | Record<string, never>) => {
  return betterAuth({
    baseURL: siteUrl,
    trustedOrigins: [...new Set(trustedOrigins)],
    database: authComponent.adapter(ctx as GenericCtx<DataModel>),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google", "github"],
        requireLocalEmailVerified: false,
        // Copy the provider's name/image onto the local user when linking.
        updateUserInfoOnLink: true,
      },
    },
    socialProviders: {
      google:
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
          ? {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
              overrideUserInfoOnSignIn: true,
              // Always show the Google account picker so users can choose.
              prompt: "select_account",
            }
          : undefined,
      github:
        process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
          ? {
              clientId: process.env.GITHUB_CLIENT_ID,
              clientSecret: process.env.GITHUB_CLIENT_SECRET,
              overrideUserInfoOnSignIn: true,
            }
          : undefined,
    },
    plugins: [
      convex({
        authConfig,
        // Auto-rotate JWKS when the stored key algorithm doesn't match
        // the configured one (e.g. after a fresh deployment).
        jwksRotateOnTokenGenerationError: true,
      }),
    ],
  });
};

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return authComponent.getAuthUser(ctx);
  },
});
