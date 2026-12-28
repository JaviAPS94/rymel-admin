import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'wouter';
import {
  IconAlertTriangle,
  IconBarcode,
  IconCircleCheck,
  IconEye,
  IconPlus,
  IconX,
} from '@tabler/icons-react';
import {
  Badge,
  Button as UIButton,
  EmptyState,
  Field,
  HeaderChip,
  IconButton,
  Modal,
  Notice,
  Page,
  PageHeader,
  Pagination as UIPagination,
  SectionCard,
  Select,
  TableCard,
  Tag,
} from '@rymel/ui';
import { typeSectionHref } from '@/utils/typeSections';
import { Layout } from '@components/Layout';
import { SegmentStrip, type StripItem } from '@components/element-format/SegmentStrip';
import { SegmentEditor } from '@components/element-format/SegmentEditor';
import { ActivateFormatDialog } from '@components/element-format/ActivateFormatDialog';
import { useProductTypes } from '@hooks/useTypeSubtypes';
import {
  useCreateElementFormatDraft,
  useDiscardElementFormatDraft,
  useElementFormatElements,
  useElementFormatFieldKeys,
  useElementFormats,
  useElementFormatPreview,
  useUpdateElementFormatDraft,
} from '@hooks/useElementFormats';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { elementFormatService } from '@services/elementFormatService';
import { PAGE_SIZE, paginate, plural } from '@/utils/listing';
import {
  decoratedName,
  formatDate,
  KIND_UI,
  separatorLabel,
  toSegmentPayload,
} from '@/utils/elementFormat';
import type {
  BuiltSegment,
  ElementFormatFieldKey,
  ElementFormat,
  ElementFormatKind,
  ElementFormatStatus,
  ElementFormatImpact,
  ElementFormatSegment,
} from '@/types/elementFormat.types';

const STATUS: Record<ElementFormatStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  ACTIVE: { label: 'Activa', tone: 'success' },
  DRAFT: { label: 'Borrador', tone: 'warning' },
  RETIRED: { label: 'Retirada', tone: 'neutral' },
};

const builtToStrip = (segments: BuiltSegment[]): StripItem[] =>
  segments.map((segment) => ({
    value: segment.value,
    label: segment.label,
    role: segment.role,
    missing: segment.missing,
    joiner: segment.joiner,
  }));

const definitionToStrip = (
  segments: ElementFormatSegment[],
  fieldKeys: ElementFormatFieldKey[],
): StripItem[] =>
  segments.map((segment) => ({
    label: decoratedName(segment, fieldKeys),
    role: segment.role,
    joiner: segment.separatorBefore,
  }));

/** «28/40» si el texto tiene largo máximo. */
const LengthCounter = ({ text, max }: { text?: string | null; max?: number | null }) =>
  max && text !== undefined && text !== null ? (
    <span
      className={text.length > max ? 'ml-2 font-sans text-red-600' : 'ml-2 font-sans text-gray-500'}
    >
      {text.length}/{max}
    </span>
  ) : null;

/** «Segmento 6: …» → 6, para resaltar la fila. */
const rowsIn = (problems: string[]) =>
  new Set(
    problems
      .map((problem) => /^Segmento (\d+):/.exec(problem)?.[1])
      .filter(Boolean)
      .map(Number),
  );

/**
 * Estructura de un texto del elemento (referencia SAP o descripción) de un
 * tipo: la versión activa, el borrador editable con vista previa sobre un
 * elemento real, y el historial.
 */
