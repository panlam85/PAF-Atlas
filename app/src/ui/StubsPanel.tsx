import { useEffect, useState } from "react";
import { loadStubs } from "../data/loadRelations";
import type { Stub } from "../data/loadRelations";
import type { SourceRegisterRow } from "../data/types";

type StubsPanelProps = {
  sourcesById: Map<string, SourceRegisterRow>;
};

export default function StubsPanel({ sourcesById }: StubsPanelProps) {
  const [stubs, setStubs] = useState<Stub[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    loadStubs()
      .then(setStubs)
      .catch((err) => console.error("Failed loading stubs:", err));
  }, []);

  if (stubs.length === 0) return null;

  return (
    <div className="stubs-panel">
      <button
        className="stubs-toggle"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        Mentioned but unlocated ({stubs.length})
      </button>
      {isOpen && (
        <ul className="stubs-list">
          {stubs.map((stub) => {
            const citations = stub.source_ids
              .map((sid) => sourcesById.get(sid))
              .filter((s): s is SourceRegisterRow => Boolean(s));

            return (
              <li key={stub.id} className="stub-card">
                <strong>{stub.name}</strong>
                <span className="stub-meta">
                  {stub.kind}
                  {stub.confidence && ` · ${stub.confidence}`}
                  {stub.evidence_level && ` · ${stub.evidence_level}`}
                </span>
                {stub.period && <span className="stub-period">{stub.period}</span>}
                {citations.length > 0 && (
                  <ul className="stub-citations">
                    {citations.map((s) => (
                      <li key={s.source_id}>
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noreferrer">
                            {s.citation}
                          </a>
                        ) : (
                          <span>{s.citation}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
