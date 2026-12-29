/**
 * Validación de la vista previa: los mismos mensajes que muestra el cliente
 * al crear un elemento (`project-front/src/commons/functions.ts`,
 * `validateNumberField` y `validateStringField`). El patrón se convierte aquí
 * a expresión regular, que es lo que el cliente necesita hacer también.
 */
import type {
  ElementFieldDefinition,
  NumberValidations,
  StringValidations,
} from '@/types/elementField.types';
import { decimalsOf } from './elementFieldRules';

const numberMessages = (name: string, value: number, v: NumberValidations): string[] => {
  const errors: string[] = [];
  if (v.positives && value <= 0) errors.push(`${name} debe ser un valor positivo.`);
  if (v.negatives && value >= 0) errors.push(`${name} debe ser un valor negativo.`);
  if (v.integer && value % 1 !== 0) errors.push(`${name} debe ser un entero.`);
  if (v.decimalsNumber !== undefined && !Number.isNaN(value) && decimalsOf(value) > v.decimalsNumber) {
    errors.push(`${name} no debe tener más de ${v.decimalsNumber} decimales.`);
  }
  if (v.range && (value < v.range.min || value > v.range.max)) {
    errors.push(`${name} debe estar entre ${v.range.min} y ${v.range.max}.`);
  }
  if (v.group && !v.group.includes(value)) {
    errors.push(`${name} debe ser uno de los siguientes valores ${v.group}.`);
  }
  return errors;
};

const stringMessages = (name: string, value: string, v: StringValidations): string[] => {
  const errors: string[] = [];
  if (v.minLength && value.length < v.minLength) {
    errors.push(`${name} debe tener al menos ${v.minLength} caracteres.`);
  }
  if (v.maxLength && value.length > v.maxLength) {
    errors.push(`${name} no debe tener más de ${v.maxLength} caracteres.`);
  }
  if (v.pattern) {
    let ok = true;
    try {
      ok = new RegExp(v.pattern).test(value);
    } catch {
      ok = true;
    }
    if (!ok) errors.push(`${name} no esta dentro de los valores permitidos.`);
  }
  if (v.group && !v.group.includes(value)) {
    errors.push(`${name} debe ser uno de los siguientes valores ${v.group}.`);
  }
  return errors;
};

/** Mensaje de la vista previa para lo escrito; vacío si no hay nada que decir. */
export const previewMessage = (field: ElementFieldDefinition, raw: string): string => {
  if (raw.trim() === '') return 'Este campo no puede ser vacío.';
  if (field.type === 'select') {
    return field.options?.some((option) => option.value === raw)
      ? ''
      : `${field.label} debe ser una de sus opciones.`;
  }
  if (!field.validations) return '';
  if (field.type === 'number') {
    return numberMessages(field.label, Number(raw), field.validations as NumberValidations).join(' ');
  }
  return stringMessages(field.label, raw, field.validations as StringValidations).join(' ');
};
