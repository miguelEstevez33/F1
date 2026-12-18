import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  Eye,
  Flame,
  Sigma,
  Swords,
} from 'lucide-react';
import { MathText } from '../components/MathText';
import { StudyToolbar } from '../components/StudyToolbar';
import type {
  CommonExercise,
  ExerciseFrequency,
  SyllabusUnit,
} from '../engine/types';
import { matchesSearchTerms } from '../utils/studySearch';

interface CommonExercisesScreenProps {
  syllabus: SyllabusUnit[];
  exercises: CommonExercise[];
  unitFilter: number | 'all';
  onUnitFilterChange: (unit: number | 'all') => void;
  onGoToTheory: (unit: number) => void;
  onGoToFormulas: (unit: number) => void;
  onPracticeUnit: (unit: number) => void;
}

type FrequencyFilter = 'all' | ExerciseFrequency;

const FREQ_META: Record<ExerciseFrequency, { label: string; pillClass: string }> = {
  muy_alta: { label: 'Infaltable', pillClass: 'freq-badge--muy-alta' },
  alta: { label: 'Alta frecuencia', pillClass: 'freq-badge--alta' },
  media: { label: 'Habitual', pillClass: 'freq-badge--media' },
};

const FREQ_FILTERS: { id: FrequencyFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'muy_alta', label: 'Infaltables' },
  { id: 'alta', label: 'Alta frecuencia' },
  { id: 'media', label: 'Habituales' },
];

