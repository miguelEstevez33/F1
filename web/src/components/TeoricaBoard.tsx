import React from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { MathText } from './MathText';

interface TeoricaBoardProps {
  opciones: [string, string, string, string];
  correcta: 0 | 1 | 2 | 3;
  p1Name: string;
  p2Name: string;
  p1Choice: number | null;
  p2Choice: number | null;
  hideSelections: boolean;
  isRevealed: boolean;
  onToggleHide: () => void;
  onSelectChoice: (player: 'p1' | 'p2', optionIdx: number) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const TeoricaBoard: React.FC<TeoricaBoardProps> = ({
  opciones,
  correcta,
  p1Name,
  p2Name,
  p1Choice,
  p2Choice,
  hideSelections,
  isRevealed,
  onToggleHide,
  onSelectChoice,
}) => {
  return (
    <div className="teorica-board">
      {!isRevealed && (
        <div className="board-controls-bar">
          <div className="selection-summary">
            <span className={`pick-pill p1 ${p1Choice !== null ? 'ready' : ''}`}>
              <span className="dot p1" /> {p1Name}:{' '}
              {p1Choice === null ? 'Sin elegir' : hideSelections ? 'Listo ✓' : `Opción ${LETTERS[p1Choice]}`}
            </span>
            <span className={`pick-pill p2 ${p2Choice !== null ? 'ready' : ''}`}>
              <span className="dot p2" /> {p2Name}:{' '}
              {p2Choice === null ? 'Sin elegir' : hideSelections ? 'Listo ✓' : `Opción ${LETTERS[p2Choice]}`}
            </span>
          </div>
          <button type="button" className="toggle-hide-btn" onClick={onToggleHide}>
            {hideSelections ? <Eye size={16} /> : <EyeOff size={16} />}
            {hideSelections ? 'Mostrar marcas' : 'Ocultar elecciones'}
          </button>
        </div>
      )}

      <div className="options-grid">
        {opciones.map((optText, idx) => {
          const isCorrect = idx === correcta;
          const p1Picked = p1Choice === idx;
          const p2Picked = p2Choice === idx;
          const showP1Mark = p1Picked && (isRevealed || !hideSelections);
          const showP2Mark = p2Picked && (isRevealed || !hideSelections);

          let cardStateClass = '';
          if (isRevealed) {
            if (isCorrect) cardStateClass = 'opt-correct';
            else if (p1Picked || p2Picked) cardStateClass = 'opt-wrong';
            else cardStateClass = 'opt-dim';
          }

          return (
            <div key={idx} className={`option-card ${cardStateClass}`}>
              <div className="option-card-header">
                <span className="option-letter-badge">{LETTERS[idx]}</span>
                {isRevealed && isCorrect && (
                  <span className="correct-flag">
                    <Check size={15} strokeWidth={3} /> CORRECTA
                  </span>
                )}
                {isRevealed && !isCorrect && (p1Picked || p2Picked) && (
                  <span className="wrong-flag">
                    <X size={15} strokeWidth={3} />
                  </span>
                )}
              </div>

              <div className="option-body">
                <MathText text={optText} />
              </div>

              {!isRevealed ? (
                <div className="option-pick-buttons">
                  <button
                    type="button"
                    className={`pick-btn p1 ${showP1Mark ? 'active' : ''}`}
                    onClick={() => onSelectChoice('p1', idx)}
                    title={`Marcar ${LETTERS[idx]} para ${p1Name}`}
                  >
                    {p1Name}
                  </button>
                  <button
                    type="button"
                    className={`pick-btn p2 ${showP2Mark ? 'active' : ''}`}
                    onClick={() => onSelectChoice('p2', idx)}
                    title={`Marcar ${LETTERS[idx]} para ${p2Name}`}
                  >
                    {p2Name}
                  </button>
                </div>
              ) : (
                <div className="option-revealed-picks">
                  {showP1Mark && (
                    <span className="revealed-chip p1">
                      <span className="dot p1" /> {p1Name}
                    </span>
                  )}
                  {showP2Mark && (
                    <span className="revealed-chip p2">
                      <span className="dot p2" /> {p2Name}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
