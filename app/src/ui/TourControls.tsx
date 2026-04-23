type TourControlsProps = {
  isPlaying: boolean;
  speed: number;
  step: number;
  maxStep: number;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onScrub: (step: number) => void;
};

const speedOptions = [0.5, 1, 2];

export default function TourControls({
  isPlaying,
  speed,
  step,
  maxStep,
  onTogglePlay,
  onSpeedChange,
  onScrub
}: TourControlsProps) {
  return (
    <section className="panel" aria-label="Guided tour controls">
      <h2>Guided Tour</h2>
      <div className="tour-controls-row">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause guided tour" : "Play guided tour"}
        >
          {isPlaying ? "Pause" : "Play"}
        </button>
        <div className="speed-buttons" role="radiogroup" aria-label="Playback speed">
          {speedOptions.map((option) => (
            <button
              type="button"
              key={option}
              onClick={() => onSpeedChange(option)}
              aria-pressed={speed === option}
              aria-label={`Set speed to ${option}x`}
            >
              {option}x
            </button>
          ))}
        </div>
      </div>
      <label htmlFor="tour-step">Scrub</label>
      <input
        id="tour-step"
        type="range"
        min={0}
        max={Math.max(0, maxStep)}
        value={step}
        aria-label="Tour timeline scrubber"
        onChange={(event) => onScrub(Number(event.target.value))}
      />
      <p className="tour-step-text">
        Step {step} / {maxStep}
      </p>
    </section>
  );
}
