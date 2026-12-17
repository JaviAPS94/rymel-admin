import { useState } from 'react';
import { IconTrash } from '@tabler/icons-react';
import {
  Badge,
  Button as UIButton,
  IconButton,
  Input,
  Notice,
  SectionCard,
  TableCard,
} from '@rymel/ui';
import { useRemoveEquivalence, useSaveEquivalence, useValuesInUse } from '@hooks/useSiesaCriteria';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { majorError } from '@/utils/siesaCriteria';
import type { CriterionPlan } from '@/types/siesaCriteria.types';

interface Row {
  value: string;
  elementCount: number;
  equivalenceId?: number;
  major: string | null;
}

/** Una fila: valor → mayor, editable en su lugar. */
const EquivalenceRow = ({
  typeId,
  plan,
  row,
}: {
  typeId: number;
  plan: CriterionPlan;
  row: Row;
}) => {
  const save = useSaveEquivalence(typeId, plan.id);
  const remove = useRemoveEquivalence(typeId, plan.id);
  const [major, setMajor] = useState(row.major ?? '');
  const [error, setError] = useState<string>();
  const dirty = major.trim() !== (row.major ?? '');

  const onSave = () => {
    const local = majorError(major);
    if (local) return setError(local);
    setError(undefined);
    save.mutate(
      { id: row.equivalenceId, sourceValue: row.value, major: major.trim() },
      {
        onError: (err) => setError(apiErrorMessage(err, 'No se pudo guardar la equivalencia')),
      },
    );
  };

  return (
    <tr data-testid={`equivalence-${row.value}`}>
      <td className="font-mono">{row.value}</td>
      <td className="text-gray-600">{row.elementCount || '—'}</td>
      <td>
        <Input
          className="w-36"
          mono
          aria-label={`Mayor de ${row.value}`}
          value={major}
          maxLength={4}
          invalid={!!error}
          placeholder="Sin equivalencia"
          onChange={(event) => setMajor(event.target.value)}
        />
        {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
      </td>
      <td>{!row.major && <Badge tone="warning">Sin equivalencia</Badge>}</td>
      <td className="text-right">
        <div className="flex justify-end gap-2">
          <UIButton
            variant="secondary"
            disabled={!dirty || !major.trim()}
            loading={save.isPending}
            onClick={onSave}
          >
            Guardar
          </UIButton>
          {row.equivalenceId && (
            <IconButton
              label={`Borrar equivalencia de ${row.value}`}
              onClick={() => remove.mutate(row.equivalenceId!)}
            >
              <IconTrash className="h-[18px] w-[18px]" />
            </IconButton>
          )}
        </div>
      </td>
    </tr>
  );
};

/**
 * Equivalencias de un plan que no es fijo: los valores que ya usan los
 * elementos del tipo (con o sin equivalencia) y las equivalencias guardadas.
 */
export const CriterionEquivalences = ({
  typeId,
  plan,
}: {
  typeId: number;
  plan: CriterionPlan;
}) => {
  const { data: inUse = [], isLoading } = useValuesInUse(typeId, plan.id);
  const save = useSaveEquivalence(typeId, plan.id);
  const [newValue, setNewValue] = useState('');
  const [newMajor, setNewMajor] = useState('');
  const [newError, setNewError] = useState<string>();

  const byValue = new Map<string, Row>();
  for (const value of inUse)
    byValue.set(value.value, {
      value: value.value,
      elementCount: value.elementCount,
      major: value.major,
    });
  for (const eq of plan.equivalences) {
    const row = byValue.get(eq.sourceValue) ?? {
      value: eq.sourceValue,
      elementCount: 0,
      major: null,
    };
    byValue.set(eq.sourceValue, {
      ...row,
      equivalenceId: eq.id,
      major: eq.major,
    });
  }
  const rows = [...byValue.values()].sort((a, b) =>
    a.value.localeCompare(b.value, 'es', { numeric: true }),
  );
  const missing = rows.filter((row) => !row.major && row.elementCount > 0).length;

  const onAdd = () => {
    const error = !newValue.trim() ? 'Escribe el valor' : majorError(newMajor);
    if (error) return setNewError(error);
    setNewError(undefined);
    save.mutate(
      { sourceValue: newValue.trim(), major: newMajor.trim() },
      {
        onSuccess: () => {
          setNewValue('');
          setNewMajor('');
        },
        onError: (err) => setNewError(apiErrorMessage(err, 'No se pudo agregar la equivalencia')),
      },
    );
  };

  return (
    <SectionCard
      title={`Equivalencias del plan ${plan.plan}`}
      description="Cada valor de los elementos se envía a Siesa como su mayor. Un valor sin equivalencia bloquea la matrícula de sus elementos."
    >
      {missing > 0 && (
        <div className="mb-3">
          <Notice tone="warning">{missing} valores en uso no tienen equivalencia.</Notice>
        </div>
      )}
      <TableCard aria-label={`Equivalencias del plan ${plan.plan}`}>
        <table className="rm-table">
          <thead>
            <tr>
              <th>Valor</th>
              <th>Elementos</th>
              <th>Mayor</th>
              <th />
              <th />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5}>Cargando…</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-gray-600">
                  Ningún elemento del tipo tiene un valor para este plan.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <EquivalenceRow
                  key={`${row.value}-${row.equivalenceId ?? 'n'}-${row.major ?? ''}`}
                  typeId={typeId}
                  plan={plan}
                  row={row}
                />
              ))
            )}
          </tbody>
        </table>
      </TableCard>
      <div className="mt-4 flex flex-wrap items-start gap-2">
        <div className="w-48">
          <Input
            aria-label="Valor nuevo"
            mono
            placeholder="Valor (13200)"
            value={newValue}
            maxLength={60}
            onChange={(event) => setNewValue(event.target.value)}
          />
        </div>
        <div className="w-36">
          <Input
            aria-label="Mayor nuevo"
            mono
            placeholder="Mayor (13.8)"
            value={newMajor}
            maxLength={4}
            onChange={(event) => setNewMajor(event.target.value)}
          />
        </div>
        <UIButton variant="secondary" loading={save.isPending} onClick={onAdd}>
          Agregar equivalencia
        </UIButton>
      </div>
      {newError && <p className="mt-1 text-sm text-red-700">{newError}</p>}
    </SectionCard>
  );
};

