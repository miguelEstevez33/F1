import React from 'react';
import { Crown, Eye, EyeOff } from 'lucide-react';
import { formatNumberAr } from '../engine/evaluator';
import type { PracticaQuestion, RoundEvaluation } from '../engine/types';

interface PracticaBoardProps {
  question: PracticaQuestion;
  p1Name: string;
  p2Name: string;
  p1Input: string;
  p2Input: string;
  hideInputs: boolean;
  isRevealed: boolean;
  evaluation: RoundEvaluation | null;
  onChangeInput: (player: 'p1' | 'p2', val: string) => void;
  onToggleHide: () => void;
}

export const PracticaBoard: React.FC<PracticaBoardProps> = ({
  question,
  p1Name,
  p2Name,
  p1Input,
  p2Input,
  hideInputs,
  isRevealed,
  evaluation,
  onChangeInput,
  onToggleHide,
}) => {
  const toleranceDesc =
    question.tipo_tolerancia === 'absoluta'
      ? `± ${formatNumberAr(question.tolerancia ?? 0.01)} ${question.unidad_medida}`
      : `± ${question.tolerancia ?? 2}%`;

  if (isRevealed && evaluation) {
    const p1WinsCrown =
      evaluation.crownOwner === 'p1' || evaluation.crownOwner === 'both';
    const p2WinsCrown =
      evaluation.crownOwner === 'p2' || evaluation.crownOwner === 'both';

    return (
      <div className="versus-reveal-grid">
        <div
          className={`versus-player-panel p1 ${
            evaluation.p1.isCorrect ? 'panel-winner' : ''
          }`}
        >
          <div className="panel-accent-bar p1" />
          {p1WinsCrown && (
            <span className="crown-badge" title="Ganador de la ronda">
              <Crown size={22} fill="#FACC15" color="#92400E" />
            </span>
          )}
          <div className="panel-player-title">
            <span className="dot p1" /> {p1Name}
          </div>
          <div className="panel-answer-box">
            {evaluation.p1.displayAnswer}
            {evaluation.p1.parsed?.status === 'ok' && (
              <span className="panel-unit"> {question.unidad_medida}</span>
            )}
          </div>
          <div className="panel-distance-label">{evaluation.p1.statusLabel}</div>
          {evaluation.p1.pointsAwarded > 0 && (
            <div className="panel-pts-pill">+{evaluation.p1.pointsAwarded} pts</div>
          )}
        </div>

        <div className="versus-exact-center">
          <span className="exact-tag">RESPUESTA EXACTA</span>
          <div className="exact-number">{formatNumberAr(question.respuesta)}</div>
          <div className="exact-unit">{question.unidad_medida}</div>
          <div className="exact-tol-pill">Tolerancia {toleranceDesc}</div>
        </div>

        <div
          className={`versus-player-panel p2 ${
            evaluation.p2.isCorrect ? 'panel-winner' : ''
          }`}
        >
          <div className="panel-accent-bar p2" />
          {p2WinsCrown && (
            <span className="crown-badge" title="Ganador de la ronda">
              <Crown size={22} fill="#FACC15" color="#92400E" />
            </span>
          )}
          <div className="panel-player-title">
            <span className="dot p2" /> {p2Name}
          </div>
          <div className="panel-answer-box">
            {evaluation.p2.displayAnswer}
            {evaluation.p2.parsed?.status === 'ok' && (
              <span className="panel-unit"> {question.unidad_medida}</span>
            )}
          </div>
          <div className="panel-distance-label">{evaluation.p2.statusLabel}</div>
          {evaluation.p2.pointsAwarded > 0 && (
            <div className="panel-pts-pill">+{evaluation.p2.pointsAwarded} pts</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="practica-input-stage">
      <div className="board-controls-bar">
        <div className="unit-hint-pill">
          Unidad esperada: <strong>{question.unidad_medida}</strong> (opcional al escribir · acepta coma o punto, ej. <code>0,33</code> o <code>1,2e-3</code>)
        </div>
        <button type="button" className="toggle-hide-btn" onClick={onToggleHide}>
          {hideInputs ? <Eye size={16} /> : <EyeOff size={16} />}
          {hideInputs ? 'Mostrar respuestas' : 'Ocultar respuestas (***)'}
        </button>
      </div>

      <div className="versus-inputs-grid">
        <label className="player-input-card p1">
          <div className="panel-accent-bar p1" />
          <span className="input-card-title">
            <span className="dot p1" /> {p1Name}
          </span>
          <input
            type={hideInputs ? 'password' : 'text'}
            inputMode="decimal"
            autoComplete="off"
            className="numeric-answer-input"
            placeholder={`Ej: 12,5 ${question.unidad_medida}`}
            value={p1Input}
            onChange={(e) => onChangeInput('p1', e.target.value)}
          />
        </label>

        <label className="player-input-card p2">
          <div className="panel-accent-bar p2" />
          <span className="input-card-title">
            <span className="dot p2" /> {p2Name}
          </span>
          <input
            type={hideInputs ? 'password' : 'text'}
            inputMode="decimal"
            autoComplete="off"
            className="numeric-answer-input"
            placeholder={`Ej: 12,5 ${question.unidad_medida}`}
            value={p2Input}
            onChange={(e) => onChangeInput('p2', e.target.value)}
          />
        </label>
      </div>
    </div>
  );
};
