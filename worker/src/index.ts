/**
 * index.ts — Cloudflare Worker entry point for the Athens Atlas editor backend.
 *
 * Routes:
 *   OPTIONS *            — CORS preflight
 *   GET  /api/health     — deployment verification
 *   POST /api/propose    — submit draft → create branch + commit + PR
 */

import type { Env } from "./auth";
import { handlePropose } from "./propose";
import { handleHealth } from "./health";
import { handlePreflight, getAllowedOrigin, corsHeaders } from "./cors";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const origin = request.headers.get("Origin");

    // CORS preflight
    if (request.method === "OPTIONS") {
      const preflight = handlePreflight(origin, env.ATLAS_ORIGIN);
      if (preflight) return preflight;
      return new Response("Forbidden", { status: 403 });
    }

    // Routes
    if (pathname === "/api/health" && request.method === "GET") {
      return handleHealth(request, env);
    }

    if (pathname === "/api/propose" && request.method === "POST") {
      return handlePropose(request, env);
    }

    // 404 with CORS headers if origin is allowed
    const allowed = getAllowedOrigin(origin, env.ATLAS_ORIGIN);
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: {
        "Content-Type": "application/json",
        ...(allowed ? corsHeaders(allowed) : {})
      }
    });
  }
} satisfies ExportedHandler<Env>;
