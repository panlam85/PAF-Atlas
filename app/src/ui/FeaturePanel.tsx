import type { AtlasFeature, SourceRegisterRow } from "../data/types";
import CitationLink from "./CitationLink";

type FeaturePanelProps = {
  feature: AtlasFeature | null;
  sourcesById: Map<string, SourceRegisterRow>;
  highlightedAnchorId: string | null;
};

export default function FeaturePanel({ feature, sourcesById, highlightedAnchorId }: FeaturePanelProps) {
  if (!feature) {
    return (
      <section className="panel" aria-live="polite">
        <h2>Feature</h2>
        <p>Click a feature on the map to inspect evidence and confidence.</p>
      </section>
    );
  }

  const citations = feature.properties.source_ids
    .map((sourceId) => sourcesById.get(sourceId))
    .filter((item): item is SourceRegisterRow => Boolean(item));

  const isHighlightedAnchor = highlightedAnchorId === feature.properties.id;

  return (
    <section className="panel" aria-live="polite">
      <h2>Feature</h2>
      <p>
        <strong>{feature.properties.name}</strong>
      </p>
      <p>Kind: {feature.properties.kind}</p>
      <p>Confidence: {feature.properties.confidence}</p>
      {isHighlightedAnchor && <p className="highlighted-anchor">Nearest anchor in guided tour view.</p>}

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
    </section>
  );
}
