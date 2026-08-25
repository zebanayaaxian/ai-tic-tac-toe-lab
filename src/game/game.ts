export type PlayerMark = "X" | "O";
export type CellValue = PlayerMark | null;
export type GameStatus = "active" | "won" | "draw";
export type Controller = "human" | "cpu";

export interface MoveRecord {
  moveNumber: number;
  playerMark: PlayerMark;
  cellIndex: number;
}

export interface GameState {
  board: readonly CellValue[];
  moveHistory: readonly MoveRecord[];
  currentTurn: PlayerMark;
  winner: PlayerMark | null;
  status: GameStatus;
  humanMark: PlayerMark;
  cpuMark: PlayerMark;
  controllers: Readonly<Record<PlayerMark, Controller>>;
}

export type RandomSource = () => number;

export const WINNING_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const CPU_MOVE_PRIORITY = [4, 0, 2, 6, 8, 1, 3, 5, 7] as const;

const otherMark = (mark: PlayerMark): PlayerMark => (mark === "X" ? "O" : "X");

const randomMark = (random: RandomSource): PlayerMark =>
  random() < 0.5 ? "X" : "O";

export function createGame(random: RandomSource = Math.random): GameState {
  const humanMark = randomMark(random);
  const cpuMark = otherMark(humanMark);

  return {
    board: Array<CellValue>(9).fill(null),
    moveHistory: [],
    currentTurn: randomMark(random),
    winner: null,
    status: "active",
    humanMark,
    cpuMark,
    controllers: {
      [humanMark]: "human",
      [cpuMark]: "cpu",
    } as Record<PlayerMark, Controller>,
  };
}

export function findWinner(board: readonly CellValue[]): PlayerMark | null {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if (mark && mark === board[second] && mark === board[third]) {
      return mark;
    }
  }

  return null;
}

export function playMove(
  game: GameState,
  actingMark: PlayerMark,
  cellIndex: number,
): GameState {
  const isValidIndex = Number.isInteger(cellIndex) && cellIndex >= 0 && cellIndex < 9;
  if (
    game.status !== "active" ||
    !isValidIndex ||
    game.currentTurn !== actingMark ||
    game.board[cellIndex] !== null
  ) {
    return game;
  }

  const board = [...game.board];
  board[cellIndex] = actingMark;
  const winner = findWinner(board);
  const isDraw = winner === null && board.every((cell) => cell !== null);

  return {
    ...game,
    board,
    moveHistory: [
      ...game.moveHistory,
      {
        moveNumber: game.moveHistory.length + 1,
        playerMark: actingMark,
        cellIndex,
      },
    ],
    currentTurn: winner || isDraw ? actingMark : otherMark(actingMark),
    winner,
    status: winner ? "won" : isDraw ? "draw" : "active",
  };
}

export function playCpuMove(game: GameState): GameState {
  if (
    game.status !== "active" ||
    game.currentTurn !== game.cpuMark ||
    game.controllers[game.currentTurn] !== "cpu"
  ) {
    return game;
  }

  const cellIndex = CPU_MOVE_PRIORITY.find((index) => game.board[index] === null);
  return cellIndex === undefined ? game : playMove(game, game.cpuMark, cellIndex);
}
