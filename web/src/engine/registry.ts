import type { Question } from './types';

export interface QuestionTypeMeta {
  tipo: Question['tipo'];
  label: string;
  badgeText: string;
  defaultTimerKey: 'teoricaSeconds' | 'practicaSeconds';
}

/**
 * Extensible registry mapping question `tipo` to UI/timing metadata.
 * New question types (e.g. 'verdadero_falso', 'completar_formula') can register here
 * without rewriting core match orchestration.
 */
export const QUESTION_TYPE_META: Record<Question['tipo'], QuestionTypeMeta> = {
  teorica: {
    tipo: 'teorica',
    label: 'Teórica · Multiple Choice',
    badgeText: 'TEÓRICA',
    defaultTimerKey: 'teoricaSeconds',
  },
  practica: {
    tipo: 'practica',
    label: 'Práctica · Aproximado',
    badgeText: 'VERSUS · PRÁCTICA',
    defaultTimerKey: 'practicaSeconds',
  },
};

export function getQuestionTypeMeta(tipo: Question['tipo']): QuestionTypeMeta {
  return QUESTION_TYPE_META[tipo];
}
