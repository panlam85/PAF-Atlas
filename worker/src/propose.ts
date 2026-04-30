/**
 * propose.ts — POST /api/propose handler.
 *
 * Accepts the draft export payload (v2 format from exportDrafts.ts),
 * commits it as a FeatureCollection to a new branch on the atlas repo,
 * and opens a PR.
 *
 * Branch name:  drafts/<author-slug>/<YYYYMMDDHHmm>
 * File path:    proposals/drafts/<YYYY-MM-DD-HHmm>-<author-slug>.geojson
 * Commit email: editor@dipylon-atlas.local (placeholder — Phase 3.1 will use per-scholar OAuth)
 *
 * Feature cap: 500 per request (add_point items only; other draft kinds are included verbatim).
 */

import type { Env } from "./auth";
import { getInstallationToken } from "./auth";
import { getAllowedOrigin, corsHeaders } from "./cors";

export const MAX_FEATURES = 500;

/**
 * Slugify a potentially Greek/Unicode author name.
 * Strategy: NFKD normalization + strip combining characters + replace
 * non-ASCII-alphanumeric runs with hyphens + lowercase + fallback to "anonymous".
 */
export function slugifyAuthor(author: string): string {
  const normalized = author
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/[^a-zA-Z0-9]+/g, "-")  // non-alnum → hyphen
    .replace(/^-+|-+$/g, "")          // trim leading/trailing hyphens
    .toLowerCase();
  return normalized || "anonymous";
}

/**
 * Format a Date as YYYYMMDDHHmm (branch timestamp — no separators).
 */
export function fmtBranch(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes())
  );
}

/**
 * Format a Date as YYYY-MM-DD-HHmm (file path timestamp — with hyphens).
 */
export function fmtFile(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getFullYear().toString() +
    "-" + pad(d.getMonth() + 1) +
    "-" + pad(d.getDate()) +
    "-" + pad(d.getHours()) +
    pad(d.getMinutes())
  );
}

interface GHRef {
  object: { sha: string };
}

interface GHBlob {
  sha: string;
}

interface GHTree {
  sha: string;
}

interface GHCommit {
  sha: string;
}

interface GHPR {
  html_url: string;
  number: number;
}

async function ghFetch<T>(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const resp = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "athens-atlas-worker/1.0",
      ...(options.headers ?? {})
    }
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`GitHub API ${url} failed (${resp.status}): ${text}`);
  }
  return resp.json<T>();
}

