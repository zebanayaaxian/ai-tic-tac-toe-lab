import { describe, expect, it } from "vitest";
import {
  CPU_MOVE_PRIORITY,
  WINNING_LINES,
  createGame,
  findWinner,
  playCpuMove,
  playMove,
  type CellValue,
  type GameState,
  type PlayerMark,
} from "./game";

const activeGame = (
  overrides: Partial<GameState> = {},
): GameState => ({
  board: Array<CellValue>(9).fill(null),
  moveHistory: [],
  currentTurn: "X",
  winner: null,
  status: "active",
  humanMark: "X",
  cpuMark: "O",
  controllers: { X: "human", O: "cpu" },
  ...overrides,
});

describe("createGame", () => {
  it("creates an empty active game with randomized roles and starter", () => {
    const values = [0.2, 0.8];
    const game = createGame(() => values.shift() ?? 0);

    expect(game.board).toEqual(Array(9).fill(null));
    expect(game.moveHistory).toEqual([]);
    expect(game.status).toBe("active");
    expect(game.winner).toBeNull();
    expect(game.humanMark).toBe("X");
    expect(game.cpuMark).toBe("O");
    expect(game.currentTurn).toBe("O");
    expect(game.controllers).toEqual({ X: "human", O: "cpu" });
  });

  it("supports the opposite random boundary", () => {
    const game = createGame(() => 0.5);

    expect(game.humanMark).toBe("O");
    expect(game.cpuMark).toBe("X");
    expect(game.currentTurn).toBe("O");
  });
});

describe("playMove", () => {
  it("records a valid move and changes turns without mutating the old state", () => {
    const before = activeGame();
    const after = playMove(before, "X", 3);

    expect(before.board[3]).toBeNull();
    expect(before.moveHistory).toEqual([]);
    expect(after.board[3]).toBe("X");
    expect(after.currentTurn).toBe("O");
    expect(after.moveHistory).toEqual([
      { moveNumber: 1, playerMark: "X", cellIndex: 3 },
    ]);
  });

  it.each([
    ["occupied cell", activeGame({ board: ["X", null, null, null, null, null, null, null, null], currentTurn: "O" }), "O" as PlayerMark, 0],
    ["out-of-turn mark", activeGame(), "O" as PlayerMark, 0],
    ["negative index", activeGame(), "X" as PlayerMark, -1],
    ["index above the board", activeGame(), "X" as PlayerMark, 9],
    ["non-integer index", activeGame(), "X" as PlayerMark, 1.5],
    ["completed game", activeGame({ status: "won", winner: "X" }), "X" as PlayerMark, 0],
  ])("rejects an invalid move: %s", (_label, game, mark, index) => {
    expect(playMove(game, mark, index)).toBe(game);
  });

  it.each(WINNING_LINES)("detects winning line %s-%s-%s", (first, second, third) => {
    const line = [first, second, third] as const;
    const board = Array<CellValue>(9).fill(null);
    board[line[0]] = "X";
    board[line[1]] = "X";
    const before = activeGame({ board });
    const after = playMove(before, "X", line[2]);

    expect(findWinner(after.board)).toBe("X");
    expect(after.winner).toBe("X");
    expect(after.status).toBe("won");
    expect(after.currentTurn).toBe("X");
    expect(playMove(after, "O", 0)).toBe(after);
  });

  it("detects a full-board draw and locks further moves", () => {
    const before = activeGame({
      board: ["X", "O", "X", "X", "O", "O", "O", "X", null],
      moveHistory: Array.from({ length: 8 }, (_, index) => ({
        moveNumber: index + 1,
        playerMark: (index % 2 === 0 ? "X" : "O") as PlayerMark,
        cellIndex: index,
      })),
    });
    const after = playMove(before, "X", 8);

    expect(after.status).toBe("draw");
    expect(after.winner).toBeNull();
    expect(after.board).not.toContain(null);
    expect(playMove(after, "O", 0)).toBe(after);
  });
});

describe("playCpuMove", () => {
  it("uses the documented priority and skips occupied cells", () => {
    const board = Array<CellValue>(9).fill(null);
    board[4] = "X";
    board[0] = "X";
    const game = activeGame({ board, currentTurn: "O" });
    const after = playCpuMove(game);

    expect(CPU_MOVE_PRIORITY.slice(0, 3)).toEqual([4, 0, 2]);
    expect(after.board[2]).toBe("O");
    expect(after.moveHistory.at(-1)).toEqual({
      moveNumber: 1,
      playerMark: "O",
      cellIndex: 2,
    });
  });

  it("does nothing during a human turn or after the game ends", () => {
    const humanTurn = activeGame();
    const completed = activeGame({ status: "draw" });

    expect(playCpuMove(humanTurn)).toBe(humanTurn);
    expect(playCpuMove(completed)).toBe(completed);
  });

  it("records exactly one move per CPU turn", () => {
    const game = activeGame({ currentTurn: "O" });
    const after = playCpuMove(game);

    expect(after.moveHistory).toHaveLength(1);
    expect(after.currentTurn).toBe("X");
    expect(playCpuMove(after)).toBe(after);
  });
});
