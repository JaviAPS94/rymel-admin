import { describe, expect, it } from 'vitest';
import {
  CATALOG_CODE_PATTERN,
  normalizeCodeInput,
  prefixSibling,
  suggestCode,
  type CodeSibling,
} from './catalogCode';

/** Los 28 subtipos de `Transformador` en la base `project` (2026-12-07). */
const REAL_SUBTYPES: CodeSibling[] = [
  { name: 'Convencional', code: 'CV' },
  { name: 'Convencional con TC', code: 'CVTC' },
  { name: 'Convencional Tridevanado', code: 'CVTR' },
  { name: 'Convencional Frente Muerto', code: 'CVFM' },
  { name: 'Convencional Conmutable', code: 'CVCM' },
  { name: 'Convencional Antifraude', code: 'CVAF' },
  { name: 'Convencional Autotransformador', code: 'CVAT' },
  { name: 'Convencional Elevador', code: 'CVEL' },
  { name: 'Autoprotegido', code: 'AU' },
  { name: 'Autoprotegido con TC', code: 'AUTC' },
  { name: 'Autoprotegido Frente Muerto', code: 'AUFM' },
  { name: 'Autoprotegido Conmutable', code: 'AUCM' },
  { name: 'Autoprotegido Antifraude', code: 'AUAF' },
  { name: 'Sumergible Radial', code: 'SUR' },
  { name: 'Sumergible Malla', code: 'SUM' },
  { name: 'Sumergible Radial Modificado', code: 'SURM' },
  { name: 'Pedestal Radial', code: 'PR' },
  { name: 'Pedestal Radial Modificado', code: 'PRM' },
  { name: 'Pedestal Malla', code: 'PM' },
  { name: 'Pedestal Radial Autoprotegido', code: 'PRAU' },
  { name: 'Pedestal Radial Frente Muerto', code: 'PRFV' },
  { name: 'Pedestal Radial Conmutable', code: 'PRCM' },
  { name: 'Pedestal Radial con TC', code: 'PRTC' },
  { name: 'Pedestal Radial Tridevanado', code: 'PRTR' },
  { name: 'Seco Clase H', code: 'SEH' },
  { name: 'Seco Clase F', code: 'SEF' },
  { name: 'Seco Clase H Autotransformador', code: 'SEHAT' },
  { name: 'Seco Clase H Tridevanado', code: 'SEHTR' },
];

const codes = (siblings: CodeSibling[]) => siblings.map((s) => s.code);

/** Predice cada subtipo con los otros 27 como hermanos. */
const leaveOneOut = () =>
  REAL_SUBTYPES.map((subtype, index) => {
    const others = REAL_SUBTYPES.filter((_, other) => other !== index);
    return { ...subtype, suggested: suggestCode(subtype.name, others, codes(others)) };
  });

describe('suggestCode sobre los datos reales', () => {
  it('acierta al menos 22 de los 28 códigos existentes', () => {
    const hits = leaveOneOut().filter((row) => row.suggested === row.code);
    expect(hits.length).toBeGreaterThanOrEqual(22);
  });

  it('para «Pedestal Radial Frente Muerto» sugiere PRFM (el dato guardado es PRFV)', () => {
    const row = leaveOneOut().find((r) => r.name === 'Pedestal Radial Frente Muerto')!;
    expect(row.suggested).toBe('PRFM');
  });

  it('hereda el código del hermano prefijo y la abreviatura aprendida', () => {
    expect(
      suggestCode('Pedestal Radial Antifraude', REAL_SUBTYPES, codes(REAL_SUBTYPES)),
    ).toBe('PRAF');
  });

  it('deja enteras las siglas y omite las palabras de enlace', () => {
    expect(suggestCode('Sumergible Radial con TC', REAL_SUBTYPES, codes(REAL_SUBTYPES))).toBe(
      'SURTC',
    );
  });

  it('todas las sugerencias cumplen el formato', () => {
    for (const row of leaveOneOut()) expect(row.suggested).toMatch(CATALOG_CODE_PATTERN);
  });
});

describe('suggestCode sin hermanos (tipos)', () => {
  it('una palabra da sus dos primeras letras', () => {
    expect(suggestCode('Reactor', [], [])).toBe('RE');
    expect(suggestCode('Transformador', [], ['TRAFO'])).toBe('TR');
  });

  it('varias palabras dan sus iniciales', () => {
    expect(suggestCode('Banco de Capacitores', [], [])).toBe('BC');
  });

  it('nombre vacío no sugiere nada', () => {
    expect(suggestCode('   ', [], [])).toBe('');
  });

  it('quita tildes y símbolos', () => {
    expect(suggestCode('Ñandú', [], [])).toBe('NA');
  });
});

describe('suggestCode con la sugerencia tomada', () => {
  it('agrega el menor dígito libre', () => {
    expect(
      suggestCode('Pedestal Radial Antifraude', REAL_SUBTYPES, [...codes(REAL_SUBTYPES), 'PRAF']),
    ).toBe('PRAF2');
    expect(suggestCode('Reactor', [], ['RE', 'RE2'])).toBe('RE3');
  });

  it('compara sin distinguir mayúsculas y respeta el largo máximo', () => {
    expect(suggestCode('Reactor', [], ['re'])).toBe('RE2');
    const long = [{ name: 'Alfa', code: 'ABCDEFGHIJ' }];
    expect(suggestCode('Alfa Beta', long, ['ABCDEFGHIJ'])).toBe('ABCDEFGHIJ'.slice(0, 9) + '2');
  });
});

describe('prefixSibling', () => {
  it('elige el hermano prefijo más largo', () => {
    expect(prefixSibling('Seco Clase H Elevador', REAL_SUBTYPES)?.code).toBe('SEH');
  });

  it('un nombre igual no es prefijo de sí mismo', () => {
    expect(prefixSibling('Pedestal Radial', REAL_SUBTYPES)).toBeNull();
  });
});

describe('normalizeCodeInput', () => {
  it('pasa a mayúsculas y quita lo que no es letra o dígito', () => {
    expect(normalizeCodeInput(' cv-tc ñ1')).toBe('CVTCN1');
  });
});
