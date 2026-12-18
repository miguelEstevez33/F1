import type { ParsedNumericAnswer } from './types';

const UNIT_ALIASES: Record<string, string> = {
  seg: 's',
  segs: 's',
  segundo: 's',
  segundos: 's',
  mt: 'm',
  mts: 'm',
  metro: 'm',
  metros: 'm',
  grados: 'deg',
  grado: 'deg',
  '°': 'deg',
  gr: 'g',
  gramo: 'g',
  gramos: 'g',
  newton: 'n',
  newtons: 'n',
  joule: 'j',
  joules: 'j',
  watt: 'w',
  watts: 'w',
  pascal: 'pa',
  pascales: 'pa',
  hertz: 'hz',
  radianes: 'rad',
  radian: 'rad',
  decibel: 'db',
  decibeles: 'db',
  kilopascal: 'kpa',
  kilopascales: 'kpa',
  litro: 'l',
  litros: 'l',
  milimetro: 'mm',
  milimetros: 'mm',
  centimetro: 'cm',
  centimetros: 'cm',
  hora: 'h',
  horas: 'h',
};

/**
 * Normalize physical unit strings for tolerant comparison
 * (e.g. "m/s²" == "m/s^2" == "m/s2", "rad/s²" == "rad/s^2", "metros" == "m").
 */
export function normalizeUnit(raw: string): string {
  let u = raw.trim().toLowerCase();
  if (!u) return '';

  u = u
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[·*]/g, '')
    .replace(/\s+/g, '');

  // Normalize missing caret on common trailing powers like s2 -> s^2
  u = u.replace(/([a-z])2\b/g, '$1^2').replace(/([a-z])3\b/g, '$1^3');

  // Map full word aliases when unit is standalone or in simple fraction num/den
  if (UNIT_ALIASES[u]) {
    return UNIT_ALIASES[u];
  }

  return u
    .split('/')
    .map((part) => UNIT_ALIASES[part] ?? part)
    .join('/');
}

/**
 * Parse a player's typed numeric response (supports comma/dot decimals,
 * negative signs, scientific notation like `3e8`, `1,2e-3`, `1.2x10^-3`,
 * spaces, and optional trailing physical units).
 */
export function parseNumericAnswer(
  raw: string,
  expectedUnit: string
): ParsedNumericAnswer {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { status: 'empty', raw, value: null, writtenUnit: null };
  }

  // Collapse optional whitespace directly after a leading sign (e.g. "- 2,5")
  const normalizedSign = trimmed.replace(/^([+-])\s+/, '$1');

  // Pattern 1: explicit `a x 10^b` or `a × 10^b` (or `a * 10^b`)
  const tenPowMatch = normalizedSign.match(
    /^([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))\s*(?:[x×*])\s*10\^?\s*([+-]?\d+)\s*(.*)$/i
  );

  let numericValue: number | null = null;
  let unitPart = '';

  if (tenPowMatch) {
    const mantissa = Number(tenPowMatch[1].replace(',', '.'));
    const exp = Number(tenPowMatch[2]);
    if (Number.isFinite(mantissa) && Number.isFinite(exp)) {
      numericValue = mantissa * 10 ** exp;
      unitPart = tenPowMatch[3].trim();
    }
  } else {
    // Pattern 2: standard decimal or `e`/`E` scientific notation
    const stdMatch = normalizedSign.match(
      /^([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?)\s*(.*)$/
    );
    if (stdMatch) {
      const cleanedNum = stdMatch[1].replace(',', '.');
      const parsed = Number(cleanedNum);
      if (Number.isFinite(parsed)) {
        numericValue = parsed;
        unitPart = stdMatch[2].trim();
      }
    }
  }

  if (numericValue === null || !Number.isFinite(numericValue)) {
    return { status: 'invalid_number', raw, value: null, writtenUnit: null };
  }

  if (!unitPart) {
    return { status: 'ok', raw, value: numericValue, writtenUnit: null };
  }

  const normWritten = normalizeUnit(unitPart);
  const normExpected = normalizeUnit(expectedUnit);

  if (normExpected && normWritten !== normExpected) {
    return {
      status: 'wrong_unit',
      raw,
      value: numericValue,
      writtenUnit: unitPart,
    };
  }

  return {
    status: 'ok',
    raw,
    value: numericValue,
    writtenUnit: unitPart,
  };
}
