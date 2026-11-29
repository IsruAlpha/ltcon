# Land

Find your next idea, then hand it to your coding agent.

Land is a workspace for turning a half-formed product idea into something an
agent can actually build. Spin for an idea, get a `design.md` written for it,
and download the file to drop straight into Claude Code, Cursor, or whatever
you build in.

## What's in it

- **Spin** — a slot machine for app ideas. Land one and press *build it*.
- **Launch Kit** — turns the spun idea into a complete design system
  document: colour and type tokens, components, do's and don'ts, and a
  paste-ready agent prompt guide. Preview it, then download `design.md`.
- **AI Chat** — a co-founder for picking what to build and how.
- **Projects** — a curated gallery of sites worth studying.

## Launch Kit

`design-references/` holds five style references — Vercel, Cursor, Linear,
Supabase and Resend. The generator picks the one that best fits the idea,
then writes a *new* system in that aesthetic: product-specific colour names,
real hex values, real type scales, real spacing. The reference is the
aesthetic DNA, never the content.

One generation costs about 15k tokens and draws from the same pool as the
chat.

| Plan  | design.md documents / month |
| ----- | --------------------------- |
| Hobby | 2                           |
| Pro   | 6                           |
| Scale | Unlimited                   |

The allowance is enforced in Convex rather than in the route, so it cannot be
bypassed by calling the endpoint directly. A slot is reserved before the
model runs and refunded if generation fails.

## Stack

- [Convex](https://convex.dev/) — database, auth, server logic
- [Next.js](https://nextjs.org/) — app router, route handlers
- [Tailwind CSS v4](https://tailwindcss.com/) — styling
- [better-auth](https://www.better-auth.com/) via `@convex-dev/better-auth`
- [AI SDK](https://ai-sdk.dev/) — chat and generation

## Getting started

```bash
npm install
npm run dev
```

`npm run dev` starts `convex dev` and `next dev` together.

### Environment

Copy `.env.example` to `.env.local` and fill it in. The pieces that matter:

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_CONVEX_URL` | Your Convex deployment |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Your Convex site URL (ends in `.convex.site`) |
| `BETTER_AUTH_SECRET` | Auth signing secret |
| `AI_API_KEY` / `AI_BASE_URL` / `AI_MODEL` | The OpenAI-compatible provider used by the chat and the Launch Kit |
| `POLAR_ORGANIZATION_TOKEN`, `POLAR_*_PRODUCT_ID` | Card payments |
| `LINKS_ET_API_KEY` | Telebirr (Birr) receipts |

`AI_BASE_URL` / `AI_API_KEY` / `AI_MODEL` take precedence over the older
`CLEANAPIS_API_KEY` / `CLEANAPIS_MODEL`, so the provider can be swapped
without touching the code.

## Scripts

| Script | What it does |
| --- | --- |
| `node scripts/launch-kit-smoke.mjs` | Runs the two model calls the Launch Kit makes and writes the result to `launch-kit-sample.md` — for iterating on the prompts without spending UI allowance |
| `node scripts/mock-provider.mjs` | A local OpenAI-compatible mock, for exercising the app without provider credit (`AI_BASE_URL=http://localhost:3200/v1`) |
| `scripts/launch-kit-e2e.ps1` | End-to-end check: sign up, generate, verify the plan limits |
| `scripts/launch-kit-plans.ps1` | Verifies the Hobby / Pro / Scale allowances |
| `scripts/launch-kit-refund.ps1` | Verifies a failed generation refunds its slot |

## Deploying to Cloudflare

The app deploys as a Worker named `land` using `cf` and `cloudflare.config.ts`.
`cf` requires Node.js 22.23+ (or 24.22+ / 26.12+).

```sh
npm run build:vinext    # cf build — produces .cloudflare/output
npm run deploy:vinext   # build + upload secrets + cf deploy --prebuilt
```

Secrets are merged from `.env.local` and `.env.production.local` into a
gitignored `.cloudflare/secrets.env` at deploy time; values are never stored in
the config. `NEXT_PUBLIC_*` values are baked into the bundle, so production
URLs belong in `.env.production.local` (kept out of git). Custom domains are
declared in `cloudflare.config.ts` and need an active Cloudflare zone.

## License

MIT
