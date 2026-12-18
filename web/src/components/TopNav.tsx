import React from 'react';
import { BookOpen, Flame, Sigma, Swords } from 'lucide-react';

export type AppSection = 'game' | 'teoria' | 'formulas' | 'frecuentes';

interface TopNavProps {
  activeTab: AppSection;
  onSelectTab: (tab: AppSection) => void;
}

const NAV_ITEMS: { id: AppSection; label: string; Icon: typeof Swords }[] = [
  { id: 'game', label: 'Jugar 1v1', Icon: Swords },
  { id: 'teoria', label: 'Resumen Teórico', Icon: BookOpen },
  { id: 'formulas', label: 'Fórmulas', Icon: Sigma },
  { id: 'frecuentes', label: 'Ejercicios Clásicos', Icon: Flame },
];

export const TopNav: React.FC<TopNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <header className="top-nav-header">
      <div className="top-nav-inner">
        <div className="top-nav-brand">
          <span className="top-nav-badge">UTN-FRC</span>
          <span className="top-nav-title">Física I</span>
        </div>

        <nav className="top-nav" aria-label="Secciones principales">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isCurrent = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className="top-nav-btn"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
