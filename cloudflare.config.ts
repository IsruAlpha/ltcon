import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "land",
    domains: ["useland.space", "www.useland.space"],
    workersDev: true,
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-29",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),

      // Secrets uploaded with `cf deploy --secrets-file .env.local`.
      CONVEX_DEPLOYMENT: bindings.secret(),
      NEXT_PUBLIC_CONVEX_URL: bindings.secret(),
      NEXT_PUBLIC_CONVEX_SITE_URL: bindings.secret(),
      NEXT_PUBLIC_SITE_URL: bindings.secret(),
      SITE_URL: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      OPENROUTER_API_KEY: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      WEBCLAW_API_KEY: bindings.secret(),
      AI_BASE_URL: bindings.secret(),
      AI_API_KEY: bindings.secret(),
      AI_MODEL: bindings.secret(),
      NEXT_PUBLIC_CHAT_MODEL: bindings.secret(),
      CLEANAPIS_API_KEY: bindings.secret(),
      CLEANAPIS_MODEL: bindings.secret(),
      LINKS_ET_API_KEY: bindings.secret(),
      POLAR_ORGANIZATION_TOKEN: bindings.secret(),
      POLAR_WEBHOOK_SECRET: bindings.secret(),
      POLAR_PRO_PRODUCT_ID: bindings.secret(),
      POLAR_SCALE_PRODUCT_ID: bindings.secret(),
      POLAR_SERVER: bindings.secret(),
      BYOK_ENCRYPTION_KEY: bindings.secret(),
      FIRECRAWL_API_KEY: bindings.secret(),
    },
  }),
});
