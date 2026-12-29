import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { TicTacToe, type Board, type Player } from "./tic-tac-toe.ts";

const game = new TicTacToe();

/** Builds a board from 4 strings, where "." is an empty cell. */
const board = (...rows: string[]) =>
  rows.map((row) => [...row].map((c) => (c === "." ? null : c))) as Board;

const assertState = (b: Board, winner: Player | null, movesLeft: boolean, over: boolean) => {
  assert.equal(game.checkWinner(b), winner);
  assert.equal(game.anyMovesLeft(b), movesLeft);
  assert.equal(game.isGameOver(b), over);
};

/** Every method must reject an invalid board. */
const assertInvalid = (b: unknown, message: RegExp) => {
  assert.throws(() => game.checkWinner(b as Board), message);
  assert.throws(() => game.anyMovesLeft(b as Board), message);
  assert.throws(() => game.isGameOver(b as Board), message);
};

// The 20 winning lines, drawn by hand so they are independent of the implementation.
const WINS: Record<string, string[]> = {
  ROWS: ["####/..../..../....", "..../####/..../....", "..../..../####/....", "..../..../..../####"],
  COLUMNS: ["#.../#.../#.../#...", ".#../.#../.#../.#..", "..#./..#./..#./..#.", "...#/...#/...#/...#"],
  DIAGONALS: ["#.../.#../..#./...#", "...#/..#./.#../#..."],
  CORNERS: ["#..#/..../..../#..#"],
  BOXES: [
    "##../##../..../....", ".##./.##./..../....", "..##/..##/..../....",
    "..../##../##../....", "..../.##./.##./....", "..../..##/..##/....",
    "..../..../##../##..", "..../..../.##./.##.", "..../..../..##/..##",
  ],
};

/** Gives `player` the "#" cells and the opponent 3 others, which is too few to win. */
const fill = (pattern: string, player: Player) => {
  let left = 3;
  const cells = pattern.replace(/[#.]/g, (c) =>
    c === "#" ? player : left-- > 0 ? (player === "X" ? "O" : "X") : ".");
  return board(...cells.split("/"));
};

describe("wins", () => {
  for (const [group, patterns] of Object.entries(WINS)) {
    for (const pattern of patterns) {
      for (const player of ["X", "O"] as const) {
        test(`${group} ${pattern} ${player}`, () => assertState(fill(pattern, player), player, true, true));
      }
    }
  }

  test("no other placement of 4 pieces wins", () => {
    const wins = new Set(Object.values(WINS).flat());
    let placements = 0;
    for (let mask = 0; mask < 1 << 16; mask++) {
      const bits = mask.toString(2).padStart(16, "0");
      if (bits.replaceAll("0", "").length !== 4) continue;
      placements++;
      const pattern = bits.replaceAll("0", ".").replaceAll("1", "#").match(/.{4}/g)!.join("/");
      for (const player of ["X", "O"] as const) {
        assert.equal(game.checkWinner(fill(pattern, player)), wins.has(pattern) ? player : null, pattern);
      }
    }
    assert.equal(placements, 1820); // 16 choose 4
  });

  test("on a full board", () => assertState(board("XXXX", "OOXO", "OXOO", "OXXO"), "X", false, true));
  test("two lines completed by one move", () => assertState(board("XXXX", "XOO.", "XO.O", "X.OO"), "X", true, true));
});

describe("no winner", () => {
  test("empty board", () => assertState(board("....", "....", "....", "...."), null, true, false));
  test("game in progress", () => assertState(board("XO..", ".X..", "..O.", "...."), null, true, false));
  test("one move left", () => assertState(board("XXOO", "OOXX", "XXOO", "OOX."), null, true, false));
  test("draw", () => assertState(board("XXOO", "OOXX", "XXOO", "OOXX"), null, false, true));
  test("either player may go first", () => {
    assertState(board("X...", "....", "....", "...."), null, true, false);
    assertState(board("O...", "....", "....", "...."), null, true, false);
  });
});

test("x, o and 0 are accepted and normalized", () => {
  assertState(board("xXxX", "o0O.", "....", "...."), "X", true, true);
  assertState(board("o0O0", "xXx.", "....", "...."), "O", true, true);
});

test("the board is not modified", () => {
  const b = board("xXxX", "o0O.", "....", "....");
  const copy = structuredClone(b);
  game.isGameOver(b);
  assert.deepEqual(b, copy);
});

describe("invalid boards", () => {
  const row = [null, null, null, null];

  const badShapes: [string, unknown][] = [
    ["null", null],
    ["undefined", undefined],
    ["a string", "XXXX"],
    ["no rows", []],
    ["3x3", [[null, null, null], [null, null, null], [null, null, null]]],
    ["3 rows", [row, row, row]],
    ["5 rows", [row, row, row, row, row]],
    ["a short row", [row, row, row, [null, null, null]]],
    ["a long row", [row, row, row, [...row, null]]],
    ["a flat array of 16", Array(16).fill(null)],
    ["a row that is a string", [row, row, row, "XOXO"]],
    ["a missing row", [row, , row, row]],
  ];
  for (const [name, b] of badShapes) test(`not 4x4: ${name}`, () => assertInvalid(b, /must be 4x4/));

  for (const cell of ["A", "", " ", "XO", "1", 0, 1, true, undefined, {}, ["X"]]) {
    test(`invalid cell: ${JSON.stringify(cell)}`, () =>
      assertInvalid([row, [null, null, cell, null], row, row], /Invalid cell at row 1, column 2/));
  }
  test("invalid cell: array hole", () =>
    assertInvalid([row, [null, null, , null], row, row], /Invalid cell at row 1, column 2/));

  test("two winners", () => assertInvalid(board("XXXX", "OOOO", "....", "...."), /two winners/));
  test("piece counts differ by more than one", () => {
    assertInvalid(board("XX..", "....", "....", "...."), /differ by more than one/);
    assertInvalid(board("OO..", "....", "....", "...."), /differ by more than one/);
  });
  test("loser moved after the win", () => {
    assertInvalid(board("XXXX", "OO.O", "O.O.", "...."), /Loser moved/);
    assertInvalid(board("OOOO", "XX.X", "X.X.", "...."), /Loser moved/);
  });
  test("winning lines that no single move could complete", () => {
    assertInvalid(board("XXOO", "XXXX", "OOXX", "O.OO"), /single last move/);
    assertInvalid(board("OOXX", "OOOO", "XXOO", "X.XX"), /single last move/);
  });
});
