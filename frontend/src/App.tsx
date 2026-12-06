import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Cpu,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import { checkBackendHealth, requestAiMove } from './api';
import {
  buildBoard,
  findWinningLine,
  formatConfidence,
  formatCoord,
  hasCoord,
  isValidCoord,
  sameCoord,
} from './gameLogic';
import type { Coord, GameOutcome, PlayResponse, Scoreboard } from './types';
import './App.css';

function MarkX({ ghost = false }: { ghost?: boolean }) {
  return (
    <svg
      className={ghost ? 'ghost-mark' : 'mark-svg mark-x'}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <line
        x1="22"
        y1="22"
        x2="78"
        y2="78"
        stroke={ghost ? '#38bdf8' : undefined}
        strokeWidth={ghost ? 9 : undefined}
        strokeLinecap="round"
      />
      <line
        x1="78"
        y1="22"
        x2="22"
        y2="78"
        stroke={ghost ? '#38bdf8' : undefined}
        strokeWidth={ghost ? 9 : undefined}
        strokeLinecap="round"
      />
    </svg>
  );
}

function MarkO() {
  return (
    <svg className="mark-svg mark-o" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="30" />
    </svg>
  );
}

export default function App() {
  const [humanMoves, setHumanMoves] = useState<Coord[]>([]);
  const [aiMoves, setAiMoves] = useState<Coord[]>([]);
  const [outcome, setOutcome] = useState<GameOutcome>('playing');
  const [winningLine, setWinningLine] = useState<Coord[] | null>(null);
  const [lastAiMove, setLastAiMove] = useState<Coord | null>(null);
  const [lastDecision, setLastDecision] = useState<PlayResponse | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>(
    'checking'
  );
  const [scores, setScores] = useState<Scoreboard>({ human: 0, draws: 0, ai: 0 });

  const abortRef = useRef<AbortController | null>(null);

  const board = useMemo(() => buildBoard(humanMoves, aiMoves), [humanMoves, aiMoves]);
  const totalMoves = humanMoves.length + aiMoves.length;

  const verifyBackend = useCallback(async () => {
    setBackendStatus('checking');
    const ok = await checkBackendHealth();
    setBackendStatus(ok ? 'online' : 'offline');
  }, []);

  useEffect(() => {
    verifyBackend();
    return () => {
      abortRef.current?.abort();
    };
  }, [verifyBackend]);

  const fetchAiTurn = useCallback(
    async (currentHumanMoves: Coord[], currentAiMoves: Coord[]) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsThinking(true);
      setErrorMsg(null);

      try {
        const response = await requestAiMove(
          currentHumanMoves,
          currentAiMoves,
          controller.signal
        );

        setBackendStatus('online');
        setLastDecision(response);

        const aiCoord = response.next_move;

        if (
          !isValidCoord(aiCoord) ||
          hasCoord(currentHumanMoves, aiCoord) ||
          hasCoord(currentAiMoves, aiCoord)
        ) {
          setErrorMsg(
            `Gemini suggested an unavailable square ${formatCoord(aiCoord)}. Click Retry to ask again.`
          );
          return;
        }

        const updatedAiMoves: Coord[] = [...currentAiMoves, aiCoord];
        setAiMoves(updatedAiMoves);
        setLastAiMove(aiCoord);

        const aiWinLine = findWinningLine(updatedAiMoves);
        if (aiWinLine) {
          setWinningLine(aiWinLine);
          setOutcome('ai_won');
          setScores((prev) => ({ ...prev, ai: prev.ai + 1 }));
        } else if (currentHumanMoves.length + updatedAiMoves.length >= 9) {
          setOutcome('draw');
          setScores((prev) => ({ ...prev, draws: prev.draws + 1 }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Failed to reach the game backend.';
        setErrorMsg(message);
        setBackendStatus('offline');
      } finally {
        setIsThinking(false);
      }
    },
    []
  );

  const handleCellClick = (row: number, col: number) => {
    if (isThinking || outcome !== 'playing') return;
    if (board[row][col] !== null) return;
    if (errorMsg) return;

    const nextHumanMoves: Coord[] = [...humanMoves, [row, col]];
    setHumanMoves(nextHumanMoves);
    setErrorMsg(null);

    const humanWinLine = findWinningLine(nextHumanMoves);
    if (humanWinLine) {
      setWinningLine(humanWinLine);
      setOutcome('human_won');
      setScores((prev) => ({ ...prev, human: prev.human + 1 }));
      return;
    }

    if (nextHumanMoves.length + aiMoves.length >= 9) {
      setOutcome('draw');
      setScores((prev) => ({ ...prev, draws: prev.draws + 1 }));
      return;
    }

    void fetchAiTurn(nextHumanMoves, aiMoves);
  };

  const handleRetryAi = () => {
    if (isThinking || outcome !== 'playing') return;
    void fetchAiTurn(humanMoves, aiMoves);
  };

  const handleNewRound = () => {
    abortRef.current?.abort();
    setHumanMoves([]);
    setAiMoves([]);
    setOutcome('playing');
    setWinningLine(null);
    setLastAiMove(null);
    setLastDecision(null);
    setIsThinking(false);
    setErrorMsg(null);
  };

  const handleResetScores = () => {
    handleNewRound();
    setScores({ human: 0, draws: 0, ai: 0 });
  };

  const renderStatusText = () => {
    if (outcome === 'human_won') {
      return (
        <span className="status-left">
          <Trophy size={16} />
          You won this round!
        </span>
      );
    }
    if (outcome === 'ai_won') {
      return (
        <span className="status-left">
          <Cpu size={16} />
          Gemini AI wins this round!
        </span>
      );
    }
    if (outcome === 'draw') {
      return (
        <span className="status-left">
          <Sparkles size={16} />
          It&apos;s a draw — well played!
        </span>
      );
    }
    if (isThinking) {
      return (
        <span className="status-left">
          <Cpu size={16} color="#fb923c" />
          Gemini is deciding
          <span className="thinking-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </span>
      );
    }
    return (
      <span className="status-left">
        <User size={16} color="#38bdf8" />
        Your turn — place X
      </span>
    );
  };

  return (
    <main className="app-shell">
      <section className="game-container" aria-label="Tic-Tac-Toe Game">
        {/* Header */}
        <header className="header">
          <div className="brand">
            <h1 className="brand-title">
              Tic-Tac-Toe
            </h1>
            <p className="brand-subtitle">Powered by Gemini Decision-1</p>
          </div>
          <button
            type="button"
            className={`health-pill ${backendStatus}`}
            onClick={verifyBackend}
            title="Click to re-check backend connection"
          >
            <span className="health-dot" />
            {backendStatus === 'online'
              ? 'API Online'
              : backendStatus === 'offline'
                ? 'API Offline'
                : 'Connecting…'}
          </button>
        </header>

        {/* Scoreboard */}
        <div className="scoreboard" aria-label="Scoreboard">
          <div
            className={`score-card ${outcome === 'playing' && !isThinking ? 'active-x' : ''}`}
          >
            <span className="score-label x-label">
              <User size={13} /> You (X)
            </span>
            <span className="score-value">{scores.human}</span>
          </div>
          <div className="score-card">
            <span className="score-label">Draws</span>
            <span className="score-value">{scores.draws}</span>
          </div>
          <div className={`score-card ${isThinking ? 'active-o' : ''}`}>
            <span className="score-label o-label">
              <Cpu size={13} /> Gemini (O)
            </span>
            <span className="score-value">{scores.ai}</span>
          </div>
        </div>

        {/* Status Banner */}
        <div className={`status-banner ${outcome}`} role="status" aria-live="polite">
          {renderStatusText()}
          <span className="turn-tag">Move {totalMoves}/9</span>
        </div>

        {/* Error / Retry Banner */}
        {errorMsg && (
          <div className="error-banner" role="alert">
            <span className="error-text">
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              {errorMsg}
            </span>
            {outcome === 'playing' && (
              <button type="button" className="retry-btn" onClick={handleRetryAi}>
                Retry
              </button>
            )}
          </div>
        )}

        {/* 3x3 Board */}
        <div className="board-wrapper">
          <div className="board-grid" role="grid" aria-label="3 by 3 Tic-Tac-Toe board">
            {board.map((rowArr, r) =>
              rowArr.map((cell, c) => {
                const coord: Coord = [r, c];
                const isWinningCell = winningLine
                  ? hasCoord(winningLine, coord)
                  : false;
                const isLastAi = lastAiMove ? sameCoord(lastAiMove, coord) : false;
                const isDimmed = Boolean(winningLine && !isWinningCell);
                const disabled =
                  cell !== null || isThinking || outcome !== 'playing' || Boolean(errorMsg);

                const classNames = ['cell'];
                if (isLastAi && !winningLine) classNames.push('last-ai');
                if (isWinningCell && outcome === 'human_won') classNames.push('winning-x');
                if (isWinningCell && outcome === 'ai_won') classNames.push('winning-o');
                if (isDimmed) classNames.push('dimmed');

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    role="gridcell"
                    className={classNames.join(' ')}
                    disabled={disabled}
                    onClick={() => handleCellClick(r, c)}
                    aria-label={`Row ${r + 1}, Column ${c + 1}${cell ? `, occupied by ${cell}` : ', empty'}`}
                  >
                    <span className="cell-coord">
                      {r},{c}
                    </span>
                    {cell === 'X' && <MarkX />}
                    {cell === 'O' && <MarkO />}
                    {cell === null && !disabled && <MarkX ghost />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Gemini Decision Telemetry */}
        <div className="telemetry-card" aria-label="Gemini Decision Model Telemetry">
          <div className="telemetry-header">
            <span className="telemetry-title">
              <Activity size={13} />
              Decision Telemetry
            </span>
            <span>gemini-decision-1</span>
          </div>

          {!lastDecision ? (
            <p className="telemetry-idle">
              Place your first X — Gemini will return its chosen move and confidence score
              here.
            </p>
          ) : (
            <div className="metric-box">
              <div className="metric-top">
                <span className="metric-label">Last AI Move</span>
                <span className="metric-value">
                  {formatCoord(lastDecision.next_move)}
                </span>
              </div>
              <div className="confidence-track">
                <div
                  className="confidence-fill move-bar"
                  style={{
                    width: formatConfidence(lastDecision.confidence),
                  }}
                />
              </div>
              <span className="metric-sub">
                Confidence: {formatConfidence(lastDecision.confidence)}
              </span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="controls">
          <button type="button" className="btn btn-primary" onClick={handleNewRound}>
            <RotateCcw size={15} />
            {outcome === 'playing' ? 'Restart Round' : 'Play Again'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleResetScores}>
            <Trash2 size={15} />
            Reset Score
          </button>
        </div>

        <p className="disclaimer">AI can make mistakes.</p>
      </section>
    </main>
  );
}
