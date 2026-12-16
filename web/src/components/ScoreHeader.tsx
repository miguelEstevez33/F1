import React from 'react';
import { Pause, Play, RotateCcw, Star } from 'lucide-react';
import type { PlayerProfile } from '../engine/types';

interface ScoreHeaderProps {
  p1: PlayerProfile;
  p2: PlayerProfile;
  maxHints: number;
  questionNumber: number;
  totalQuestions: number;
  timerEnabled: boolean;
  secondsLeft: number;
  timerPaused: boolean;
  isRevealed: boolean;
  onTogglePause: () => void;
  onResetTimer: () => void;
  onExitMatch: () => void;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const ScoreHeader: React.FC<ScoreHeaderProps> = ({
  p1,
  p2,
  maxHints,
  questionNumber,
  totalQuestions,
  timerEnabled,
  secondsLeft,
  timerPaused,
  isRevealed,
  onTogglePause,
  onResetTimer,
  onExitMatch,
}) => {
  const renderPlayerCard = (player: PlayerProfile, side: 'p1' | 'p2') => (
    <div className={`player-score-card ${side}`}>
      <div className="player-card-top">
        <span className={`player-dot ${side}`} aria-hidden="true" />
        <span className="player-name">{player.name}</span>
        <span className="player-pts">{player.score} pts</span>
      </div>
      <div className="player-card-meta">
        <span className="player-progress-label">
          PREGUNTA {questionNumber} / {totalQuestions}
        </span>
        {maxHints > 0 && (
          <span
            className="hint-stars"
            aria-label={`${player.hintsLeft} pistas disponibles`}
            title={`${player.hintsLeft} de ${maxHints} pistas`}
          >
            {Array.from({ length: maxHints }).map((_, idx) => (
              <Star
                key={idx}
                size={16}
                className={idx < player.hintsLeft ? 'star-filled' : 'star-empty'}
                fill={idx < player.hintsLeft ? '#FACC15' : 'none'}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <header className="score-header">
      {renderPlayerCard(p1, 'p1')}

      <div className="vs-center">
        <div className="vs-badge">VS</div>
        {timerEnabled && !isRevealed && (
          <div className={`timer-pill ${secondsLeft <= 10 ? 'timer-urgent' : ''}`}>
            <span className="timer-digits">{formatClock(secondsLeft)}</span>
            <button
              type="button"
              className="timer-icon-btn"
              onClick={onTogglePause}
              title={timerPaused ? 'Reanudar reloj' : 'Pausar reloj'}
              aria-label={timerPaused ? 'Reanudar reloj' : 'Pausar reloj'}
            >
              {timerPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <button
              type="button"
              className="timer-icon-btn"
              onClick={onResetTimer}
              title="Reiniciar reloj"
              aria-label="Reiniciar reloj"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        )}
        <button type="button" className="exit-link-btn" onClick={onExitMatch}>
          Salir
        </button>
      </div>

      {renderPlayerCard(p2, 'p2')}
    </header>
  );
};
