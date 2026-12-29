export type Player = "X" | "O";
/** "x", "o" and "0" are accepted as alternate spellings of a player. */
export type Cell = Player | "x" | "o" | "0" | null;
/** 4 rows of 4 cells. */
export type Board = Cell[][];

// Winning lines, as cell indexes:
//    0  1  2  3
//    4  5  6  7
//    8  9 10 11
//   12 13 14 15
const ROWS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]];
const COLUMNS = [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15]];
const DIAGONALS = [[0, 5, 10, 15], [3, 6, 9, 12]];
const CORNERS = [[0, 3, 12, 15]];
const BOXES = [
  [0, 1, 4, 5], [1, 2, 5, 6], [2, 3, 6, 7],
  [4, 5, 8, 9], [5, 6, 9, 10], [6, 7, 10, 11],
  [8, 9, 12, 13], [9, 10, 13, 14], [10, 11, 14, 15],
];
const WINNING_LINES = [...ROWS, ...COLUMNS, ...DIAGONALS, ...CORNERS, ...BOXES];

const MARKS = new Map<unknown, Player | null>([
  ["X", "X"], ["x", "X"],
  ["O", "O"], ["o", "O"], ["0", "O"],
  [null, null],
]);

/** Validates the board and returns its 16 normalized cells and the winner. Throws if invalid. */
function parse(board: Board): { cells: (Player | null)[]; winner: Player | null } {
  const isFour = (value: unknown) => Array.isArray(value) && value.length === 4;
  // Spreading turns array holes into undefined, so they are rejected too.
  if (!isFour(board) || ![...board].every(isFour)) throw new Error("Board must be 4x4");

  const cells = board.flatMap((row) => [...row]).map((cell, i) => {
    const mark = MARKS.get(cell);
    if (mark === undefined) {
      throw new Error(`Invalid cell at row ${Math.floor(i / 4)}, column ${i % 4}`);
    }
    return mark;
  });

  const count = (player: Player) => cells.filter((cell) => cell === player).length;
  const linesOf = (player: Player) =>
    WINNING_LINES.filter((line) => line.every((i) => cells[i] === player));

  const lead = count("X") - count("O");
  const xLines = linesOf("X");
  const oLines = linesOf("O");

  if (xLines.length && oLines.length) throw new Error("Board has two winners");
  if (Math.abs(lead) > 1) throw new Error("Piece counts differ by more than one");

  const winner = xLines.length ? "X" : oLines.length ? "O" : null;
  if ((winner === "X" && lead < 0) || (winner === "O" && lead > 0)) {
    throw new Error("Loser moved after the game was won");
  }

  // The last move must have completed every winning line at once.
  const lines = [...xLines, ...oLines];
  if (!cells.some((_, i) => lines.every((line) => line.includes(i)))) {
    throw new Error("Winning lines cannot come from a single last move");
  }

  return { cells, winner };
}

export class TicTacToe {
  /** Returns the winner, or null if there is none. */
  public checkWinner(board: Board): Player | null {
    return parse(board).winner;
  }

  /** Returns true if any cell is empty, even if the game is already won. */
  public anyMovesLeft(board: Board): boolean {
    return parse(board).cells.includes(null);
  }

  /** Returns true if there is a winner or the board is full. */
  public isGameOver(board: Board): boolean {
    const { cells, winner } = parse(board);
    return winner !== null || !cells.includes(null);
  }
}
