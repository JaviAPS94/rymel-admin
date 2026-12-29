import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'wouter';
import {
  IconArrowDown,
  IconArrowUp,
  IconDeviceFloppy,
  IconForms,
  IconPlus,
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
} from '@rymel/ui';
import { Layout } from '@components/Layout';
import { FieldPanel } from '@components/element-field/FieldPanel';
import { FieldPreview } from '@components/element-field/FieldPreview';
import {
  defaultLabel,
  newDraft,
  problemsByField,
  toDraft,
  toRaw,
  type DraftField,
} from '@components/element-field/fieldDraft';
import { useFieldSet, useUpdateFieldSet } from '@hooks/useElementFieldSets';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { validateElementFields } from '@/utils/elementFieldRules';
import { plural } from '@/utils/listing';
import type {
  ElementFieldDefinition,
  FieldProblem,
  FieldProblemsResponse,
  FieldSetDetail,
  FieldWarning,
} from '@/types/elementField.types';

const BACK_HREF = '/fields';

const statusOf = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } })?.response?.status;

const problemsOf = (error: unknown): FieldProblem[] =>
  (error as { response?: { data?: FieldProblemsResponse } })?.response?.data?.problems ?? [];

/** Lo que se compara para saber si hay cambios sin guardar. */
const snapshot = (name: string, drafts: DraftField[]) =>
  JSON.stringify({ name: name.trim(), fields: drafts.map(toRaw) });

/**
 * Editor de un conjunto de campos: nombre, campos en orden y sus validaciones.
 * Guardar envía el conjunto completo; el servidor no deja quitar una clave que
 * use un formato activo y avisa si la usa una plantilla.
 */
