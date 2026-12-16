import React from 'react';
import { Crown, RotateCcw, Settings, Trophy } from 'lucide-react';
import type { PlayerProfile, RoundHistoryEntry, SyllabusUnit } from '../engine/types';

interface SummaryScreenProps {
  p1: PlayerProfile;
  p2: PlayerProfile;
  history: RoundHistoryEntry[];
  syllabusByNum: ReadonlyMap<number, SyllabusUnit>;
  onRematch: () => void;
  onBackToSetup: () => void;
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  p1,
  p2,
  history,
  syllabusByNum,
  onRematch,
  onBackToSetup,
}) => {
  const isTie = p1.score === p2.score;
  const winner = isTie ? null : p1.score > p2.score ? p1 : p2;

  const byUnit = React.useMemo(() => {
    const map = new Map<
      number,
      { unidad: number; nombre: string; played: number; p1Pts: number; p2Pts: number }
    >();
    for (const h of history) {
      const u = h.question.unidad;
      if (!map.has(u)) {
        map.set(u, {
          unidad: u,
          nombre: syllabusByNum.get(u)?.nombre ?? h.question.tema,
          played: 0,
          p1Pts: 0,
          p2Pts: 0,
        });
      }
      const entry = map.get(u)!;
      entry.played += 1;
      entry.p1Pts += h.p1Points;
      entry.p2Pts += h.p2Points;
    }
    return Array.from(map.values()).sort((a, b) => a.unidad - b.unidad);
  }, [history, syllabusByNum]);

  return (
    <div className="app-shell">
      <main className="arena-card summary-card">
        <div className="summary-trophy-header">
          <div className="trophy-circle">
            {isTie ? <Crown size={36} /> : <Trophy size={36} />}
          </div>
          <h1 className="summary-title">
            {isTie ? '¡Empate Técnico!' : `¡Ganó ${winner?.name}!`}
          </h1>
          <p className="summary-subtitle">
            Partida completada · {history.length} preguntas jugadas
          </p>
        </div>

        <div className="summary-scoreboard">
          <div className={`summary-player-box p1 ${p1.score > p2.score ? 'is-winner' : ''}`}>
            <span className="summary-player-name">
              <span className="dot p1" /> {p1.name}
            </span>
            <span className="summary-player-score">{p1.score} pts</span>
          </div>

          <div className="vs-badge">VS</div>

          <div className={`summary-player-box p2 ${p2.score > p1.score ? 'is-winner' : ''}`}>
            <span className="summary-player-name">
              <span className="dot p2" /> {p2.name}
            </span>
            <span className="summary-player-score">{p2.score} pts</span>
          </div>
        </div>

        <section className="summary-section">
          <h2 className="section-heading">Rendimiento por Unidad</h2>
          <div className="summary-table-wrap">
            <table className="summary-table">
              <thead>
                <tr>
                  <th>Unidad</th>
                  <th>Preguntas</th>
                  <th>{p1.name}</th>
                  <th>{p2.name}</th>
                </tr>
              </thead>
              <tbody>
                {byUnit.map((row) => (
                  <tr key={row.unidad}>
                    <td>
                      <strong>U{row.unidad}</strong> · {row.nombre}
                    </td>
                    <td>{row.played}</td>
                    <td>{row.p1Pts} pts</td>
                    <td>{row.p2Pts} pts</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <details className="summary-details">
          <summary>Ver detalle ronda por ronda ({history.length})</summary>
          <div className="round-log-list">
            {history.map((item, idx) => (
              <div key={item.question.id} className="round-log-item">
                <div className="round-log-head">
                  <strong>
                    #{idx + 1} · {item.question.tipo.toUpperCase()}
                  </strong>
                  <span>{item.question.fuente}</span>
                </div>
                <div className="round-log-scores">
                  <span>
                    {p1.name}: <strong>{item.p1Display}</strong> (+{item.p1Points})
                  </span>
                  <span>
                    {p2.name}: <strong>{item.p2Display}</strong> (+{item.p2Points})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </details>

        <div className="summary-actions">
          <button type="button" className="secondary-btn" onClick={onBackToSetup}>
            <Settings size={18} />
            Cambiar Configuración
          </button>
          <button type="button" className="primary-green-btn" onClick={onRematch}>
            <RotateCcw size={18} />
            REVANCHA (SIN REPETIR)
          </button>
        </div>
      </main>
    </div>
  );
};