/**
 * Plan de valor directo: no hay equivalencias. Muestra los valores que usan
 * los elementos del tipo y si se pueden enviar tal cual (1 a 4 caracteres,
 * sin espacios).
 */
export const CriterionDirectValues = ({
  typeId,
  plan,
}: {
  typeId: number;
  plan: CriterionPlan;
}) => {
  const { data: inUse = [], isLoading } = useValuesInUse(typeId, plan.id);
  const invalid = inUse.filter((value) => !value.major);
  return (
    <SectionCard
      title={`Valores del plan ${plan.plan}`}
      description="Valor directo: cada valor de los elementos se envía a Siesa tal cual, sin equivalencias."
    >
      {invalid.length > 0 && (
        <div className="mb-3">
          <Notice tone="warning">
            {invalid.length} valores en uso no se pueden enviar tal cual (deben tener de 1 a 4
            caracteres, sin espacios).
          </Notice>
        </div>
      )}
      <TableCard aria-label={`Valores del plan ${plan.plan}`}>
        <table className="rm-table">
          <thead>
            <tr>
              <th>Valor</th>
              <th>Elementos</th>
              <th>Se envía</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={3}>Cargando…</td>
              </tr>
            ) : inUse.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-gray-600">
                  Ningún elemento del tipo tiene un valor para este plan.
                </td>
              </tr>
            ) : (
              inUse.map((value) => (
                <tr key={value.value} data-testid={`direct-${value.value}`}>
                  <td className="font-mono">{value.value}</td>
                  <td className="text-gray-600">{value.elementCount}</td>
                  <td>
                    {value.major ? (
                      <span className="font-mono">{value.major}</span>
                    ) : (
                      <Badge tone="warning">No cabe en 4 caracteres</Badge>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </TableCard>
    </SectionCard>
  );
};
