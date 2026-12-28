import { useMemo, useState } from 'react';
import { useLocation, useParams } from 'wouter';
import {
  IconCategory,
  IconEdit,
  IconLock,
  IconPackage,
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
  HeaderChip,
  IconButton,
  Input as UIInput,
  Page,
  PageHeader,
  Pagination as UIPagination,
  TableCard,
  Tag,
} from '@rymel/ui';
import { Layout } from '@components/Layout';
import { ElementFormatCard } from '@components/element-format/ElementFormatCard';
import { ProductTypeFormModal } from '@components/type-subtype/ProductTypeFormModal';
import { SiesaCodesCard } from '@components/type-subtype/SiesaCodesCard';
import { SiesaCriteriaCard } from '@components/type-subtype/SiesaCriteriaCard';
import { SiesaTechnicalFieldsCard } from '@components/type-subtype/SiesaTechnicalFieldsCard';
import { SubTypeFormModal } from '@components/type-subtype/SubTypeFormModal';
import {
  CatalogChangeDialog,
  type CatalogChange,
} from '@components/type-subtype/CatalogChangeDialog';
import {
  useDesignTypeOptions,
  useElementFields,
  useProductTypes,
  useSubTypes,
} from '@hooks/useTypeSubtypes';
import { fold, matchesTerm, PAGE_SIZE, paginate, plural } from '@/utils/listing';
import type { SubTypeAdminItem } from '@/types/typeSubtype.types';

const BACK = { label: 'Tipos y subtipos', href: '/types' };
const elementsLabel = (count: number) => plural(count, 'elemento', 'elementos');
const accessoriesLabel = (count: number) => plural(count, 'accesorio', 'accesorios');
const subTypesLabel = (count: number) => plural(count, 'subtipo', 'subtipos');

/**
 * Un tipo de producto y sus subtipos. El código del subtipo va escrito en la
 * referencia SAP de cada elemento, así que se bloquea en cuanto un elemento lo
 * usa, y borrar no lo libera.
 */
