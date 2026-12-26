import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { Field, Input, Notice, Select } from '@rymel/ui';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import { useCreateSubType, useUpdateSubType } from '@hooks/useTypeSubtypes';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { codeError, prefixSibling, suggestCode } from '@/utils/catalogCode';
import type {
  DesignTypeOption,
  FieldAdminItem,
  ProductTypeAdminItem,
  SubTypeAdminItem,
} from '@/types/typeSubtype.types';
import { useSuggestedCode } from '@hooks/useSuggestedCode';
import { CatalogCodeField } from './CatalogCodeField';

interface SubTypeFormModalProps {
  /** Ausente al crear. */
  subType?: SubTypeAdminItem;
  /** El tipo del subtipo: el de la pantalla de detalle. No cambia. */
  type: ProductTypeAdminItem;
  /** Todos los subtipos de todos los tipos, borrados incluidos. */
  subTypes: SubTypeAdminItem[];
  fields: FieldAdminItem[];
  designTypes: DesignTypeOption[];
  onClose: () => void;
}

const statusOf = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } })?.response?.status;

/** El campo que más usan los subtipos activos del tipo. */
const mostUsedField = (siblings: SubTypeAdminItem[]): number | null => {
  const count = new Map<number, number>();
  for (const sibling of siblings) {
    if (sibling.fieldId == null || sibling.deletedAt) continue;
    count.set(sibling.fieldId, (count.get(sibling.fieldId) ?? 0) + 1);
  }
  let best: number | null = null;
  for (const [id, n] of count) if (best === null || n > count.get(best)!) best = id;
  return best;
};

const fieldLabel = (field: FieldAdminItem): string =>
  `${field.name ?? `Campo ${field.id}`} · ${field.keys.length} claves · ` +
  (field.subTypeCount === 1 ? '1 subtipo' : `${field.subTypeCount} subtipos`);

export const SubTypeFormModal = ({
  subType,
  type,
  subTypes,
  fields,
  designTypes,
  onClose,
}: SubTypeFormModalProps) => {
  const createMutation = useCreateSubType();
  const updateMutation = useUpdateSubType();
  const isEditing = !!subType;
  const lockedBy = subType?.codeLocked ? subType.elementCount : undefined;

  const others = subTypes.filter((other) => other.id !== subType?.id);
  const siblings = others.filter((other) => other.typeId === type.id);
  const activeSiblings = siblings.filter((sibling) => !sibling.deletedAt);

  const [name, setName] = useState(subType?.name ?? '');
  const suggestion = suggestCode(name, siblings, others.map((other) => other.code));
  const { code, isManual, setManual, resuggest } = useSuggestedCode(subType?.code, suggestion);

  // Al crear, el campo sigue al más usado del tipo hasta que se elija a mano.
  const [manualField, setManualField] = useState<number | null | undefined>(
    subType ? subType.fieldId : undefined,
  );
  const fieldId =
    manualField !== undefined ? manualField : (mostUsedField(siblings) ?? fields[0]?.id ?? null);
  // Al crear, el tipo de diseño sigue al hermano prefijo hasta que se elija a mano.
  const [manualDesignType, setManualDesignType] = useState<number | null | undefined>(
    subType ? subType.designTypeId : undefined,
  );
  const designTypeId =
    manualDesignType !== undefined
      ? manualDesignType
      : (prefixSibling(name, activeSiblings)?.designTypeId ?? null);

  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<{ code?: string; form?: string }>({});

  const owner = lockedBy ? undefined : others.find((other) => other.code === code);
  const localCodeError = lockedBy
    ? undefined
    : codeError(code, owner && { label: owner.name, deleted: !!owner.deletedAt });
  const shownCodeError = serverError.code ?? (submitted || owner ? localCodeError : undefined);
  const nameError = submitted && !name.trim() ? 'El nombre es obligatorio' : undefined;
  const fieldError = submitted && fieldId == null ? 'Elige el campo' : undefined;
  const designTypeError = submitted && designTypeId == null ? 'Elige el tipo de diseño' : undefined;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError({});
    if (!name.trim() || localCodeError || fieldId == null || designTypeId == null) return;

    const options = {
      onSuccess: onClose,
      onError: (error: unknown) => {
        const message = apiErrorMessage(
          error,
          isEditing ? 'Error al actualizar el subtipo' : 'Error al crear el subtipo',
        );
        setServerError(statusOf(error) === 409 ? { code: message } : { form: message });
      },
    };
    if (subType) {
      // Bloqueado: no se mandan código ni campo, que el back rechazaría.
      const data = lockedBy
        ? { name: name.trim(), designTypeId }
        : { name: name.trim(), code, fieldId, designTypeId };
      updateMutation.mutate({ id: subType.id, data }, options);
    } else {
      createMutation.mutate(
        { name: name.trim(), code, typeId: type.id, fieldId, designTypeId },
        options,
      );
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isEditing ? `Editar subtipo de ${type.name}` : `Nuevo subtipo de ${type.name}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Nombre" error={nameError}>
          <Input
            value={name}
            maxLength={255}
            placeholder="Ej: Pedestal Radial Antifraude"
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
          lockedBy={lockedBy}
        />

        <Field
          label="Tipo de diseño"
          error={designTypeError}
          hint={
            !isEditing && manualDesignType === undefined && designTypeId != null
              ? 'Tomado del subtipo cuyo nombre comienza igual.'
              : undefined
          }
        >
          <Select
            aria-label="Tipo de diseño"
            options={designTypes.map((designType) => ({
              value: designType.id,
              label: designType.name,
            }))}
            value={designTypeId}
            onChange={(value) => setManualDesignType(value ?? null)}
            placeholder="Elige el tipo de diseño"
            invalid={!!designTypeError}
            searchable={false}
          />
        </Field>

        <Field
          label="Campo"
          error={fieldError}
          hint={
            lockedBy
              ? 'Los valores de sus elementos usan las claves de este campo; no se puede cambiar.'
              : 'Las claves que piden los elementos de este subtipo.'
          }
        >
          <Select
            aria-label="Campo"
            options={fields.map((field) => ({ value: field.id, label: fieldLabel(field) }))}
            value={fieldId}
            onChange={(value) => setManualField(value ?? null)}
            placeholder="Elige el campo"
            invalid={!!fieldError}
            disabled={!!lockedBy}
            searchable={false}
            clearable={false}
          />
        </Field>
        {fieldId != null && (
          <Link
            href={`/fields/${fieldId}`}
            className="-mt-2 inline-block text-sm font-medium text-indigo-700 hover:underline"
          >
            Editar campos
          </Link>
        )}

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
