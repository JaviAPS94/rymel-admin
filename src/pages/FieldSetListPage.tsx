import { useState, type FormEvent } from 'react';
import { useLocation } from 'wouter';
import { IconChevronRight, IconCopy, IconForms, IconPlus, IconTrash } from '@tabler/icons-react';
import {
  Button as UIButton,
  EmptyState,
  Field,
  IconButton,
  Input,
  Notice,
  Page,
  PageHeader,
  TableCard,
  TitleCell,
} from '@rymel/ui';
import { Layout } from '@components/Layout';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import {
  useCreateFieldSet,
  useDuplicateFieldSet,
  useFieldSets,
  useRemoveFieldSet,
} from '@hooks/useElementFieldSets';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { plural } from '@/utils/listing';
import type { FieldAdminItem } from '@/types/typeSubtype.types';

const subTypesLabel = (count: number) => plural(count, 'subtipo', 'subtipos');
const keysLabel = (count: number) => plural(count, 'clave', 'claves');

const CreateFieldSetModal = ({ onClose }: { onClose: () => void }) => {
  const [, navigate] = useLocation();
  const create = useCreateFieldSet();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    create.mutate(
      { name: name.trim(), fields: [] },
      {
        onSuccess: (created) => navigate(`/fields/${created.id}`),
        onError: (err) => setError(apiErrorMessage(err, 'No se pudo crear el conjunto')),
      },
    );
  };

  return (
    <Modal isOpen onClose={onClose} title="Nuevo conjunto de campos">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nombre" error={error}>
          <Input
            value={name}
            maxLength={100}
            placeholder="Ej: Transformador seco"
            onChange={(event) => {
              setName(event.target.value);
              setError(undefined);
            }}
          />
        </Field>
        <p className="text-sm text-gray-600">Después agregas sus campos en el editor.</p>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button type="submit" variant="primary" className="flex-1" isLoading={create.isPending}>
            Crear
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const RemoveFieldSetDialog = ({ item, onClose }: { item: FieldAdminItem; onClose: () => void }) => {
  const remove = useRemoveFieldSet();
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal isOpen onClose={onClose} title="Borrar conjunto de campos">
      <div className="space-y-4">
        <p className="text-sm text-gray-700">
          ¿Borrar <strong>{item.name}</strong>? Ya no se podrá asignar a subtipos. Los elementos
          existentes conservan sus valores.
        </p>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            className="flex-1"
            isLoading={remove.isPending}
            onClick={() =>
              remove.mutate(item.id, {
                onSuccess: onClose,
                onError: (err) => setError(apiErrorMessage(err, 'No se pudo borrar')),
              })
            }
          >
            Borrar
          </Button>
        </div>
      </div>
    </Modal>
  );
};

/**
 * Conjuntos de campos del elemento: los inputs que el cliente pide al agregar
 * un elemento a una norma. Cada subtipo usa uno.
 */
export const FieldSetListPage = () => {
  const [, navigate] = useLocation();
  const { data, isLoading, error } = useFieldSets();
  const duplicate = useDuplicateFieldSet();
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<FieldAdminItem | null>(null);

  const sets = data ?? [];
  const open = (item: FieldAdminItem) => navigate(`/fields/${item.id}`);

  return (
    <Layout bare>
      <PageHeader
        eyebrow="Especificaciones técnicas"
        title="Campos del elemento"
        description={
          <>
            <strong>Total: {plural(sets.length, 'conjunto', 'conjuntos')}</strong> · los datos que
            el cliente pide al agregar un elemento a una norma. Cada subtipo usa un conjunto.
          </>
        }
        actions={
          <UIButton
            variant="light"
            size="lg"
            icon={<IconPlus className="h-[18px] w-[18px]" />}
            onClick={() => setCreating(true)}
          >
            Nuevo conjunto
          </UIButton>
        }
      />

      <Page>
        {isLoading ? (
          <p className="text-sm text-gray-600">Cargando…</p>
        ) : error ? (
          <EmptyState tone="error" title="Error al cargar los campos" />
        ) : (
          <TableCard aria-label="Conjuntos de campos" minWidth={720}>
            <table className="rm-table">
              <thead>
                <tr>
                  <th>Conjunto</th>
                  <th>Claves</th>
                  <th>Subtipos</th>
                  <th>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sets.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-gray-600">
                      No hay conjuntos de campos aún
                    </td>
                  </tr>
                )}
                {sets.map((item) => (
                  <tr key={item.id} className="cursor-pointer" onClick={() => open(item)}>
                    <td>
                      <TitleCell
                        icon={<IconForms className="h-[18px] w-[18px]" />}
                        title={item.name}
                        code={keysLabel(item.keys.length)}
                      />
                    </td>
                    <td className="max-w-[320px] truncate font-mono text-sm text-gray-700">
                      {item.keys.join(', ') || '—'}
                    </td>
                    <td className="text-gray-700">{subTypesLabel(item.subTypeCount)}</td>
                    <td data-align="right">
                      <div
                        className="flex items-center justify-end gap-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <IconButton
                          label={`Duplicar ${item.name}`}
                          onClick={() => duplicate.mutate(item.id)}
                        >
                          <IconCopy className="h-[18px] w-[18px]" />
                        </IconButton>
                        <span
                          title={
                            item.subTypeCount > 0
                              ? `Lo usan ${subTypesLabel(item.subTypeCount)}; asígnales otro conjunto antes`
                              : undefined
                          }
                        >
                          <IconButton
                            label={`Borrar ${item.name}`}
                            tone="danger"
                            disabled={item.subTypeCount > 0}
                            onClick={() => setRemoving(item)}
                          >
                            <IconTrash className="h-[18px] w-[18px]" />
                          </IconButton>
                        </span>
                        <IconButton label={`Editar campos de ${item.name}`} onClick={() => open(item)}>
                          <IconChevronRight className="h-[18px] w-[18px]" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
      </Page>

      {creating && <CreateFieldSetModal onClose={() => setCreating(false)} />}
      {removing && <RemoveFieldSetDialog item={removing} onClose={() => setRemoving(null)} />}
    </Layout>
  );
};
