import type { GameConfig, Question, TeoricaQuestion } from './types';

/** Non-mutating Fisher-Yates shuffle. */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface PreparedTeorica {
  opciones: [string, string, string, string];
  correcta: 0 | 1 | 2 | 3;
}

/** Shuffle the 4 options of a theory question and return the updated `correcta` index. */
export function prepareTeoricaOptions(
  q: TeoricaQuestion,
  rng: () => number = Math.random
): PreparedTeorica {
  const indexed = q.opciones.map((text, idx) => ({
    text,
    isCorrect: idx === q.correcta,
  }));
  const shuffled = shuffleArray(indexed, rng);
  const newCorrectIdx = shuffled.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    opciones: [
      shuffled[0].text,
      shuffled[1].text,
      shuffled[2].text,
      shuffled[3].text,
    ],
    correcta: newCorrectIdx,
  };
}

export interface MatchSelectionResult {
  questions: Question[];
  reusedCount: number;
}

function getTargetTeoricaRatio(mixMode: GameConfig['mixMode']): number {
  switch (mixMode) {
    case 'only_teorica':
      return 1;
    case 'only_practica':
      return 0;
    case 'more_teorica':
      return 0.7;
    case 'more_practica':
      return 0.3;
    case 'balanced':
    default:
      return 0.5;
  }
}

/**
 * Select non-repeating questions for a match matching unit filters and mix preferences.
 * Avoids questions in `usedIds` first; only falls back to `usedIds` if fresh pool is smaller
 * than requested `questionCount` (still never repeating within the same match).
 */
export function selectMatchQuestions(
  allQuestions: readonly Question[],
  config: GameConfig,
  usedIds: ReadonlySet<string>,
  rng: () => number = Math.random
): MatchSelectionResult {
  const unitSet = new Set(config.selectedUnits);
  const inUnits = allQuestions.filter(
    (q) => q.estado === 'aprobada' && (unitSet.size === 0 || unitSet.has(q.unidad))
  );

  const byMixFilter = inUnits.filter((q) => {
    if (config.mixMode === 'only_teorica') return q.tipo === 'teorica';
    if (config.mixMode === 'only_practica') return q.tipo === 'practica';
    return true;
  });

  const freshPool = byMixFilter.filter((q) => !usedIds.has(q.id));
  const targetCount = Math.min(config.questionCount, byMixFilter.length);
  const ratio = getTargetTeoricaRatio(config.mixMode);
  const desiredTeoricas = Math.round(targetCount * ratio);
  const desiredPracticas = targetCount - desiredTeoricas;

  const pickBalanced = (pool: Question[], teoNeeded: number, pracNeeded: number): Question[] => {
    const teos = shuffleArray(
      pool.filter((q) => q.tipo === 'teorica'),
      rng
    );
    const pracs = shuffleArray(
      pool.filter((q) => q.tipo === 'practica'),
      rng
    );

    const chosen: Question[] = [];
    const chosenIds = new Set<string>();

    for (const q of teos.slice(0, teoNeeded)) {
      chosen.push(q);
      chosenIds.add(q.id);
    }
    for (const q of pracs.slice(0, pracNeeded)) {
      chosen.push(q);
      chosenIds.add(q.id);
    }

    const totalWanted = teoNeeded + pracNeeded;
    if (chosen.length < totalWanted) {
      const leftovers = shuffleArray(
        pool.filter((q) => !chosenIds.has(q.id)),
        rng
      );
      for (const q of leftovers) {
        if (chosen.length >= totalWanted) break;
        chosen.push(q);
        chosenIds.add(q.id);
      }
    }
    return chosen;
  };

  let selected = pickBalanced(freshPool, desiredTeoricas, desiredPracticas);
  let reusedCount = 0;

  if (selected.length < targetCount) {
    const selectedIds = new Set(selected.map((q) => q.id));
    const oldPool = shuffleArray(
      byMixFilter.filter((q) => usedIds.has(q.id) && !selectedIds.has(q.id)),
      rng
    );
    for (const q of oldPool) {
      if (selected.length >= targetCount) break;
      selected.push(q);
      reusedCount++;
    }
  }

  return {
    questions: shuffleArray(selected, rng),
    reusedCount,
  };
}
