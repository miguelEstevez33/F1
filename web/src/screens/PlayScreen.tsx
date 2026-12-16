import React from 'react';
import { ArrowRight, BookOpen, Eye, Star } from 'lucide-react';
import { MathText } from '../components/MathText';
import { PracticaBoard } from '../components/PracticaBoard';
import { ScoreHeader } from '../components/ScoreHeader';
import { TeoricaBoard } from '../components/TeoricaBoard';
import { evaluatePractica, evaluateTeorica } from '../engine/evaluator';
import { prepareTeoricaOptions } from '../engine/gameLogic';
import { getQuestionTypeMeta } from '../engine/registry';
import type {
  GameConfig,
  PlayerProfile,
  Question,
  RoundEvaluation,
  RoundHistoryEntry,
  SyllabusUnit,
} from '../engine/types';

interface PlayScreenProps {
  config: GameConfig;
  questions: Question[];
  syllabusByNum: ReadonlyMap<number, SyllabusUnit>;
  reusedCount: number;
  onFinishMatch: (
    finalP1: PlayerProfile,
    finalP2: PlayerProfile,
    history: RoundHistoryEntry[]
  ) => void;
  onExitMatch: () => void;
}

export const PlayScreen: React.FC<PlayScreenProps> = ({
  config,
  questions,
  syllabusByNum,
  reusedCount,
  onFinishMatch,
  onExitMatch,
}) => {
  const [index, setIndex] = React.useState(0);
  const [p1, setP1] = React.useState<PlayerProfile>({
    id: 'p1',
    name: config.p1Name,
    score: 0,
    hintsLeft: config.hintsPerPlayer,
    color: '#2563EB',
  });
  const [p2, setP2] = React.useState<PlayerProfile>({
    id: 'p2',
    name: config.p2Name,
    score: 0,
    hintsLeft: config.hintsPerPlayer,
    color: '#D97706',
  });

  const [p1Choice, setP1Choice] = React.useState<number | null>(null);
  const [p2Choice, setP2Choice] = React.useState<number | null>(null);
  const [p1Input, setP1Input] = React.useState('');
  const [p2Input, setP2Input] = React.useState('');
  const [hideInputs, setHideInputs] = React.useState(false);

  const [hintShown, setHintShown] = React.useState(false);
  const [hintUsedBy, setHintUsedBy] = React.useState<Set<'p1' | 'p2'>>(new Set());
  const [evaluation, setEvaluation] = React.useState<RoundEvaluation | null>(null);
  const [history, setHistory] = React.useState<RoundHistoryEntry[]>([]);

  const currentQuestion = questions[index];
  const typeMeta = getQuestionTypeMeta(currentQuestion.tipo);
  const unitInfo = syllabusByNum.get(currentQuestion.unidad);

  const initialDuration = config[typeMeta.defaultTimerKey];
  const [secondsLeft, setSecondsLeft] = React.useState(initialDuration);
  const [timerPaused, setTimerPaused] = React.useState(false);

  const preparedTeorica = React.useMemo(() => {
    if (currentQuestion.tipo !== 'teorica') return null;
    return prepareTeoricaOptions(currentQuestion);
  }, [currentQuestion]);

  React.useEffect(() => {
    setSecondsLeft(config[typeMeta.defaultTimerKey]);
    setTimerPaused(false);
  }, [index, config, typeMeta.defaultTimerKey]);

  React.useEffect(() => {
    if (!config.timerEnabled || timerPaused || evaluation !== null) return;
    if (secondsLeft <= 0) return;

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [config.timerEnabled, timerPaused, evaluation, secondsLeft]);

  const handleUseHint = (player: 'p1' | 'p2') => {
    if (hintUsedBy.has(player)) return;
    if (player === 'p1' && p1.hintsLeft <= 0) return;
    if (player === 'p2' && p2.hintsLeft <= 0) return;

    if (player === 'p1') {
      setP1((prev) => ({ ...prev, hintsLeft: prev.hintsLeft - 1 }));
    } else {
      setP2((prev) => ({ ...prev, hintsLeft: prev.hintsLeft - 1 }));
    }
    setHintUsedBy((prev) => new Set(prev).add(player));
    setHintShown(true);
  };

  const handleReveal = () => {
    if (evaluation !== null) return;

    let result: RoundEvaluation;
    if (currentQuestion.tipo === 'teorica' && preparedTeorica) {
      result = evaluateTeorica(
        preparedTeorica.correcta,
        p1Choice,
        p2Choice,
        p1.name,
        p2.name
      );
    } else if (currentQuestion.tipo === 'practica') {
      result = evaluatePractica(
        currentQuestion,
        p1Input,
        p2Input,
        p1.name,
        p2.name
      );
    } else {
      return;
    }

    setEvaluation(result);
    setP1((prev) => ({ ...prev, score: prev.score + result.p1.pointsAwarded }));
    setP2((prev) => ({ ...prev, score: prev.score + result.p2.pointsAwarded }));
    setHistory((prev) => [
      ...prev,
      {
        question: currentQuestion,
        p1Display: result.p1.displayAnswer,
        p2Display: result.p2.displayAnswer,
        p1Points: result.p1.pointsAwarded,
        p2Points: result.p2.pointsAwarded,
        winner: result.winner,
      },
    ]);
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      onFinishMatch(p1, p2, history);
      return;
    }
    setIndex((prev) => prev + 1);
    setP1Choice(null);
    setP2Choice(null);
    setP1Input('');
    setP2Input('');
    setHintShown(false);
    setHintUsedBy(new Set());
    setEvaluation(null);
  };

  const isRevealed = evaluation !== null;

  return (
    <div className="app-shell">
      <ScoreHeader
        p1={p1}
        p2={p2}
        maxHints={config.hintsPerPlayer}
        questionNumber={index + 1}
        totalQuestions={questions.length}
        timerEnabled={config.timerEnabled}
        secondsLeft={secondsLeft}
        timerPaused={timerPaused}
        isRevealed={isRevealed}
        onTogglePause={() => setTimerPaused((p) => !p)}
        onResetTimer={() => setSecondsLeft(initialDuration)}
        onExitMatch={onExitMatch}
      />

      {reusedCount > 0 && index === 0 && (
        <div className="info-toast">
          Aviso: se incluyeron {reusedCount} preguntas ya jugadas en la sesión porque se agotaron las inéditas del filtro.
        </div>
      )}

      <main className="arena-card question-arena">
        <div className="arena-top-bar">
          <div className="arena-badges">
            <span
              className="unit-badge"
              style={{ backgroundColor: unitInfo?.color ?? '#1D4ED8' }}
            >
              U{currentQuestion.unidad} · {currentQuestion.tema.toUpperCase()}
            </span>
            <span className={`type-badge ${currentQuestion.tipo}`}>
              {typeMeta.badgeText}
            </span>
          </div>

          <div className="arena-players-tag">
            <span className="dot p1" /> {p1.name} · <span className="dot p2" /> {p2.name}
          </div>
        </div>

        <div className="question-prompt">
          <MathText text={currentQuestion.enunciado} />
        </div>

        {currentQuestion.imagen && (
          <div className="question-figure-wrap">
            <img
              src={`./${currentQuestion.imagen}`}
              alt="Diagrama del ejercicio"
              className="question-figure-img"
            />
          </div>
        )}

        {hintShown && (
          <div className="hint-callout">
            <div className="hint-callout-title">
              <Star size={16} fill="#FACC15" color="#92400E" /> PISTA
            </div>
            <MathText text={currentQuestion.pista} />
          </div>
        )}

        {currentQuestion.tipo === 'teorica' && preparedTeorica && (
          <TeoricaBoard
            opciones={preparedTeorica.opciones}
            correcta={preparedTeorica.correcta}
            p1Name={p1.name}
            p2Name={p2.name}
            p1Choice={p1Choice}
            p2Choice={p2Choice}
            hideSelections={hideInputs}
            isRevealed={isRevealed}
            onToggleHide={() => setHideInputs((h) => !h)}
            onSelectChoice={(player, optIdx) => {
              if (player === 'p1') setP1Choice(optIdx);
              else setP2Choice(optIdx);
            }}
          />
        )}

        {currentQuestion.tipo === 'practica' && (
          <PracticaBoard
            question={currentQuestion}
            p1Name={p1.name}
            p2Name={p2.name}
            p1Input={p1Input}
            p2Input={p2Input}
            hideInputs={hideInputs}
            isRevealed={isRevealed}
            evaluation={evaluation}
            onChangeInput={(player, val) => {
              if (player === 'p1') setP1Input(val);
              else setP2Input(val);
            }}
            onToggleHide={() => setHideInputs((h) => !h)}
          />
        )}

        {!isRevealed ? (
          <div className="arena-action-footer">
            {config.hintsPerPlayer > 0 && (
              <div className="hint-buttons-group">
                <button
                  type="button"
                  className="hint-btn p1"
                  disabled={p1.hintsLeft <= 0 || hintUsedBy.has('p1')}
                  onClick={() => handleUseHint('p1')}
                >
                  <Star size={16} fill="currentColor" />
                  Pista {p1.name} ({p1.hintsLeft})
                </button>
                <button
                  type="button"
                  className="hint-btn p2"
                  disabled={p2.hintsLeft <= 0 || hintUsedBy.has('p2')}
                  onClick={() => handleUseHint('p2')}
                >
                  <Star size={16} fill="currentColor" />
                  Pista {p2.name} ({p2.hintsLeft})
                </button>
              </div>
            )}

            <button
              type="button"
              className="primary-green-btn reveal-btn"
              onClick={handleReveal}
            >
              <Eye size={19} />
              REVELAR RESPUESTAS
            </button>
          </div>
        ) : (
          <div className="reveal-footer-block">
            <div className="reveal-action-bar">
              <div className={`winner-pill ${evaluation.winner}`}>
                {evaluation.summaryBanner}
              </div>
              <button
                type="button"
                className="primary-green-btn next-btn"
                onClick={handleNext}
              >
                {index + 1 >= questions.length ? 'VER RESULTADO FINAL' : 'SIGUIENTE'}
                <ArrowRight size={19} />
              </button>
            </div>

            <div className="explanation-panel">
              <div className="explanation-title">
                <BookOpen size={17} /> Explicación y Resolución
              </div>
              <div className="explanation-body">
                <MathText text={currentQuestion.explicacion} />
              </div>
              <div className="explanation-source">
                <strong>Fuente:</strong> {currentQuestion.fuente}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