export const ElementFormatPage = ({ kind = 'SAP_REFERENCE' }: { kind?: ElementFormatKind }) => {
  const { id } = useParams<{ id: string }>();
  const typeId = Number(id);
  const ui = KIND_UI[kind];
  const typesQuery = useProductTypes();
  const formatsQuery = useElementFormats(typeId, kind);
  const { data: fieldKeys = [] } = useElementFormatFieldKeys(typeId);
  const createDraft = useCreateElementFormatDraft();
  const [viewing, setViewing] = useState<ElementFormat | null>(null);

  const type = typesQuery.data?.find((candidate) => candidate.id === typeId);
  const back = { label: type?.name ?? 'Tipo', href: typeSectionHref(typeId, 'formato') };
  const formats = formatsQuery.data ?? [];
  const active = formats.find((format) => format.status === 'ACTIVE');
  const draft = formats.find((format) => format.status === 'DRAFT');

  if (typesQuery.isLoading || formatsQuery.isLoading) {
    return (
      <Layout bare>
        <PageHeader back={back} title={`Cargando ${ui.title.toLowerCase()}…`} />
        <Page>
          <div className="h-40 animate-pulse rounded-[20px] border border-gray-200 bg-white" />
        </Page>
      </Layout>
    );
  }

  if (!type || formatsQuery.error) {
    return (
      <Layout bare>
        <PageHeader back={back} title={ui.title} />
        <Page>
          <EmptyState
            tone="error"
            title={type ? 'Error al cargar las versiones' : `No existe el tipo ${id}`}
          />
        </Page>
      </Layout>
    );
  }

  const startDraft = (fromFormatId?: number) =>
    createDraft.mutate({ typeId, kind, fromFormatId }, { onSuccess: () => setViewing(null) });

  return (
    <Layout bare>
      <PageHeader
        icon={<IconBarcode />}
        back={back}
        title={`${ui.title} · ${type.name}`}
        meta={<HeaderChip mono>{type.code}</HeaderChip>}
        actions={
          !draft && (
            <UIButton
              variant="outlineLight"
              icon={<IconPlus className="h-[18px] w-[18px]" />}
              disabled={createDraft.isPending}
              onClick={() => startDraft()}
            >
              {active ? 'Nuevo borrador' : 'Crear la primera versión'}
            </UIButton>
          )
        }
      />
      <Page>
        {createDraft.error && (
          <Notice tone="danger" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            {apiErrorMessage(createDraft.error, 'No se pudo crear el borrador')}
          </Notice>
        )}

        {active ? (
          <ActiveVersionCard format={active} />
        ) : (
          <Notice tone="warning" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            {ui.noActive}
          </Notice>
        )}

        {draft && (
          <DraftEditorCard
            key={draft.id}
            draft={draft}
            active={active}
            typeId={typeId}
            fieldKeys={fieldKeys}
          />
        )}

        <HistoryCard formats={formats} onView={setViewing} />
      </Page>

      {viewing && (
        <Modal
          open
          onClose={() => setViewing(null)}
          size="lg"
          title={`Versión ${viewing.version} · ${STATUS[viewing.status].label}`}
          footer={
            viewing.status === 'RETIRED' && !draft ? (
              <UIButton
                variant="primary"
                disabled={createDraft.isPending}
                onClick={() => startDraft(viewing.id)}
              >
                Usar como base de un borrador
              </UIButton>
            ) : undefined
          }
        >
          <div className="space-y-3">
            <SegmentStrip
              aria-label={`Segmentos de la versión ${viewing.version}`}
              items={definitionToStrip(viewing.segments, fieldKeys)}
              separator={viewing.separator}
            />
            <p className="text-sm text-gray-600">
              Separador <span className="font-mono">{separatorLabel(viewing.separator)}</span> ·{' '}
              {plural(viewing.elementCount, 'elemento generado', 'elementos generados')} con esta
              versión
            </p>
            {viewing.notes && <p className="text-sm text-gray-600">{viewing.notes}</p>}
          </div>
        </Modal>
      )}
    </Layout>
  );
};

const ActiveVersionCard = ({ format }: { format: ElementFormat }) => {
  const preview = useElementFormatPreview(format.id, undefined);
  const segments = preview.data?.format?.segments;
  return (
    <SectionCard
      icon={<IconCircleCheck />}
      title={`Versión activa · v${format.version}`}
      description={`Activada el ${formatDate(format.activatedAt)}${format.activatedBy ? ` por ${format.activatedBy}` : ''}`}
    >
      {segments ? (
        <>
          <SegmentStrip
            aria-label="Segmentos de la versión activa"
            items={builtToStrip(segments)}
            separator={format.separator}
          />
          {preview.data?.element && (
            <p className="mt-2 text-sm text-gray-600">
              Ejemplo con el elemento {preview.data.element.id} (
              {preview.data.element.normName} · {preview.data.element.subTypeCode}):{' '}
              <span className="font-mono text-gray-900">{preview.data.format?.reference}</span>
              <LengthCounter text={preview.data.format?.reference} max={format.maxLength} />
              {KIND_UI[format.kind ?? 'SAP_REFERENCE'].roles && '. ◆ = dato que usa el código de diseño.'}
            </p>
          )}
        </>
      ) : (
        <SegmentStrip
          aria-label="Segmentos de la versión activa"
          items={definitionToStrip(format.segments, [])}
          separator={format.separator}
        />
      )}
    </SectionCard>
  );
};

type SaveStatus = 'saved' | 'pending' | 'saving' | 'error';

