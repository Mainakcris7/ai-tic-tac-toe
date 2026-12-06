import type { Coord, PlayRequest, PlayResponse } from './types';

export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

export async function checkBackendHealth(signal?: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/`, {
      method: 'GET',
      signal,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function requestAiMove(
  humanMoves: Coord[],
  aiMoves: Coord[],
  signal?: AbortSignal
): Promise<PlayResponse> {
  const payload: PlayRequest = {
    human_moves: humanMoves,
    ai_moves: aiMoves,
  };

  const res = await fetch(`${API_BASE_URL}/play`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let detail = `Backend returned HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') {
        detail = errBody.detail;
      }
    } catch {
      // Ignore JSON parse errors on error response
    }
    throw new Error(detail);
  }

  const data = (await res.json()) as PlayResponse;
  const rawMove = data?.next_move;

  if (!Array.isArray(rawMove) || rawMove.length !== 2) {
    throw new Error('Unexpected response format from /play endpoint.');
  }

  return {
    next_move: [Number(rawMove[0]), Number(rawMove[1])],
    confidence: Number(data.confidence ?? 0),
  };
}
