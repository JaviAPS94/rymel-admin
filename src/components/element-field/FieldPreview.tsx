import { useState } from 'react';
import { Card, Field, Input, Select } from '@rymel/ui';
import type { ElementFieldDefinition } from '@/types/elementField.types';
import { previewMessage } from '@/utils/elementFieldPreview';
import { toRaw, type DraftField } from './fieldDraft';

/**
 * Los inputs como los verá el cliente al crear un elemento, en el mismo orden
 * y con los mismos mensajes, para probar las validaciones antes de guardar.
 */
export const FieldPreview = ({ drafts }: { drafts: DraftField[] }) => {
  const [typed, setTyped] = useState<Record<string, string>>({});

  return (
    <Card as="section" className="space-y-4" aria-label="Vista previa del cliente">
      <div>
        <h2 className="text-base font-semibold text-gray-900">Vista previa del cliente</h2>
        <p className="text-sm text-gray-600">
          Así se piden los datos al agregar un elemento a una norma. Escribe para probar las
          validaciones.
        </p>
      </div>
      {drafts.length === 0 ? (
        <p className="text-sm text-gray-600">Sin campos.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {drafts.map((draft) => {
            const field = toRaw(draft) as unknown as ElementFieldDefinition;
            const value = typed[draft.uid] ?? draft.value;
            const touched = draft.uid in typed;
            const message = touched ? previewMessage(field, value) : '';
            return (
              <Field
                key={draft.uid}
                label={draft.label || draft.key}
                hint={draft.descriptionInfo || undefined}
                error={message || undefined}
              >
                {draft.type === 'select' ? (
                  <Select
                    options={draft.options
                      .filter((option) => option.value.trim())
                      .map((option) => ({
                        label: option.label || option.value,
                        value: option.value.trim(),
                      }))}
                    value={value || null}
                    onChange={(chosen) =>
                      setTyped((current) => ({ ...current, [draft.uid]: chosen ?? '' }))
                    }
                    placeholder="Elige una opción"
                    searchable={false}
                    invalid={!!message}
                    aria-label={`Vista previa: ${draft.label || draft.key}`}
                  />
                ) : (
                  <Input
                    value={value}
                    inputMode={draft.type === 'number' ? 'decimal' : undefined}
                    invalid={!!message}
                    aria-label={`Vista previa: ${draft.label || draft.key}`}
                    onChange={(event) =>
                      setTyped((current) => ({ ...current, [draft.uid]: event.target.value }))
                    }
                  />
                )}
              </Field>
            );
          })}
        </div>
      )}
    </Card>
  );
};
