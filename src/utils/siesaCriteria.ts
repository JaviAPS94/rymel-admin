import type { CriterionPlan, CriterionSource } from '@/types/siesaCriteria.types';

/**
 * Reglas del catálogo de criterios. Repiten las del back
 * (`project-back/src/modules/siesa/criteria/siesa-criteria.dto.ts`).
 */
export const PLAN_PATTERN = /^[A-Za-z0-9]{1,3}$/;
export const MAJOR_PATTERN = /^\S{1,4}$/;

export const planError = (plan: string): string | undefined =>
  PLAN_PATTERN.test(plan.trim())
    ? undefined
    : 'De 1 a 3 caracteres, solo letras sin tilde y números (por ejemplo 01 o 011)';

export const majorError = (major: string): string | undefined =>
  MAJOR_PATTERN.test(major.trim()) ? undefined : 'De 1 a 4 caracteres, sin espacios (PM, 1F, 13.8)';

export const SOURCE_LABEL: Record<CriterionSource, string> = {
  FIXED: 'Mayor fijo',
  ELEMENT_FIELD: 'Campo del elemento',
  SUBTYPE_CODE: 'Código del subtipo',
};

/** Planes de la guía de la API de planos Siesa (catálogo 9.4) para producto terminado. */
export const GUIDE_PLANS: { plan: string; description: string }[] = [
  { plan: '01', description: 'Clase de ítem' },
  { plan: '02', description: 'Líneas de productos manufacturados' },
  { plan: '08', description: 'Tipo de transformador de distribución' },
  { plan: '09', description: 'Número de fases del TD' },
  { plan: '10', description: 'Potencias del TD' },
  { plan: '11', description: 'Voltajes primarios del TD' },
  { plan: '12', description: 'Voltajes secundarios del TD' },
  { plan: '40', description: 'Tensión serie' },
  { plan: '41', description: 'Clasificación del TD' },
];

/** De dónde sale el mayor, en palabras: «Fijo: PM», «Fases», «Código del subtipo». */
export const originOf = (plan: CriterionPlan, fieldLabel: (key: string) => string): string => {
  if (plan.source === 'FIXED') return `Fijo: ${plan.fixedMajor}`;
  const source =
    plan.source === 'SUBTYPE_CODE' ? 'Código del subtipo' : fieldLabel(plan.fieldKey ?? '');
  return plan.directValue ? `${source} (valor directo)` : source;
};

/** Un plan de equivalencias sin ninguna equivalencia no se puede calcular. */
export const incompletePlans = (plans: CriterionPlan[]): CriterionPlan[] =>
  plans.filter(
    (plan) => plan.source !== 'FIXED' && !plan.directValue && plan.equivalences.length === 0,
  );

/** Errores por campo de un 400 del back (`errors: { campo: [mensajes] }`). */
export const fieldErrorsOf = (error: unknown): Record<string, string> => {
  const errors = (error as { response?: { data?: { errors?: Record<string, string[]> } } })
    ?.response?.data?.errors;
  return errors
    ? Object.fromEntries(Object.entries(errors).map(([key, messages]) => [key, messages.join(' ')]))
    : {};
};

export const statusOf = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } })?.response?.status;
