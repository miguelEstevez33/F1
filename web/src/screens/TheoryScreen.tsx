import React from 'react';
import { AlertTriangle, ChevronRight, Sigma, Swords } from 'lucide-react';
import { MathText } from '../components/MathText';
import { StudyToolbar } from '../components/StudyToolbar';
import type { StudyUnitGuide, SyllabusUnit } from '../engine/types';
import { matchesSearchTerms } from '../utils/studySearch';

interface TheoryScreenProps {
  syllabus: SyllabusUnit[];
  guides: StudyUnitGuide[];
  unitFilter: number | 'all';
  onUnitFilterChange: (unit: number | 'all') => void;
  onGoToFormulas: (unit: number) => void;
  onPracticeUnit: (unit: number) => void;
}

export const TheoryScreen: React.FC<TheoryScreenProps> = ({
  syllabus,
  guides,
  unitFilter,
  onUnitFilterChange,
  onGoToFormulas,
  onPracticeUnit,
}) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [openUnits, setOpenUnits] = React.useState<Set<number>>(() => new Set([1]));

  const syllabusByNum = React.useMemo(() => {
    const map = new Map<number, SyllabusUnit>();
    for (const u of syllabus) map.set(u.unidad, u);
    return map;
  }, [syllabus]);

  const filteredGuides = React.useMemo(() => {
    return guides
      .filter((g) => unitFilter === 'all' || g.unidad === unitFilter)
      .map((g) => {
        const unitMeta = syllabusByNum.get(g.unidad);
        const unitMatches = matchesSearchTerms(searchQuery, [
          `unidad ${g.unidad}`,
          `u${g.unidad}`,
          unitMeta?.nombre ?? '',
          g.resumen_corto,
        ]);
        const concepts = unitMatches
          ? g.conceptos_clave
          : g.conceptos_clave.filter((c) =>
              matchesSearchTerms(searchQuery, [c.titulo, c.explicacion])
            );
        const pitfalls = unitMatches
          ? g.trampas_frecuentes
          : g.trampas_frecuentes.filter((t) => matchesSearchTerms(searchQuery, [t]));
        const hasMatch = unitMatches || concepts.length > 0 || pitfalls.length > 0;
        return {
          guide: g,
          unitMeta,
          concepts: concepts.length > 0 ? concepts : g.conceptos_clave,
          pitfalls: pitfalls.length > 0 ? pitfalls : g.trampas_frecuentes,
          hasMatch,
        };
      })
      .filter((item) => item.hasMatch);
  }, [guides, unitFilter, searchQuery, syllabusByNum]);

  React.useEffect(() => {
    if (searchQuery.trim() !== '' || unitFilter !== 'all') {
      setOpenUnits(new Set(filteredGuides.map((item) => item.guide.unidad)));
    }
  }, [searchQuery, unitFilter, filteredGuides]);

  const allExpanded =
    filteredGuides.length > 0 &&
    filteredGuides.every((item) => openUnits.has(item.guide.unidad));

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setOpenUnits(new Set());
    } else {
      setOpenUnits(new Set(filteredGuides.map((item) => item.guide.unidad)));
    }
  };

  return (
    <div className="app-shell">
      <StudyToolbar
        title="Resumen Teórico — Física I"
        subtitle="Síntesis conceptual por unidad, definiciones clave y errores frecuentes de parciales y finales."
        searchQuery={searchQuery}
        searchPlaceholder="Buscar tema, concepto, ley o palabra clave (ej: Bernoulli, Steiner, Snell)..."
        onSearchChange={setSearchQuery}
        syllabus={syllabus}
        unitFilter={unitFilter}
        onUnitFilterChange={onUnitFilterChange}
        visibleCount={filteredGuides.length}
        allExpanded={allExpanded}
        onToggleExpandAll={handleToggleExpandAll}
      />

      {filteredGuides.length === 0 ? (
        <div className="arena-card study-empty">
          No se encontraron temas teóricos que coincidan con "{searchQuery}".
        </div>
      ) : (
        <section className="study-accordion" aria-label="Resumen teórico por unidad">
          {filteredGuides.map(({ guide, unitMeta, concepts, pitfalls }) => {
            const isOpen = openUnits.has(guide.unidad);
            return (
              <details
                key={guide.unidad}
                className="arena-card study-details"
                open={isOpen}
                onToggle={(e) => {
                  const nowOpen = e.currentTarget.open;
                  setOpenUnits((prev) => {
                    const next = new Set(prev);
                    if (nowOpen) next.add(guide.unidad);
                    else next.delete(guide.unidad);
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
                    U{guide.unidad}
                  </span>
                  <span className="study-summary-text">
                    {unitMeta?.nombre ?? `Unidad ${guide.unidad}`}
                  </span>
                  <span className="study-summary-meta">
                    {concepts.length} conceptos · {guide.formulas.length} fórmulas
                  </span>
                </summary>

                <div className="study-details-body">
                  <p className="study-unit-lead">
                    <MathText text={guide.resumen_corto} />
                  </p>

                  {unitMeta && unitMeta.contenidos.length > 0 && (
                    <div className="study-syllabus-pills">
                      {unitMeta.contenidos.map((tema, idx) => (
                        <span key={idx} className="syllabus-topic-pill">
                          {tema}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="concept-grid">
                    {concepts.map((concept, idx) => (
                      <article key={idx} className="concept-card">
                        <h2 className="concept-title">
                          <MathText text={concept.titulo} />
                        </h2>
                        <p className="concept-body">
                          <MathText text={concept.explicacion} />
                        </p>
                      </article>
                    ))}
                  </div>

                  <div className="pitfalls-box">
                    <div className="pitfalls-heading">
                      <AlertTriangle size={17} aria-hidden="true" />
                      <span>Ojo en el parcial / final</span>
                    </div>
                    <ul className="pitfalls-list">
                      {pitfalls.map((item, idx) => (
                        <li key={idx}>
                          <MathText text={item} />
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="study-unit-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => onGoToFormulas(guide.unidad)}
                    >
                      <Sigma size={16} aria-hidden="true" />
                      <span>Ver fórmulas de U{guide.unidad}</span>
                    </button>
                    <button
                      type="button"
                      className="primary-green-btn"
                      onClick={() => onPracticeUnit(guide.unidad)}
                    >
                      <Swords size={16} aria-hidden="true" />
                      <span>Practicar U{guide.unidad} en 1v1</span>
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
