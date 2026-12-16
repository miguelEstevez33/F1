import React from 'react';
import { Play, Sparkles, Timer } from 'lucide-react';
import type { GameConfig, MixMode, Question, SyllabusUnit } from '../engine/types';

interface SetupScreenProps {
  syllabus: SyllabusUnit[];
  questions: Question[];
  initialConfig: GameConfig;
  usedCount: number;
  onStartMatch: (config: GameConfig) => void;
  onResetSessionHistory: () => void;
}

const MIX_OPTIONS: { value: MixMode; label: string }[] = [
  { value: 'balanced', label: 'Equilibrado (50/50)' },
  { value: 'more_practica', label: 'Más prácticas (70/30)' },
  { value: 'more_teorica', label: 'Más teóricas (70/30)' },
  { value: 'only_practica', label: 'Solo prácticas' },
  { value: 'only_teorica', label: 'Solo teóricas' },
];

export const SetupScreen: React.FC<SetupScreenProps> = ({
  syllabus,
  questions,
  initialConfig,
  usedCount,
  onStartMatch,
  onResetSessionHistory,
}) => {
  const [config, setConfig] = React.useState<GameConfig>(initialConfig);

  const countsByUnit = React.useMemo(() => {
    const map = new Map<number, { teo: number; prac: number }>();
    for (const u of syllabus) {
      map.set(u.unidad, { teo: 0, prac: 0 });
    }
    for (const q of questions) {
      if (q.estado !== 'aprobada') continue;
      const entry = map.get(q.unidad);
      if (entry) {
        if (q.tipo === 'teorica') entry.teo += 1;
        else entry.prac += 1;
      }
    }
    return map;
  }, [syllabus, questions]);

  const availableUnits = React.useMemo(
    () =>
      syllabus
        .filter((u) => {
          const c = countsByUnit.get(u.unidad);
          return c && c.teo + c.prac > 0;
        })
        .map((u) => u.unidad),
    [syllabus, countsByUnit]
  );

  const matchingPoolCount = React.useMemo(() => {
    const selected = new Set(config.selectedUnits);
    return questions.filter((q) => {
      if (q.estado !== 'aprobada') return false;
      if (!selected.has(q.unidad)) return false;
      if (config.mixMode === 'only_teorica') return q.tipo === 'teorica';
      if (config.mixMode === 'only_practica') return q.tipo === 'practica';
      return true;
    }).length;
  }, [questions, config.selectedUnits, config.mixMode]);

  const toggleUnit = (unitNum: number) => {
    setConfig((prev) => {
      const exists = prev.selectedUnits.includes(unitNum);
      const next = exists
        ? prev.selectedUnits.filter((n) => n !== unitNum)
        : [...prev.selectedUnits, unitNum].sort((a, b) => a - b);
      return { ...prev, selectedUnits: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchingPoolCount === 0) return;
    onStartMatch({
      ...config,
      p1Name: config.p1Name.trim() || 'Jugador 1',
      p2Name: config.p2Name.trim() || 'Jugador 2',
      questionCount: Math.min(config.questionCount, matchingPoolCount),
    });
  };

  return (
    <div className="app-shell">
      <div className="setup-hero">
        <div className="hero-badge">UTN-FRC · FÍSICA I</div>
        <h1 className="hero-title">Duelo 1v1 de Física</h1>
        <p className="hero-subtitle">
          Juego local para pantalla compartida · Teoría Multiple Choice y Práctica Aproximada
        </p>
      </div>

      <form className="arena-card setup-card" onSubmit={handleSubmit}>
        <section className="setup-section">
          <h2 className="section-heading">1. Jugadores</h2>
          <div className="players-setup-grid">
            <label className="player-name-field p1">
              <span className="field-label">
                <span className="dot p1" /> Jugador 1 (Azul)
              </span>
              <input
                type="text"
                maxLength={20}
                value={config.p1Name}
                onChange={(e) => setConfig({ ...config, p1Name: e.target.value })}
                placeholder="Jugador 1"
              />
            </label>

            <div className="vs-setup-badge">VS</div>

            <label className="player-name-field p2">
              <span className="field-label">
                <span className="dot p2" /> Jugador 2 (Amarillo)
              </span>
              <input
                type="text"
                maxLength={20}
                value={config.p2Name}
                onChange={(e) => setConfig({ ...config, p2Name: e.target.value })}
                placeholder="Jugador 2"
              />
            </label>
          </div>
        </section>

        <section className="setup-section">
          <div className="section-heading-row">
            <h2 className="section-heading">2. Unidades del Programa</h2>
            <div className="unit-quick-actions">
              <button
                type="button"
                className="chip-action-btn"
                onClick={() => setConfig({ ...config, selectedUnits: availableUnits })}
              >
                Todas las disponibles ({availableUnits.length})
              </button>
              <button
                type="button"
                className="chip-action-btn"
                onClick={() => setConfig({ ...config, selectedUnits: [] })}
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="units-grid">
            {syllabus.map((u) => {
              const counts = countsByUnit.get(u.unidad) ?? { teo: 0, prac: 0 };
              const total = counts.teo + counts.prac;
              const disabled = total === 0;
              const selected = !disabled && config.selectedUnits.includes(u.unidad);

              return (
                <button
                  key={u.unidad}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleUnit(u.unidad)}
                  className={`unit-chip ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
                >
                  <span
                    className="unit-num-pill"
                    style={{ backgroundColor: disabled ? '#9CA3AF' : u.color }}
                  >
                    U{u.unidad}
                  </span>
                  <span className="unit-chip-info">
                    <span className="unit-chip-name">{u.nombre}</span>
                    <span className="unit-chip-count">
                      {disabled
                        ? 'Sin preguntas aún'
                        : `${total} preg. (${counts.teo} teo · ${counts.prac} prác)`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="setup-section">
          <h2 className="section-heading">3. Reglas de la Partida</h2>
          <div className="rules-grid">
            <label className="rule-field">
              <span className="field-label">Cantidad de preguntas</span>
              <select
                value={config.questionCount}
                onChange={(e) =>
                  setConfig({ ...config, questionCount: Number(e.target.value) })
                }
              >
                {[5, 10, 15, 20, 30].map((n) => (
                  <option key={n} value={n}>
                    {n} preguntas
                  </option>
                ))}
              </select>
              <span className="field-hint">
                Disponibles con filtro actual: <strong>{matchingPoolCount}</strong>
              </span>
            </label>

            <label className="rule-field">
              <span className="field-label">Proporción Teóricas / Prácticas</span>
              <select
                value={config.mixMode}
                onChange={(e) =>
                  setConfig({ ...config, mixMode: e.target.value as MixMode })
                }
              >
                {MIX_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="rule-field">
              <span className="field-label">
                <Sparkles size={15} /> Pistas (★) por jugador
              </span>
              <select
                value={config.hintsPerPlayer}
                onChange={(e) =>
                  setConfig({ ...config, hintsPerPlayer: Number(e.target.value) })
                }
              >
                {[0, 1, 2, 3, 5].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Sin pistas' : `${n} pistas`}
                  </option>
                ))}
              </select>
            </label>

            <div className="rule-field">
              <label className="timer-checkbox-row">
                <input
                  type="checkbox"
                  checked={config.timerEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, timerEnabled: e.target.checked })
                  }
                />
                <span className="field-label">
                  <Timer size={15} /> Reloj en pantalla (pausable)
                </span>
              </label>

              {config.timerEnabled && (
                <div className="timer-inputs-row">
                  <label>
                    Teóricas (seg)
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={config.teoricaSeconds}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          teoricaSeconds: Math.max(10, Number(e.target.value) || 45),
                        })
                      }
                    />
                  </label>
                  <label>
                    Prácticas (seg)
                    <input
                      type="number"
                      min={15}
                      max={600}
                      value={config.practicaSeconds}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          practicaSeconds: Math.max(15, Number(e.target.value) || 120),
                        })
                      }
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="setup-footer">
          {usedCount > 0 && (
            <button
              type="button"
              className="secondary-btn"
              onClick={onResetSessionHistory}
              title="Permite volver a sortear preguntas ya jugadas en esta sesión"
            >
              Reiniciar historial ({usedCount} jugadas)
            </button>
          )}
          <button
            type="submit"
            disabled={matchingPoolCount === 0}
            className="primary-green-btn start-btn"
          >
            <Play size={20} fill="currentColor" />
            COMENZAR PARTIDA
          </button>
        </div>
      </form>
    </div>
  );
};
