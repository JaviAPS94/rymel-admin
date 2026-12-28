import { useState, type FormEvent } from 'react';
import { Field, Input, Notice } from '@rymel/ui';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import { useUpdateProductType } from '@hooks/useTypeSubtypes';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import {
  SIESA_CODE_FIELDS,
  SIESA_CODE_GROUPS,
  apiDefaultOf,
  siesaCodeError,
  type SiesaCodeKey,
} from '@/utils/siesaCodes';
import type { ProductTypeAdminItem, SiesaCodes } from '@/types/typeSubtype.types';

type Values = Record<SiesaCodeKey, string>;

const fieldErrorsOf = (error: unknown): Partial<Record<SiesaCodeKey, string>> => {
  const errors = (error as { response?: { data?: { errors?: Record<string, string[]> } } })
    ?.response?.data?.errors;
  if (!errors) return {};
  return Object.fromEntries(
    SIESA_CODE_FIELDS.filter((field) => errors[field.key]?.length).map((field) => [
      field.key,
      errors[field.key].join(' '),
    ]),
  );
};

export const SiesaCodesFormModal = ({
  type,
  onClose,
}: {
  type: ProductTypeAdminItem;
  onClose: () => void;
}) => {
  const updateMutation = useUpdateProductType();
  const [values, setValues] = useState<Values>(
    () =>
      Object.fromEntries(
        SIESA_CODE_FIELDS.map((field) => [field.key, type[field.key] ?? '']),
      ) as Values,
  );
  const [serverErrors, setServerErrors] = useState<Partial<Record<SiesaCodeKey, string>>>({});
  const [formError, setFormError] = useState<string>();

  const localErrors = Object.fromEntries(
    SIESA_CODE_FIELDS.map((field) => [field.key, siesaCodeError(field.key, values[field.key])]),
  ) as Record<SiesaCodeKey, string | undefined>;
  const hasLocalErrors = Object.values(localErrors).some(Boolean);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setServerErrors({});
    setFormError(undefined);
    if (hasLocalErrors) return;

    // Vacío = sin código: el back lo guarda como NULL.
    const data = Object.fromEntries(
      SIESA_CODE_FIELDS.map((field) => [field.key, values[field.key].trim() || null]),
    ) as unknown as SiesaCodes;
    updateMutation.mutate(
      { id: type.id, data },
      {
        onSuccess: onClose,
        onError: (error: unknown) => {
          const byField = fieldErrorsOf(error);
          if (Object.keys(byField).length > 0) setServerErrors(byField);
          else setFormError(apiErrorMessage(error, 'Error al guardar los códigos de Siesa'));
        },
      },
    );
  };

  return (
    <Modal isOpen={true} onClose={onClose} maxWidth="lg" title={`Siesa · ${type.name}`}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="text-sm text-gray-600">
          Escríbelos tal como existen en Siesa. Los opcionales se pueden dejar vacíos: la API pone
          su valor.
        </p>

        {SIESA_CODE_GROUPS.map((group) => (
          <div
            key={group.plan}
            role="group"
            aria-label={`Plano ${group.label}`}
            className="space-y-4 border-t border-gray-200 pt-5"
          >
            <h3 className="m-0 text-xs font-bold tracking-wide text-gray-500 uppercase">
              Plano {group.label}
            </h3>
            {group.fields.map((field) => (
              <Field
                key={field.key}
                label={field.required ? field.label : `${field.label} (opcional)`}
                hint={field.hint}
                error={serverErrors[field.key] ?? localErrors[field.key]}
              >
                <Input
                  mono
                  value={values[field.key]}
                  placeholder={
                    field.apiDefault
                      ? `Vacío: ${apiDefaultOf(field, values)}`
                      : field.placeholder
                  }
                  aria-label={field.label}
                  onChange={(event) => {
                    const value = event.target.value;
                    setServerErrors((current) => ({ ...current, [field.key]: undefined }));
                    setValues((current) => ({ ...current, [field.key]: value }));
                  }}
                />
              </Field>
            ))}
          </div>
        ))}

        {formError && <Notice tone="danger">{formError}</Notice>}

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            disabled={hasLocalErrors}
            isLoading={updateMutation.isPending}
          >
            Guardar
          </Button>
        </div>
      </form>
    </Modal>
  );
};
