export default function Legend() {
  return (
    <section className="panel" aria-label="Map legend">
      <h2>Legend</h2>
      <div className="legend-item">
        <span className="swatch terrain" />
        <span>Terrain</span>
      </div>
      <div className="legend-item">
        <span className="swatch hydrology" />
        <span>Hydrology</span>
      </div>
      <div className="legend-item">
        <span className="swatch walls" />
        <span>Walls</span>
      </div>
      <div className="legend-item">
        <span className="swatch roads" />
        <span>Roads</span>
      </div>
      <div className="legend-item">
        <span className="swatch anchors" />
        <span>Anchors</span>
      </div>
      <div className="legend-item">
        <span className="swatch culture" />
        <span>Culture (theatres / odeons / gymnasia)</span>
      </div>
      <div className="confidence-ramp">
        <div>
          <span className="opacity-box high" /> High (1.0)
        </div>
        <div>
          <span className="opacity-box medium" /> Medium (0.6)
        </div>
        <div>
          <span className="opacity-box low" /> Low / Working (0.3)
        </div>
      </div>
    </section>
  );
}
