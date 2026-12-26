import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useParams } from 'wouter';
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconDeviceFloppy,
  IconPackage,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import {
  Badge,
  Button as UIButton,
  Card,
  EmptyState,
  Field,
  HeaderChip,
  IconButton,
  Input,
  Notice,
  Page,
  PageHeader,
  Select,
  TableCard,
} from '@rymel/ui';
import { Layout } from '@components/Layout';
import { useProductTypes, useSubTypes } from '@hooks/useTypeSubtypes';
import {
  useActiveSemiFinished,
  useErpSearch,
  useReplaceSubtypeAccessories,
  useSubtypeAccessories,
} from '@hooks/useSubtypeAccessories';
import { subtypeAccessoryService } from '@services/subtypeAccessoryService';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { plural } from '@/utils/listing';
import type {
  AccessoryProblem,
  ErpAccessory,
  SuggestedAccessory,
  SuggestedAccessoryInput,
} from '@/types/subtypeAccessory.types';

/** Una fila en pantalla: la cantidad va como texto mientras se escribe. */
interface DraftRow {
  uid: string;
  itemId: number;
  reference: string;
  description: string;
  unitOfMeasurement: string | null;
  averageCost: number | null;
  lastCost: number | null;
  quantity: string;
  semiFinishedId: number | null;
}

let counter = 0;
const nextUid = () => `a${++counter}`;

const fromSuggested = (accessory: SuggestedAccessory): DraftRow => ({
  uid: nextUid(),
  itemId: accessory.id,
  reference: accessory.reference,
  description: accessory.description,
  unitOfMeasurement: accessory.unitOfMeasurement,
  averageCost: accessory.averageCost,
  lastCost: accessory.lastCost,
  quantity: String(accessory.value),
  semiFinishedId: accessory.semiFinished?.id ?? null,
});

const fromErp = (item: ErpAccessory, semiFinishedId: number | null): DraftRow => ({
  uid: nextUid(),
  itemId: item.id,
  reference: item.reference,
  description: item.description,
  unitOfMeasurement: item.unitOfMeasurement ?? null,
  averageCost: item.averageCost ?? null,
  lastCost: item.lastCost ?? null,
  quantity: '1',
  semiFinishedId,
});

/** Lo que se envía; la cantidad que no es número llega como NaN y la rechaza el back. */
const toInput = (row: DraftRow): SuggestedAccessoryInput => ({
  itemId: row.itemId,
  reference: row.reference,
  description: row.description,
  unitOfMeasurement: row.unitOfMeasurement,
  averageCost: row.averageCost,
  lastCost: row.lastCost,
  quantity: Number(row.quantity.trim().replace(',', '.')),
  semiFinishedId: row.semiFinishedId as number,
});

const sameItem = (a: { itemId: number; semiFinishedId: number | null }, b: typeof a) =>
  a.itemId === b.itemId && a.semiFinishedId === b.semiFinishedId;

/** Lo mismo que valida el servidor de cada fila, para avisar antes de enviar. */
const localProblems = (rows: DraftRow[]): AccessoryProblem[] => {
  const problems: AccessoryProblem[] = [];
  rows.forEach((row, index) => {
    const quantity = Number(row.quantity.trim().replace(',', '.'));
    if (!row.quantity.trim() || !Number.isFinite(quantity) || quantity <= 0) {
      problems.push({
        path: `accessories[${index}].quantity`,
        message: 'La cantidad debe ser mayor que 0',
      });
    }
    if (row.semiFinishedId == null) {
      problems.push({ path: `accessories[${index}].semiFinishedId`, message: 'Elige el semielaborado' });
    }
    const first = rows.findIndex((other) => sameItem(other, row));
    if (row.semiFinishedId != null && first !== index) {
      problems.push({
        path: `accessories[${index}]`,
        message: `Repite el accesorio en el mismo semielaborado (fila ${first + 1})`,
      });
    }
  });
  return problems;
};

const problemsOf = (error: unknown): AccessoryProblem[] =>
  (error as { response?: { data?: { problems?: AccessoryProblem[] } } })?.response?.data
    ?.problems ?? [];

const money = (value: number | null) =>
  value == null ? '—' : value.toLocaleString('es-EC', { maximumFractionDigits: 2 });

const snapshot = (rows: DraftRow[]) =>
  JSON.stringify(rows.map((row) => ({ ...toInput(row), quantity: row.quantity.trim() })));

