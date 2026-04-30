/**
 * ProposeButton — "Open PR" button for Phase 3.
 *
 * Visible only when VITE_PROPOSE_ENDPOINT is set (checked by caller in EditToolbar).
 * POSTs the draft export payload to the Cloudflare Worker, then shows either a
 * PR link (success) or an inline error (failure). Never blows up the editor.
 *
 * Phase 3.0: author identity is drawn from the atlas_author_v1 localStorage key,
 * the same handle used for "Download proposal". No per-scholar OAuth yet (Phase 3.1).
 */

import { useState } from "react";
import { exportDrafts } from "./exportDrafts";
import type { DraftFeature } from "./useEditStore";

interface Props {
  pendingDrafts: DraftFeature[];
  author: string | null;
  setAuthor: (a: string) => void;
}

interface ProposeSuccess {
  pr_url: string;
  pr_number: number;
  branch: string;
  file_path: string;
  count: number;
}

type ProposeState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "success"; result: ProposeSuccess }
  | { phase: "error"; message: string };

export function ProposeButton({ pendingDrafts, author, setAuthor }: Props) {
  const [state, setState] = useState<ProposeState>({ phase: "idle" });

  const draftCount = pendingDrafts.length;
  const endpoint = import.meta.env.VITE_PROPOSE_ENDPOINT as string;

  async function handleOpenPR() {
    setState({ phase: "idle" });

    // Ensure author is set
    let resolvedAuthor = author;
    if (!resolvedAuthor) {
      const input = window.prompt("Enter your author handle (e.g. 'panlam'). Saved for future sessions.");
      if (!input) return;
      resolvedAuthor = input.trim();
      setAuthor(resolvedAuthor);
    }

    // Build the payload via the shared export function
    const result = exportDrafts(pendingDrafts, resolvedAuthor);
    if (!result.ok) {
      setState({
        phase: "error",
        message: `Export validation failed:\n${result.errors.join("\n")}`
      });
      return;
    }

    setState({ phase: "loading" });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 30_000);

    try {
      const resp = await fetch(`${endpoint}/api/propose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.payload),
        signal: controller.signal
      });

      if (!resp.ok) {
        const body = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` })) as { error?: string; detail?: string };
        const msg = body.detail ?? body.error ?? `HTTP ${resp.status}`;
        setState({ phase: "error", message: msg });
        return;
      }

      const data = await resp.json() as ProposeSuccess;
      setState({ phase: "success", result: data });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setState({ phase: "error", message: "Request timed out — please try again." });
      } else {
        const msg = err instanceof Error ? err.message : "Network error";
        setState({ phase: "error", message: msg });
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function handleDismiss() {
    setState({ phase: "idle" });
  }

  return (
    <>
      <button
        className="edit-btn edit-btn--propose"
        disabled={draftCount === 0 || state.phase === "loading"}
        onClick={() => { void handleOpenPR(); }}
        title="Submit drafts as a GitHub PR via the Atlas Worker"
        aria-busy={state.phase === "loading"}
      >
        {state.phase === "loading" ? "Opening PR…" : "Open PR"}
      </button>

      {state.phase === "success" && (
        <div className="edit-propose-result edit-propose-result--success" role="status">
          <strong>PR created!</strong>{" "}
          <a
            href={state.result.pr_url}
            target="_blank"
            rel="noopener noreferrer"
            className="edit-propose-link"
          >
            #{state.result.pr_number} — view on GitHub
          </a>
          {" "}({state.result.count} items on branch{" "}
          <code>{state.result.branch}</code>)
          <button
            className="edit-propose-dismiss"
            onClick={handleDismiss}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {state.phase === "error" && (
        <div className="edit-propose-result edit-propose-result--error" role="alert">
          <strong>PR failed:</strong>{" "}
          <span>{state.message}</span>
          <button
            className="edit-propose-dismiss"
            onClick={handleDismiss}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
