import type { LayerVisibility, ThematicLayerKey } from "../data/types";
import { FOCUS_PRESETS } from "../map/focusPresets";

const labels: Record<ThematicLayerKey, string> = {
  settlements: "Settlements",
  sanctuaries: "Sanctuaries",
  culture: "Culture",
  defense: "Defense",
  infrastructure: "Infrastructure",
  funerary: "Funerary",
  hydrology: "Hydrology",
  battlefields: "Battlefields",
  roads: "Roads",
  terrain: "Terrain",
  confidence_zones: "Confidence Zones"
};

type LayerToggleProps = {
  visibility: LayerVisibility;
  onChange: (next: LayerVisibility) => void;
  onRegionChange?: (region: string | null) => void;
  onFocus?: (preset: string) => void;
};

const REGIONS = [
  { value: null, label: "All" },
  { value: "urban_Athens", label: "Athens" },
  { value: "Piraeus", label: "Piraeus" },
  { value: "Mesogeia", label: "Mesogeia" },
  { value: "Paralia", label: "Paralia" },
  { value: "Diakria", label: "Diakria" },
  { value: "Trikomia", label: "Trikomia" },
  { value: "Thriasian_plain", label: "Thriasian" },
  { value: "Oropia", label: "Oropia" },
  { value: "Laureotike", label: "Laureotike" }
] as const;

// Derived from FOCUS_PRESETS — single source of truth for labels
const FOCUS_PRESET_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(FOCUS_PRESETS).map(([key, preset]) => [key, preset.label])
);

export default function LayerToggle({ visibility, onChange, onRegionChange, onFocus }: LayerToggleProps) {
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

      {onRegionChange && (
        <div className="region-filter" role="group" aria-label="Filter by region">
          <h3>Region</h3>
          <div className="chip-row">
            {REGIONS.map(({ value, label }) => (
              <button
                key={label}
                type="button"
                className="chip"
                onClick={() => onRegionChange(value)}
                aria-label={`Filter to ${label}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {onFocus && (
        <div className="focus-presets" role="group" aria-label="Focus map on region">
          <h3>Focus</h3>
          <div className="chip-row">
            {Object.entries(FOCUS_PRESET_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="chip"
                onClick={() => onFocus(key)}
                aria-label={`Focus map on ${label}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
