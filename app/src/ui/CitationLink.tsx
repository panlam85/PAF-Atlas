import type { SourceRegisterRow } from "../data/types";

type CitationLinkProps = {
  source: SourceRegisterRow;
};

export default function CitationLink({ source }: CitationLinkProps) {
  return (
    <li>
      <a href={source.url} target="_blank" rel="noreferrer">
        {source.citation}
      </a>
      <span className="source-type"> ({source.type})</span>
    </li>
  );
}
