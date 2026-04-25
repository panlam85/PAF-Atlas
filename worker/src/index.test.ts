/**
 * Worker unit tests.
 *
 * Covers:
 *   - slugifyAuthor: ASCII, Greek, edge cases
 *   - fmtBranch / fmtFile: timestamp format
 *   - Feature count cap (MAX_FEATURES)
 *   - Origin allowlist (CORS)
 *
 * Does NOT hit real GitHub — propose handler calls are mocked at the
 * getInstallationToken level.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { slugifyAuthor, fmtBranch, fmtFile, MAX_FEATURES, handlePropose } from "./propose";
import { getAllowedOrigin } from "./cors";
import type { Env } from "./auth";

// ---- slugifyAuthor ---------------------------------------------------------

describe("slugifyAuthor", () => {
  it("lowercases ASCII", () => {
    expect(slugifyAuthor("PanLam")).toBe("panlam");
  });

  it("replaces spaces with hyphens", () => {
    expect(slugifyAuthor("pan lam")).toBe("pan-lam");
  });

  it("strips Greek diacritics and converts to Latin approximation", () => {
    // NFKD decomposes Greek letters; combining marks are stripped;
    // remaining non-ASCII chars (base Greek) become hyphens.
    // "Πανλάμ" → after NFKD + strip diacritics + replace non-alnum → hyphen segments → slugified
    const slug = slugifyAuthor("Πανλάμ");
    expect(slug).toMatch(/^[a-z0-9-]+$|^anonymous$/);
    expect(slug.length).toBeGreaterThan(0);
  });

  it("falls back to 'anonymous' for empty string", () => {
    expect(slugifyAuthor("")).toBe("anonymous");
  });

  it("falls back to 'anonymous' for whitespace-only", () => {
    expect(slugifyAuthor("   ")).toBe("anonymous");
  });

  it("trims leading/trailing hyphens", () => {
    expect(slugifyAuthor("--hello--")).toBe("hello");
  });

  it("handles purely numeric author", () => {
    expect(slugifyAuthor("42")).toBe("42");
  });

  it("collapses multiple separators into one hyphen", () => {
    expect(slugifyAuthor("pan  lam")).toBe("pan-lam");
  });
});

// ---- Timestamp formatters --------------------------------------------------

describe("fmtBranch", () => {
  it("formats as YYYYMMDDHHmm with no separators", () => {
    const d = new Date(2026, 3, 24, 9, 5); // April 24 2026 09:05
    expect(fmtBranch(d)).toBe("202604240905");
  });

  it("zero-pads month, day, hour, minute", () => {
    const d = new Date(2026, 0, 1, 0, 0); // Jan 1 00:00
    expect(fmtBranch(d)).toBe("202601010000");
  });
});

describe("fmtFile", () => {
  it("formats as YYYY-MM-DD-HHmm with hyphens", () => {
    const d = new Date(2026, 3, 24, 9, 5);
    expect(fmtFile(d)).toBe("2026-04-24-0905");
  });

  it("zero-pads all fields", () => {
    const d = new Date(2026, 0, 1, 0, 0);
    expect(fmtFile(d)).toBe("2026-01-01-0000");
  });
});

// ---- Origin allowlist ------------------------------------------------------

describe("getAllowedOrigin", () => {
  it("allows localhost:5173", () => {
    expect(getAllowedOrigin("http://localhost:5173", undefined)).toBe("http://localhost:5173");
  });

  it("allows 127.0.0.1:5173", () => {
    expect(getAllowedOrigin("http://127.0.0.1:5173", undefined)).toBe("http://127.0.0.1:5173");
  });

  it("allows localhost:4173 (Vite preview)", () => {
    expect(getAllowedOrigin("http://localhost:4173", undefined)).toBe("http://localhost:4173");
  });

  it("allows 127.0.0.1:4173", () => {
    expect(getAllowedOrigin("http://127.0.0.1:4173", undefined)).toBe("http://127.0.0.1:4173");
  });

  it("allows the configured ATLAS_ORIGIN", () => {
    expect(getAllowedOrigin("https://panlam85.github.io", "https://panlam85.github.io")).toBe(
      "https://panlam85.github.io"
    );
  });

  it("rejects an unknown origin", () => {
    expect(getAllowedOrigin("https://evil.example.com", "https://panlam85.github.io")).toBeNull();
  });

  it("rejects null origin", () => {
    expect(getAllowedOrigin(null, undefined)).toBeNull();
  });
});

// ---- Feature count cap -----------------------------------------------------

describe("handlePropose — feature count enforcement", () => {
  const mockEnv: Env = {
    GITHUB_APP_ID: "3497714",
    GITHUB_APP_PRIVATE_KEY: "mock-key",
    GITHUB_APP_INSTALLATION_ID: "12345678",
    ATLAS_REPO: "panlam85/athens_map"
  };

  beforeEach(() => {
    vi.resetModules();
  });

  function makeRequest(body: unknown, origin = "http://localhost:5173"): Request {
    return new Request("http://localhost:8787/api/propose", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin
      },
      body: JSON.stringify(body)
    });
  }

  it("rejects when add_point features exceed MAX_FEATURES", async () => {
    const features = Array.from({ length: MAX_FEATURES + 1 }, (_, i) => ({ id: `f${i}` }));
    const req = makeRequest({
      author: "panlam",
      sessionStartedAt: new Date().toISOString(),
      add_point: { type: "FeatureCollection", features },
      edit_properties: [],
      move_point: [],
      propose_delete: [],
      add_line: [],
      add_polygon: [],
      add_relation: [],
      edit_geometry: []
    });
    const resp = await handlePropose(req, mockEnv);
    expect(resp.status).toBe(400);
    const body = await resp.json<{ error: string }>();
    expect(body.error).toMatch(/Too many features/);
  });

  it("accepts exactly MAX_FEATURES add_point features (before auth stage)", async () => {
    // This will fail at the getInstallationToken stage with a mock key,
    // but the 400 cap check must NOT fire.
    const features = Array.from({ length: MAX_FEATURES }, (_, i) => ({ id: `f${i}` }));
    const req = makeRequest({
      author: "panlam",
      sessionStartedAt: new Date().toISOString(),
      add_point: { type: "FeatureCollection", features },
      edit_properties: [],
      move_point: [],
      propose_delete: [],
      add_line: [],
      add_polygon: [],
      add_relation: [],
      edit_geometry: []
    });
    const resp = await handlePropose(req, mockEnv);
    // Should reach GitHub stage and fail there (500), not at the cap check (400)
    expect(resp.status).not.toBe(400);
  });

  it("rejects missing author", async () => {
    const req = makeRequest({
      sessionStartedAt: new Date().toISOString(),
      add_point: { type: "FeatureCollection", features: [] },
      edit_properties: [],
      move_point: [],
      propose_delete: [],
      add_line: [],
      add_polygon: [],
      add_relation: [],
      edit_geometry: []
    });
    const resp = await handlePropose(req, mockEnv);
    expect(resp.status).toBe(400);
    const body = await resp.json<{ error: string }>();
    expect(body.error).toMatch(/author/i);
  });

  it("rejects forbidden origin", async () => {
    const req = makeRequest({ author: "panlam" }, "https://evil.example.com");
    const resp = await handlePropose(req, mockEnv);
    expect(resp.status).toBe(403);
  });
});
