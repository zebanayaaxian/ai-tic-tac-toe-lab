import { useState } from "react";
import {
  createGame,
  playCpuMove,
  playMove,
  type GameState,
} from "./game";
import "./styles.css";

type Screen = "landing" | "game";

const displayName = (name: string) => name.trim() || "Player";

const cellLabel = (index: number, value: "X" | "O" | null) => {
  const row = Math.floor(index / 3) + 1;
  const column = (index % 3) + 1;
  return `Row ${row}, column ${column}, ${value ?? "empty"}`;
};

const moveLocation = (index: number) =>
  `row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}`;

function startGame(): GameState {
  return playCpuMove(createGame());
}

function LandingScreen({
  name,
  onNameChange,
  onStart,
}: {
  name: string;
  onNameChange: (name: string) => void;
  onStart: () => void;
}) {
  return (
    <main className="page landing-page">
      <section className="landing-card" aria-labelledby="welcome-title">
        <div className="brand-mark" aria-hidden="true">
          <span>X</span>
          <span>O</span>
        </div>
        <p className="eyebrow">A classic, reimagined</p>
        <h1 id="welcome-title">Welcome to Tic Tac Toe</h1>
        <p className="intro">
          Three in a row wins. The CPU is ready when you are.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onStart();
          }}
        >
          <label htmlFor="player-name">What should we call you?</label>
          <input
            id="player-name"
            name="playerName"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Player"
            autoComplete="nickname"
            maxLength={30}
          />
          <button className="primary-button" type="submit">
            Play vs. CPU
          </button>
        </form>
      </section>
    </main>
  );
}

function GameScreen({
  game,
  name,
  playerName,
  onNameChange,
  onMove,
  onRematch,
  onQuit,
}: {
  game: GameState;
  name: string;
  playerName: string;
  onNameChange: (name: string) => void;
  onMove: (index: number) => void;
  onRematch: () => void;
  onQuit: () => void;
}) {
  const player = playerName;
  const isTerminal = game.status !== "active";
  const isHumanTurn = game.currentTurn === game.humanMark;
  const statusMessage =
    game.status === "won"
      ? game.winner === game.humanMark
        ? `${player} wins!`
        : "CPU wins — try again!"
      : game.status === "draw"
        ? "Draw"
        : isHumanTurn
          ? `${player}, it's your turn`
          : "CPU is choosing a move";

  return (
    <main className="page game-page">
      <header className="game-header">
        <div>
          <p className="eyebrow">Tic Tac Toe</p>
          <h1>Make your move</h1>
        </div>
        <button className="text-button" type="button" onClick={onQuit}>
          Quit game
        </button>
      </header>

      <section className="game-layout" aria-label="Current game">
        <div className="game-panel">
          <div className="players" aria-label="Players">
            <div className={isHumanTurn && !isTerminal ? "player active" : "player"}>
              <span className={`mark ${game.humanMark.toLowerCase()}-mark`}>
                {game.humanMark}
              </span>
              <span>{player}</span>
            </div>
            <span className="versus">vs</span>
            <div className={!isHumanTurn && !isTerminal ? "player active" : "player"}>
              <span className={`mark ${game.cpuMark.toLowerCase()}-mark`}>
                {game.cpuMark}
              </span>
              <span>CPU</span>
            </div>
          </div>

          <p
            className={isTerminal ? "status result" : "status"}
            aria-live="polite"
            data-testid="game-status"
          >
            {statusMessage}
          </p>

          <div className="board" role="grid" aria-label="Tic Tac Toe board">
            {game.board.map((cell, index) => (
              <button
                key={index}
                className={`cell ${cell ? `cell-${cell.toLowerCase()}` : ""}`}
                type="button"
                role="gridcell"
                aria-label={cellLabel(index, cell)}
                data-cell-index={index}
                disabled={
                  isTerminal || !isHumanTurn || game.board[index] !== null
                }
                onClick={() => onMove(index)}
              >
                {cell}
              </button>
            ))}
          </div>

          {isTerminal && (
            <div className="post-game" aria-label="Game complete">
              <label htmlFor="next-player-name">Name for the next game</label>
              <div className="post-game-actions">
                <input
                  id="next-player-name"
                  value={name}
                  onChange={(event) => onNameChange(event.target.value)}
                  placeholder="Player"
                  maxLength={30}
                />
                <button className="primary-button" type="button" onClick={onRematch}>
                  Rematch
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="history-panel" aria-labelledby="history-title">
          <div className="history-heading">
            <h2 id="history-title">Move history</h2>
            <span>{game.moveHistory.length}/9</span>
          </div>
          {game.moveHistory.length === 0 ? (
            <p className="empty-history">No moves yet.</p>
          ) : (
            <ol>
              {game.moveHistory.map((move) => (
                <li key={move.moveNumber}>
                  <span className={`history-mark ${move.playerMark.toLowerCase()}-mark`}>
                    {move.playerMark}
                  </span>
                  <span>{moveLocation(move.cellIndex)}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </section>
    </main>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [name, setName] = useState("");
  const [activePlayerName, setActivePlayerName] = useState("Player");
  const [game, setGame] = useState<GameState | null>(null);

  const beginGame = () => {
    setActivePlayerName(displayName(name));
    setGame(startGame());
    setScreen("game");
  };

  const makeMove = (cellIndex: number) => {
    setGame((current) => {
      if (!current || current.currentTurn !== current.humanMark) return current;
      const afterHuman = playMove(current, current.humanMark, cellIndex);
      return afterHuman === current ? current : playCpuMove(afterHuman);
    });
  };

  const quitGame = () => {
    setGame(null);
    setScreen("landing");
  };

  if (screen === "landing" || !game) {
    return (
      <LandingScreen name={name} onNameChange={setName} onStart={beginGame} />
    );
  }

  return (
    <GameScreen
      game={game}
      name={name}
      playerName={activePlayerName}
      onNameChange={setName}
      onMove={makeMove}
      onRematch={beginGame}
      onQuit={quitGame}
    />
  );
}
