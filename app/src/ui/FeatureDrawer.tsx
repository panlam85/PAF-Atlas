/**
 * FeatureDrawer — right-side slide-in drawer that hosts FeaturePanel.
 *
 * Behavior:
 *  - Slides in from the right when a feature is selected.
 *  - Collapse button tucks the drawer off-screen without deselecting the feature.
 *  - Close (×) button deselects the feature entirely.
 *  - When collapsed, a small vertical tab stays visible on the right edge to re-open.
 *  - Escape key closes the drawer (clears selection) unless focus is in an input.
 *
 * Forward-looking:
 *  - FeaturePanel's tab set is intentionally extensible. A "Media" tab (photos,
 *    3D models, reconstructions, video) is scaffolded here as `<MediaTab />`
 *    and will grow when per-location image assets land in `data/media/`.
 */

import { useEffect, useState } from "react";
import type { AtlasFeature, SourceRegisterRow } from "../data/types";
import type { Relation } from "../data/loadRelations";
import FeaturePanel from "./FeaturePanel";

type Props = {
  feature: AtlasFeature | null;
  sourcesById: Map<string, SourceRegisterRow>;
  highlightedAnchorId: string | null;
  relations?: Relation[];
  onClose: () => void;
};

const STORAGE_KEY = "atlas_feature_drawer_collapsed_v1";

export default function FeatureDrawer({ feature, sourcesById, highlightedAnchorId, relations = [], onClose }: Props) {
  const [collapsed, setCollapsed] = useState<boolean>(
    () => typeof window !== "undefined" && localStorage.getItem(STORAGE_KEY) === "1"
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  // Auto-expand when a new feature is selected
  const selectedId = feature?.properties.id ?? null;
  useEffect(() => {
    if (selectedId) setCollapsed(false);
  }, [selectedId]);

  // Escape closes the drawer
  useEffect(() => {
    if (!feature) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) {
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [feature, onClose]);

  // When no feature is selected, drawer renders nothing.
  if (!feature) return null;

  if (collapsed) {
    return (
      <button
        className="feature-drawer-reopen"
        onClick={() => setCollapsed(false)}
        aria-label="Expand feature panel"
        title="Expand feature panel"
      >
        ◂ {feature.properties.name}
      </button>
    );
  }

  return (
    <aside
      className="feature-drawer"
      role="complementary"
      aria-label={`Feature: ${feature.properties.name}`}
    >
      <div className="feature-drawer-header">
        <h2 className="feature-drawer-title">{feature.properties.name}</h2>
        <div className="feature-drawer-header-actions">
          <button
            className="feature-drawer-collapse"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse feature panel"
            title="Collapse (keep selection)"
          >
            ▸
          </button>
          <button
            className="feature-drawer-close"
            onClick={onClose}
            aria-label="Close feature panel"
            title="Close (Esc)"
          >
            ×
          </button>
        </div>
      </div>
      <div className="feature-drawer-body">
        <FeaturePanel
          feature={feature}
          sourcesById={sourcesById}
          highlightedAnchorId={highlightedAnchorId}
          relations={relations}
          compact
        />
      </div>
    </aside>
  );
}