export async function handlePropose(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get("Origin");
  const allowed = getAllowedOrigin(origin, env.ATLAS_ORIGIN);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(allowed ? corsHeaders(allowed) : {})
  };

  if (!allowed) {
    return new Response(JSON.stringify({ error: "Forbidden origin" }), { status: 403, headers });
  }

  // Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400, headers });
  }

  if (!body || typeof body !== "object") {
    return new Response(JSON.stringify({ error: "Body must be a JSON object" }), { status: 400, headers });
  }

  const payload = body as Record<string, unknown>;

  const author = typeof payload.author === "string" && payload.author.trim()
    ? payload.author.trim()
    : null;

  if (!author) {
    return new Response(JSON.stringify({ error: "Missing or empty 'author' field" }), { status: 400, headers });
  }

  // Count add_point features for the cap (other draft kinds are still included)
  const addPointFC = payload.add_point as { features?: unknown[] } | undefined;
  const addPointCount = Array.isArray(addPointFC?.features) ? addPointFC.features.length : 0;

  if (addPointCount > MAX_FEATURES) {
    return new Response(
      JSON.stringify({ error: `Too many features: ${addPointCount}. Maximum is ${MAX_FEATURES}.` }),
      { status: 400, headers }
    );
  }

  const totalDraftCount =
    addPointCount +
    (Array.isArray(payload.edit_properties) ? payload.edit_properties.length : 0) +
    (Array.isArray(payload.move_point) ? payload.move_point.length : 0) +
    (Array.isArray(payload.propose_delete) ? payload.propose_delete.length : 0) +
    (Array.isArray(payload.add_line) ? payload.add_line.length : 0) +
    (Array.isArray(payload.add_polygon) ? payload.add_polygon.length : 0) +
    (Array.isArray(payload.add_relation) ? payload.add_relation.length : 0) +
    (Array.isArray(payload.edit_geometry) ? payload.edit_geometry.length : 0);

  const now = new Date();
  const authorSlug = slugifyAuthor(author);
  const branchTimestamp = fmtBranch(now);
  const fileTimestamp = fmtFile(now);

  const branch = `drafts/${authorSlug}/${branchTimestamp}`;
  const filePath = `proposals/drafts/${fileTimestamp}-${authorSlug}.geojson`;

  const repo = env.ATLAS_REPO;
  const [_owner, _repoName] = repo.split("/");

  try {
    const token = await getInstallationToken(env);

    // 1. Get default branch SHA
    const refData = await ghFetch<GHRef>(
      `https://api.github.com/repos/${repo}/git/ref/heads/main`,
      token
    );
    const baseSha = refData.object.sha;

    // 2. Create branch
    await ghFetch(
      `https://api.github.com/repos/${repo}/git/refs`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha })
      }
    );

    // 3. Create blob with file content
    const fileContent = JSON.stringify(payload, null, 2);
    // Use TextEncoder for UTF-8 safe base64 encoding (btoa/unescape/encodeURIComponent is deprecated).
    const fileBytes = new TextEncoder().encode(fileContent);
    const fileB64 = btoa(Array.from(new Uint8Array(fileBytes)).map(b => String.fromCharCode(b)).join(""));
    const blobData = await ghFetch<GHBlob>(
      `https://api.github.com/repos/${repo}/git/blobs`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ content: fileB64, encoding: "base64" })
      }
    );

    // 4. Get base tree SHA
    const baseCommitResp = await ghFetch<{ tree: { sha: string }; sha: string }>(
      `https://api.github.com/repos/${repo}/git/commits/${baseSha}`,
      token
    );

    // 5. Create tree
    const treeData = await ghFetch<GHTree>(
      `https://api.github.com/repos/${repo}/git/trees`,
      token,
      {
        method: "POST",
        body: JSON.stringify({
          base_tree: baseCommitResp.tree.sha,
          tree: [
            {
              path: filePath,
              mode: "100644",
              type: "blob",
              sha: blobData.sha
            }
          ]
        })
      }
    );

    // 6. Create commit
    const commitData = await ghFetch<GHCommit>(
      `https://api.github.com/repos/${repo}/git/commits`,
      token,
      {
        method: "POST",
        body: JSON.stringify({
          message: `draft: ${totalDraftCount} item(s) from ${author} (${fileTimestamp})`,
          tree: treeData.sha,
          parents: [baseSha],
          author: {
            name: `${author} via Atlas Editor`,
            email: "editor@dipylon-atlas.local",
            date: now.toISOString()
          }
        })
      }
    );

    // 7. Update branch to point at new commit
    await ghFetch(
      `https://api.github.com/repos/${repo}/git/refs/heads/${branch}`,
      token,
      {
        method: "PATCH",
        body: JSON.stringify({ sha: commitData.sha, force: false })
      }
    );

    // 8. Open PR
    const prBody = `## Atlas editor draft proposal

**Author:** ${author}
**Timestamp:** ${now.toISOString()}
**Draft counts:**
- Add point: ${addPointCount}
- Edit properties: ${Array.isArray(payload.edit_properties) ? payload.edit_properties.length : 0}
- Move point: ${Array.isArray(payload.move_point) ? payload.move_point.length : 0}
- Propose delete: ${Array.isArray(payload.propose_delete) ? payload.propose_delete.length : 0}
- Add line: ${Array.isArray(payload.add_line) ? payload.add_line.length : 0}
- Add polygon: ${Array.isArray(payload.add_polygon) ? payload.add_polygon.length : 0}
- Add relation: ${Array.isArray(payload.add_relation) ? payload.add_relation.length : 0}
- Edit geometry: ${Array.isArray(payload.edit_geometry) ? payload.edit_geometry.length : 0}

**Total:** ${totalDraftCount} draft item(s)

## Review checklist

- [ ] Kind/type fields are correct for each feature
- [ ] Region assignments match known Attica regions
- [ ] Source IDs reference valid entries in \`source_register.csv\`
- [ ] Confidence levels are appropriate
- [ ] Geometry is plausible (coordinates fall within Attica)
- [ ] No duplicate features vs existing layers

## Ingest

After approval, run:
\`\`\`bash
node data/scripts/ingest-drafts.mjs ${filePath}
\`\`\`

<!-- TODO Phase 3.1: add "Open in atlas" link once per-scholar OAuth is implemented -->
<!-- Open in atlas: https://panlam85.github.io/athens_map/?draft=<branch> -->

---
*Submitted via Atlas in-app editor (Phase 3.0 — App-as-author). Per-scholar OAuth in Phase 3.1.*`;

    const prData = await ghFetch<GHPR>(
      `https://api.github.com/repos/${repo}/pulls`,
      token,
      {
        method: "POST",
        body: JSON.stringify({
          title: `Draft proposal: ${totalDraftCount} item(s) from ${author} (${fileTimestamp})`,
          body: prBody,
          head: branch,
          base: "main",
          draft: false
        })
      }
    );

    return new Response(
      JSON.stringify({
        pr_url: prData.html_url,
        pr_number: prData.number,
        branch,
        file_path: filePath,
        count: totalDraftCount
      }),
      { status: 201, headers }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: "Failed to create PR", detail: message }),
      { status: 500, headers }
    );
  }
}
