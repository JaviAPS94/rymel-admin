/**
 * Catálogo de criterios de Siesa por tipo (change `siesa-item-plans`). Repite
 * los tipos de `project-back/src/modules/siesa/criteria`.
 */
export type CriterionSource = 'FIXED' | 'ELEMENT_FIELD' | 'SUBTYPE_CODE';

export interface CriterionEquivalence {
  id: number;
  planId: number;
  sourceValue: string;
  major: string;
}

export interface CriterionPlan {
  id: number;
  typeId: number;
  plan: string;
  description: string;
  position: number;
  source: CriterionSource;
  fixedMajor: string | null;
  fieldKey: string | null;
  /** Envía el valor del elemento tal cual, sin equivalencias. */
  directValue: boolean;
  equivalences: CriterionEquivalence[];
}

export interface CriterionPlanInput {
  plan: string;
  description: string;
  source: CriterionSource;
  fixedMajor: string | null;
  fieldKey: string | null;
  directValue: boolean;
}

export interface TypeField {
  key: string;
  label: string;
}

export interface ValueInUse {
  value: string;
  elementCount: number;
  major: string | null;
}
