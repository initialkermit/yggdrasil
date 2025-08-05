/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as edges from "../edges.js";
import type * as messages from "../messages.js";
import type * as nodes from "../nodes.js";
import type * as ratings from "../ratings.js";
import type * as skilltrees from "../skilltrees.js";
import type * as user_progress from "../user_progress.js";
import type * as users from "../users.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  edges: typeof edges;
  messages: typeof messages;
  nodes: typeof nodes;
  ratings: typeof ratings;
  skilltrees: typeof skilltrees;
  user_progress: typeof user_progress;
  users: typeof users;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
