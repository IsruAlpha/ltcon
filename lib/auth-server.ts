import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";
import { getToken as fetchConvexToken } from "@convex-dev/better-auth/utils";
import {
  fetchAction,
  fetchMutation,
  fetchQuery,
  preloadQuery,
  type NextjsOptions,
} from "convex/nextjs";
import type { Preloaded } from "convex/react";
import type {
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import type { EmptyObject } from "convex-helpers";
import { cache } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL!;
const convexSiteUrl =
  process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? process.env.CONVEX_SITE_URL!;
const basePath = "/api/auth";

const base = convexBetterAuthNextJs({
  convexUrl,
  convexSiteUrl,
  basePath,
});

/**
 * The upstream helper copies the incoming request headers straight onto the
 * outbound call to Convex. Node's fetch rejects any request that carries an
 * `Expect` header (`UND_ERR_NOT_SUPPORTED`), and several clients send
 * `Expect: 100-continue` by default — PowerShell's Invoke-WebRequest, curl
 * with `--expect100-timeout`, some HTTP libraries. When that happens every
 * authenticated request fails, so the header is dropped here.
 */
function sanitizedRequestHeaders(incoming: Headers): Headers {
  const headers = new Headers(incoming);
  headers.delete("content-length");
  headers.delete("transfer-encoding");
  headers.delete("expect");
  headers.set("accept-encoding", "identity");
  return headers;
}

async function currentRequestHeaders(): Promise<Headers> {
  const { headers } = await import("next/headers");
  return sanitizedRequestHeaders(await headers());
}

const cachedGetToken = cache(
  async ({ forceRefresh }: { forceRefresh?: boolean } = {}) => {
    const headers = await currentRequestHeaders();
    return fetchConvexToken(convexSiteUrl, headers, {
      basePath,
      forceRefresh,
    });
  },
);

/**
 * Runs `fn` with the caller's Convex token, refreshing it once if the
 * cached one turned out to be stale.
 */
async function callWithToken<T>(
  fn: (token: string | undefined) => Promise<T>,
): Promise<T> {
  const token = await cachedGetToken();
  try {
    return await fn(token.token);
  } catch (error) {
    // Only an auth failure is worth a retry — the token may simply have
    // expired between the cookie being set and this call.
    const isAuthError =
      error instanceof Error &&
      /unauthorized|forbidden|invalid token|missing token/i.test(error.message);
    if (!isAuthError || token.isFresh) throw error;
    const refreshed = await cachedGetToken({ forceRefresh: true });
    return await fn(refreshed.token);
  }
}

type OptionalArgs<FuncRef extends FunctionReference<any, any>> =
  FuncRef["_args"] extends EmptyObject
    ? [args?: EmptyObject]
    : [args: FuncRef["_args"]];

/** Proxies the auth routes to Convex. */
export const handler = base.handler;

export const getToken = async (): Promise<string | undefined> => {
  const token = await cachedGetToken();
  return token.token;
};

export const isAuthenticated = async (): Promise<boolean> => {
  const token = await cachedGetToken();
  return !!token.token;
};

export const preloadAuthQuery = async <Query extends FunctionReference<"query">>(
  query: Query,
  ...args: OptionalArgs<Query>
): Promise<Preloaded<Query>> =>
  callWithToken((token) =>
    preloadQuery(query, args[0] as never, { token } as NextjsOptions),
  );

export const fetchAuthQuery = async <Query extends FunctionReference<"query">>(
  query: Query,
  ...args: OptionalArgs<Query>
): Promise<FunctionReturnType<Query>> =>
  callWithToken((token) =>
    fetchQuery(query, args[0] as never, { token } as NextjsOptions),
  );

export const fetchAuthMutation = async <
  Mutation extends FunctionReference<"mutation">,
>(
  mutation: Mutation,
  ...args: OptionalArgs<Mutation>
): Promise<FunctionReturnType<Mutation>> =>
  callWithToken((token) =>
    fetchMutation(mutation, args[0] as never, { token } as NextjsOptions),
  );

export const fetchAuthAction = async <Action extends FunctionReference<"action">>(
  action: Action,
  ...args: OptionalArgs<Action>
): Promise<FunctionReturnType<Action>> =>
  callWithToken((token) =>
    fetchAction(action, args[0] as never, { token } as NextjsOptions),
  );
