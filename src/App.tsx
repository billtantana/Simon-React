import { SimonBoard } from "./components/SimonBoard";
import { StatusPanel } from "./components/StatusPanel";
import { useSimonGame } from "./hooks/useSimonGame";

function App() {
  const game = useSimonGame();
  const appClassName = [
    "app-shell",
    game.isGameOver ? "game-over" : "",
    game.isShakeActive ? "shake" : "",
    game.isComboBurstActive ? "combo-burst" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className={appClassName}>
      <div className="combo-slot" aria-live="polite">
        {game.comboMessage ? (
          <div key={game.comboMessage} className="combo-popup">
            {game.comboMessage}
          </div>
        ) : null}
      </div>

      <h1 id="level-title" aria-live="assertive">
        {game.title}
      </h1>

      <StatusPanel
        score={game.started ? null : game.score}
        combo={game.started ? null : game.lastCombo}
        highScore={game.highScore}
        bestCombo={game.bestCombo}
      />

      {!game.started ? (
        <div className="start-controls">
          {game.isAudioReady ? (
            <>
              <p className="start-help">
                {!game.isAudioEnabled
                  ? "Audio is loaded. Tap once to enable it."
                  : "Start a new round."}
              </p>
              <button
                type="button"
                className="start-button"
                onClick={() => {
                  if (game.isAudioEnabled) {
                    game.handleStartPress();
                    return;
                  }

                  game.handleEnableAudioPress();
                }}
              >
                {game.isAudioEnabled ? "Start Game" : "Enable Audio"}
              </button>
            </>
          ) : (
            <>
              <p className="start-help">Preparing audio...</p>
              <button
                type="button"
                className="start-button start-button--loading"
                disabled
              >
                Preparing Audio...
              </button>
            </>
          )}
        </div>
      ) : null}

      <SimonBoard
        activeColour={game.activeColour}
        combo={game.combo}
        inputEnabled={game.inputEnabled}
        level={game.levelDisplay}
        onBoardMouseDown={game.handleBoardMouseDown}
        onButtonClick={game.handleButtonClick}
        onButtonKeyDown={game.handleButtonKeyDown}
      />
    </main>
  );
}

export default App;
