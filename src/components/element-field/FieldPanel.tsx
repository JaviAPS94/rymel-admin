import { useState } from 'react';
import { Card, Checkbox, Field, Input, Notice, Select } from '@rymel/ui';
import type { ElementFieldType } from '@/types/elementField.types';
import { AllowedValuesInput } from './AllowedValuesInput';
import { OptionsEditor } from './OptionsEditor';
import { hasValidations, messageFor, withType, type DraftField, type DraftValidations } from './fieldDraft';

interface FieldPanelProps {
  draft: DraftField;
  onChange: (draft: DraftField) => void;
  /** Problemas de este campo, con su atributo (`validations.range`). */
  problems?: { attribute: string; message: string }[];
}

const TYPE_OPTIONS: { label: string; value: ElementFieldType }[] = [
  { label: 'Número', value: 'number' },
  { label: 'Texto', value: 'string' },
  { label: 'Selección', value: 'select' },
];

const TYPE_NAME: Record<ElementFieldType, string> = {
  number: 'número',
  string: 'texto',
  select: 'selección',
};

/** Prueba del patrón en vivo, como lo evalúa el cliente. */
const PatternTester = ({ pattern }: { pattern: string }) => {
  const [sample, setSample] = useState('');
  let result: 'ok' | 'no' | 'invalid' | null = null;
  if (pattern && sample) {
    try {
      result = new RegExp(pattern).test(sample) ? 'ok' : 'no';
    } catch {
      result = 'invalid';
    }
  }
  return (
    <Field
      label="Probar el patrón"
      hint={
        result === 'ok'
          ? '✓ El valor cumple el patrón'
          : result === 'no'
            ? '✕ El valor no cumple el patrón'
            : 'Escribe un valor de ejemplo'
      }
    >
      <Input
        value={sample}
        mono
        placeholder="Ej: DYn5"
        onChange={(event) => setSample(event.target.value)}
      />
    </Field>
  );
};

