type StatusPanelProps = {
  score: number | null;
  combo: number | null;
  highScore: number;
  bestCombo: number;
};

export function StatusPanel({
  score,
  combo,
  highScore,
  bestCombo,
}: StatusPanelProps) {
  return (
    <div className="status-panel">
      {score !== null ? (
        <p id="your-score" className="status">
          Your Score: {score}
        </p>
      ) : null}
      {combo !== null ? (
        <p id="your-combo" className="status line">
          Your Combo: {combo}
        </p>
      ) : null}
      <p id="high-score" className="status">
        High Score: {highScore}
      </p>
      <p id="best-combo" className="status">
        Best Combo: {bestCombo}
      </p>
    </div>
  );
}
