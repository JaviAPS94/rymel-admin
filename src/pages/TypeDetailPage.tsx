import { useMemo, useState } from 'react';
import { useLocation, useParams, useSearch } from 'wouter';
import {
  IconBuildingWarehouse,
  IconCategory,
  IconEdit,
  IconLayoutList,
  IconLock,
  IconPackage,
  IconPlus,
  IconRestore,
  IconSearch,
  IconTrash,
  IconTypography,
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
  Tabs,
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
import { useElementFormats } from '@hooks/useElementFormats';
import { useCriterionPlans } from '@hooks/useSiesaCriteria';
import { useTechnicalFields } from '@hooks/useSiesaTechnicalFields';
import { incompletePlans } from '@/utils/siesaCriteria';
import { missingSiesaCodes } from '@/utils/siesaCodes';
import { missingRequired } from '@/utils/siesaTechnicalFields';
import { TYPE_SECTIONS, typeSectionHref, type TypeSection } from '@/utils/typeSections';
import { fold, matchesTerm, PAGE_SIZE, paginate, plural } from '@/utils/listing';
import type { ProductTypeAdminItem, SubTypeAdminItem } from '@/types/typeSubtype.types';

const BACK = { label: 'Tipos y subtipos', href: '/types' };
const elementsLabel = (count: number) => plural(count, 'elemento', 'elementos');
const accessoriesLabel = (count: number) => plural(count, 'accesorio', 'accesorios');
const subTypesLabel = (count: number) => plural(count, 'subtipo', 'subtipos');

/** Sin estructura activa o con un borrador sin activar. */
const formatPending = (formats: { status: string }[] | undefined) =>
  !!formats &&
  (!formats.some((format) => format.status === 'ACTIVE') ||
    formats.some((format) => format.status === 'DRAFT'));

/** Qué secciones tienen algo pendiente, para marcar su pestaña aunque esté oculta. */
const useSectionAlerts = (type: ProductTypeAdminItem | undefined) => {
  const typeId = type?.id ?? 0;
  const on = !!type;
  const sap = useElementFormats(typeId, 'SAP_REFERENCE', on);
  const description = useElementFormats(typeId, 'DESCRIPTION', on);
  const plans = useCriterionPlans(typeId, on);
  const technical = useTechnicalFields(typeId, on);
  const formato = formatPending(sap.data) || formatPending(description.data);
  const siesa =
    !!type &&
    (missingSiesaCodes(type).length > 0 ||
      (!!plans.data && (plans.data.length === 0 || incompletePlans(plans.data).length > 0)) ||
      (!!technical.data &&
        (technical.data.length === 0 || missingRequired(technical.data).length > 0)));
  return { formato, siesa };
};

/** Etiqueta de pestaña con un punto ámbar si su sección tiene algo pendiente. */
const SectionLabel = ({ label, alert }: { label: string; alert: boolean }) => (
  <span className="inline-flex items-center gap-2">
    {label}
    {alert && (
      <span
        role="img"
        aria-label="con avisos"
        title="Hay algo pendiente en esta sección"
        className="h-2 w-2 rounded-full bg-amber-500"
      />
    )}
  </span>
);

/**
 * Un tipo de producto y sus subtipos. El código del subtipo va escrito en la
 * referencia SAP de cada elemento, así que se bloquea en cuanto un elemento lo
 * usa, y borrar no lo libera.
 */
export const TypeDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const typeId = Number(id);
  const [, navigate] = useLocation();
  const tabParam = new URLSearchParams(useSearch()).get('tab');
  const section: TypeSection = TYPE_SECTIONS.includes(tabParam as TypeSection)
    ? (tabParam as TypeSection)
    : 'subtipos';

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

  const alerts = useSectionAlerts(type && !type.deletedAt ? type : undefined);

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

  const subtypesList = (
    <div className="space-y-5">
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
    </div>
  );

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
        {isDeleted ? (
          subtypesList
        ) : (
          <Tabs
            aria-label={`Secciones de ${type.name}`}
            value={section}
            onValueChange={(next) =>
              navigate(typeSectionHref(typeId, next as TypeSection), { replace: true })
            }
            // rymel-ui le pone sombra flotante al primer hijo de la página; aquí sería un
            // rectángulo detrás de las tarjetas redondeadas. Las pestañas suben para que
            // la primera tarjeta entre en la banda índigo, como en las demás pantallas.
            className="-mt-7 shadow-none! [&>[role=tabpanel]]:mt-4"
            listClassName="bg-white shadow-sm"
            items={[
              {
                id: 'subtipos',
                label: 'Subtipos',
                icon: <IconLayoutList className="h-[18px] w-[18px]" />,
                count: activeCount,
                content: subtypesList,
              },
              {
                id: 'formato',
                label: <SectionLabel label="Formato del elemento" alert={alerts.formato} />,
                icon: <IconTypography className="h-[18px] w-[18px]" />,
                content: (
                  <div className="grid gap-5 xl:grid-cols-2 [&>section]:h-full">
                    <ElementFormatCard typeId={type.id} kind="SAP_REFERENCE" />
                    <ElementFormatCard typeId={type.id} kind="DESCRIPTION" />
                  </div>
                ),
              },
              {
                id: 'siesa',
                label: <SectionLabel label="Siesa" alert={alerts.siesa} />,
                icon: <IconBuildingWarehouse className="h-[18px] w-[18px]" />,
                content: (
                  <div className="space-y-5">
                    <SiesaCodesCard type={type} />
                    <div className="grid gap-5 xl:grid-cols-2 [&>section]:h-full">
                      <SiesaCriteriaCard typeId={type.id} />
                      <SiesaTechnicalFieldsCard typeId={type.id} descriptionCode={type.siesaDescriptionCode} />
                    </div>
                  </div>
                ),
              },
            ]}
          />
        )}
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
