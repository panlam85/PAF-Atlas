import type { LayerVisibility, ThematicLayerKey } from "../data/types";

const labels: Record<ThematicLayerKey, string> = {
  anchors: "Anchors",
  walls: "Walls",
  roads: "Roads",
  hydrology: "Hydrology",
  terrain: "Terrain",
  confidence_zones: "Confidence Zones"
};

type LayerToggleProps = {
  visibility: LayerVisibility;
  onChange: (next: LayerVisibility) => void;
};

export default function LayerToggle({ visibility, onChange }: LayerToggleProps) {
  const keys = Object.keys(visibility) as ThematicLayerKey[];

  return (
    <section className="panel" aria-label="Layer visibility">
      <h2>Layers</h2>
      <fieldset className="checklist layer-fieldset">
        <legend className="sr-only">Toggle thematic map layers</legend>
        {keys.map((key) => (
          <label key={key} className="checkbox-row">
            <input
              type="checkbox"
              checked={visibility[key]}
              aria-label={`Toggle ${labels[key]} layer`}
              onChange={(event) =>
                onChange({
                  ...visibility,
                  [key]: event.target.checked
                })
              }
            />
            <span>{labels[key]}</span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}