/**
 * Accesorios que se sugieren al agregar un elemento de este subtipo a una
 * norma. El cliente los recibe precargados y decide cuáles deja.
 */
export const SubTypeAccessoriesPage = () => {
  const { typeId: typeParam, id } = useParams<{ typeId: string; id: string }>();
  const typeId = Number(typeParam);
  const subTypeId = Number(id);
  const [, navigate] = useLocation();

  const typesQuery = useProductTypes();
  const subTypesQuery = useSubTypes();
  const accessoriesQuery = useSubtypeAccessories(subTypeId);
  const { data: semiFinished = [] } = useActiveSemiFinished();
  const search = useErpSearch();
  const replace = useReplaceSubtypeAccessories();

  const [rows, setRows] = useState<DraftRow[] | null>(null);
  const [saved, setSaved] = useState<string>('');
  const [term, setTerm] = useState('');
  const [termError, setTermError] = useState<string>();
  const [addTo, setAddTo] = useState<number | null>(null);
  const [copyFrom, setCopyFrom] = useState<number | null>(null);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [problems, setProblems] = useState<AccessoryProblem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const type = typesQuery.data?.find((candidate) => candidate.id === typeId);
  const subType = subTypesQuery.data?.find((candidate) => candidate.id === subTypeId);
  const backHref = `/types/${typeId}`;

  const load = (accessories: SuggestedAccessory[]) => {
    const next = accessories.map(fromSuggested);
    setRows(next);
    setSaved(snapshot(next));
  };

  useEffect(() => {
    if (accessoriesQuery.data && rows === null) load(accessoriesQuery.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessoriesQuery.data]);

  useEffect(() => {
    if (addTo == null && semiFinished.length) setAddTo(semiFinished[0].id);
  }, [addTo, semiFinished]);

  const list = useMemo(() => rows ?? [], [rows]);
  const isDirty = rows !== null && snapshot(list) !== saved;

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const siblings = (subTypesQuery.data ?? []).filter(
    (other) =>
      other.typeId === typeId &&
      other.id !== subTypeId &&
      !other.deletedAt &&
      other.accessoryCount > 0,
  );
  const semiFinishedOptions = semiFinished.map((s) => ({ value: s.id, label: s.name }));
  const errorAt = (index: number, attribute = '') =>
    problems
      .filter((p) => p.path === `accessories[${index}]${attribute ? `.${attribute}` : ''}`)
      .map((p) => p.message)
      .join(' ') || undefined;

  const edit = (uid: string, changes: Partial<DraftRow>) => {
    setRows((current) => (current ?? []).map((row) => (row.uid === uid ? { ...row, ...changes } : row)));
    setProblems([]);
  };
  const move = (index: number, delta: number) => {
    setRows((current) => {
      const next = [...(current ?? [])];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
    setProblems([]);
  };
  const remove = (uid: string) => {
    setRows((current) => (current ?? []).filter((row) => row.uid !== uid));
    setProblems([]);
  };
  const add = (item: ErpAccessory) => {
    setRows((current) => [...(current ?? []), fromErp(item, addTo)]);
    setProblems([]);
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (!term.trim()) {
      setTermError('Escribe parte de la descripción del accesorio');
      return;
    }
    setTermError(undefined);
    search.mutate(term.trim());
  };

  const copy = async () => {
    if (copyFrom == null) return;
    setCopyNotice(null);
    try {
      const source = await subtypeAccessoryService.get(copyFrom);
      const incoming = source.map(fromSuggested).filter((row) => !list.some((r) => sameItem(r, row)));
      setRows([...list, ...incoming]);
      const name = siblings.find((s) => s.id === copyFrom)?.name ?? 'el subtipo';
      setCopyNotice(
        incoming.length
          ? `Se agregaron ${plural(incoming.length, 'accesorio', 'accesorios')} de ${name}. Falta guardar.`
          : `${name} no tiene accesorios que falten aquí.`,
      );
    } catch (err) {
      setCopyNotice(apiErrorMessage(err, 'No se pudieron leer los accesorios de ese subtipo'));
    }
  };

  const save = () => {
    setFormError(null);
    const local = localProblems(list);
    if (local.length) {
      setProblems(local);
      return;
    }
    replace.mutate(
      { id: subTypeId, accessories: list.map(toInput) },
      {
        onSuccess: (result) => {
          setProblems([]);
          load(result);
        },
        onError: (err) => {
          const fromServer = problemsOf(err);
          if (fromServer.length) setProblems(fromServer);
          else setFormError(apiErrorMessage(err, 'No se pudieron guardar los accesorios'));
        },
      },
    );
  };

  const back = () => {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return;
    navigate(backHref);
  };

  const loading = typesQuery.isLoading || subTypesQuery.isLoading || accessoriesQuery.isLoading;
  if (loading) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Tipos y subtipos', href: '/types' }} title="Cargando accesorios…" />
        <Page>
          <div className="h-40 animate-pulse rounded-[20px] border border-gray-200 bg-white" />
        </Page>
      </Layout>
    );
  }

  if (!type || !subType || subType.typeId !== typeId || accessoriesQuery.error) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Tipos y subtipos', href: '/types' }} title="No se encontró el subtipo" />
        <Page>
          <EmptyState tone="error" title={`No existe el subtipo ${id} en este tipo`} />
        </Page>
      </Layout>
    );
  }

  const results = search.data ?? [];
  const listProblems = problems.filter((p) => p.path === 'accessories');

  return (
    <Layout bare>
      <PageHeader
        back={{ label: type.name, onClick: back }}
        icon={<IconPackage className="h-6 w-6" />}
        eyebrow="Accesorios sugeridos"
        title={subType.name}
        description="Lo que el cliente recibe precargado al agregar un elemento de este subtipo a una norma. Puede quitar, cambiar o agregar otros."
        meta={
          <>
            <HeaderChip mono>{subType.code}</HeaderChip>
            <HeaderChip>{plural(list.length, 'accesorio', 'accesorios')}</HeaderChip>
            {isDirty && <HeaderChip>Cambios sin guardar</HeaderChip>}
          </>
        }
        actions={
          <UIButton
            variant="light"
            size="lg"
            icon={<IconDeviceFloppy className="h-[18px] w-[18px]" />}
            loading={replace.isPending}
            disabled={!isDirty || !!subType.deletedAt}
            onClick={save}
          >
            Guardar
          </UIButton>
        }
      />

      <Page className="space-y-5">
        {subType.deletedAt && (
          <Notice tone="warning">El subtipo está borrado: sus sugerencias se pueden ver pero no editar.</Notice>
        )}

        <Card as="section" className="space-y-4" aria-label="Buscar en el ERP">
          <h2 className="text-base font-semibold text-gray-900">Buscar en el ERP</h2>
          <form onSubmit={submitSearch} className="flex flex-wrap items-end gap-3" noValidate>
            <Field label="Descripción" error={termError} className="min-w-[260px] flex-1">
              <Input
                value={term}
                placeholder="Ej: aceite dieléctrico"
                leftIcon={<IconSearch className="h-[18px] w-[18px]" />}
                onChange={(event) => setTerm(event.target.value)}
              />
            </Field>
            <Field label="Agregar en" className="min-w-[220px]">
              <Select
                aria-label="Agregar en"
                options={semiFinishedOptions}
                value={addTo}
                onChange={(value) => setAddTo(value ?? null)}
                searchable={false}
                clearable={false}
              />
            </Field>
            <UIButton type="submit" variant="primary" loading={search.isPending}>
              Buscar
            </UIButton>
          </form>
          <p className="text-xs text-gray-600">
            El ERP busca por descripción, no por referencia.
          </p>
          {search.isError && (
            <Notice tone="danger">
              {apiErrorMessage(search.error, 'No se pudo consultar el ERP. Intenta de nuevo.')}
            </Notice>
          )}
          {search.isSuccess && results.length === 0 && (
            <p className="text-sm text-gray-600">Ningún ítem coincide con «{search.variables}».</p>
          )}
          {results.length > 0 && (
            <TableCard aria-label="Resultados del ERP" minWidth={640}>
              <table className="rm-table">
                <thead>
                  <tr>
                    <th>Referencia</th>
                    <th>Descripción</th>
                    <th>Unidad</th>
                    <th>Costo promedio</th>
                    <th>
                      <span className="sr-only">Agregar</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((item) => {
                    const added = list.some((row) =>
                      sameItem(row, { itemId: item.id, semiFinishedId: addTo }),
                    );
                    return (
                      <tr key={item.id}>
                        <td className="font-mono text-sm">{item.reference}</td>
                        <td>{item.description}</td>
                        <td>{item.unitOfMeasurement ?? '—'}</td>
                        <td>{money(item.averageCost)}</td>
                        <td data-align="right">
                          {added ? (
                            <Badge tone="success">Agregado</Badge>
                          ) : (
                            <UIButton
                              variant="secondary"
                              size="sm"
                              icon={<IconPlus className="h-4 w-4" />}
                              disabled={addTo == null || !!subType.deletedAt}
                              aria-label={`Agregar ${item.description}`}
                              onClick={() => add(item)}
                            >
                              Agregar
                            </UIButton>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableCard>
          )}
        </Card>

        <Card as="section" className="space-y-4" aria-label="Accesorios sugeridos">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-base font-semibold text-gray-900">Accesorios sugeridos</h2>
            {siblings.length > 0 && (
              <div className="flex items-end gap-2">
                <Field label="Copiar de otro subtipo" className="min-w-[260px]">
                  <Select
                    aria-label="Copiar de otro subtipo"
                    options={siblings.map((s) => ({
                      value: s.id,
                      label: `${s.code} · ${s.name} (${s.accessoryCount})`,
                    }))}
                    value={copyFrom}
                    onChange={(value) => setCopyFrom(value ?? null)}
                    placeholder="Elige un subtipo"
                  />
                </Field>
                <UIButton
                  variant="secondary"
                  icon={<IconCopy className="h-4 w-4" />}
                  disabled={copyFrom == null || !!subType.deletedAt}
                  onClick={copy}
                >
                  Copiar
                </UIButton>
              </div>
            )}
          </div>

          {copyNotice && (
            <Notice tone="info" onClose={() => setCopyNotice(null)}>
              {copyNotice}
            </Notice>
          )}
          {formError && <Notice tone="danger">{formError}</Notice>}
          {listProblems.length > 0 && (
            <Notice tone="danger">{listProblems.map((p) => p.message).join(' ')}</Notice>
          )}

          {list.length === 0 ? (
            <p className="text-sm text-gray-600">
              Este subtipo no tiene accesorios sugeridos. Búscalos en el ERP y agrégalos.
            </p>
          ) : (
            <TableCard aria-label="Lista de sugeridos" minWidth={820}>
              <table className="rm-table">
                <thead>
                  <tr>
                    <th>Accesorio</th>
                    <th>Unidad</th>
                    <th>Costo promedio</th>
                    <th>Cantidad</th>
                    <th>Semielaborado</th>
                    <th>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((row, index) => {
                    const rowError = errorAt(index);
                    const quantityError = errorAt(index, 'quantity');
                    const semiError = errorAt(index, 'semiFinishedId');
                    return (
                      <tr key={row.uid} className={rowError ? 'bg-red-50' : undefined}>
                        <td>
                          <div className="font-medium text-gray-900">{row.description}</div>
                          <div className="font-mono text-xs text-gray-600">{row.reference}</div>
                          {rowError && <div className="text-xs text-red-600">{rowError}</div>}
                        </td>
                        <td>{row.unitOfMeasurement ?? '—'}</td>
                        <td>{money(row.averageCost)}</td>
                        <td className="w-[130px]">
                          <Input
                            value={row.quantity}
                            inputMode="decimal"
                            invalid={!!quantityError}
                            aria-label={`Cantidad de ${row.description}`}
                            onChange={(event) => edit(row.uid, { quantity: event.target.value })}
                          />
                          {quantityError && <div className="mt-1 text-xs text-red-600">{quantityError}</div>}
                        </td>
                        <td className="w-[220px]">
                          <Select
                            aria-label={`Semielaborado de ${row.description}`}
                            options={semiFinishedOptions}
                            value={row.semiFinishedId}
                            onChange={(value) => edit(row.uid, { semiFinishedId: value ?? null })}
                            invalid={!!semiError}
                            searchable={false}
                            clearable={false}
                          />
                          {semiError && <div className="mt-1 text-xs text-red-600">{semiError}</div>}
                        </td>
                        <td data-align="right">
                          <div className="flex items-center justify-end gap-1">
                            <IconButton
                              label={`Subir ${row.description}`}
                              disabled={index === 0}
                              onClick={() => move(index, -1)}
                            >
                              <IconArrowUp className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={`Bajar ${row.description}`}
                              disabled={index === list.length - 1}
                              onClick={() => move(index, 1)}
                            >
                              <IconArrowDown className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={`Quitar ${row.description}`}
                              tone="danger"
                              onClick={() => remove(row.uid)}
                            >
                              <IconTrash className="h-4 w-4" />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableCard>
          )}
        </Card>
      </Page>
    </Layout>
  );
};
