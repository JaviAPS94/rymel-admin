import type {
  TechnicalField,
  TechnicalFieldSource,
} from '@/types/siesaTechnicalFields.types';

export const SOURCE_LABEL: Record<TechnicalFieldSource, string> = {
  SAP_SEGMENT: 'Referencia SAP',
  ELEMENT_FIELD: 'Campo del elemento',
  SUBTYPE_CODE: 'Código del subtipo',
  NORM: 'Norma',
  COUNTRY: 'País',
  FIXED: 'Valor fijo',
};

export const SOURCE_OPTIONS = (Object.keys(SOURCE_LABEL) as TechnicalFieldSource[]).map(
  (value) => ({ value, label: SOURCE_LABEL[value] }),
);

export const needsField = (source: TechnicalFieldSource) =>
  source === 'SAP_SEGMENT' || source === 'ELEMENT_FIELD';

/**
 * Obligatorios de la descripción técnica CV (guía v1.1, 9.5), con la
 * ortografía exacta de Siesa.
 */
export const GUIDE_REQUIRED = [
  'Potencia',
  'TensionPrimariaNominal',
  'TensionSecundariaNominal',
  'Fases',
  'Transforamdor tipo',
  'NormaReferencia',
  'Liquido aislante',
  'Familia',
  'Descripción Familia',
  'Unid/Equivalente',
];

/** Obligatorios de la guía que no están en la lista, o que están pero no como obligatorios. */
export const missingRequired = (
  fields: Pick<TechnicalField, 'siesaField' | 'required'>[],
): string[] =>
  GUIDE_REQUIRED.filter(
    (name) =>
      !fields.some(
        (field) => field.required && field.siesaField.trim().toLowerCase() === name.toLowerCase(),
      ),
  );

/** De dónde sale el dato, en una línea. */
export const originOf = (
  field: Pick<TechnicalField, 'source' | 'fieldKey' | 'fixedValue'>,
  labelOf: (key: string) => string,
): string => {
  if (field.source === 'FIXED') return `Fijo: ${field.fixedValue ?? ''}`;
  if (needsField(field.source) && field.fieldKey)
    return `${SOURCE_LABEL[field.source]}: ${labelOf(field.fieldKey)}`;
  return SOURCE_LABEL[field.source];
};
