import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button as UIButton, Field, IconButton, Input, Select } from '@rymel/ui';
import type { SelectValueType } from '@/types/elementField.types';
import { newOption, type DraftField, type DraftOption } from './fieldDraft';

const VALUE_TYPE_OPTIONS: { label: string; value: SelectValueType }[] = [
  { label: 'Número', value: 'number' },
  { label: 'Texto', value: 'string' },
];

interface OptionsEditorProps {
  draft: DraftField;
  onChange: (draft: DraftField) => void;
  /** Mensaje de un atributo exacto: `options`, `options[1].label`, `valueType`. */
  errorAt: (attribute: string) => string | undefined;
}

/**
 * Opciones de un campo de selección (change `element-field-select`): lo que
 * ve el usuario y el valor que se guarda, que es el que va a la referencia SAP.
 */
export const OptionsEditor = ({ draft, onChange, errorAt }: OptionsEditorProps) => {
  const setOptions = (options: DraftOption[]) => {
    const keepsDefault = options.some((option) => option.value.trim() === draft.value.trim());
    onChange({ ...draft, options, value: keepsDefault ? draft.value : '' });
  };
  const edit = (uid: string, changes: Partial<DraftOption>) =>
    setOptions(draft.options.map((option) => (option.uid === uid ? { ...option, ...changes } : option)));
  const move = (index: number, delta: number) => {
    const next = [...draft.options];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    setOptions(next);
  };

  return (
    <fieldset className="space-y-4 rounded-2xl border border-gray-200 p-4">
      <legend className="px-1 text-sm font-semibold text-gray-900">Opciones</legend>

      <Field
        label="Tipo del valor"
        error={errorAt('valueType')}
        hint="Número si el valor se usa en fórmulas, como Fases; texto si es un código, como CT"
        className="max-w-sm"
      >
        <Select
          options={VALUE_TYPE_OPTIONS}
          value={draft.valueType}
          onChange={(valueType) => valueType && onChange({ ...draft, valueType })}
          searchable={false}
          clearable={false}
          aria-label="Tipo del valor"
        />
      </Field>

      {draft.options.length > 0 && (
        <ol className="m-0 list-none space-y-3 p-0" aria-label="Lista de opciones">
          {draft.options.map((option, index) => {
            const name = option.label.trim() || `opción ${index + 1}`;
            const labelError = errorAt(`options[${index}].label`);
            const valueError = errorAt(`options[${index}].value`);
            return (
              <li key={option.uid} className="grid items-start gap-x-3 gap-y-2 [&>label>span:first-child:has(.sr-only)]:hidden sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
                <Field
                  label={index === 0 ? 'Lo que ve el usuario' : <span className="sr-only">Etiqueta</span>}
                  error={labelError}
                >
                  <Input
                    value={option.label}
                    maxLength={100}
                    placeholder="Ej: 1 · Monofásico"
                    invalid={!!labelError}
                    aria-label={`Etiqueta de ${name}`}
                    onChange={(event) => edit(option.uid, { label: event.target.value })}
                  />
                </Field>
                <Field
                  label={index === 0 ? 'Valor que se guarda' : <span className="sr-only">Valor</span>}
                  error={valueError}
                >
                  <Input
                    value={option.value}
                    mono
                    maxLength={50}
                    inputMode={draft.valueType === 'number' ? 'decimal' : undefined}
                    placeholder={draft.valueType === 'number' ? 'Ej: 1' : 'Ej: CT'}
                    invalid={!!valueError}
                    aria-label={`Valor de ${name}`}
                    onChange={(event) => edit(option.uid, { value: event.target.value })}
                  />
                </Field>
                <div className={`flex gap-1 ${index === 0 ? 'sm:mt-7' : ''}`}>
                  <IconButton label={`Subir ${name}`} disabled={index === 0} onClick={() => move(index, -1)}>
                    <IconArrowUp className="h-4 w-4" />
                  </IconButton>
                  <IconButton
                    label={`Bajar ${name}`}
                    disabled={index === draft.options.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <IconArrowDown className="h-4 w-4" />
                  </IconButton>
                  <IconButton
                    label={`Quitar ${name}`}
                    tone="danger"
                    onClick={() => setOptions(draft.options.filter((other) => other.uid !== option.uid))}
                  >
                    <IconTrash className="h-4 w-4" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {errorAt('options') && <p className="m-0 text-sm text-red-600">{errorAt('options')}</p>}

      <UIButton
        variant="secondary"
        icon={<IconPlus className="h-4 w-4" />}
        onClick={() => setOptions([...draft.options, newOption()])}
      >
        Agregar opción
      </UIButton>
    </fieldset>
  );
};
