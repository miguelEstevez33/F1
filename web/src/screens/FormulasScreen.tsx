import React from 'react';
import { BookOpen, ChevronRight, Sparkles, Swords } from 'lucide-react';
import { MathText } from '../components/MathText';
import { StudyToolbar } from '../components/StudyToolbar';
import type { StudyUnitGuide, SyllabusUnit } from '../engine/types';
import { matchesSearchTerms } from '../utils/studySearch';

interface FormulasScreenProps {
  syllabus: SyllabusUnit[];
  guides: StudyUnitGuide[];
  unitFilter: number | 'all';
  onUnitFilterChange: (unit: number | 'all') => void;
  onGoToTheory: (unit: number) => void;
  onPracticeUnit: (unit: number) => void;
}

const KEY_CONSTANTS: { label: string; expr: string }[] = [
  { label: 'Gravedad estándar', expr: '$g = 9{,}8\\text{ m/s}^2$' },
  { label: 'Gravitación universal', expr: '$G = 6{,}67\\times 10^{-11}\\text{ N}\\cdot\\text{m}^2/\\text{kg}^2$' },
  { label: 'Luz en el vacío', expr: '$c = 3{,}00\\times 10^8\\text{ m/s}$' },
  { label: 'Presión atmosférica', expr: '$p_{\\text{atm}} = 1{,}013\\times 10^5\\text{ Pa} = 760\\text{ mmHg}$' },
  { label: 'Umbral auditivo', expr: '$I_0 = 10^{-12}\\text{ W/m}^2$' },
  { label: 'Conversiones frecuentes', expr: '$1\\text{ rev} = 2\\pi\\text{ rad},\\; 1\\text{ cm}^2 = 10^{-4}\\text{ m}^2,\\; 1\\text{ L} = 10^{-3}\\text{ m}^3$' },
];

export const FormulasScreen: React.FC<FormulasScreenProps> = ({
  syllabus,
  guides,
  unitFilter,
  onUnitFilterChange,
  onGoToTheory,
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
        ]);
        const formulas = unitMatches
          ? g.formulas
          : g.formulas.filter((f) =>
              matchesSearchTerms(searchQuery, [f.nombre, f.latex, f.variables, f.cuando_usar])
            );
        return {
          guide: g,
          unitMeta,
          formulas,
        };
      })
      .filter((item) => item.formulas.length > 0);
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
        title="Fórmulas — Física I"
        subtitle="Formulario completo SIMELA por unidad, con variables, unidades y condiciones de validez."
        searchQuery={searchQuery}
        searchPlaceholder="Buscar fórmula, magnitud o ley (ej: Torricelli, torque, Poisson, Doppler)..."
        onSearchChange={setSearchQuery}
        syllabus={syllabus}
        unitFilter={unitFilter}
        onUnitFilterChange={onUnitFilterChange}
        visibleCount={filteredGuides.length}
        allExpanded={allExpanded}
        onToggleExpandAll={handleToggleExpandAll}
      />

      <details className="arena-card study-details constants-details" open>
        <summary className="study-summary">
          <ChevronRight size={20} className="study-chevron" aria-hidden="true" />
          <Sparkles size={17} aria-hidden="true" />
          <span className="study-summary-text">
            Constantes físicas y conversiones rápidas (SIMELA)
          </span>
        </summary>
        <div className="constants-strip">
          {KEY_CONSTANTS.map((c) => (
            <div key={c.label} className="constant-item">
              <span className="constant-label">{c.label}</span>
              <span className="constant-value">
                <MathText text={c.expr} />
              </span>
            </div>
          ))}
        </div>
      </details>

      {filteredGuides.length === 0 ? (
        <div className="arena-card study-empty">
          No se encontraron fórmulas que coincidan con "{searchQuery}".
        </div>
      ) : (
        <section className="study-accordion" aria-label="Fórmulas por unidad">
          {filteredGuides.map(({ guide, unitMeta, formulas }) => {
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
                  <span className="study-summary-meta">{formulas.length} fórmulas</span>
                </summary>

                <div className="study-details-body">
                  <div className="formulas-grid">
                    {formulas.map((f, idx) => (
                      <article key={idx} className="formula-card">
                        <div className="formula-card-head">
                          <h2 className="formula-name">{f.nombre}</h2>
                          <span
                            className="formula-unit-badge"
                            style={{ backgroundColor: unitMeta?.color ?? '#3b82f6' }}
                          >
                            U{guide.unidad}
                          </span>
                        </div>

                        <div className="formula-math-box">
                          <MathText text={`$$${f.latex}$$`} />
                        </div>

                        <div className="formula-meta">
                          <p className="formula-meta-line">
                            <strong>Variables:</strong> <MathText text={f.variables} />
                          </p>
                          <p className="formula-meta-line">
                            <strong>Cuándo usar:</strong> <MathText text={f.cuando_usar} />
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className="study-unit-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => onGoToTheory(guide.unidad)}
                    >
                      <BookOpen size={16} aria-hidden="true" />
                      <span>Ver teoría de U{guide.unidad}</span>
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
