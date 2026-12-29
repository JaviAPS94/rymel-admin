/**
 * Campos de la descripción técnica de Siesa por tipo (change
 * `siesa-technical-fields`). Repite los tipos de
 * `project-back/src/modules/siesa/technical`.
 */
export type TechnicalFieldSource =
  | 'SAP_SEGMENT'
  | 'ELEMENT_FIELD'
  | 'SUBTYPE_CODE'
  | 'NORM'
  | 'COUNTRY'
  | 'FIXED';

export interface TechnicalField {
  id: number;
  position: number;
  name: string;
  siesaField: string;
  required: boolean;
  source: TechnicalFieldSource;
  fieldKey: string | null;
  fixedValue: string | null;
  /**
   * Valor fijo provisional: se tomó de la guía mientras se define de dónde
   * sale el dato (change `siesa-guia-v1-2`). Solo aplica a `FIXED`.
   */
  provisional: boolean;
}

export type TechnicalFieldInput = Omit<TechnicalField, 'id' | 'position'>;

export interface TechnicalFieldProblem {
  path: string;
  message: string;
}