const DraftEditorCard = ({
  draft,
  active,
  typeId,
  fieldKeys,
}: {
  draft: ElementFormat;
  active: ElementFormat | undefined;
  typeId: number;
  fieldKeys: ElementFormatFieldKey[];
}) => {
  const kind = draft.kind ?? 'SAP_REFERENCE';
  const ui = KIND_UI[kind];
  const [segments, setSegments] = useState<ElementFormatSegment[]>(() =>
    toSegmentPayload(draft.segments, kind),
  );
  const [separator, setSeparator] = useState(draft.separator);
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [revision, setRevision] = useState(draft.updatedAt);
  const [problems, setProblems] = useState<string[]>([]);
  const [impact, setImpact] = useState<ElementFormatImpact | null>(null);
  const [checking, setChecking] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [elementId, setElementId] = useState<number | undefined>();

  const update = useUpdateElementFormatDraft();
  const discard = useDiscardElementFormatDraft();
  const { data: elements = [] } = useElementFormatElements(typeId, '');
  const preview = useElementFormatPreview(draft.id, elementId, revision);

  // Guardado automático: un guardado a la vez; si hubo cambios mientras tanto,
  // se vuelve a guardar al terminar con lo último.
  const payload = JSON.stringify({ separator, segments: toSegmentPayload(segments, kind) });
  const latest = useRef(payload);
  latest.current = payload;
  const saved = useRef(payload);
  const updatedAt = useRef(draft.updatedAt);
  const inFlight = useRef(false);

  const save = useRef(async () => {});
  save.current = async () => {
    if (inFlight.current || latest.current === saved.current) return;
    inFlight.current = true;
    setStatus('saving');
    const sending = latest.current;
    let ok = false;
    try {
      const result = await update.mutateAsync({
        id: draft.id,
        data: { ...JSON.parse(sending), updatedAt: updatedAt.current },
      });
      saved.current = sending;
      updatedAt.current = result.updatedAt;
      setRevision(result.updatedAt);
      setSaveError(null);
      setStatus(latest.current === sending ? 'saved' : 'pending');
      ok = true;
    } catch (error) {
      setStatus('error');
      setSaveError(apiErrorMessage(error, 'No se pudo guardar el borrador'));
    } finally {
      inFlight.current = false;
    }
    if (ok && latest.current !== saved.current) void save.current();
  };

  useEffect(() => {
    if (payload === saved.current) return;
    setStatus('pending');
    setProblems([]);
    const timer = setTimeout(() => void save.current(), 600);
    return () => clearTimeout(timer);
  }, [payload]);

  const tryActivate = async () => {
    setChecking(true);
    setProblems([]);
    try {
      const result = await elementFormatService.impact(draft.id);
      if (result.problems.length) setProblems(result.problems);
      else setImpact(result);
    } catch (error) {
      setSaveError(apiErrorMessage(error, 'No se pudo calcular el impacto'));
    } finally {
      setChecking(false);
    }
  };

  const elementOptions = useMemo(
    () =>
      elements.map((element) => ({
        value: element.id,
        label: `${element.id} · ${element.normName} · ${element.subTypeCode}`,
      })),
    [elements],
  );

  const draftReference = preview.data?.format?.reference;
  const activeReference = preview.data?.active?.reference;
  const changed = draftReference !== undefined && draftReference !== activeReference;
  const busy = status !== 'saved';

  return (
    <SectionCard
      title={`Borrador · v${draft.version}`}
      description={active ? `Copia de v${active.version}. Se guarda solo.` : 'Se guarda solo.'}
      actions={
        <div className="flex gap-2">
          <UIButton variant="secondary" onClick={() => setConfirmDiscard(true)}>
            Descartar
          </UIButton>
          <span title={busy ? 'Espera a que se guarde el borrador' : undefined}>
            <UIButton
              variant="primary"
              disabled={busy || checking}
              onClick={() => void tryActivate()}
            >
              {checking ? 'Revisando…' : `Activar v${draft.version}…`}
            </UIButton>
          </span>
        </div>
      }
    >
      <div className="space-y-5">
        {problems.length > 0 && (
          <Notice
            tone="danger"
            title={`No se puede activar la v${draft.version}`}
            icon={<IconX className="h-[18px] w-[18px]" />}
          >
            <ul className="list-disc pl-4">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </Notice>
        )}
        {saveError && (
          <Notice tone="danger" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            {saveError}
          </Notice>
        )}

        <Field label="Separador" className="max-w-[160px]">
          <Select
            aria-label="Separador"
            options={ui.separators.map((value) => ({ value, label: separatorLabel(value) }))}
            value={separator}
            onChange={(value) => value && setSeparator(value)}
            searchable={false}
            clearable={false}
          />
        </Field>

        <SegmentEditor
          kind={kind}
          segments={segments}
          onChange={setSegments}
          fieldKeys={fieldKeys}
          invalidRows={rowsIn(problems)}
        />

        {/*
          `SectionCard` recorta su contenido (`overflow-hidden`) y este bloque es
          lo último de la tarjeta: con la lista de elementos abierta gana alto
          para que el menú no quede cortado, como `HorizontalScroll`.
        */}
        <div
          data-testid="preview-box"
          className="rounded-xl border border-gray-200 bg-gray-50 p-4 [&:has([aria-expanded=true])]:pb-72"
        >
          <p className="mb-3 font-semibold text-gray-900">Vista previa</p>
          <Field label="Elemento de ejemplo" className="max-w-md">
            <Select
              aria-label="Elemento de ejemplo"
              options={elementOptions}
              value={elementId ?? preview.data?.element?.id}
              onChange={setElementId}
              placeholder="El más reciente"
              emptyText="Este tipo no tiene elementos"
            />
          </Field>
          {preview.data?.format ? (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-gray-600">
                {preview.data.active ? `Actual (v${preview.data.active.version})` : 'Actual'}
              </dt>
              <dd className="font-mono" data-testid="preview-active">
                {activeReference ?? '—'}
                <LengthCounter text={activeReference} max={draft.maxLength} />
              </dd>
              <dt className="text-gray-600">Borrador (v{draft.version})</dt>
              <dd className="font-mono" data-testid="preview-draft">
                {draftReference}
                <LengthCounter text={draftReference} max={draft.maxLength} />
                {changed && (
                  <span className="ml-2">
                    <Badge tone="warning">cambia</Badge>
                  </span>
                )}
              </dd>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-gray-600">
              {preview.isLoading ? 'Calculando…' : 'Sin elementos para la vista previa.'}
            </p>
          )}
          {preview.data?.format?.errors.length ? (
            <ul className="mt-2 list-disc pl-5 text-sm text-amber-700">
              {preview.data.format.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <p className="text-sm text-gray-600" role="status">
          {status === 'saved' && '✓ Guardado'}
          {status === 'pending' && 'Cambios sin guardar…'}
          {status === 'saving' && 'Guardando…'}
          {status === 'error' && 'No se guardó'}
        </p>
      </div>

      {impact && (
        <ActivateFormatDialog
          formatId={draft.id}
          impact={impact}
          onClose={() => setImpact(null)}
          onRejected={setProblems}
        />
      )}
      {confirmDiscard && (
        <Modal
          open
          onClose={() => setConfirmDiscard(false)}
          title={`Descartar el borrador v${draft.version}`}
          footer={
            <>
              <UIButton variant="secondary" onClick={() => setConfirmDiscard(false)}>
                Cancelar
              </UIButton>
              <UIButton
                variant="danger"
                disabled={discard.isPending}
                onClick={() => discard.mutate(draft.id)}
              >
                Descartar
              </UIButton>
            </>
          }
        >
          <p className="text-gray-700">
            Se pierden los cambios del borrador. La versión activa no cambia.
          </p>
        </Modal>
      )}
    </SectionCard>
  );
};

const HistoryCard = ({
  formats,
  onView,
}: {
  formats: ElementFormat[];
  onView: (format: ElementFormat) => void;
}) => {
  const [page, setPage] = useState(1);
  const { rows, totalPages, currentPage } = paginate(formats, page);
  return (
    <TableCard
      aria-label="Historial de versiones"
      minWidth={640}
      footer={
        totalPages > 1 ? (
          <UIPagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            totalItems={formats.length}
            pageSize={PAGE_SIZE}
          />
        ) : undefined
      }
    >
      <table className="rm-table">
        <thead>
          <tr>
            <th>Versión</th>
            <th>Estado</th>
            <th>Activada</th>
            <th>Por</th>
            <th>Elementos</th>
            <th>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="py-10 text-center text-gray-600">
                Aún no hay versiones
              </td>
            </tr>
          )}
          {rows.map((format) => (
            <tr key={format.id}>
              <td>
                <Tag mono>v{format.version}</Tag>
              </td>
              <td>
                <Badge tone={STATUS[format.status].tone} dot>
                  {STATUS[format.status].label}
                </Badge>
              </td>
              <td>{formatDate(format.activatedAt)}</td>
              <td className="text-gray-600">{format.activatedBy ?? '—'}</td>
              <td>{format.elementCount}</td>
              <td data-align="right">
                <IconButton label={`Ver v${format.version}`} onClick={() => onView(format)}>
                  <IconEye className="h-[18px] w-[18px]" />
                </IconButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  );
};
