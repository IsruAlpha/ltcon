/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as bookmarks from "../bookmarks.js";
import type * as broadcasts from "../broadcasts.js";
import type * as byok from "../byok.js";
import type * as changelog from "../changelog.js";
import type * as chats from "../chats.js";
import type * as contact from "../contact.js";
import type * as crawler from "../crawler.js";
import type * as crawlerFallback from "../crawlerFallback.js";
import type * as crawlerQueries from "../crawlerQueries.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as launchKit from "../launchKit.js";
import type * as myFunctions from "../myFunctions.js";
import type * as plans from "../plans.js";
import type * as polar from "../polar.js";
import type * as polarEvents from "../polarEvents.js";
import type * as settings from "../settings.js";
import type * as spins from "../spins.js";
import type * as submissions from "../submissions.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  bookmarks: typeof bookmarks;
  broadcasts: typeof broadcasts;
  byok: typeof byok;
  changelog: typeof changelog;
  chats: typeof chats;
  contact: typeof contact;
  crawler: typeof crawler;
  crawlerFallback: typeof crawlerFallback;
  crawlerQueries: typeof crawlerQueries;
  crons: typeof crons;
  http: typeof http;
  launchKit: typeof launchKit;
  myFunctions: typeof myFunctions;
  plans: typeof plans;
  polar: typeof polar;
  polarEvents: typeof polarEvents;
  settings: typeof settings;
  spins: typeof spins;
  submissions: typeof submissions;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  polar: import("@convex-dev/polar/_generated/component.js").ComponentApi<"polar">;
};
