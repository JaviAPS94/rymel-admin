import { useState } from 'react';
import {
  IconArrowDown,
  IconArrowUp,
  IconGripVertical,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import { Button as UIButton, IconButton, Input, Select, cx } from '@rymel/ui';
import { HorizontalScroll } from './HorizontalScroll';
import {
  KIND_UI,
  moveItem,
  ROLE_OPTIONS,
  separatorLabel,
  SOURCE_OPTIONS,
} from '@/utils/elementFormat';
import type {
  ElementFormatFieldKey,
  ElementFormatKind,
  SapReferenceRole,
  ElementFormatSegment,
  ElementFormatSource,
} from '@/types/elementFormat.types';

/** Valor del select de unión: `null` (el separador) no puede ser un valor. */
const SAME_AS_SEPARATOR = '__separator__';

interface SegmentEditorProps {
  kind?: ElementFormatKind;
  segments: ElementFormatSegment[];
  onChange: (segments: ElementFormatSegment[]) => void;
  fieldKeys: ElementFormatFieldKey[];
  /** Filas (1-based) que nombra un error de activación. */
  invalidRows?: Set<number>;
}

/**
 * Tabla ordenable de segmentos, con columnas angostas. Solo se desplaza en
 * horizontal si no cabe (ver `HorizontalScroll`). Se reordena arrastrando el
 * asa o con las flechas (teclado). El valor depende de
 * la fuente: campo, texto fijo, textos de estándar/especial o nada. La
 * referencia SAP tiene Rol; la descripción, Prefijo, Sufijo y Unión.
 */
export const SegmentEditor = ({
  kind = 'SAP_REFERENCE',
  segments,
  onChange,
  fieldKeys,
  invalidRows,
}: SegmentEditorProps) => {
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const update = (index: number, patch: Partial<ElementFormatSegment>) =>
    onChange(segments.map((segment, i) => (i === index ? { ...segment, ...patch } : segment)));

  const changeSource = (index: number, source: ElementFormatSource | undefined) => {
    if (!source) return;
    const kindText = source === 'SPECIFICATION_KIND';
    update(index, {
      source,
      fieldKey: null,
      literal: null,
      standardText: kindText ? 'ST' : null,
      specialText: kindText ? 'SP' : null,
      ...(kindText ? { prefix: null, suffix: null } : {}),
    });
  };

  const ui = KIND_UI[kind];
  const sourceOptions = SOURCE_OPTIONS.filter((option) => ui.sources.includes(option.value));
  const joinOptions = [
    { value: SAME_AS_SEPARATOR, label: 'Separador' },
    { value: '', label: 'Pegado' },
    ...ui.separators.map((value) => ({ value, label: separatorLabel(value) })),
  ];

  const usedRoles = new Set(segments.map((segment) => segment.role).filter(Boolean));
  const fieldOptions = fieldKeys.map((field) => ({
    value: field.key,
    label:
      `${field.label} (${field.key})` +
      (field.missingIn.length ? ` — falta en ${field.missingIn.length} subtipo(s)` : ''),
  }));

  const muted = <span className="text-gray-400">—</span>;
  const columns = ui.roles ? 5 : 7;

  return (
    <div>
      <HorizontalScroll className="rounded-xl border border-gray-200">
        <table
          className={cx('rm-table w-full table-fixed', ui.roles ? 'min-w-[760px]' : 'min-w-[900px]')}
          aria-label="Segmentos del borrador"
        >
          <colgroup>
            <col className="w-[132px]" />
            <col className="w-[180px]" />
            <col />
            {ui.roles ? (
              <col className="w-[190px]" />
            ) : (
              <>
                <col className="w-[84px]" />
                <col className="w-[84px]" />
                <col className="w-[128px]" />
              </>
            )}
            <col className="w-[56px]" />
          </colgroup>
          <thead>
            <tr>
              <th>
                <span className="sr-only">Orden</span>
              </th>
              <th>Fuente</th>
              <th>Valor</th>
              {ui.roles ? (
                <th>Rol</th>
              ) : (
                <>
                  <th>Prefijo</th>
                  <th>Sufijo</th>
                  <th title="Lo que va entre este segmento y el anterior">Unión</th>
                </>
              )}
              <th>
                <span className="sr-only">Quitar</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {segments.length === 0 && (
              <tr>
                <td colSpan={columns} className="py-8 text-center text-gray-600">
                  Sin segmentos. Agrega el primero.
                </td>
              </tr>
            )}
            {segments.map((segment, index) => {
              const n = index + 1;
              const roleOptions = ROLE_OPTIONS.filter(
                (option) => option.value === segment.role || !usedRoles.has(option.value),
              ).map(({ value, label }) => ({ value, label }));
              const kindText = segment.source === 'SPECIFICATION_KIND';
              return (
                <tr
                  key={index}
                  data-testid={`segment-row-${n}`}
                  draggable
                  onDragStart={() => setDragFrom(index)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragFrom !== null) onChange(moveItem(segments, dragFrom, index));
                    setDragFrom(null);
                  }}
                  onDragEnd={() => setDragFrom(null)}
                  className={cx(
                    invalidRows?.has(n) && 'bg-red-50',
                    dragFrom === index && 'opacity-50',
                  )}
                >
                  <td>
                    <div className="flex items-center gap-1">
                      <IconGripVertical aria-hidden className="h-4 w-4 shrink-0 cursor-grab text-gray-400" />
                      <span className="w-4 text-right text-sm text-gray-500">{n}</span>
                      <IconButton
                        label={`Subir segmento ${n}`}
                        disabled={index === 0}
                        onClick={() => onChange(moveItem(segments, index, index - 1))}
                      >
                        <IconArrowUp className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label={`Bajar segmento ${n}`}
                        disabled={index === segments.length - 1}
                        onClick={() => onChange(moveItem(segments, index, index + 1))}
                      >
                        <IconArrowDown className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </td>
                  <td>
                    <Select
                      aria-label={`Fuente del segmento ${n}`}
                      options={sourceOptions}
                      value={segment.source}
                      onChange={(value) => changeSource(index, value)}
                      searchable={false}
                      clearable={false}
                    />
                  </td>
                  <td>
                    {segment.source === 'ELEMENT_FIELD' && (
                      <Select
                        aria-label={`Campo del segmento ${n}`}
                        options={fieldOptions}
                        value={segment.fieldKey ?? undefined}
                        onChange={(value) => update(index, { fieldKey: value ?? null })}
                        placeholder="Elige el campo"
                        clearable={false}
                        invalid={!segment.fieldKey}
                      />
                    )}
                    {segment.source === 'LITERAL' && (
                      <Input
                        aria-label={`Texto fijo del segmento ${n}`}
                        value={segment.literal ?? ''}
                        maxLength={20}
                        onChange={(event) => update(index, { literal: event.target.value })}
                        placeholder="Ej. TR"
                      />
                    )}
                    {kindText && (
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={`Texto estándar del segmento ${n}`}
                          title="Texto si el elemento es estándar"
                          value={segment.standardText ?? ''}
                          maxLength={10}
                          placeholder="Estándar"
                          onChange={(event) => update(index, { standardText: event.target.value })}
                        />
                        <span className="text-gray-400">/</span>
                        <Input
                          aria-label={`Texto especial del segmento ${n}`}
                          title="Texto si el elemento es especial"
                          value={segment.specialText ?? ''}
                          maxLength={10}
                          placeholder="Especial"
                          onChange={(event) => update(index, { specialText: event.target.value })}
                        />
                      </div>
                    )}
                    {!['ELEMENT_FIELD', 'LITERAL', 'SPECIFICATION_KIND'].includes(segment.source) && (
                      <span className="text-sm text-gray-500">Lo pone el sistema</span>
                    )}
                  </td>
                  {ui.roles ? (
                    <td>
                      <Select<SapReferenceRole>
                        aria-label={`Rol del segmento ${n}`}
                        options={roleOptions}
                        value={segment.role ?? undefined}
                        onChange={(value) => update(index, { role: value ?? null })}
                        placeholder="—"
                        searchable={false}
                      />
                    </td>
                  ) : (
                    <>
                      {(['prefix', 'suffix'] as const).map((piece) => (
                        <td key={piece}>
                          {kindText ? (
                            muted
                          ) : (
                            <Input
                              aria-label={`${piece === 'prefix' ? 'Prefijo' : 'Sufijo'} del segmento ${n}`}
                              value={segment[piece] ?? ''}
                              maxLength={10}
                              onChange={(event) => update(index, { [piece]: event.target.value })}
                            />
                          )}
                        </td>
                      ))}
                      <td>
                        {index === 0 ? (
                          muted
                        ) : (
                          <Select
                            aria-label={`Unión del segmento ${n}`}
                            options={joinOptions}
                            value={segment.separatorBefore ?? SAME_AS_SEPARATOR}
                            onChange={(value) =>
                              update(index, {
                                separatorBefore:
                                  value === undefined || value === SAME_AS_SEPARATOR ? null : value,
                              })
                            }
                            searchable={false}
                            clearable={false}
                          />
                        )}
                      </td>
                    </>
                  )}
                  <td data-align="right">
                    <IconButton
                      label={`Quitar segmento ${n}`}
                      tone="danger"
                      onClick={() => onChange(segments.filter((_, i) => i !== index))}
                    >
                      <IconTrash className="h-[18px] w-[18px]" />
                    </IconButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </HorizontalScroll>
      <div className="mt-3">
        <UIButton
          variant="secondary"
          icon={<IconPlus className="h-[18px] w-[18px]" />}
          onClick={() =>
            onChange([...segments, { source: 'ELEMENT_FIELD', fieldKey: null, role: null }])
          }
        >
          Agregar segmento
        </UIButton>
      </div>
    </div>
  );
};
