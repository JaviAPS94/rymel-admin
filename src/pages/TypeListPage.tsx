import { useState } from 'react';
import { useLocation } from 'wouter';
import {
  IconCategory,
  IconChevronRight,
  IconEdit,
  IconPlus,
  IconRestore,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import {
  Badge,
  Button as UIButton,
  Card as UICard,
  Checkbox,
  EmptyState,
  FilterField,
  IconButton,
  Input as UIInput,
  Page,
  PageHeader,
  Pagination as UIPagination,
  TableCard,
  TitleCell,
} from '@rymel/ui';
import { Layout } from '@components/Layout';
import { ProductTypeFormModal } from '@components/type-subtype/ProductTypeFormModal';
import {
  CatalogChangeDialog,
  type CatalogChange,
} from '@components/type-subtype/CatalogChangeDialog';
import { useProductTypes } from '@hooks/useTypeSubtypes';
import { fold, matchesTerm, PAGE_SIZE, paginate, plural } from '@/utils/listing';
import type { ProductTypeAdminItem } from '@/types/typeSubtype.types';

const subTypesLabel = (count: number) => plural(count, 'subtipo', 'subtipos');

/**
 * Tipos de producto. Cada uno se abre en su detalle (`/types/:id`), donde se
 * administran sus subtipos.
 */
export const TypeListPage = () => {
  const [, navigate] = useLocation();
  const { data, isLoading, error } = useProductTypes();

  const [search, setSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<ProductTypeAdminItem | null | undefined>();
  const [change, setChange] = useState<CatalogChange | null>(null);

  const types = data ?? [];
  const activeCount = types.filter((type) => !type.deletedAt).length;
  const term = fold(search.trim());
  const filtered = types.filter(
    (type) => (showDeleted || !type.deletedAt) && matchesTerm(term, type.name, type.code),
  );
  const { rows, totalPages, currentPage } = paginate(filtered, page);

  /** Cambiar un filtro vuelve a la página 1. */
  const filterWith =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  const open = (type: ProductTypeAdminItem) => navigate(`/types/${type.id}`);

  return (
    <Layout bare>
      <PageHeader
        eyebrow="Especificaciones técnicas"
        title="Tipos y subtipos"
        description={
          <>
            <strong>
              {term
                ? `${filtered.length} de ${plural(activeCount, 'tipo', 'tipos')}`
                : `Total: ${plural(activeCount, 'tipo', 'tipos')}`}
            </strong>{' '}
            · lo que el cliente ofrece al crear normas y elementos. Entra a un tipo para ver sus
            subtipos.
          </>
        }
        actions={
          <UIButton
            variant="light"
            size="lg"
            icon={<IconPlus className="h-[18px] w-[18px]" />}
            onClick={() => setEditing(null)}
          >
            Nuevo tipo
          </UIButton>
        }
      />

      <Page>
        <UICard as="div" role="search" className="flex flex-wrap items-end gap-3">
          <FilterField label="Buscar" className="max-w-md">
            <UIInput
              value={search}
              onChange={(event) => filterWith(setSearch)(event.target.value)}
              onClear={() => filterWith(setSearch)('')}
              placeholder="Nombre o código"
              aria-label="Buscar tipo por nombre o código"
              leftIcon={<IconSearch className="h-[18px] w-[18px]" />}
            />
          </FilterField>
          {/* Alto del input: el checkbox queda centrado con él. */}
          <div className="flex h-[46px] items-center">
            <Checkbox
              label="Mostrar borrados"
              checked={showDeleted}
              onCheckedChange={filterWith(setShowDeleted)}
            />
          </div>
        </UICard>

        {isLoading ? (
          <p className="text-sm text-gray-600">Cargando…</p>
        ) : error ? (
          <EmptyState tone="error" title="Error al cargar los tipos" />
        ) : (
          <TableCard
            aria-label="Tipos"
            minWidth={640}
            footer={
              totalPages > 1 ? (
                <UIPagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                />
              ) : undefined
            }
          >
            <table className="rm-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Subtipos activos</th>
                  <th>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-gray-600">
                      {term ? 'Ningún tipo coincide con la búsqueda' : 'No hay tipos creados aún'}
                    </td>
                  </tr>
                )}
                {rows.map((type) => (
                  <tr
                    key={type.id}
                    className={`cursor-pointer ${type.deletedAt ? 'opacity-60' : ''}`}
                    onClick={() => open(type)}
                  >
                    <td>
                      <TitleCell
                        icon={<IconCategory className="h-[18px] w-[18px]" />}
                        title={
                          <>
                            {type.name}
                            {type.deletedAt && (
                              <span className="ml-2">
                                <Badge tone="neutral">Borrado</Badge>
                              </span>
                            )}
                          </>
                        }
                        code={type.code}
                      />
                    </td>
                    <td className="text-gray-700">{subTypesLabel(type.subTypeCount)}</td>
                    <td data-align="right">
                      {/* Las acciones no abren la fila. */}
                      <div
                        className="flex items-center justify-end gap-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {type.deletedAt ? (
                          <IconButton
                            label={`Restaurar ${type.name}`}
                            onClick={() => setChange({ kind: 'type', action: 'restore', item: type })}
                          >
                            <IconRestore className="h-[18px] w-[18px]" />
                          </IconButton>
                        ) : (
                          <>
                            <IconButton label={`Editar ${type.name}`} onClick={() => setEditing(type)}>
                              <IconEdit className="h-[18px] w-[18px]" />
                            </IconButton>
                            <span
                              title={
                                type.subTypeCount > 0
                                  ? `Tiene ${subTypesLabel(type.subTypeCount)} activos; bórralos antes`
                                  : undefined
                              }
                            >
                              <IconButton
                                label={`Borrar ${type.name}`}
                                tone="danger"
                                disabled={type.subTypeCount > 0}
                                onClick={() => setChange({ kind: 'type', action: 'delete', item: type })}
                              >
                                <IconTrash className="h-[18px] w-[18px]" />
                              </IconButton>
                            </span>
                          </>
                        )}
                        <IconButton label={`Ver subtipos de ${type.name}`} onClick={() => open(type)}>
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

      {editing !== undefined && (
        <ProductTypeFormModal
          type={editing ?? undefined}
          types={types}
          onClose={() => setEditing(undefined)}
        />
      )}
      {change && <CatalogChangeDialog change={change} onClose={() => setChange(null)} />}
    </Layout>
  );
};
