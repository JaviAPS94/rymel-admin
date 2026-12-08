import { useState } from 'react';
import { IconAlertTriangle } from '@tabler/icons-react';
import { Notice } from '@rymel/ui';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import {
  useRemoveProductType,
  useRemoveSubType,
  useRestoreProductType,
  useRestoreSubType,
} from '@hooks/useTypeSubtypes';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { plural } from '@/utils/listing';
import type { ProductTypeAdminItem, SubTypeAdminItem } from '@/types/typeSubtype.types';

export type CatalogChange =
  | { kind: 'type'; action: 'delete' | 'restore'; item: ProductTypeAdminItem }
  | { kind: 'subtype'; action: 'delete' | 'restore'; item: SubTypeAdminItem };

interface CatalogChangeDialogProps {
  change: CatalogChange;
  onClose: () => void;
  onDone?: () => void;
}

/** Confirmación de borrar o restaurar un tipo o un subtipo. */
export const CatalogChangeDialog = ({ change, onClose, onDone }: CatalogChangeDialogProps) => {
  const removeType = useRemoveProductType();
  const restoreType = useRestoreProductType();
  const removeSubType = useRemoveSubType();
  const restoreSubType = useRestoreSubType();
  const [error, setError] = useState<string | null>(null);

  const isDelete = change.action === 'delete';
  const mutation =
    change.kind === 'type'
      ? isDelete
        ? removeType
        : restoreType
      : isDelete
        ? removeSubType
        : restoreSubType;

  const confirm = () => {
    setError(null);
    mutation.mutate(change.item.id, {
      onSuccess: () => {
        onDone?.();
        onClose();
      },
      onError: (err) =>
        setError(apiErrorMessage(err, isDelete ? 'No se pudo borrar' : 'No se pudo restaurar')),
    });
  };

  const verb = isDelete ? 'Borrar' : 'Restaurar';
  const elementCount = change.kind === 'subtype' ? change.item.elementCount : 0;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${verb} ${change.kind === 'type' ? 'tipo' : 'subtipo'}`}
    >
      <div className="space-y-4">
        <p className="text-gray-600">
          ¿{verb} <strong>{change.item.name}</strong> (
          <span className="font-mono">{change.item.code}</span>)?
        </p>
        {isDelete && elementCount > 0 && (
          <Notice tone="warning" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            {plural(elementCount, 'elemento', 'elementos')} lo siguen usando y lo conservan. Deja de
            ofrecerse para elementos nuevos, y <strong>{change.item.code}</strong> queda reservado:
            no podrá usarlo otro subtipo.
          </Notice>
        )}
        {isDelete && elementCount === 0 && (
          <p className="text-sm text-gray-600">
            Deja de ofrecerse en el cliente. El código{' '}
            <span className="font-mono">{change.item.code}</span> queda reservado y se puede
            restaurar con «Mostrar borrados».
          </p>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button
            variant={isDelete ? 'danger' : 'primary'}
            onClick={confirm}
            isLoading={mutation.isPending}
            className="flex-1"
          >
            {verb}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