/** Formulario de un campo: datos y validaciones según su tipo. */
export const FieldPanel = ({ draft, onChange, problems }: FieldPanelProps) => {
  const [typeNotice, setTypeNotice] = useState<string | null>(null);
  const error = (attribute: string) => messageFor(problems, attribute);
  const setV = (changes: Partial<DraftValidations>) =>
    onChange({ ...draft, v: { ...draft.v, ...changes } });
  const isNumber = draft.type === 'number';
  const isSelect = draft.type === 'select';
  const general = problems?.filter((p) => p.attribute === '' || p.attribute === 'validations');
  const exactError = (attribute: string) =>
    problems
      ?.filter((p) => p.attribute === attribute)
      .map((p) => p.message)
      .join(' ') || undefined;

  const changeType = (type: ElementFieldType | undefined) => {
    if (!type || type === draft.type) return;
    if (type === 'select') {
      setTypeNotice(
        draft.v.group.length
          ? 'Los valores permitidos pasaron a ser opciones: escribe lo que verá el usuario en cada una.'
          : hasValidations(draft)
            ? `Se quitaron las validaciones de ${TYPE_NAME[draft.type]}: una selección solo acepta sus opciones.`
            : null,
      );
    } else {
      setTypeNotice(
        hasValidations(draft) || draft.value
          ? `Se quitaron ${isSelect ? 'las opciones' : 'las validaciones'} y el valor por defecto de ${TYPE_NAME[draft.type]}.`
          : null,
      );
    }
    onChange(withType(draft, type));
  };

  return (
    <Card as="section" className="space-y-5" aria-label={`Campo ${draft.label || draft.key}`}>
      {/* En pantallas grandes, los cuatro datos en una fila en vez de estirarlos. */}
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <Field label="Etiqueta" error={error('label')} hint="Lo que lee el cliente sobre el input">
          <Input
            value={draft.label}
            maxLength={100}
            invalid={!!error('label')}
            onChange={(event) => onChange({ ...draft, label: event.target.value })}
          />
        </Field>
        <Field
          label="Clave"
          error={error('key')}
          hint="La usan la referencia SAP, la descripción y las plantillas"
        >
          <Input
            value={draft.key}
            mono
            maxLength={50}
            invalid={!!error('key')}
            onChange={(event) => onChange({ ...draft, key: event.target.value })}
          />
        </Field>
        <Field label="Tipo" error={error('type')}>
          <Select
            options={TYPE_OPTIONS}
            value={draft.type}
            onChange={changeType}
            searchable={false}
            clearable={false}
            aria-label="Tipo"
          />
        </Field>
        <Field
          label="Valor por defecto"
          error={error('value')}
          hint="Opcional. El cliente lo muestra ya cargado al crear un elemento"
        >
          {isSelect ? (
            <Select
              options={draft.options
                .filter((option) => option.value.trim())
                .map((option) => ({ label: option.label || option.value, value: option.value.trim() }))}
              value={draft.value || null}
              onChange={(value) => onChange({ ...draft, value: value ?? '' })}
              placeholder="Sin valor por defecto"
              searchable={false}
              invalid={!!error('value')}
              aria-label="Valor por defecto"
            />
          ) : (
            <Input
              value={draft.value}
              inputMode={isNumber ? 'decimal' : undefined}
              invalid={!!error('value')}
              onChange={(event) => onChange({ ...draft, value: event.target.value })}
            />
          )}
        </Field>
      </div>

      <Field label="Ayuda" error={error('descriptionInfo')} hint="Se muestra junto al input">
        <Input
          value={draft.descriptionInfo}
          maxLength={255}
          invalid={!!error('descriptionInfo')}
          onChange={(event) => onChange({ ...draft, descriptionInfo: event.target.value })}
        />
      </Field>

      <Checkbox
        label="Va en la referencia SAP"
        checked={draft.sapReference}
        onCheckedChange={(checked) => onChange({ ...draft, sapReference: checked })}
      />

      {typeNotice && (
        <Notice tone="warning" onClose={() => setTypeNotice(null)}>
          {typeNotice}
        </Notice>
      )}

      {isSelect ? (
        <OptionsEditor draft={draft} onChange={onChange} errorAt={exactError} />
      ) : (
      <fieldset className="space-y-4 rounded-2xl border border-gray-200 p-4">
        <legend className="px-1 text-sm font-semibold text-gray-900">
          Validaciones de {isNumber ? 'número' : 'texto'}
        </legend>

        {isNumber ? (
          <>
            <div className="flex flex-wrap gap-5">
              <Checkbox
                label="Solo positivos"
                checked={draft.v.positives}
                onCheckedChange={(checked) => setV({ positives: checked })}
              />
              <Checkbox
                label="Solo negativos"
                checked={draft.v.negatives}
                onCheckedChange={(checked) => setV({ negatives: checked })}
              />
              <Checkbox
                label="Solo enteros"
                checked={draft.v.integer}
                onCheckedChange={(checked) => setV({ integer: checked })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Decimales máximos" error={error('validations.decimalsNumber')}>
                <Input
                  value={draft.v.decimalsNumber}
                  inputMode="numeric"
                  invalid={!!error('validations.decimalsNumber')}
                  onChange={(event) => setV({ decimalsNumber: event.target.value })}
                />
              </Field>
              <Field label="Mínimo" error={error('validations.range')}>
                <Input
                  value={draft.v.rangeMin}
                  inputMode="decimal"
                  invalid={!!error('validations.range')}
                  onChange={(event) => setV({ rangeMin: event.target.value })}
                />
              </Field>
              <Field label="Máximo">
                <Input
                  value={draft.v.rangeMax}
                  inputMode="decimal"
                  invalid={!!error('validations.range')}
                  onChange={(event) => setV({ rangeMax: event.target.value })}
                />
              </Field>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mínimo de caracteres" error={error('validations.minLength')}>
                <Input
                  value={draft.v.minLength}
                  inputMode="numeric"
                  invalid={!!error('validations.minLength')}
                  onChange={(event) => setV({ minLength: event.target.value })}
                />
              </Field>
              <Field label="Máximo de caracteres" error={error('validations.maxLength')}>
                <Input
                  value={draft.v.maxLength}
                  inputMode="numeric"
                  invalid={!!error('validations.maxLength')}
                  onChange={(event) => setV({ maxLength: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Patrón (expresión regular)"
                error={error('validations.pattern')}
                hint="Ej: ^[A-Z]{2}[a-z]{1,2}\d+$"
              >
                <Input
                  value={draft.v.pattern}
                  mono
                  maxLength={200}
                  invalid={!!error('validations.pattern')}
                  onChange={(event) => setV({ pattern: event.target.value })}
                />
              </Field>
              <PatternTester pattern={draft.v.pattern} />
            </div>
          </>
        )}

        <Field
          label="Valores permitidos"
          error={error('validations.group')}
          hint="Si hay alguno, el cliente solo acepta esos"
        >
          <AllowedValuesInput
            values={draft.v.group}
            numeric={isNumber}
            invalid={!!error('validations.group')}
            aria-label="Valores permitidos"
            onChange={(group) => setV({ group })}
          />
        </Field>
      </fieldset>
      )}

      {general && general.length > 0 && (
        <Notice tone="danger">{general.map((p) => p.message).join(' ')}</Notice>
      )}
    </Card>
  );
};
