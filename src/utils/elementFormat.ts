import type {
  ElementFormatFieldKey,
  ElementFormatKind,
  SapReferenceRole,
  ElementFormatSegment,
  ElementFormatSource,
} from '@/types/elementFormat.types';

export const SOURCE_OPTIONS: { value: ElementFormatSource; label: string }[] = [
  { value: 'ELEMENT_FIELD', label: 'Campo del elemento' },
  { value: 'SUBTYPE_CODE', label: 'Código de subtipo' },
  { value: 'TYPE_CODE', label: 'Código de tipo' },
  { value: 'NORM_NAME', label: 'Nombre de la norma' },
  { value: 'COUNTRY_ISO', label: 'País (ISO)' },
  { value: 'LITERAL', label: 'Texto fijo' },
  { value: 'SPECIFICATION_KIND', label: 'Estándar / especial' },
];

/** Los datos que usa el código de diseño. */
export const ROLE_OPTIONS: { value: SapReferenceRole; label: string; short: string }[] = [
  { value: 'FASE', label: 'Fase', short: 'FASE' },
  { value: 'POTENCIA', label: 'Potencia', short: 'POTEN.' },
  { value: 'TENSION_PRIMARIA', label: 'Tensión primaria', short: 'T.PRIM' },
  { value: 'TENSION_SECUNDARIA', label: 'Tensión secundaria', short: 'T.SEC' },
  { value: 'SUFIJO_FINAL', label: 'Código de subtipo (sufijo)', short: 'SUFIJO' },
  { value: 'PAIS_CODE', label: 'País', short: 'PAÍS' },
];

export const SEPARATORS = ['-', '_', '.', '/'];

/** Cómo se muestra un separador: el espacio no se ve. */
export const separatorLabel = (separator: string | null | undefined) =>
  separator === ' ' ? 'espacio' : separator === '' ? 'pegado' : (separator ?? '');

/** Lo que cambia entre la referencia SAP y la descripción (design D8). */
export const KIND_UI: Record<
  ElementFormatKind,
  {
    title: string;
    /** Tramo de la ruta: `/types/:id/<path>`. */
    path: string;
    /** Prefijo de los `data-testid`. */
    testId: string;
    separators: string[];
    defaultSeparator: string;
    sources: ElementFormatSource[];
    /** Columnas de rol (referencia) o de prefijo, sufijo y unión (descripción). */
    roles: boolean;
    /** Lo que pasa con un tipo sin versión activa. */
    noActive: string;
    /** Texto al activar sobre los elementos existentes. */
    frozen: string;
  }
> = {
  SAP_REFERENCE: {
    title: 'Referencia SAP',
    path: 'sap-reference',
    testId: 'sap-reference',
    separators: SEPARATORS,
    defaultSeparator: '-',
    sources: SOURCE_OPTIONS.map((option) => option.value).filter(
      (source) => source !== 'SPECIFICATION_KIND',
    ),
    roles: true,
    noActive:
      'Este tipo no tiene una estructura activa: no se pueden crear elementos suyos en las normas hasta activar una.',
    frozen: 'Las referencias que ya existen',
  },
  DESCRIPTION: {
    title: 'Descripción',
    path: 'description',
    testId: 'description',
    separators: [' ', ...SEPARATORS],
    defaultSeparator: ' ',
    sources: SOURCE_OPTIONS.map((option) => option.value),
    roles: false,
    noActive:
      'Este tipo no tiene una estructura de descripción activa: sus elementos se guardan sin descripción.',
    frozen: 'Las descripciones que ya existen',
  },
};

export const roleLabel = (role: SapReferenceRole | null | undefined) =>
  ROLE_OPTIONS.find((option) => option.value === role)?.label;

const SOURCE_SHORT: Record<ElementFormatSource, string> = {
  ELEMENT_FIELD: 'Campo',
  SUBTYPE_CODE: 'Subtipo',
  TYPE_CODE: 'Tipo',
  NORM_NAME: 'Norma',
  COUNTRY_ISO: 'País',
  LITERAL: 'Texto fijo',
  SPECIFICATION_KIND: 'ST / especial',
};

/** Nombre corto de un segmento: la etiqueta del campo, o la fuente. */
export const segmentName = (
  segment: ElementFormatSegment,
  fieldKeys: ElementFormatFieldKey[] = [],
): string => {
  if (segment.source === 'ELEMENT_FIELD') {
    if (!segment.fieldKey) return 'Campo';
    return fieldKeys.find((field) => field.key === segment.fieldKey)?.label ?? segment.fieldKey;
  }
  if (segment.source === 'LITERAL') return `«${segment.literal ?? ''}»`;
  if (segment.source === 'SPECIFICATION_KIND') {
    return `${segment.standardText || '?'} / ${segment.specialText || '?'}`;
  }
  return SOURCE_SHORT[segment.source];
};

/** El nombre con el prefijo y el sufijo de la descripción: «Fases» → «Fases·F». */
export const decoratedName = (
  segment: ElementFormatSegment,
  fieldKeys: ElementFormatFieldKey[] = [],
): string => {
  const name = segmentName(segment, fieldKeys);
  return `${segment.prefix ? `${segment.prefix}·` : ''}${name}${segment.suffix ? `·${segment.suffix}` : ''}`;
};

/**
 * Lo que se manda al back: sin `position`, el orden lo da el arreglo. La
 * referencia SAP no lleva prefijo, sufijo ni unión; la descripción no lleva rol.
 */
export const toSegmentPayload = (
  segments: ElementFormatSegment[],
  kind: ElementFormatKind = 'SAP_REFERENCE',
): ElementFormatSegment[] =>
  segments.map(
    ({ source, fieldKey, literal, role, prefix, suffix, separatorBefore, standardText, specialText }, index) => {
      const description = kind === 'DESCRIPTION';
      const kindText = source === 'SPECIFICATION_KIND';
      return {
        source,
        fieldKey: source === 'ELEMENT_FIELD' ? (fieldKey ?? null) : null,
        literal: source === 'LITERAL' ? (literal ?? null) : null,
        role: description ? null : (role ?? null),
        prefix: description && !kindText ? prefix || null : null,
        suffix: description && !kindText ? suffix || null : null,
        separatorBefore:
          description && index > 0 && separatorBefore !== undefined ? separatorBefore : null,
        standardText: kindText ? (standardText ?? null) : null,
        specialText: kindText ? (specialText ?? null) : null,
      };
    },
  );

export const moveItem = <T,>(items: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
