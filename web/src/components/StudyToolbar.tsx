import React from 'react';
import { ChevronsDownUp, ChevronsUpDown, Search, X } from 'lucide-react';
import type { SyllabusUnit } from '../engine/types';

interface StudyToolbarProps {
  title: string;
  subtitle: string;
  searchQuery: string;
  searchPlaceholder: string;
  onSearchChange: (value: string) => void;
  syllabus: SyllabusUnit[];
  unitFilter: number | 'all';
  onUnitFilterChange: (unit: number | 'all') => void;
  visibleCount: number;
  allExpanded: boolean;
  onToggleExpandAll: () => void;
}

export const StudyToolbar: React.FC<StudyToolbarProps> = ({
  title,
  subtitle,
  searchQuery,
  searchPlaceholder,
  onSearchChange,
  syllabus,
  unitFilter,
  onUnitFilterChange,
  visibleCount,
  allExpanded,
  onToggleExpandAll,
}) => {
  const searchId = React.useId();

  return (
    <section className="arena-card study-toolbar-card">
      <div className="study-toolbar-head">
        <div>
          <h1 className="study-title">{title}</h1>
          <p className="study-subtitle">{subtitle}</p>
        </div>

        <button
          type="button"
          className="secondary-btn study-expand-btn"
          aria-expanded={allExpanded}
          disabled={visibleCount === 0}
          onClick={onToggleExpandAll}
        >
          {allExpanded ? (
            <>
              <ChevronsDownUp size={16} aria-hidden="true" />
              <span>Colapsar todas</span>
            </>
          ) : (
            <>
              <ChevronsUpDown size={16} aria-hidden="true" />
              <span>Expandir todas</span>
            </>
          )}
        </button>
      </div>

      <div className="study-search-row">
        <label htmlFor={searchId} className="sr-only">
          Buscar en {title}
        </label>
        <div className="study-search-box">
          <Search size={18} className="study-search-icon" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="study-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="study-search-clear"
              aria-label="Limpiar búsqueda"
              onClick={() => onSearchChange('')}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="study-unit-filters" role="group" aria-label="Filtrar por unidad">
        <button
          type="button"
          className={`study-filter-chip ${unitFilter === 'all' ? 'active' : ''}`}
          aria-pressed={unitFilter === 'all'}
          onClick={() => onUnitFilterChange('all')}
        >
          Todas ({syllabus.length})
        </button>
        {syllabus.map((u) => {
          const active = unitFilter === u.unidad;
          return (
            <button
              key={u.unidad}
              type="button"
              className={`study-filter-chip ${active ? 'active' : ''}`}
              aria-pressed={active}
              title={`Unidad ${u.unidad}: ${u.nombre}`}
              onClick={() => onUnitFilterChange(active ? 'all' : u.unidad)}
            >
              <span
                className="study-filter-dot"
                style={{ backgroundColor: u.color }}
                aria-hidden="true"
              />
              U{u.unidad}
            </button>
          );
        })}
      </div>
    </section>
  );
};
