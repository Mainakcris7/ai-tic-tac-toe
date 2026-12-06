export type Coord = [number, number];

export type Player = 'X' | 'O';

export type CellValue = Player | null;

export type GameOutcome = 'playing' | 'human_won' | 'ai_won' | 'draw';

export interface PlayRequest {
  human_moves: Coord[];
  ai_moves: Coord[];
}

export interface PlayResponse {
  next_move: Coord;
  confidence: number;
}

export interface Scoreboard {
  human: number;
  draws: number;
  ai: number;
}
