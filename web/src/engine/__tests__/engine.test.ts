import { describe, expect, it } from 'vitest';
import { evaluatePractica, evaluateTeorica } from '../evaluator';
import { prepareTeoricaOptions, selectMatchQuestions } from '../gameLogic';
import { normalizeUnit, parseNumericAnswer } from '../numericParser';
import type { GameConfig, PracticaQuestion, Question, TeoricaQuestion } from '../types';

const SAMPLE_PRACTICA: PracticaQuestion = {
  id: 'u03-prac-test',
  unidad: 3,
  tema: 'Cinemática del punto material',
  tipo: 'practica',
  enunciado: 'Calcule la distancia.',
  respuesta: 100,
  unidad_medida: 'm',
  tolerancia: 2,
  tipo_tolerancia: 'porcentual',
  pista: 'Pista',
  explicacion: 'Explicación',
  fuente: 'Test',
  estado: 'aprobada',
  editada_manualmente: false,
};

const SAMPLE_TEORICA: TeoricaQuestion = {
  id: 'u03-teo-test',
  unidad: 3,
  tema: 'Cinemática del punto material',
  tipo: 'teorica',
  enunciado: 'Pregunta teórica',
  opciones: ['Incorrecta 1', 'Correcta', 'Incorrecta 2', 'Incorrecta 3'],
  correcta: 1,
  pista: 'Pista',
  explicacion: 'Explicación',
  fuente: 'Test',
  estado: 'aprobada',
  editada_manualmente: false,
};

describe('numericParser', () => {
  it('accepts comma and dot decimals identically', () => {
    const a = parseNumericAnswer('0,33', 'm/s');
    const b = parseNumericAnswer('0.33', 'm/s');
    expect(a.status).toBe('ok');
    expect(b.status).toBe('ok');
    expect(a.value).toBeCloseTo(0.33, 6);
    expect(b.value).toBeCloseTo(0.33, 6);
  });

  it('accepts negative numbers and optional spaces', () => {
    const parsed = parseNumericAnswer(' -2,5 m/s ', 'm/s');
    expect(parsed.status).toBe('ok');
    expect(parsed.value).toBeCloseTo(-2.5, 6);
  });

  it('supports scientific notation (e and x10^)', () => {
    expect(parseNumericAnswer('3e8', 'm/s').value).toBe(3e8);
    expect(parseNumericAnswer('1,2e-3', 'm').value).toBeCloseTo(0.0012, 8);
    expect(parseNumericAnswer('1,5 x 10^-2 m', 'm').value).toBeCloseTo(0.015, 8);
  });

  it('accepts equivalent unit notations and rejects wrong units', () => {
    expect(normalizeUnit('rad/s²')).toBe('rad/s^2');
    expect(parseNumericAnswer('15,51 rad/s²', 'rad/s^2').status).toBe('ok');
    expect(parseNumericAnswer('0,33m/s', 'm/s').status).toBe('ok');

    const wrong = parseNumericAnswer('0.33 m/s^2', 'm/s');
    expect(wrong.status).toBe('wrong_unit');
    expect(wrong.value).toBeCloseTo(0.33, 6);
  });

  it('supports Spanish unit aliases for acoustics and fluids', () => {
    expect(parseNumericAnswer('83 decibeles', 'dB').status).toBe('ok');
    expect(parseNumericAnswer('83,01 decibel', 'dB').status).toBe('ok');
    expect(parseNumericAnswer('297,3 kilopascales', 'kPa').status).toBe('ok');
    expect(parseNumericAnswer('3,77 litros/s', 'L/s').status).toBe('ok');
    expect(parseNumericAnswer('12 milimetros', 'mm').status).toBe('ok');
    expect(parseNumericAnswer('20 centimetros', 'cm').status).toBe('ok');
    expect(parseNumericAnswer('16 horas', 'h').status).toBe('ok');
  });

  it('handles empty and invalid text cleanly', () => {
    expect(parseNumericAnswer('   ', 'm').status).toBe('empty');
    expect(parseNumericAnswer('abc', 'm').status).toBe('invalid_number');
  });
});

