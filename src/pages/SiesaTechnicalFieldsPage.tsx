import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'wouter';
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconFileDescription,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import {
  Button as UIButton,
  Card,
  Checkbox,
  EmptyState,
  Field,
  HeaderChip,
  IconButton,
  Input,
  Notice,
  Page,
  PageHeader,
  Select,
  SelectionBar,
  TableCard,
} from '@rymel/ui';
import { typeSectionHref } from '@/utils/typeSections';
import { Layout } from '@components/Layout';
import { useProductTypes, useUpdateProductType } from '@hooks/useTypeSubtypes';
import {
  useReplaceTechnicalFields,
  useTechnicalElementFields,
  useTechnicalFields,
} from '@hooks/useSiesaTechnicalFields';
import { siesaTechnicalFieldsService } from '@services/siesaTechnicalFieldsService';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { plural } from '@/utils/listing';
import { SOURCE_OPTIONS, missingRequired, needsField } from '@/utils/siesaTechnicalFields';
import { DESCRIPTION_CODE_FIELD, siesaCodeError } from '@/utils/siesaCodes';
import type {
  TechnicalField,
  TechnicalFieldInput,
  TechnicalFieldProblem,
  TechnicalFieldSource,
} from '@/types/siesaTechnicalFields.types';

/** Una fila en pantalla. */
interface DraftRow extends TechnicalFieldInput {
  uid: string;
}

let counter = 0;
const nextUid = () => `t${++counter}`;

const fromField = (field: TechnicalField | TechnicalFieldInput): DraftRow => ({
  uid: nextUid(),
  name: field.name,
  siesaField: field.siesaField,
  required: field.required,
  source: field.source,
  fieldKey: field.fieldKey,
  fixedValue: field.fixedValue,
  provisional: field.provisional === true,
});

/** Lo que se envía: solo el dato que corresponde al origen. */
const toInput = (row: DraftRow): TechnicalFieldInput => ({
  name: row.name.trim(),
  siesaField: row.siesaField.trim(),
  required: row.required,
  source: row.source,
  fieldKey: needsField(row.source) ? row.fieldKey : null,
  fixedValue: row.source === 'FIXED' ? (row.fixedValue ?? '').trim() : null,
  provisional: row.source === 'FIXED' && row.provisional,
});

const snapshot = (rows: DraftRow[]) => JSON.stringify(rows.map(toInput));

/** Lo mismo que valida el servidor de cada fila, para avisar antes de enviar. */
const localProblems = (rows: DraftRow[]): TechnicalFieldProblem[] => {
  const problems: TechnicalFieldProblem[] = [];
  rows.forEach((row, index) => {
    const at = (key: string) => `fields[${index}].${key}`;
    if (!row.name.trim()) problems.push({ path: at('name'), message: 'El nombre es obligatorio' });
    const siesaField = row.siesaField.trim();
    if (!siesaField) {
      problems.push({ path: at('siesaField'), message: 'El nombre en Siesa es obligatorio' });
    } else {
      const first = rows.findIndex(
        (other) => other.siesaField.trim().toLowerCase() === siesaField.toLowerCase(),
      );
      if (first !== index) {
        problems.push({
          path: at('siesaField'),
          message: `«${siesaField}» ya está en la fila ${first + 1}: cada campo se envía una sola vez`,
        });
      }
    }
    if (needsField(row.source) && !row.fieldKey) {
      problems.push({ path: at('fieldKey'), message: 'Elige el campo del elemento' });
    }
    if (row.source === 'FIXED' && !(row.fixedValue ?? '').trim()) {
      problems.push({ path: at('fixedValue'), message: 'El valor fijo es obligatorio' });
    }
  });
  return problems;
};

const problemsOf = (error: unknown): TechnicalFieldProblem[] =>
  (error as { response?: { data?: { problems?: TechnicalFieldProblem[] } } })?.response?.data
    ?.problems ?? [];

/**
 * Plano Descripciones técnicas de Siesa de un tipo (changes
 * `siesa-technical-fields` y `siesa-fixed-values`): su código y qué campos se
 * envían, con qué nombre de Siesa, en qué orden y de dónde sale cada dato.
 */
