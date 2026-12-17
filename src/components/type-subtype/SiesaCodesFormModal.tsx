import { useState, type FormEvent } from 'react';
import { Field, Input, Notice } from '@rymel/ui';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import { useUpdateProductType } from '@hooks/useTypeSubtypes';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { SIESA_CODE_FIELDS, siesaCodeError, type SiesaCodeKey } from '@/utils/siesaCodes';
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
  const [values, setValues] = useState<Values>(() => ({
    siesaInventoryType: type.siesaInventoryType ?? '',
    siesaInventoryUnit: type.siesaInventoryUnit ?? '',
    siesaSerialConfig: type.siesaSerialConfig ?? '',
  }));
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
    const data: SiesaCodes = {
      siesaInventoryType: values.siesaInventoryType.trim() || null,
      siesaInventoryUnit: values.siesaInventoryUnit.trim() || null,
      siesaSerialConfig: values.siesaSerialConfig.trim() || null,
    };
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
    <Modal isOpen={true} onClose={onClose} title={`Códigos de Siesa · ${type.name}`}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {SIESA_CODE_FIELDS.map((field) => (
          <Field
            key={field.key}
            label={field.label}
            hint={field.hint}
            error={serverErrors[field.key] ?? localErrors[field.key]}
          >
            <Input
              mono
              value={values[field.key]}
              placeholder={field.placeholder}
              onChange={(event) => {
                const value = event.target.value;
                setServerErrors((current) => ({ ...current, [field.key]: undefined }));
                setValues((current) => ({ ...current, [field.key]: value }));
              }}
            />
          </Field>
        ))}

        <p className="text-sm text-gray-600">
          Escríbelos tal como existen en Siesa. Deja un campo vacío para quitar el código.
        </p>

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