describe('evaluator', () => {
  it('awards +2 for exact within tolerance and +1 for closer approximate when neither is exact', () => {
    // Both outside 2% tolerance of 100 (98..102), P2 closer (95 vs 85)
    const approx = evaluatePractica(SAMPLE_PRACTICA, '85', '95', 'Ana', 'Beto');
    expect(approx.winner).toBe('p2');
    expect(approx.crownOwner).toBe('p2');
    expect(approx.p1.pointsAwarded).toBe(0);
    expect(approx.p2.pointsAwarded).toBe(1);
    expect(approx.p1.distance).toBe(15);
    expect(approx.p2.distance).toBe(5);

    // P1 within 2% tolerance (101), P2 far (130)
    const exactOne = evaluatePractica(SAMPLE_PRACTICA, '101', '130');
    expect(exactOne.winner).toBe('p1');
    expect(exactOne.p1.pointsAwarded).toBe(2);
    expect(exactOne.p1.isExact).toBe(true);
    expect(exactOne.p2.pointsAwarded).toBe(0);

    // Both within tolerance -> both +2, closer gets crown
    const bothExact = evaluatePractica(SAMPLE_PRACTICA, '99,5', '101,5');
    expect(bothExact.winner).toBe('both');
    expect(bothExact.crownOwner).toBe('p1');
    expect(bothExact.p1.pointsAwarded).toBe(2);
    expect(bothExact.p2.pointsAwarded).toBe(2);
  });

  it('never lets a wrong-unit answer win the approximate round', () => {
    const res = evaluatePractica(
      { ...SAMPLE_PRACTICA, unidad_medida: 'm/s' },
      '100 m/s^2',
      '40 m/s'
    );
    expect(res.p1.parsed?.status).toBe('wrong_unit');
    expect(res.p1.pointsAwarded).toBe(0);
    expect(res.p2.pointsAwarded).toBe(1);
    expect(res.winner).toBe('p2');
  });

  it('evaluates teorica questions independently for both players', () => {
    const both = evaluateTeorica(1, 1, 1);
    expect(both.winner).toBe('both');
    expect(both.p1.pointsAwarded).toBe(1);
    expect(both.p2.pointsAwarded).toBe(1);

    const one = evaluateTeorica(1, 2, 1);
    expect(one.winner).toBe('p2');
    expect(one.p1.pointsAwarded).toBe(0);
    expect(one.p2.pointsAwarded).toBe(1);
  });
});

describe('gameLogic', () => {
  it('shuffles teorica options while keeping correcta pointing to the right text', () => {
    const prepared = prepareTeoricaOptions(SAMPLE_TEORICA, () => 0.25);
    expect(prepared.opciones).toHaveLength(4);
    expect(prepared.opciones[prepared.correcta]).toBe('Correcta');
  });

  it('selects non-repeating questions and avoids usedIds on rematch', () => {
    const pool: Question[] = [
      { ...SAMPLE_TEORICA, id: 'u03-teo-1' },
      { ...SAMPLE_TEORICA, id: 'u03-teo-2' },
      { ...SAMPLE_PRACTICA, id: 'u03-prac-1' },
      { ...SAMPLE_PRACTICA, id: 'u03-prac-2' },
    ];
    const config: GameConfig = {
      p1Name: 'J1',
      p2Name: 'J2',
      selectedUnits: [3],
      questionCount: 2,
      mixMode: 'balanced',
      hintsPerPlayer: 3,
      timerEnabled: false,
      teoricaSeconds: 45,
      practicaSeconds: 120,
    };

    const used = new Set<string>(['u03-teo-1', 'u03-prac-1']);
    const match = selectMatchQuestions(pool, config, used, () => 0.5);
    expect(match.questions).toHaveLength(2);
    expect(match.reusedCount).toBe(0);
    expect(match.questions.map((q) => q.id).sort()).toEqual(['u03-prac-2', 'u03-teo-2']);
  });
});
