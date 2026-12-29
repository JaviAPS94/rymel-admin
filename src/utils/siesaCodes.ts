import type { SiesaCodes } from '@/types/typeSubtype.types';

/**
 * Códigos y valores fijos de Siesa del tipo. Repite las reglas del back
 * (`project-back/src/modules/type/siesa-codes.ts`): solo letras sin tilde y
 * números, sin espacios, con el largo máximo de la guía de la API de planos.
 */
export type SiesaCodeKey = keyof SiesaCodes;

/** Plano de Siesa en el que se envía el valor. */
export type SiesaCodePlan = 'GENERAL' | 'PARAMETROS' | 'DESC_TECNICAS';

export const SIESA_PLAN_LABEL: Record<SiesaCodePlan, string> = {
  GENERAL: 'General',
  PARAMETROS: 'Parámetros',
  DESC_TECNICAS: 'Descripciones técnicas',
};

export interface SiesaCodeField {
  key: SiesaCodeKey;
  label: string;
  plan: SiesaCodePlan;
  maxLength: number;
  placeholder: string;
  hint: string;
  /** Sin él no se puede matricular el plano. */
  required: boolean;
  /** Lo que pone la API si se deja vacío (guía v1.1, 4 y 7). */
  apiDefault?: string;
}

export const SIESA_CODE_FIELDS: SiesaCodeField[] = [
  {
    key: 'siesaInventoryType',
    label: 'Tipo de inventario',
    plan: 'GENERAL',
    maxLength: 14,
    placeholder: 'INV1430',
    hint: 'INV1430 trafos · INV1431 trafos M.T · INV1432 TC’s · INV1433 partes trafos · INV1435 no fabricados · INV1438 reparaciones',
    required: true,
  },
  {
    key: 'siesaInventoryUnit',
    label: 'Unidad de inventario',
    plan: 'GENERAL',
    maxLength: 4,
    placeholder: 'UND',
    hint: 'UND; núcleos JUEG',
    required: false,
    apiDefault: 'UND',
  },
  {
    key: 'siesaOrderUnit',
    label: 'Unidad de orden',
    plan: 'GENERAL',
    maxLength: 4,
    placeholder: 'UND',
    hint: 'Si se deja vacía, la API pone la unidad de inventario',
    required: false,
    // La API pone la unidad de inventario: ver `apiDefaultOf`.
    apiDefault: 'UND',
  },
  {
    key: 'siesaSerialConfig',
    label: 'Configuración de serial',
    plan: 'GENERAL',
    maxLength: 10,
    placeholder: '1',
    hint: '1 transformador · 10 media tensión · 11 TDS comercializados · 2 caja de maniobra · 3 TD por partes Ecuador · 4 kits Venezuela · 5 TC',
    required: true,
  },
  {
    key: 'siesaTaxGroup',
    label: 'Grupo impositivo',
    plan: 'GENERAL',
    maxLength: 4,
    placeholder: '0001',
    hint: '0001 producto terminado · 0048 fantasma',
    required: false,
    apiDefault: '0001',
  },
  {
    key: 'siesaWarehouse',
    label: 'Bodega de asignación',
    plan: 'PARAMETROS',
    maxLength: 5,
    placeholder: 'RCAL',
    hint: 'RCAL planta distribución (catálogo 9.3 de la guía)',
    required: true,
  },
  {
    key: 'siesaSalesUnit',
    label: 'Unidad de venta',
    plan: 'PARAMETROS',
    maxLength: 4,
    placeholder: 'UND',
    hint: 'Si se deja vacía, la API pone UND',
    required: false,
    apiDefault: 'UND',
  },
  {
    key: 'siesaDescriptionCode',
    label: 'Código de descripción técnica',
    plan: 'DESC_TECNICAS',
    maxLength: 10,
    placeholder: 'CV',
    hint: 'Si se deja vacío, la API pone CV (Datos Básicos Convencionales)',
    required: false,
    apiDefault: 'CV',
  },
];

/** Los campos agrupados por plano, en el orden de la guía. */
export const SIESA_CODE_GROUPS = (Object.keys(SIESA_PLAN_LABEL) as SiesaCodePlan[]).map(
  (plan) => ({
    plan,
    label: SIESA_PLAN_LABEL[plan],
    fields: SIESA_CODE_FIELDS.filter((field) => field.plan === plan),
  }),
);

/**
 * Los valores fijos que se configuran juntos: General y Parámetros. El código
 * de descripción técnica se configura con los campos de su propio plano.
 */
export const SIESA_FIXED_VALUE_GROUPS = SIESA_CODE_GROUPS.filter(
  (group) => group.plan !== 'DESC_TECNICAS',
);

export const SIESA_FIXED_VALUE_FIELDS = SIESA_FIXED_VALUE_GROUPS.flatMap((group) => group.fields);

export const DESCRIPTION_CODE_FIELD = SIESA_CODE_FIELDS.find(
  (field) => field.key === 'siesaDescriptionCode',
)!;

/** Lo que pondrá la API si el campo queda vacío, con los demás valores del tipo. */
export const apiDefaultOf = (field: SiesaCodeField, codes: Partial<SiesaCodes>): string | undefined =>
  field.key === 'siesaOrderUnit'
    ? codes.siesaInventoryUnit?.trim() || 'UND'
    : field.apiDefault;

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

/** Etiquetas de los obligatorios que faltan, en orden. Los opcionales los pone la API. */
export const missingSiesaCodes = (codes: SiesaCodes): string[] =>
  SIESA_CODE_FIELDS.filter((field) => field.required && !codes[field.key]).map(
    (field) => field.label,
  );
