/**
 * Estructura de los textos del elemento por tipo: referencia SAP y descripción
 * (back: módulo `element-format`).
 */

export type ElementFormatKind = 'SAP_REFERENCE' | 'DESCRIPTION';

export type ElementFormatSource =
  | 'ELEMENT_FIELD'
  | 'SUBTYPE_CODE'
  | 'TYPE_CODE'
  | 'NORM_NAME'
  | 'COUNTRY_ISO'
  | 'LITERAL'
  /** Estándar o especial; solo en la descripción. */
  | 'SPECIFICATION_KIND';

export type SapReferenceRole =
  | 'FASE'
  | 'POTENCIA'
  | 'TENSION_PRIMARIA'
  | 'TENSION_SECUNDARIA'
  | 'SUFIJO_FINAL'
  | 'PAIS_CODE';

export type ElementFormatStatus = 'DRAFT' | 'ACTIVE' | 'RETIRED';

export interface ElementFormatSegment {
  source: ElementFormatSource;
  fieldKey?: string | null;
  literal?: string | null;
  role?: SapReferenceRole | null;
  /** Solo descripción: texto antes y después del valor. */
  prefix?: string | null;
  suffix?: string | null;
  /** Solo descripción: unión con el anterior; null = separador, '' = pegado. */
  separatorBefore?: string | null;
  /**
   * Solo `SPECIFICATION_KIND`: texto si el elemento es estándar. Si es
   * especial, el back usa la letra del ítem especial.
   */
  standardText?: string | null;
}

export interface ElementFormat {
  id: number;
  typeId: number;
  kind: ElementFormatKind;
  /** Largo máximo del texto (40 en la descripción). */
  maxLength: number | null;
  version: number;
  status: ElementFormatStatus;
  separator: string;
  notes: string | null;
  activatedAt: string | null;
  activatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  elementCount: number;
  segments: (ElementFormatSegment & { position: number })[];
}

export interface UpdateElementFormatDraftDto {
  separator: string;
  notes?: string | null;
  segments: ElementFormatSegment[];
  updatedAt: string;
}

export interface ElementFormatFieldKey {
  key: string;
  label: string;
  /** Códigos de los subtipos activos cuyo campo no tiene la clave. */
  missingIn: string[];
}

export interface ElementFormatElementOption {
  id: number;
  normName: string;
  subTypeCode: string;
  sapReference: string;
  description: string | null;
  formatId: number | null;
  manual: boolean;
}

export interface BuiltSegment {
  position: number;
  source: ElementFormatSource;
  fieldKey: string | null;
  role: SapReferenceRole | null;
  label: string;
  value: string;
  missing: boolean;
  /** Lo que lo une con el anterior (vacío en el primero). */
  joiner: string;
}

export interface ElementFormatPreview {
  element: {
    id: number;
    normName: string;
    subTypeCode: string;
    current: string;
    manual: boolean;
  } | null;
  active: { id: number; version: number; reference: string } | null;
  format: {
    reference: string;
    segments: BuiltSegment[];
    errors: string[];
    length: number;
    maxLength: number | null;
  } | null;
}

export interface ElementFormatImpact {
  kind: ElementFormatKind;
  activeVersion: number | null;
  draftVersion: number;
  elementCount: number;
  sample: {
    elementId: number;
    normName: string;
    subTypeCode: string;
    current: string;
    withDraft: string;
  }[];
  /** Solo referencia SAP. */
  boms: {
    total: number;
    kept: number;
    lost: {
      code: string;
      name: string;
      exampleElementId: number;
      exampleCurrent: string;
      exampleWithDraft: string;
    }[];
  } | null;
  roleChanges: {
    role: SapReferenceRole;
    label: string;
    from: { position: number; source: ElementFormatSource } | null;
    to: { position: number; source: ElementFormatSource } | null;
  }[];
  /** Solo descripción: elementos que pasarían del largo máximo. */
  tooLong: {
    count: number;
    maxLength: number | null;
    longest: { elementId: number; length: number };
  } | null;
  /** Lo que impediría activar; vacío si se puede. */
  problems: string[];
}