export const CommonExercisesScreen: React.FC<CommonExercisesScreenProps> = ({
  syllabus,
  exercises,
  unitFilter,
  onUnitFilterChange,
  onGoToTheory,
  onGoToFormulas,
  onPracticeUnit,
}) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [freqFilter, setFreqFilter] = React.useState<FrequencyFilter>('all');
  const [openIds, setOpenIds] = React.useState<Set<string>>(() =>
    exercises[0] ? new Set([exercises[0].id]) : new Set()
  );

  const syllabusByNum = React.useMemo(() => {
    const map = new Map<number, SyllabusUnit>();
    for (const u of syllabus) map.set(u.unidad, u);
    return map;
  }, [syllabus]);

  const filteredExercises = React.useMemo(() => {
    return exercises.filter((ex) => {
      if (unitFilter !== 'all' && ex.unidad !== unitFilter) return false;
      if (freqFilter !== 'all' && ex.frecuencia !== freqFilter) return false;
      const unitMeta = syllabusByNum.get(ex.unidad);
      return matchesSearchTerms(searchQuery, [
        `unidad ${ex.unidad}`,
        `u${ex.unidad}`,
        unitMeta?.nombre ?? '',
        ex.titulo,
        ex.tipo_examen,
        ex.referencias_finales,
        ex.por_que_se_toma,
        ex.enunciado_modelo,
        ...ex.estrategia_pasos,
        ...ex.errores_tipicos,
        ...ex.formulas_clave,
      ]);
    });
  }, [exercises, unitFilter, freqFilter, searchQuery, syllabusByNum]);

  React.useEffect(() => {
    if (searchQuery.trim() !== '' || unitFilter !== 'all' || freqFilter !== 'all') {
      setOpenIds(new Set(filteredExercises.map((ex) => ex.id)));
    }
  }, [searchQuery, unitFilter, freqFilter, filteredExercises]);

  const allExpanded =
    filteredExercises.length > 0 &&
    filteredExercises.every((ex) => openIds.has(ex.id));

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(filteredExercises.map((ex) => ex.id)));
    }
  };

  return (
    <div className="app-shell">
      <StudyToolbar
        title="Ejercicios Clásicos — Parciales y Finales UTN-FRC"
        subtitle="Arquetipos que se repiten en mesas de examen, con estrategia paso a paso, resolución y errores típicos."
        searchQuery={searchQuery}
        searchPlaceholder="Buscar ejercicio, tema o mesa (ej: escalera, resorte, Venturi, Arquímedes, lentes)..."
        onSearchChange={setSearchQuery}
        syllabus={syllabus}
        unitFilter={unitFilter}
        onUnitFilterChange={onUnitFilterChange}
        visibleCount={filteredExercises.length}
        allExpanded={allExpanded}
        onToggleExpandAll={handleToggleExpandAll}
      />

      <div className="arena-card freq-filter-bar">
        <div className="freq-filter-label">
          <Flame size={16} aria-hidden="true" />
          <span>Frecuencia en exámenes:</span>
        </div>
        <div className="freq-filter-chips" role="group" aria-label="Filtrar por frecuencia">
          {FREQ_FILTERS.map((f) => {
            const active = freqFilter === f.id;
            const count =
              f.id === 'all'
                ? exercises.length
                : exercises.filter((ex) => ex.frecuencia === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                className={`study-filter-chip ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => setFreqFilter(f.id)}
              >
                <span>{f.label}</span>
                <span className="freq-chip-count">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredExercises.length === 0 ? (
        <div className="arena-card study-empty">
          No se encontraron ejercicios clásicos para el filtro actual.
        </div>
      ) : (
        <section className="study-accordion" aria-label="Ejercicios clásicos por unidad">
          {filteredExercises.map((ex) => {
            const unitMeta = syllabusByNum.get(ex.unidad);
            const freqMeta = FREQ_META[ex.frecuencia];
            const isOpen = openIds.has(ex.id);
            return (
              <details
                key={ex.id}
                className="arena-card study-details"
                open={isOpen}
                onToggle={(e) => {
                  const nowOpen = e.currentTarget.open;
                  setOpenIds((prev) => {
                    const next = new Set(prev);
                    if (nowOpen) next.add(ex.id);
                    else next.delete(ex.id);
                    return next;
                  });
                }}
              >
                <summary className="study-summary">
                  <ChevronRight
                    size={20}
                    className="study-chevron"
                    aria-hidden="true"
                  />
                  <span
                    className="unit-num-pill"
                    style={{ backgroundColor: unitMeta?.color ?? '#3b82f6' }}
                  >
                    U{ex.unidad}
                  </span>
                  <span className="study-summary-text">{ex.titulo}</span>
                  <span className={`freq-badge ${freqMeta.pillClass}`}>
                    {freqMeta.label}
                  </span>
                  <span className="study-summary-meta">{ex.tipo_examen}</span>
                </summary>

                <div className="study-details-body">
                  <div className="exercise-context-bar">
                    <p className="exercise-why">
                      <MathText text={ex.por_que_se_toma} />
                    </p>
                    <div className="exercise-refs">
                      <CalendarClock size={15} aria-hidden="true" />
                      <span>
                        <strong>Visto en:</strong> {ex.referencias_finales}
                      </span>
                    </div>
                  </div>

                  <div className="exercise-statement-box">
                    <div className="exercise-subhead">
                      <ClipboardList size={16} aria-hidden="true" />
                      <span>Problema modelo</span>
                    </div>
                    <p className="exercise-statement-text">
                      <MathText text={ex.enunciado_modelo} />
                    </p>
                    {ex.imagen && (
                      <div className="exercise-figure-wrap">
                        <img
                          src={`./${ex.imagen}`}
                          alt={`Esquema: ${ex.titulo}`}
                          className="exercise-figure-img"
                          loading="lazy"
                        />
                      </div>
                    )}
                  </div>

                  <div className="exercise-strategy-box">
                    <div className="exercise-subhead">
                      <span>Estrategia de resolución paso a paso</span>
                    </div>
                    <ol className="exercise-steps-list">
                      {ex.estrategia_pasos.map((step, idx) => (
                        <li key={idx}>
                          <MathText text={step} />
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="exercise-formulas-row">
                    {ex.formulas_clave.map((formula, idx) => (
                      <div key={idx} className="exercise-formula-pill">
                        <MathText text={`$${formula}$`} />
                      </div>
                    ))}
                  </div>

                  <details className="exercise-solution-details">
                    <summary className="exercise-solution-summary">
                      <ChevronRight
                        size={17}
                        className="study-chevron"
                        aria-hidden="true"
                      />
                      <Eye size={16} aria-hidden="true" />
                      <span>Ver resolución numérica verificada</span>
                    </summary>
                    <div className="exercise-solution-body">
                      <MathText text={ex.resolucion_resumida} />
                    </div>
                  </details>

                  <div className="pitfalls-box">
                    <div className="pitfalls-heading">
                      <AlertTriangle size={17} aria-hidden="true" />
                      <span>Errores típicos de examen</span>
                    </div>
                    <ul className="pitfalls-list">
                      {ex.errores_tipicos.map((err, idx) => (
                        <li key={idx}>
                          <MathText text={err} />
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="study-unit-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => onGoToTheory(ex.unidad)}
                    >
                      <BookOpen size={16} aria-hidden="true" />
                      <span>Ver teoría de U{ex.unidad}</span>
                    </button>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => onGoToFormulas(ex.unidad)}
                    >
                      <Sigma size={16} aria-hidden="true" />
                      <span>Ver fórmulas de U{ex.unidad}</span>
                    </button>
                    <button
                      type="button"
                      className="primary-green-btn"
                      onClick={() => onPracticeUnit(ex.unidad)}
                    >
                      <Swords size={16} aria-hidden="true" />
                      <span>Practicar U{ex.unidad} en 1v1</span>
                    </button>
                  </div>
                </div>
              </details>
            );
          })}
        </section>
      )}
    </div>
  );
};