export const FieldSetEditorPage = () => {
  const { id } = useParams<{ id: string }>();
  const fieldSetId = Number(id);
  const [, navigate] = useLocation();
  const { data, isLoading, error } = useFieldSet(fieldSetId);
  const update = useUpdateFieldSet();

  const [saved, setSaved] = useState<FieldSetDetail | null>(null);
  const [name, setName] = useState('');
  const [drafts, setDrafts] = useState<DraftField[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [problems, setProblems] = useState<FieldProblem[]>([]);
  const [nameError, setNameError] = useState<string>();
  const [conflict, setConflict] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<FieldWarning[]>([]);

  /** Carga (o recarga tras guardar) lo que hay en el servidor. */
  const load = (detail: FieldSetDetail) => {
    const next = detail.fields.map(toDraft);
    setSaved(detail);
    setName(detail.name);
    setDrafts(next);
    setSelected((current) =>
      current && next.some((d) => d.uid === current) ? current : (next[0]?.uid ?? null),
    );
  };

  useEffect(() => {
    if (data && data.id !== saved?.id) load(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const isDirty = useMemo(
    () =>
      !!saved &&
      snapshot(name, drafts) !== snapshot(saved.name, saved.fields.map(toDraft)),
    [saved, name, drafts],
  );

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const back = () => {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return;
    navigate(BACK_HREF);
  };

  const keys = drafts.map((d) => d.key.trim());
  const removed: ElementFieldDefinition[] =
    saved?.fields.filter((field) => !keys.includes(field.key)) ?? [];
  const byField = problemsByField(problems);
  const current = drafts.find((d) => d.uid === selected);
  const currentIndex = drafts.findIndex((d) => d.uid === selected);

  const change = (draft: DraftField) => {
    setDrafts((list) => list.map((d) => (d.uid === draft.uid ? draft : d)));
    setProblems([]);
    setConflict(null);
  };
  const move = (index: number, delta: number) => {
    setDrafts((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
    setProblems([]);
  };
  const removeAt = (index: number) => {
    const next = drafts.filter((_, i) => i !== index);
    setDrafts(next);
    setProblems([]);
    setConflict(null);
    if (drafts[index]?.uid === selected) setSelected(next[Math.max(0, index - 1)]?.uid ?? null);
  };
  const add = () => {
    const draft = newDraft(keys);
    setDrafts((list) => [...list, draft]);
    setSelected(draft.uid);
    setProblems([]);
  };
  const restore = (field: ElementFieldDefinition) => {
    const draft = toDraft(field);
    setDrafts((list) => [...list, draft]);
    setSelected(draft.uid);
    setConflict(null);
  };

  /** Lleva al primer campo con problemas. */
  const showProblems = (list: FieldProblem[]) => {
    setProblems(list);
    const first = [...problemsByField(list).keys()].filter((i) => i >= 0).sort((a, b) => a - b)[0];
    if (first !== undefined && drafts[first]) setSelected(drafts[first].uid);
  };

  const save = () => {
    setConflict(null);
    setFormError(null);
    setWarnings([]);
    const fields = drafts.map(toRaw);
    const local = validateElementFields(fields).problems;
    const missingName = !name.trim() ? 'El nombre es obligatorio' : undefined;
    setNameError(missingName);
    if (local.length || missingName) {
      showProblems(local);
      return;
    }
    update.mutate(
      { id: fieldSetId, data: { name: name.trim(), fields: fields as unknown as ElementFieldDefinition[] } },
      {
        onSuccess: (result) => {
          setProblems([]);
          setWarnings(result.warnings ?? []);
          load(result);
        },
        onError: (err) => {
          const status = statusOf(err);
          const message = apiErrorMessage(err, 'No se pudieron guardar los campos');
          if (status === 400 && problemsOf(err).length) showProblems(problemsOf(err));
          else if (status === 409 && /nombre/i.test(message)) setNameError(message);
          else if (status === 409) setConflict(message);
          else setFormError(message);
        },
      },
    );
  };

  if (isLoading || (data && !saved)) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Campos del elemento', href: BACK_HREF }} title="Cargando campos…" />
        <Page>
          <div className="h-40 animate-pulse rounded-[20px] border border-gray-200 bg-white" />
        </Page>
      </Layout>
    );
  }

  if (error || !saved) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Campos del elemento', href: BACK_HREF }} title="No se encontró el conjunto" />
        <Page>
          <EmptyState tone="error" title={`No existe el conjunto de campos ${id}`} />
        </Page>
      </Layout>
    );
  }

  return (
    <Layout bare>
      <PageHeader
        back={{ label: 'Campos del elemento', onClick: back }}
        icon={<IconForms className="h-6 w-6" />}
        eyebrow="Campos del elemento"
        title={saved.name}
        meta={
          <>
            <HeaderChip>{plural(drafts.length, 'campo', 'campos')}</HeaderChip>
            <HeaderChip>{plural(saved.subTypes.length, 'subtipo', 'subtipos')}</HeaderChip>
            {isDirty && <HeaderChip>Cambios sin guardar</HeaderChip>}
          </>
        }
        actions={
          <UIButton
            variant="light"
            size="lg"
            icon={<IconDeviceFloppy className="h-[18px] w-[18px]" />}
            loading={update.isPending}
            disabled={!isDirty}
            onClick={save}
          >
            Guardar
          </UIButton>
        }
      />

      <Page className="space-y-5">
        <Card className="space-y-4">
          <Field label="Nombre del conjunto" error={nameError}>
            <Input
              value={name}
              maxLength={100}
              invalid={!!nameError}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(undefined);
              }}
            />
          </Field>
          <div className="text-sm text-gray-700">
            {saved.subTypes.length === 0 ? (
              'Ningún subtipo usa este conjunto.'
            ) : (
              <>
                <strong>Lo usan {plural(saved.subTypes.length, 'subtipo', 'subtipos')}</strong>: un
                cambio aquí se ve en el formulario de todos al crear elementos nuevos. Los elementos
                existentes conservan sus valores.
                <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Subtipos que lo usan">
                  {saved.subTypes.map((subType) => (
                    <Badge key={subType.id} tone="neutral" title={subType.typeName}>
                      {subType.code} · {subType.name}
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>

        {conflict && (
          <Notice tone="danger" title="No se guardó" onClose={() => setConflict(null)}>
            {conflict}
            {removed.length > 0 && ' Vuelve a agregar la clave quitada o cambia antes ese formato.'}
          </Notice>
        )}
        {formError && <Notice tone="danger">{formError}</Notice>}
        {warnings.length > 0 && (
          <Notice tone="warning" title="Guardado, con advertencias" onClose={() => setWarnings([])}>
            {warnings.map((warning) => (
              <p key={warning.key}>{warning.message}</p>
            ))}
          </Notice>
        )}
        {removed.length > 0 && (
          <Notice tone="warning" title="Claves que se quitan al guardar">
            <ul className="mt-1 flex flex-wrap gap-2">
              {removed.map((field) => (
                <li key={field.key} className="flex items-center gap-2">
                  <span className="font-mono">{field.key}</span>
                  <UIButton variant="secondary" size="sm" onClick={() => restore(field)}>
                    Volver a agregar
                  </UIButton>
                </li>
              ))}
            </ul>
          </Notice>
        )}
        {byField.get(-1) && <Notice tone="danger">{byField.get(-1)!.map((p) => p.message).join(' ')}</Notice>}

        <div className="grid items-start gap-5 lg:grid-cols-[340px_1fr]">
          <Card as="section" className="space-y-3" aria-label="Campos">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">Campos</h2>
              <UIButton
                variant="secondary"
                size="sm"
                icon={<IconPlus className="h-4 w-4" />}
                onClick={add}
              >
                Agregar
              </UIButton>
            </div>
            {drafts.length === 0 && (
              <p className="text-sm text-gray-600">Sin campos. Agrega el primero.</p>
            )}
            <ol className="space-y-2">
              {drafts.map((draft, index) => {
                const hasProblems = byField.has(index);
                const active = draft.uid === selected;
                return (
                  <li
                    key={draft.uid}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                      active ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200'
                    } ${hasProblems ? 'border-red-400' : ''}`}
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      aria-current={active || undefined}
                      onClick={() => setSelected(draft.uid)}
                    >
                      <span className="block truncate text-sm font-medium text-gray-900">
                        {draft.label || '(sin etiqueta)'}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-gray-600">
                        <span className="truncate font-mono">{draft.key}</span>
                        <span className="whitespace-nowrap">
                          ·{' '}
                          {draft.type === 'select'
                            ? `Selección (${draft.options.length})`
                            : draft.type === 'number'
                              ? 'Número'
                              : 'Texto'}
                        </span>
                        {draft.sapReference && <span className="whitespace-nowrap">· SAP</span>}
                        {hasProblems && <span className="text-red-600">· revisar</span>}
                      </span>
                      {defaultLabel(draft) && (
                        <span
                          className="block truncate text-xs text-gray-500"
                          title={`Por defecto: ${defaultLabel(draft)}`}
                        >
                          Por defecto: {defaultLabel(draft)}
                        </span>
                      )}
                    </button>
                    <IconButton
                      label={`Subir ${draft.label || draft.key}`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <IconArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label={`Bajar ${draft.label || draft.key}`}
                      disabled={index === drafts.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <IconArrowDown className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label={`Quitar ${draft.label || draft.key}`}
                      tone="danger"
                      onClick={() => removeAt(index)}
                    >
                      <IconTrash className="h-4 w-4" />
                    </IconButton>
                  </li>
                );
              })}
            </ol>
          </Card>

          {current ? (
            <FieldPanel
              key={current.uid}
              draft={current}
              onChange={change}
              problems={byField.get(currentIndex)}
            />
          ) : (
            <Card>
              <p className="text-sm text-gray-600">Elige un campo para editarlo.</p>
            </Card>
          )}
        </div>

        <FieldPreview drafts={drafts} />
      </Page>
    </Layout>
  );
};
