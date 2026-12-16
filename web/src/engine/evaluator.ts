import { parseNumericAnswer } from './numericParser';
import type {
  ParsedNumericAnswer,
  PlayerEval,
  PlayerId,
  PracticaQuestion,
  RoundEvaluation,
} from './types';

const DEFAULT_PERCENT_TOLERANCE = 2;
const EPS = 1e-9;

export function formatNumberAr(value: number): string {
  if (Math.abs(value) >= 1e5 || (value !== 0 && Math.abs(value) < 1e-3)) {
    return value.toExponential(2).replace('.', ',');
  }
  const rounded = Math.round(value * 100) / 100;
  return rounded.toString().replace('.', ',');
}

export function isWithinTolerance(
  candidate: number,
  question: PracticaQuestion
): boolean {
  const target = question.respuesta;
  const tol = question.tolerancia ?? DEFAULT_PERCENT_TOLERANCE;
  const tipo = question.tipo_tolerancia ?? 'porcentual';

  if (tipo === 'absoluta') {
    return Math.abs(candidate - target) <= tol + EPS;
  }
  const maxDiff = Math.abs(target) * (tol / 100);
  return Math.abs(candidate - target) <= maxDiff + EPS;
}

export function evaluateTeorica(
  correctIndex: number,
  p1Choice: number | null,
  p2Choice: number | null,
  p1Name = 'Jugador 1',
  p2Name = 'Jugador 2'
): RoundEvaluation {
  const letters = ['A', 'B', 'C', 'D'];
  const p1Correct = p1Choice === correctIndex;
  const p2Correct = p2Choice === correctIndex;

  const p1Pts = p1Correct ? 1 : 0;
  const p2Pts = p2Correct ? 1 : 0;

  let winner: PlayerId | 'both' | 'none' = 'none';
  let summaryBanner = 'Ninguno acertó';
  if (p1Correct && p2Correct) {
    winner = 'both';
    summaryBanner = '¡Ambos aciertan! +1 cada uno';
  } else if (p1Correct) {
    winner = 'p1';
    summaryBanner = `GANA ${p1Name.toUpperCase()} +1`;
  } else if (p2Correct) {
    winner = 'p2';
    summaryBanner = `GANA ${p2Name.toUpperCase()} +1`;
  }

  return {
    winner,
    crownOwner: winner,
    summaryBanner,
    p1: {
      playerId: 'p1',
      pointsAwarded: p1Pts,
      isExact: p1Correct,
      isCorrect: p1Correct,
      distance: null,
      selectedOption: p1Choice,
      displayAnswer: p1Choice !== null ? `Opción ${letters[p1Choice]}` : 'Sin respuesta',
      statusLabel: p1Correct ? '¡Correcto! (+1)' : p1Choice === null ? 'Sin respuesta' : 'Incorrecto',
    },
    p2: {
      playerId: 'p2',
      pointsAwarded: p2Pts,
      isExact: p2Correct,
      isCorrect: p2Correct,
      distance: null,
      selectedOption: p2Choice,
      displayAnswer: p2Choice !== null ? `Opción ${letters[p2Choice]}` : 'Sin respuesta',
      statusLabel: p2Correct ? '¡Correcto! (+1)' : p2Choice === null ? 'Sin respuesta' : 'Incorrecto',
    },
  };
}

function buildInvalidStatusLabel(parsed: ParsedNumericAnswer, expectedUnit: string): string {
  switch (parsed.status) {
    case 'empty':
      return 'Sin respuesta';
    case 'invalid_number':
      return 'Formato numérico inválido';
    case 'wrong_unit':
      return `Unidad incorrecta (${parsed.writtenUnit} ≠ ${expectedUnit})`;
    case 'ok':
      return '';
  }
}

