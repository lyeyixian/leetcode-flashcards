import { createRoute, OpenAPIHono, type RouteHandler } from "@hono/zod-openapi";
import type { MiddlewareHandler } from "hono";
import {
  AddEntriesBody,
  AddEntriesResult,
  ChangeSettingsBody,
  ChangeSettingsResult,
  ErrorBody,
  State,
} from "./schemas";

const forbidden = {
  403: {
    description: "The request does not come from the owner",
    content: { "application/json": { schema: ErrorBody } },
  },
};

export const getStateRoute = createRoute({
  method: "get",
  path: "/state",
  summary: "Get the rating log and the synced state",
  responses: {
    200: { description: "The full log and each setting", content: { "application/json": { schema: State } } },
    ...forbidden,
  },
});

export const addEntriesRoute = createRoute({
  method: "post",
  path: "/entries",
  summary: "Add rating log entries",
  description:
    "Adds each entry that the log does not have yet. An entry with a known ID is skipped, so a retry is safe.",
  request: { body: { content: { "application/json": { schema: AddEntriesBody } }, required: true } },
  responses: {
    200: {
      description: "The number of entries that were new",
      content: { "application/json": { schema: AddEntriesResult } },
    },
    ...forbidden,
  },
});

export const changeSettingsRoute = createRoute({
  method: "post",
  path: "/settings",
  summary: "Change items of the synced state",
  description: "Each change replaces the value of its key. The change that arrives last wins.",
  request: { body: { content: { "application/json": { schema: ChangeSettingsBody } }, required: true } },
  responses: {
    200: {
      description: "The number of keys that changed",
      content: { "application/json": { schema: ChangeSettingsResult } },
    },
    ...forbidden,
  },
});

export type ApiHandlers = {
  getState: RouteHandler<typeof getStateRoute>;
  addEntries: RouteHandler<typeof addEntriesRoute>;
  changeSettings: RouteHandler<typeof changeSettingsRoute>;
};

/**
 * Builds the routes of the Sync API under /api. The API gives the handlers,
 * and the web app uses the type of the result with the hc client.
 */
export function defineApi(handlers: ApiHandlers, middleware: MiddlewareHandler[] = []) {
  const app = new OpenAPIHono().basePath("/api");
  for (const mw of middleware) app.use("*", mw);
  return app
    .openapi(getStateRoute, handlers.getState)
    .openapi(addEntriesRoute, handlers.addEntries)
    .openapi(changeSettingsRoute, handlers.changeSettings);
}

export type ApiApp = ReturnType<typeof defineApi>;
