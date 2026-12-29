# 4x4-checker
Take home assessment for 4x4 Checker winning solution.

`TicTacToe` in [tic-tac-toe.ts](tic-tac-toe.ts) takes a 4x4 board and reports the winner, whether any moves are left, and whether the game is over.

## Run

Requires Node 24 or later. The tests need no install or build step:

```
npm test
```

To type-check as well:

```
npm install
npm run typecheck
```

## Usage

```ts
import { TicTacToe, type Board } from "./tic-tac-toe.ts";

const board: Board = [
  ["X", "X", "O", null],
  ["X", "X", "O", null],
  ["O", null, null, null],
  [null, null, null, null],
];

const game = new TicTacToe();
game.checkWinner(board);  // "X"
game.anyMovesLeft(board); // true
game.isGameOver(board);   // true
```

## Assumptions

**Winning:** there are 20 winning lines: 4 rows, 4 columns, 2 diagonals, 1 set of corners and 9 2x2 boxes.

**Input**
- The board is an array of 4 rows with 4 cells each.
- A cell is `null` when empty, or a string that looks like X or O: `"X"` or `"x"` for X, and `"O"`, `"o"` or `"0"` for O. Anything else throws an error, including the number `0`.
- This is tic-tac-toe, not Connect Four, so pieces can go in any cell.

**Legal play:** a board that could not come from a real game throws an error. Either player may go first, so a board is illegal if:
- Both players have won.
- The X and O counts differ by more than one.
- The winner has fewer pieces than the loser, meaning the loser moved after the game was won.
- One player's winning lines share no cell, so no single last move could have completed them all.

**Results:** `anyMovesLeft` only checks for empty cells, so it can be true after a win. `isGameOver` is true on a win or a full board.

## Trade-offs

- **Hardcoded lines:** the winning lines are listed by hand instead of computed. They are easy to read and check, but only work for 4x4.
- **Stateless class:** every call validates and scans the whole board again. That repeats work, but the cost is tiny at this size and there is no state to get out of sync.
- **No runtime dependencies:** Node runs the TypeScript directly but does not check types, so `typescript` and `@types/node` are dev dependencies used only for `npm run typecheck`.
