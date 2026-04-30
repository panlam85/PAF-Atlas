import { useEffect, useState } from "react";
import type { AtlasFeature, SourceRegisterRow } from "../data/types";
import { getRelationsForFeature } from "../data/loadRelations";
import type { Relation } from "../data/loadRelations";
import CitationLink from "./CitationLink";
import { label } from "../data/labels";

type Tab = "overview" | "sources" | "evidence";

type FeaturePanelProps = {
  feature: AtlasFeature | null;
  sourcesById: Map<string, SourceRegisterRow>;
  highlightedAnchorId: string | null;
  /** Relations passed from App — avoids duplicate fetch. */
  relations: Relation[];
  /** When true, the surrounding drawer/chrome already shows the feature name,
   *  so omit the duplicate Feature/name header from this component. */
  compact?: boolean;
};

const EVIDENCE_PAGE_SIZE = 10;
const EVIDENCE_PAGINATION_THRESHOLD = 50;

export default function FeaturePanel({ feature, sourcesById, highlightedAnchorId, relations, compact = false }: FeaturePanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [evidenceExpanded, setEvidenceExpanded] = useState(false);

  // Reset tab on feature change
  useEffect(() => {
    setActiveTab("overview");
    setEvidenceExpanded(false);
  }, [feature?.properties.id]);

  if (!feature) {
    return (
      <section className="panel" aria-live="polite">
        <h2>Feature</h2>
        <p>Click a feature on the map to inspect evidence and confidence.</p>
      </section>
    );
  }

  const featureId = feature.properties.id;
  const citations = feature.properties.source_ids
    .map((sourceId) => sourcesById.get(sourceId))
    .filter((item): item is SourceRegisterRow => Boolean(item));

  const isHighlightedAnchor = highlightedAnchorId === featureId;
  const featureRelations = getRelationsForFeature(relations, featureId);

  const displayedRelations =
    featureRelations.length > EVIDENCE_PAGINATION_THRESHOLD && !evidenceExpanded
      ? featureRelations.slice(0, EVIDENCE_PAGE_SIZE)
      : featureRelations;

  return (
    <section className="panel" aria-live="polite">
      {!compact && (
        <>
          <h2>Feature</h2>
          <p>
            <strong>{feature.properties.name}</strong>
          </p>
        </>
      )}
      <p>Kind: {label(feature.properties.kind)}</p>
      <p>Confidence: {label(feature.properties.confidence)}</p>
      {isHighlightedAnchor && <p className="highlighted-anchor">Nearest anchor in guided tour view.</p>}

      <div className="panel-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => setActiveTab("overview")}
          className={activeTab === "overview" ? "tab-active" : ""}
        >
          Overview
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "sources"}
          onClick={() => setActiveTab("sources")}
          className={activeTab === "sources" ? "tab-active" : ""}
        >
          Sources
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "evidence"}
          onClick={() => setActiveTab("evidence")}
          className={activeTab === "evidence" ? "tab-active" : ""}
        >
          Evidence {featureRelations.length > 0 && `(${featureRelations.length})`}
        </button>
      </div>

      <div className="panel-tab-content">
        {activeTab === "overview" && (
          <div>
            {feature.properties.evidence_level && (
              <p>Evidence level: {label(feature.properties.evidence_level)}</p>
            )}
            {feature.properties.region && <p>Region: {feature.properties.region}</p>}
            {feature.properties.period && <p>Period: {label(feature.properties.period)}</p>}
            {feature.properties.part_of && <p>Part of: {feature.properties.part_of}</p>}
            {feature.properties.notes && <p className="feature-notes">{feature.properties.notes}</p>}
          </div>
        )}

        {activeTab === "sources" && (
          <div>
            <h3>Citations</h3>
            {citations.length > 0 ? (
              <ul>
                {citations.map((source) => (
                  <CitationLink key={source.source_id} source={source} />
                ))}
              </ul>
            ) : (
              <p>No resolvable citations for this feature.</p>
            )}
          </div>
        )}

        {activeTab === "evidence" && (
          <div>
            {featureRelations.length === 0 ? (
              <p>No relations recorded for this feature.</p>
            ) : (
              <>
                <ul className="evidence-list">
                  {displayedRelations.map((rel) => {
                    const predicateLabel = rel.predicate_detail ?? rel.predicate;
                    const otherIds = rel.object_id.includes("|")
                      ? rel.object_id.split("|")
                      : [rel.object_id];
                    const isSubject = rel.subject_id === featureId;
                    const relatedLabel = isSubject
                      ? otherIds.join(", ")
                      : rel.subject_id;
                    const directionLabel = isSubject
                      ? `→ ${predicateLabel}: ${relatedLabel}`
                      : `← ${predicateLabel} (from ${relatedLabel})`;

                    const sourceCitations = rel.source_ids
                      .map((sid) => sourcesById.get(sid))
                      .filter((s): s is SourceRegisterRow => Boolean(s));

                    return (
                      <li key={rel.id} className="evidence-item">
                        <span className="evidence-direction">{directionLabel}</span>
                        {sourceCitations.length > 0 && (
                          <span className="evidence-source">
                            {" — "}
                            {sourceCitations
                              .map((s) =>
                                s.url ? (
                                  <a key={s.source_id} href={s.url} target="_blank" rel="noreferrer">
                                    {s.citation}
                                  </a>
                                ) : (
                                  <span key={s.source_id}>{s.citation}</span>
                                )
                              )
                              .reduce<React.ReactNode[]>((acc, el, idx) => {
                                if (idx > 0) acc.push("; ");
                                acc.push(el);
                                return acc;
                              }, [])}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {featureRelations.length > EVIDENCE_PAGINATION_THRESHOLD && !evidenceExpanded && (
                  <button
                    className="evidence-show-more"
                    onClick={() => setEvidenceExpanded(true)}
                  >
                    Show {featureRelations.length - EVIDENCE_PAGE_SIZE} more
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