export const TypeDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const typeId = Number(id);
  const [, navigate] = useLocation();

  const typesQuery = useProductTypes();
  const subTypesQuery = useSubTypes();
  const { data: fields = [] } = useElementFields();
  const { data: designTypes = [] } = useDesignTypeOptions();

  const [search, setSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [editingType, setEditingType] = useState(false);
  const [editingSubType, setEditingSubType] = useState<SubTypeAdminItem | null | undefined>();
  const [change, setChange] = useState<CatalogChange | null>(null);

  const allTypes = useMemo(() => typesQuery.data ?? [], [typesQuery.data]);
  // Todos los tipos: la sugerencia y la unicidad del código miran todos los códigos.
  const allSubTypes = useMemo(() => subTypesQuery.data ?? [], [subTypesQuery.data]);
  const type = allTypes.find((candidate) => candidate.id === typeId);
  const designTypeName = useMemo(
    () => new Map(designTypes.map((designType) => [designType.id, designType.name])),
    [designTypes],
  );

  const ownSubTypes = allSubTypes.filter((subType) => subType.typeId === typeId);
  const activeCount = ownSubTypes.filter((subType) => !subType.deletedAt).length;
  const term = fold(search.trim());
  const filtered = ownSubTypes.filter(
    (subType) =>
      (showDeleted || !subType.deletedAt) && matchesTerm(term, subType.name, subType.code),
  );
  const { rows, totalPages, currentPage } = paginate(filtered, page);

  /** Cambiar un filtro vuelve a la página 1. */
  const filterWith =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  if (typesQuery.isLoading || subTypesQuery.isLoading) {
    return (
      <Layout bare>
        <PageHeader back={BACK} title="Cargando tipo…" />
        <Page>
          <div className="h-40 animate-pulse rounded-[20px] border border-gray-200 bg-white" />
        </Page>
      </Layout>
    );
  }

  if (typesQuery.error || subTypesQuery.error || !type) {
    return (
      <Layout bare>
        <PageHeader back={BACK} title="No se encontró el tipo" />
        <Page>
          <EmptyState
            tone="error"
            title={type ? 'Error al cargar los subtipos' : `No existe el tipo ${id}`}
          />
        </Page>
      </Layout>
    );
  }

  const isDeleted = !!type.deletedAt;

  return (
    <Layout bare>
      <PageHeader
        icon={<IconCategory />}
        back={BACK}
        title={type.name}
        meta={
          <>
            <HeaderChip mono>{type.code}</HeaderChip>
            <HeaderChip>{subTypesLabel(activeCount)} activos</HeaderChip>
            {isDeleted && <HeaderChip>Borrado</HeaderChip>}
          </>
        }
        actions={
          isDeleted ? (
            <UIButton
              variant="outlineLight"
              icon={<IconRestore className="h-[18px] w-[18px]" />}
              onClick={() => setChange({ kind: 'type', action: 'restore', item: type })}
            >
              Restaurar tipo
            </UIButton>
          ) : (
            <div className="flex gap-2">
              <UIButton
                variant="outlineLight"
                icon={<IconEdit className="h-[18px] w-[18px]" />}
                onClick={() => setEditingType(true)}
              >
                Editar tipo
              </UIButton>
              <span
                title={
                  activeCount > 0
                    ? `Tiene ${subTypesLabel(activeCount)} activos; bórralos antes`
                    : undefined
                }
              >
                <UIButton
                  variant="outlineLight"
                  icon={<IconTrash className="h-[18px] w-[18px]" />}
                  disabled={activeCount > 0}
                  onClick={() => setChange({ kind: 'type', action: 'delete', item: type })}
                >
                  Borrar tipo
                </UIButton>
              </span>
            </div>
          )
        }
      />

      <Page>
        {!isDeleted && (
          <>
            <ElementFormatCard typeId={type.id} kind="SAP_REFERENCE" />
            <ElementFormatCard typeId={type.id} kind="DESCRIPTION" />
            <SiesaCodesCard type={type} />
            <SiesaCriteriaCard typeId={type.id} />
            <SiesaTechnicalFieldsCard typeId={type.id} />
          </>
        )}

        <UICard as="div" role="search" className="flex flex-wrap items-end gap-3">
          <FilterField label="Buscar" className="max-w-md">
            <UIInput
              value={search}
              onChange={(event) => filterWith(setSearch)(event.target.value)}
              onClear={() => filterWith(setSearch)('')}
              placeholder="Nombre o código"
              aria-label="Buscar subtipo por nombre o código"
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
          <div className="ml-auto">
            <span title={isDeleted ? 'Restaura el tipo para agregarle subtipos' : undefined}>
              <UIButton
                variant="primary"
                icon={<IconPlus className="h-[18px] w-[18px]" />}
                onClick={() => setEditingSubType(null)}
                disabled={isDeleted}
              >
                Nuevo subtipo
              </UIButton>
            </span>
          </div>
        </UICard>

        <TableCard
          aria-label={`Subtipos de ${type.name}`}
          minWidth={720}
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
                <th>Código</th>
                <th>Subtipo</th>
                <th>Tipo de diseño</th>
                <th>Elementos</th>
                <th>Accesorios sugeridos</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-600">
                    {term
                      ? 'Ningún subtipo coincide con la búsqueda'
                      : 'Este tipo no tiene subtipos aún'}
                  </td>
                </tr>
              )}
              {rows.map((subType) => (
                <tr key={subType.id} className={subType.deletedAt ? 'opacity-60' : undefined}>
                  <td>
                    <span className="inline-flex items-center gap-1">
                      <Tag mono>{subType.code}</Tag>
                      {subType.codeLocked && (
                        <span
                          title={`${elementsLabel(subType.elementCount)} llevan este código en su referencia SAP`}
                          aria-label="Código bloqueado"
                        >
                          <IconLock className="h-4 w-4 text-gray-500" />
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="font-bold text-gray-900">
                    {subType.name}
                    {subType.deletedAt && (
                      <span className="ml-2">
                        <Badge tone="neutral">Borrado</Badge>
                      </span>
                    )}
                  </td>
                  <td>
                    {subType.designTypeId != null
                      ? (designTypeName.get(subType.designTypeId) ?? `#${subType.designTypeId}`)
                      : '—'}
                  </td>
                  <td>
                    {subType.elementCount > 0 ? (
                      <Badge tone="brand">{elementsLabel(subType.elementCount)}</Badge>
                    ) : (
                      <span className="text-gray-600">Sin uso</span>
                    )}
                  </td>
                  <td className="text-gray-700">
                    {subType.accessoryCount > 0 ? accessoriesLabel(subType.accessoryCount) : '—'}
                  </td>
                  <td data-align="right">
                    <div className="flex items-center justify-end gap-2">
                      {subType.deletedAt ? (
                        <IconButton
                          label={`Restaurar ${subType.code}`}
                          onClick={() =>
                            setChange({ kind: 'subtype', action: 'restore', item: subType })
                          }
                        >
                          <IconRestore className="h-[18px] w-[18px]" />
                        </IconButton>
                      ) : (
                        <>
                          <IconButton
                            label={`Accesorios sugeridos de ${subType.code}`}
                            onClick={() =>
                              navigate(`/types/${typeId}/subtypes/${subType.id}/accessories`)
                            }
                          >
                            <IconPackage className="h-[18px] w-[18px]" />
                          </IconButton>
                          <IconButton
                            label={`Editar ${subType.code}`}
                            onClick={() => setEditingSubType(subType)}
                          >
                            <IconEdit className="h-[18px] w-[18px]" />
                          </IconButton>
                          <IconButton
                            label={`Borrar ${subType.code}`}
                            tone="danger"
                            onClick={() =>
                              setChange({ kind: 'subtype', action: 'delete', item: subType })
                            }
                          >
                            <IconTrash className="h-[18px] w-[18px]" />
                          </IconButton>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      </Page>

      {editingType && (
        <ProductTypeFormModal type={type} types={allTypes} onClose={() => setEditingType(false)} />
      )}
      {editingSubType !== undefined && (
        <SubTypeFormModal
          subType={editingSubType ?? undefined}
          type={type}
          subTypes={allSubTypes}
          fields={fields}
          designTypes={designTypes}
          onClose={() => setEditingSubType(undefined)}
        />
      )}
      {change && <CatalogChangeDialog change={change} onClose={() => setChange(null)} />}
    </Layout>
  );
};
