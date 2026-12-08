import { useState, type FormEvent } from 'react';
import { Field, Input, Notice } from '@rymel/ui';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import { useCreateProductType, useUpdateProductType } from '@hooks/useTypeSubtypes';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { codeError, suggestCode } from '@/utils/catalogCode';
import type { ProductTypeAdminItem } from '@/types/typeSubtype.types';
import { useSuggestedCode } from '@hooks/useSuggestedCode';
import { CatalogCodeField } from './CatalogCodeField';

interface ProductTypeFormModalProps {
  /** Ausente al crear. */
  type?: ProductTypeAdminItem;
  /** Todos los tipos, borrados incluidos: sus códigos están tomados. */
  types: ProductTypeAdminItem[];
  onClose: () => void;
}

const statusOf = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } })?.response?.status;

export const ProductTypeFormModal = ({ type, types, onClose }: ProductTypeFormModalProps) => {
  const createMutation = useCreateProductType();
  const updateMutation = useUpdateProductType();
  const isEditing = !!type;

  const others = types.filter((other) => other.id !== type?.id);
  const [name, setName] = useState(type?.name ?? '');
  const suggestion = suggestCode(name, [], others.map((other) => other.code));
  const { code, isManual, setManual, resuggest } = useSuggestedCode(type?.code, suggestion);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<{ code?: string; form?: string }>({});

  const owner = others.find((other) => other.code === code);
  const localCodeError = codeError(
    code,
    owner && { label: owner.name, deleted: !!owner.deletedAt },
  );
  // El código repetido se avisa al escribir; el resto, al intentar guardar.
  const shownCodeError = serverError.code ?? (submitted || owner ? localCodeError : undefined);
  const nameError = submitted && !name.trim() ? 'El nombre es obligatorio' : undefined;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError({});
    if (!name.trim() || localCodeError) return;

    const data = { name: name.trim(), code };
    const options = {
      onSuccess: onClose,
      onError: (error: unknown) => {
        const message = apiErrorMessage(
          error,
          isEditing ? 'Error al actualizar el tipo' : 'Error al crear el tipo',
        );
        setServerError(statusOf(error) === 409 ? { code: message } : { form: message });
      },
    };
    if (type) updateMutation.mutate({ id: type.id, data }, options);
    else createMutation.mutate(data, options);
  };

  return (
    <Modal isOpen={true} onClose={onClose} title={isEditing ? 'Editar tipo' : 'Nuevo tipo'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Nombre" error={nameError}>
          <Input
            value={name}
            maxLength={255}
            placeholder="Ej: Transformador"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

        <CatalogCodeField
          code={code}
          isManual={isManual}
          suggestion={suggestion}
          onChange={(value) => {
            setServerError({});
            setManual(value);
          }}
          onResuggest={resuggest}
          error={shownCodeError}
        />

        {serverError.form && <Notice tone="danger">{serverError.form}</Notice>}

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            isLoading={createMutation.isPending || updateMutation.isPending}
          >
            {isEditing ? 'Actualizar' : 'Crear'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
