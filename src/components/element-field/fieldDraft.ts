/**
 * Lo que se edita en pantalla. Los números van como texto mientras se
 * escriben: `toRaw` los convierte y las reglas (`elementFieldRules.ts`)
 * deciden si sirven, con el mismo mensaje que daría el servidor.
 */
import type {
  ElementFieldDefinition,
  ElementFieldType,
  FieldProblem,
  NumberValidations,
  StringValidations,
} from '@/types/elementField.types';

export interface DraftValidations {
  positives: boolean;
  negatives: boolean;
  integer: boolean;
  decimalsNumber: string;
  rangeMin: string;
  rangeMax: string;
  minLength: string;
  maxLength: string;
  pattern: string;
  /** Valores permitidos, como se escribieron. */
  group: string[];
}

export interface DraftField {
  /** Identidad en pantalla: la clave se puede editar. */
  uid: string;
  key: string;
  label: string;
  type: ElementFieldType;
  value: string;
  sapReference: boolean;
  descriptionInfo: string;
  v: DraftValidations;
}

let counter = 0;
const nextUid = () => `f${++counter}`;

export const emptyValidations = (): DraftValidations => ({
  positives: false,
  negatives: false,
  integer: false,
  decimalsNumber: '',
  rangeMin: '',
  rangeMax: '',
  minLength: '',
  maxLength: '',
  pattern: '',
  group: [],
});

export const newDraft = (taken: string[]): DraftField => {
  let n = taken.length + 1;
  while (taken.includes(`campo${n}`)) n++;
  return {
    uid: nextUid(),
    key: `campo${n}`,
    label: `Campo ${n}`,
    type: 'string',
    value: '',
    sapReference: false,
    descriptionInfo: '',
    v: emptyValidations(),
  };
};

const text = (value: unknown): string =>
  value === undefined || value === null ? '' : String(value);

export const toDraft = (field: ElementFieldDefinition): DraftField => {
  const n = (field.validations ?? {}) as NumberValidations & StringValidations;
  return {
    uid: nextUid(),
    key: field.key ?? '',
    label: field.label ?? '',
    type: field.type === 'number' ? 'number' : 'string',
    value: text(field.value),
    sapReference: field.sapReference === true,
    descriptionInfo: field.descriptionInfo ?? '',
    v: {
      positives: n.positives === true,
      negatives: n.negatives === true,
      integer: n.integer === true,
      decimalsNumber: text(n.decimalsNumber),
      rangeMin: text(n.range?.min),
      rangeMax: text(n.range?.max),
      minLength: text(n.minLength),
      maxLength: text(n.maxLength),
      pattern: n.pattern ?? '',
      group: (n.group ?? []).map(String),
    },
  };
};

/** Texto → número; vacío no se envía; lo que no es número llega como NaN y lo rechazan las reglas. */
const num = (value: string): number | undefined =>
  value.trim() === '' ? undefined : Number(value.trim().replace(',', '.'));

/** Lo que se envía (y se valida) por cada campo. */
export const toRaw = (draft: DraftField): Record<string, unknown> => {
  const { v } = draft;
  const validations: Record<string, unknown> =
    draft.type === 'number'
      ? {
          positives: v.positives || undefined,
          negatives: v.negatives || undefined,
          integer: v.integer || undefined,
          decimalsNumber: num(v.decimalsNumber),
          range:
            v.rangeMin.trim() === '' && v.rangeMax.trim() === ''
              ? undefined
              : { min: num(v.rangeMin), max: num(v.rangeMax) },
          group: v.group.length ? v.group.map((g) => num(g)) : undefined,
        }
      : {
          minLength: num(v.minLength),
          maxLength: num(v.maxLength),
          pattern: v.pattern === '' ? undefined : v.pattern,
          group: v.group.length ? [...v.group] : undefined,
        };
  const clean = Object.fromEntries(
    Object.entries(validations).filter(([, value]) => value !== undefined),
  );
  return {
    key: draft.key.trim(),
    label: draft.label.trim(),
    type: draft.type,
    ...(draft.value.trim() === ''
      ? {}
      : { value: draft.type === 'number' ? num(draft.value) : draft.value }),
    sapReference: draft.sapReference,
    ...(draft.descriptionInfo.trim() ? { descriptionInfo: draft.descriptionInfo.trim() } : {}),
    ...(Object.keys(clean).length ? { validations: clean } : {}),
  };
};

/** ¿Tiene validaciones del tipo actual que se perderían al cambiarlo? */
export const hasValidations = (draft: DraftField): boolean => {
  const raw = toRaw(draft);
  return raw.validations !== undefined;
};

/** Cambiar de tipo limpia las validaciones y el valor por defecto. */
export const withType = (draft: DraftField, type: ElementFieldType): DraftField => ({
  ...draft,
  type,
  value: '',
  v: emptyValidations(),
});

/**
 * Problemas por campo: `fields[2].validations.range` → índice 2, atributo
 * `validations.range`. Lo que no es de un campo va bajo `-1`.
 */
export const problemsByField = (problems: FieldProblem[]) => {
  const byField = new Map<number, { attribute: string; message: string }[]>();
  for (const problem of problems) {
    const match = /^fields\[(\d+)\]\.?(.*)$/.exec(problem.path);
    const index = match ? Number(match[1]) : -1;
    const list = byField.get(index) ?? [];
    list.push({ attribute: match?.[2] ?? '', message: problem.message });
    byField.set(index, list);
  }
  return byField;
};

/** El mensaje de un atributo (o de alguno bajo él). */
export const messageFor = (
  list: { attribute: string; message: string }[] | undefined,
  attribute: string,
): string | undefined =>
  list
    ?.filter((p) => p.attribute === attribute || p.attribute.startsWith(`${attribute}.`))
    .map((p) => p.message)
    .join(' ') || undefined;