export const SiesaTechnicalFieldsPage = () => {
  const { id } = useParams<{ id: string }>();
  const typeId = Number(id);
  const [, navigate] = useLocation();
  const typesQuery = useProductTypes();
  const fieldsQuery = useTechnicalFields(typeId);
  const { data: elementFields = [] } = useTechnicalElementFields(typeId);
  const replace = useReplaceTechnicalFields(typeId);
  const updateType = useUpdateProductType();
  const [code, setCode] = useState<string | null>(null);
  const [savedCode, setSavedCode] = useState('');
  const [rows, setRows] = useState<DraftRow[] | null>(null);
  const [saved, setSaved] = useState('');
  const [problems, setProblems] = useState<TechnicalFieldProblem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [copyFrom, setCopyFrom] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const type = typesQuery.data?.find((candidate) => candidate.id === typeId);
  const backHref = typeSectionHref(typeId, 'siesa');

  useEffect(() => {
    if (type && code === null) {
      setCode(type.siesaDescriptionCode ?? '');
      setSavedCode(type.siesaDescriptionCode ?? '');
    }
  }, [type, code]);

  const codeValue = (code ?? '').trim();
  const codeError = siesaCodeError('siesaDescriptionCode', code ?? '');
  const codeDirty = code !== null && codeValue !== savedCode;
  const saving = replace.isPending || updateType.isPending;

  const load = (fields: TechnicalField[]) => {
    const next = fields.map(fromField);
    setRows(next);
    setSaved(snapshot(next));
  };

  useEffect(() => {
    if (fieldsQuery.data && rows === null) load(fieldsQuery.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldsQuery.data]);

  const list = useMemo(() => rows ?? [], [rows]);
  const rowsDirty = rows !== null && snapshot(list) !== saved;
  const isDirty = rowsDirty || codeDirty;
  const missing = missingRequired(list);
  /** Filas nuevas, cambiadas o quitadas respecto de lo guardado (un reorden cuenta como 1). */
  const rowsPending = useMemo(() => {
    if (!rowsDirty) return 0;
    const was = (JSON.parse(saved || '[]') as unknown[]).map((row) => JSON.stringify(row));
    const now = (JSON.parse(snapshot(list)) as unknown[]).map((row) => JSON.stringify(row));
    const added = now.filter((row) => !was.includes(row)).length;
    const removed = was.filter((row) => !now.includes(row)).length;
    return Math.max(added, removed, 1);
  }, [rowsDirty, list, saved]);
  const pendingCount = rowsPending + (codeDirty ? 1 : 0);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const otherTypes = (typesQuery.data ?? []).filter(
    (other) => other.id !== typeId && !other.deletedAt,
  );
  const fieldOptions = elementFields.map((field) => ({ value: field.key, label: field.label }));

  const errorAt = (index: number, attribute: string) =>
    problems
      .filter((p) => p.path === `fields[${index}].${attribute}`)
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
  const add = () => {
    setRows((current) => [
      ...(current ?? []),
      fromField({
        name: '',
        siesaField: '',
        required: false,
        source: 'FIXED',
        fieldKey: null,
        fixedValue: '',
        provisional: false,
      }),
    ]);
    setProblems([]);
  };

  /**
   * Guarda el código, si cambió, y la lista completa. Si falla, queda en
   * pantalla sin guardar, con los errores en sus filas.
   */
  const persist = (next: DraftRow[], onSaved?: () => void) => {
    setFormError(null);
    const local = localProblems(next);
    if (local.length) {
      setProblems(local);
      return;
    }
    if (codeError) return;
    if (codeDirty) {
      updateType.mutate(
        // Vacío = sin código: el back guarda NULL y la API pone CV.
        { id: typeId, data: { siesaDescriptionCode: codeValue || null } },
        {
          onSuccess: () => {
            setCode(codeValue);
            setSavedCode(codeValue);
            saveRows(next, onSaved);
          },
          onError: (err) =>
            setFormError(apiErrorMessage(err, 'No se pudo guardar el código de descripción')),
        },
      );
      return;
    }
    saveRows(next, onSaved);
  };

  const saveRows = (next: DraftRow[], onSaved?: () => void) => {
    if (snapshot(next) === saved) {
      setProblems([]);
      onSaved?.();
      return;
    }
    replace.mutate(next.map(toInput), {
      onSuccess: (result) => {
        setProblems([]);
        load(result);
        onSaved?.();
      },
      onError: (err) => {
        const fromServer = problemsOf(err);
        if (fromServer.length) setProblems(fromServer);
        else setFormError(apiErrorMessage(err, 'No se pudieron guardar los campos'));
      },
    });
  };

  /** Agrega los campos del otro tipo que no están aquí (por nombre en Siesa) y guarda. */
  const copy = async () => {
    if (copyFrom == null) return;
    setNotice(null);
    const name = otherTypes.find((other) => other.id === copyFrom)?.name ?? 'el tipo';
    try {
      const source = await siesaTechnicalFieldsService.list(copyFrom);
      const known = new Set(elementFields.map((field) => field.key));
      const incoming = source
        .filter(
          (field) =>
            !list.some(
              (row) => row.siesaField.trim().toLowerCase() === field.siesaField.toLowerCase(),
            ),
        )
        .map(fromField);
      if (!incoming.length) {
        setNotice(`${name} no tiene campos que falten aquí.`);
        return;
      }
      const next = [...list, ...incoming];
      const unknown = incoming.filter(
        (row) => needsField(row.source) && row.fieldKey && !known.has(row.fieldKey),
      );
      setRows(next);
      if (unknown.length) {
        // Un campo del elemento que este tipo no tiene: se deja para que lo corrijan.
        setProblems(localProblems(next));
        setNotice(
          `Se copiaron ${plural(incoming.length, 'campo', 'campos')} de ${name}, sin guardar: ${unknown
            .map((row) => row.name)
            .join(', ')} usan campos del elemento que este tipo no tiene. Corrígelos y guarda.`,
        );
        return;
      }
      persist(next, () =>
        setNotice(`Se copiaron y guardaron ${plural(incoming.length, 'campo', 'campos')} de ${name}.`),
      );
    } catch (err) {
      setNotice(apiErrorMessage(err, 'No se pudieron leer los campos de ese tipo'));
    }
  };

  const discard = () => {
    if (fieldsQuery.data) load(fieldsQuery.data);
    setCode(savedCode);
    setProblems([]);
    setFormError(null);
  };

  const back = () => {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return;
    navigate(backHref);
  };

  if (typesQuery.isLoading || fieldsQuery.isLoading) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Tipos y subtipos', href: '/types' }} title="Cargando campos…" />
        <Page>
          <div className="h-40 animate-pulse rounded-[20px] border border-gray-200 bg-white" />
        </Page>
      </Layout>
    );
  }
  if (!type || fieldsQuery.error) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Tipos y subtipos', href: '/types' }} title="No se encontró el tipo" />
        <Page>
          <EmptyState tone="error" title={`No existe el tipo ${id}`} />
        </Page>
      </Layout>
    );
  }

  return (
    <Layout bare>
      <PageHeader
        back={{ label: type.name, onClick: back }}
        icon={<IconFileDescription className="h-6 w-6" />}
        eyebrow="Descripciones técnicas de Siesa"
        title={type.name}
        description="El código y los campos de la descripción técnica de los productos de este tipo: con qué nombre los espera Siesa, en qué orden se envían y de dónde sale cada dato."
        meta={
          <>
            <HeaderChip>{plural(list.length, 'campo', 'campos')}</HeaderChip>
            {isDirty && <HeaderChip>Cambios sin guardar</HeaderChip>}
          </>
        }
      />

      <Page className="space-y-5">
        <Card as="section" className="space-y-4" aria-label="Código de descripción técnica">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Código</h2>
            <p className="text-sm text-gray-600">
              Va en el plano junto con los campos. Si se deja vacío, la API pone{' '}
              {DESCRIPTION_CODE_FIELD.apiDefault} (Datos Básicos Convencionales).
            </p>
          </div>
          <Field
            label={`${DESCRIPTION_CODE_FIELD.label} (opcional)`}
            error={codeError}
            className="max-w-xs"
          >
            <Input
              mono
              value={code ?? ''}
              placeholder={`Vacío: ${DESCRIPTION_CODE_FIELD.apiDefault}`}
              aria-label={DESCRIPTION_CODE_FIELD.label}
              invalid={!!codeError}
              onChange={(event) => {
                setCode(event.target.value);
                setFormError(null);
              }}
            />
          </Field>
        </Card>

        <Card as="section" className="space-y-4" aria-label="Campos de la descripción técnica">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Campos</h2>
              <p className="text-sm text-gray-600">
                Se envían a Siesa en este orden, todos en una sola solicitud. Marca como{' '}
                <span className="font-medium">provisional</span> un valor fijo tomado de la guía mientras se
                define de dónde sale: en el diseño se advierte antes de matricular.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              {otherTypes.length > 0 && (
                <>
                  <Field label="Copiar de otro tipo" className="min-w-[240px]">
                    <Select
                      aria-label="Copiar de otro tipo"
                      options={otherTypes.map((other) => ({ value: other.id, label: other.name }))}
                      value={copyFrom}
                      onChange={(value) => setCopyFrom(value ?? null)}
                      placeholder="Elige un tipo"
                    />
                  </Field>
                  <UIButton
                    variant="secondary"
                    icon={<IconCopy className="h-4 w-4" />}
                    disabled={copyFrom == null || saving}
                    onClick={copy}
                  >
                    Copiar
                  </UIButton>
                </>
              )}
              <UIButton
                variant="secondary"
                icon={<IconPlus className="h-4 w-4" />}
                onClick={add}
              >
                Agregar campo
              </UIButton>
            </div>
          </div>

          {notice && (
            <Notice tone="info" onClose={() => setNotice(null)}>
              {notice}
            </Notice>
          )}
          {formError && <Notice tone="danger">{formError}</Notice>}
          {problems.length > 0 && (
            <Notice tone="danger" title="No se guardó">
              Revisa las filas marcadas en rojo y vuelve a guardar.
            </Notice>
          )}
          {list.length > 0 && missing.length > 0 && (
            <Notice tone="warning" title="Faltan obligatorios de la guía">
              Siesa exige con dato, en un ítem nuevo: {missing.join(', ')} (guía 9.5).
            </Notice>
          )}

          {list.length === 0 ? (
            <EmptyState
              title="Sin campos"
              description="Sin campos no se pueden matricular las descripciones técnicas de este tipo. Agrégalos o cópialos de otro tipo."
            />
          ) : (
            <TableCard aria-label="Lista de campos" minWidth={980}>
              {/* Los inputs se encogen con su columna para que la tabla quepa sin desplazarse. */}
              <table className="rm-table [&_input]:w-full [&_input]:min-w-0">
                <thead>
                  <tr>
                    <th>Nombre en Rymel</th>
                    <th>Nombre en Siesa</th>
                    <th>Origen</th>
                    <th>Dato</th>
                    <th className="w-px whitespace-nowrap">Obligatorio</th>
                    <th className="w-px">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((row, index) => {
                    const label = row.name.trim() || `fila ${index + 1}`;
                    const nameError = errorAt(index, 'name');
                    const siesaError = errorAt(index, 'siesaField');
                    const keyError = errorAt(index, 'fieldKey');
                    const valueError = errorAt(index, 'fixedValue');
                    const sourceError = errorAt(index, 'source');
                    const hasError = nameError || siesaError || keyError || valueError || sourceError;
                    return (
                      <tr key={row.uid} className={hasError ? 'bg-red-50' : undefined}>
                        <td>
                          <Input
                            value={row.name}
                            maxLength={100}
                            invalid={!!nameError}
                            aria-label={`Nombre en Rymel de ${label}`}
                            onChange={(event) => edit(row.uid, { name: event.target.value })}
                          />
                          {nameError && <div className="mt-1 text-xs text-red-600">{nameError}</div>}
                        </td>
                        <td className="w-[22%]">
                          <Input
                            value={row.siesaField}
                            mono
                            maxLength={50}
                            invalid={!!siesaError}
                            aria-label={`Nombre en Siesa de ${label}`}
                            onChange={(event) => edit(row.uid, { siesaField: event.target.value })}
                          />
                          {siesaError && <div className="mt-1 text-xs text-red-600">{siesaError}</div>}
                        </td>
                        <td>
                          <Select
                            aria-label={`Origen de ${label}`}
                            options={SOURCE_OPTIONS}
                            value={row.source}
                            onChange={(value) =>
                              edit(row.uid, { source: (value ?? 'FIXED') as TechnicalFieldSource })
                            }
                            invalid={!!sourceError}
                            searchable={false}
                            clearable={false}
                          />
                          {sourceError && <div className="mt-1 text-xs text-red-600">{sourceError}</div>}
                        </td>
                        <td>
                          {needsField(row.source) ? (
                            <Select
                              aria-label={`Campo del elemento de ${label}`}
                              options={fieldOptions}
                              value={row.fieldKey}
                              onChange={(value) => edit(row.uid, { fieldKey: value ?? null })}
                              invalid={!!keyError}
                              placeholder="Elige el campo"
                              clearable={false}
                            />
                          ) : row.source === 'FIXED' ? (
                            <div className="space-y-1.5">
                              <Input
                                value={row.fixedValue ?? ''}
                                maxLength={60}
                                invalid={!!valueError}
                                aria-label={`Valor fijo de ${label}`}
                                onChange={(event) => edit(row.uid, { fixedValue: event.target.value })}
                              />
                              <Checkbox
                                label={
                                  <span className="text-xs text-gray-600">
                                    Provisional <span className="sr-only">{label}</span>
                                  </span>
                                }
                                // La tabla estira los inputs a todo el ancho; la casilla conserva su tamaño.
                                style={{ width: '1.25rem' }}
                                checked={row.provisional}
                                onCheckedChange={(checked) => edit(row.uid, { provisional: checked })}
                              />
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500">
                              {row.source === 'SUBTYPE_CODE'
                                ? 'El del subtipo del elemento'
                                : row.source === 'NORM'
                                  ? 'La norma del elemento'
                                  : 'El país de la norma'}
                            </span>
                          )}
                          {(keyError || valueError) && (
                            <div className="mt-1 text-xs text-red-600">{keyError ?? valueError}</div>
                          )}
                        </td>
                        <td className="w-px">
                          <Checkbox
                            label={<span className="sr-only">Obligatorio {label}</span>}
                            checked={row.required}
                            onCheckedChange={(checked) => edit(row.uid, { required: checked })}
                          />
                        </td>
                        <td data-align="right" className="w-px whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <IconButton
                              label={`Subir ${label}`}
                              disabled={index === 0}
                              onClick={() => move(index, -1)}
                            >
                              <IconArrowUp className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={`Bajar ${label}`}
                              disabled={index === list.length - 1}
                              onClick={() => move(index, 1)}
                            >
                              <IconArrowDown className="h-4 w-4" />
                            </IconButton>
                            <IconButton label={`Quitar ${label}`} tone="danger" onClick={() => remove(row.uid)}>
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

        {isDirty && (
          <SelectionBar
            count={pendingCount}
            label={pendingCount === 1 ? 'cambio sin guardar' : 'cambios sin guardar'}
            hint="Código, campos, nombres, orígenes u orden"
            actions={
              <>
                <UIButton variant="outlineLight" disabled={saving} onClick={discard}>
                  Descartar
                </UIButton>
                <UIButton
                  variant="accent"
                  loading={saving}
                  disabled={!!codeError}
                  onClick={() => persist(list)}
                >
                  Guardar cambios
                </UIButton>
              </>
            }
          />
        )}
      </Page>
    </Layout>
  );
};