export function evaluatePractica(
  question: PracticaQuestion,
  p1Raw: string,
  p2Raw: string,
  p1Name = 'Jugador 1',
  p2Name = 'Jugador 2'
): RoundEvaluation {
  const p1Parsed = parseNumericAnswer(p1Raw, question.unidad_medida);
  const p2Parsed = parseNumericAnswer(p2Raw, question.unidad_medida);

  const p1Valid = p1Parsed.status === 'ok' && p1Parsed.value !== null;
  const p2Valid = p2Parsed.status === 'ok' && p2Parsed.value !== null;

  const p1Dist = p1Valid ? Math.abs(p1Parsed.value! - question.respuesta) : null;
  const p2Dist = p2Valid ? Math.abs(p2Parsed.value! - question.respuesta) : null;

  const p1Exact = p1Valid && isWithinTolerance(p1Parsed.value!, question);
  const p2Exact = p2Valid && isWithinTolerance(p2Parsed.value!, question);

  let p1Pts = p1Exact ? 2 : 0;
  let p2Pts = p2Exact ? 2 : 0;
  let winner: PlayerId | 'both' | 'none' = 'none';
  let crownOwner: PlayerId | 'both' | 'none' = 'none';
  let summaryBanner = 'Sin puntos en esta ronda';

  if (p1Exact && p2Exact) {
    winner = 'both';
    summaryBanner = '¡Ambos en tolerancia! +2 cada uno';
    if (Math.abs(p1Dist! - p2Dist!) <= EPS) {
      crownOwner = 'both';
    } else {
      crownOwner = p1Dist! < p2Dist! ? 'p1' : 'p2';
    }
  } else if (p1Exact) {
    winner = 'p1';
    crownOwner = 'p1';
    summaryBanner = `¡${p1Name.toUpperCase()} EXACTO! +2`;
  } else if (p2Exact) {
    winner = 'p2';
    crownOwner = 'p2';
    summaryBanner = `¡${p2Name.toUpperCase()} EXACTO! +2`;
  } else if (p1Valid && p2Valid) {
    if (Math.abs(p1Dist! - p2Dist!) <= EPS) {
      p1Pts = 1;
      p2Pts = 1;
      winner = 'both';
      crownOwner = 'both';
      summaryBanner = '¡Empate en aproximación! +1 cada uno';
    } else if (p1Dist! < p2Dist!) {
      p1Pts = 1;
      winner = 'p1';
      crownOwner = 'p1';
      summaryBanner = `GANA ${p1Name.toUpperCase()} +1 (MÁS CERCA)`;
    } else {
      p2Pts = 1;
      winner = 'p2';
      crownOwner = 'p2';
      summaryBanner = `GANA ${p2Name.toUpperCase()} +1 (MÁS CERCA)`;
    }
  } else if (p1Valid) {
    p1Pts = 1;
    winner = 'p1';
    crownOwner = 'p1';
    summaryBanner = `GANA ${p1Name.toUpperCase()} +1 (ÚNICA VÁLIDA)`;
  } else if (p2Valid) {
    p2Pts = 1;
    winner = 'p2';
    crownOwner = 'p2';
    summaryBanner = `GANA ${p2Name.toUpperCase()} +1 (ÚNICA VÁLIDA)`;
  }

  const makeEval = (
    playerId: PlayerId,
    parsed: ParsedNumericAnswer,
    dist: number | null,
    exact: boolean,
    pts: number
  ): PlayerEval => {
    const valid = parsed.status === 'ok' && parsed.value !== null;
    const displayAnswer =
      parsed.status === 'empty'
        ? '—'
        : valid
          ? formatNumberAr(parsed.value!)
          : parsed.raw.trim();

    let statusLabel: string;
    if (!valid) {
      statusLabel = buildInvalidStatusLabel(parsed, question.unidad_medida);
    } else if (dist !== null && dist <= EPS) {
      statusLabel = '¡VALOR EXACTO!';
    } else if (exact) {
      statusLabel = `DENTRO DE TOLERANCIA · A ${formatNumberAr(dist!)} ${question.unidad_medida}`;
    } else {
      statusLabel = `A ${formatNumberAr(dist!)} ${question.unidad_medida} DE DISTANCIA`;
    }

    return {
      playerId,
      pointsAwarded: pts,
      isExact: exact,
      isCorrect: pts > 0,
      distance: dist,
      parsed,
      displayAnswer,
      statusLabel,
    };
  };

  return {
    winner,
    crownOwner,
    summaryBanner,
    p1: makeEval('p1', p1Parsed, p1Dist, p1Exact, p1Pts),
    p2: makeEval('p2', p2Parsed, p2Dist, p2Exact, p2Pts),
  };
}
