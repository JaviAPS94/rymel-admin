import type { SiesaCodes } from '@/types/typeSubtype.types';

/**
 * Códigos de Siesa del tipo. Repite las reglas del back
 * (`project-back/src/modules/type/siesa-codes.ts`): solo letras sin tilde y
 * números, sin espacios, con el largo máximo de la guía de la API de planos.
 */
export type SiesaCodeKey = keyof SiesaCodes;

export const SIESA_CODE_FIELDS: {
  key: SiesaCodeKey;
  label: string;
  maxLength: number;
  placeholder: string;
  hint: string;
}[] = [
  {
    key: 'siesaInventoryType',
    label: 'Tipo de inventario',
    maxLength: 14,
    placeholder: 'INV1430',
    hint: 'INV1430 trafos · INV1431 trafos M.T · INV1432 TC’s · INV1433 partes trafos · INV1435 no fabricados · INV1438 reparaciones',
  },
  {
    key: 'siesaInventoryUnit',
    label: 'Unidad de inventario',
    maxLength: 4,
    placeholder: 'UND',
    hint: 'UND; núcleos JUEG',
  },
  {
    key: 'siesaSerialConfig',
    label: 'Configuración de serial',
    maxLength: 10,
    placeholder: '1',
    hint: '1 transformador · 10 media tensión · 11 TDS comercializados · 2 caja de maniobra · 3 TD por partes Ecuador · 4 kits Venezuela · 5 TC',
  },
];

const PATTERN = /^[A-Za-z0-9]+$/;

/** Error del código, o `undefined` si es válido. Vacío es válido: borra el código. */
export const siesaCodeError = (key: SiesaCodeKey, value: string): string | undefined => {
  const field = SIESA_CODE_FIELDS.find((candidate) => candidate.key === key)!;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  if (!PATTERN.test(trimmed)) return 'Solo letras sin tilde y números, sin espacios';
  if (trimmed.length > field.maxLength) return `Máximo ${field.maxLength} caracteres`;
  return undefined;
};

/** Etiquetas de los códigos que faltan, en orden. */
export const missingSiesaCodes = (codes: SiesaCodes): string[] =>
  SIESA_CODE_FIELDS.filter((field) => !codes[field.key]).map((field) => field.label);
