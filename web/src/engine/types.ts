export interface SyllabusUnit {
  unidad: number;
  codigo: string;
  nombre: string;
  carga_horaria: number;
  color: string;
  contenidos: string[];
}

export interface BaseQuestion {
  id: string;
  unidad: number;
  tema: string;
  tipo: 'teorica' | 'practica';
  enunciado: string;
  pista: string;
  explicacion: string;
  fuente: string;
  estado: 'aprobada' | 'requiere_revision';
  editada_manualmente: boolean;
  imagen?: string;
}

export interface TeoricaQuestion extends BaseQuestion {
  tipo: 'teorica';
  opciones: [string, string, string, string];
  correcta: 0 | 1 | 2 | 3;
}

export interface PracticaQuestion extends BaseQuestion {
  tipo: 'practica';
  respuesta: number;
  unidad_medida: string;
  tolerancia?: number;
  tipo_tolerancia?: 'porcentual' | 'absoluta';
}

export type Question = TeoricaQuestion | PracticaQuestion;

export interface BankData {
  version: number;
  generated_at: string;
  syllabus: SyllabusUnit[];
  questions: Question[];
}

export type PlayerId = 'p1' | 'p2';

export interface PlayerProfile {
  id: PlayerId;
  name: string;
  score: number;
  hintsLeft: number;
  color: string;
}

export type MixMode =
  | 'balanced'
  | 'more_practica'
  | 'more_teorica'
  | 'only_teorica'
  | 'only_practica';

export interface GameConfig {
  p1Name: string;
  p2Name: string;
  selectedUnits: number[];
  questionCount: number;
  mixMode: MixMode;
  hintsPerPlayer: number;
  timerEnabled: boolean;
  teoricaSeconds: number;
  practicaSeconds: number;
}

export type NumericParseStatus = 'empty' | 'ok' | 'wrong_unit' | 'invalid_number';

export interface ParsedNumericAnswer {
  status: NumericParseStatus;
  raw: string;
  value: number | null;
  writtenUnit: string | null;
}

export interface PlayerEval {
  playerId: PlayerId;
  pointsAwarded: number;
  isExact: boolean;
  isCorrect: boolean;
  distance: number | null;
  parsed?: ParsedNumericAnswer;
  selectedOption?: number | null;
  displayAnswer: string;
  statusLabel: string;
}

export interface RoundEvaluation {
  winner: PlayerId | 'both' | 'none';
  crownOwner: PlayerId | 'both' | 'none';
  p1: PlayerEval;
  p2: PlayerEval;
  summaryBanner: string;
}

export interface RoundHistoryEntry {
  question: Question;
  p1Display: string;
  p2Display: string;
  p1Points: number;
  p2Points: number;
  winner: PlayerId | 'both' | 'none';
}

export interface StudyConcept {
  titulo: string;
  explicacion: string;
}

export interface StudyFormula {
  nombre: string;
  latex: string;
  variables: string;
  cuando_usar: string;
}

export interface StudyUnitGuide {
  unidad: number;
  resumen_corto: string;
  conceptos_clave: StudyConcept[];
  trampas_frecuentes: string[];
  formulas: StudyFormula[];
}

export interface StudyGuideData {
  version: number;
  generated_at: string;
  units: StudyUnitGuide[];
}

export type ExerciseFrequency = 'muy_alta' | 'alta' | 'media';

export interface CommonExercise {
  id: string;
  unidad: number;
  titulo: string;
  frecuencia: ExerciseFrequency;
  tipo_examen: string;
  referencias_finales: string;
  por_que_se_toma: string;
  enunciado_modelo: string;
  estrategia_pasos: string[];
  resolucion_resumida: string;
  errores_tipicos: string[];
  formulas_clave: string[];
  ids_relacionados: string[];
  imagen?: string;
}

export interface CommonExercisesData {
  version: number;
  generated_at: string;
  exercises: CommonExercise[];
}
