import type { CellValue, Coord } from './types';

export const WINNING_LINES: Coord[][] = [
  // Rows
  [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  [
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  [
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  // Columns
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  [
    [0, 2],
    [1, 2],
    [2, 2],
  ],
  // Diagonals
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  [
    [0, 2],
    [1, 1],
    [2, 0],
  ],
];

export function sameCoord(a: Coord, b: Coord): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

export function isValidCoord(coord: Coord): boolean {
  const [r, c] = coord;
  return (
    Number.isInteger(r) &&
    Number.isInteger(c) &&
    r >= 0 &&
    r <= 2 &&
    c >= 0 &&
    c <= 2
  );
}

export function hasCoord(moves: Coord[], target: Coord): boolean {
  return moves.some((m) => sameCoord(m, target));
}

export function buildBoard(humanMoves: Coord[], aiMoves: Coord[]): CellValue[][] {
  const board: CellValue[][] = [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];

  for (const [r, c] of humanMoves) {
    if (isValidCoord([r, c])) {
      board[r][c] = 'X';
    }
  }

  for (const [r, c] of aiMoves) {
    if (isValidCoord([r, c])) {
      board[r][c] = 'O';
    }
  }

  return board;
}

export function findWinningLine(moves: Coord[]): Coord[] | null {
  for (const line of WINNING_LINES) {
    if (line.every((cell) => hasCoord(moves, cell))) {
      return line;
    }
  }
  return null;
}

export function formatCoord([r, c]: Coord): string {
  return `(${r}, ${c})`;
}

export function formatConfidence(value: number): string {
  const clamped = Math.max(0, Math.min(1, value));
  return `${(clamped * 100).toFixed(1)}%`;
}
