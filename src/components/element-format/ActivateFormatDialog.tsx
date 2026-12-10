import { useState } from 'react';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import { Button as UIButton, Modal, Notice } from '@rymel/ui';
import { useActivateElementFormat } from '@hooks/useElementFormats';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { KIND_UI } from '@/utils/elementFormat';
import type { ElementFormatImpact } from '@/types/elementFormat.types';

interface ActivateFormatDialogProps {
  formatId: number;
  impact: ElementFormatImpact;
  onClose: () => void;
  /** Problemas de activación que devolvió el back (409). */
  onRejected: (problems: string[]) => void;
}

const Line = ({ ok, title, children }: { ok: boolean; title: string; children: React.ReactNode }) => (
  <div className="flex gap-3">
    <span className={ok ? 'text-emerald-600' : 'text-amber-600'}>
      {ok ? <IconCheck className="h-5 w-5" /> : <IconAlertTriangle className="h-5 w-5" />}
    </span>
    <div>
      <p className="font-semibold text-gray-900">{title}</p>
      <div className="text-sm text-gray-600">{children}</div>
    </div>
  </div>
);

/** Confirmación con lo que cambia (design D7). Los elementos existentes no cambian. */
export const ActivateFormatDialog = ({
  formatId,
  impact,
  onClose,
  onRejected,
}: ActivateFormatDialogProps) => {
  const activate = useActivateElementFormat();
  const [error, setError] = useState<string | null>(null);
  const { boms, roleChanges, tooLong } = impact;
  const ui = KIND_UI[impact.kind ?? 'SAP_REFERENCE'];

  const confirm = () => {
    setError(null);
    activate.mutate(formatId, {
      onSuccess: onClose,
      onError: (err) => {
        const problems = (err as { response?: { data?: { problems?: string[] } } })?.response?.data
          ?.problems;
        if (problems?.length) {
          onRejected(problems);
          onClose();
        } else {
          setError(apiErrorMessage(err, 'No se pudo activar'));
        }
      },
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Activar la versión ${impact.draftVersion} de la ${ui.title.toLowerCase()}`}
      footer={
        <>
          <UIButton variant="secondary" onClick={onClose}>
            Cancelar
          </UIButton>
          <UIButton variant="primary" onClick={confirm} disabled={activate.isPending}>
            {activate.isPending ? 'Activando…' : `Activar v${impact.draftVersion}`}
          </UIButton>
        </>
      }
    >
      <div className="space-y-5">
        <p className="text-gray-700">
          {ui.frozen} <strong>no cambian</strong>. La v{impact.draftVersion} se
          usará en los elementos nuevos y en los que se editen desde ahora.
        </p>

        {impact.sample.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold text-gray-900">
              Ejemplos ({impact.sample.length} elementos recientes)
            </p>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="rm-table" aria-label="Ejemplos de impacto">
                <thead>
                  <tr>
                    <th>Id</th>
                    <th>{impact.activeVersion ? `Hoy (v${impact.activeVersion})` : 'Hoy'}</th>
                    <th>Con v{impact.draftVersion}</th>
                  </tr>
                </thead>
                <tbody>
                  {impact.sample.map((row) => (
                    <tr key={row.elementId}>
                      <td className="text-gray-600">{row.elementId}</td>
                      <td className="font-mono text-sm">{row.current}</td>
                      <td
                        className={
                          row.current === row.withDraft
                            ? 'font-mono text-sm'
                            : 'font-mono text-sm font-semibold text-rymel-indigo'
                        }
                      >
                        {row.withDraft}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tooLong && (
          <Line ok={tooLong.count === 0} title="Largo">
            {tooLong.count === 0
              ? `Todos los elementos caben en ${tooLong.maxLength} caracteres (el más largo: ${tooLong.longest.length})`
              : `${tooLong.count} elemento(s) pasarían de ${tooLong.maxLength} caracteres`}
          </Line>
        )}

        {boms && (
        <div className="space-y-3">
          <Line ok={boms.lost.length === 0} title="Listados de materiales">
            {boms.lost.length === 0 ? (
              boms.total === 0 ? (
                'No hay BOM vinculados por referencia'
              ) : (
                `Los ${boms.total} BOM se seguirán encontrando`
              )
            ) : (
              <ul className="list-disc pl-4">
                {boms.lost.map((bom) => (
                  <li key={bom.code}>
                    El BOM <span className="font-mono">«{bom.code}»</span> ya no se encontrará para
                    elementos nuevos como el {bom.exampleElementId}.
                  </li>
                ))}
              </ul>
            )}
          </Line>
          <Line ok={roleChanges.length === 0} title="Código de diseño">
            {roleChanges.length === 0 ? (
              'Sin cambios en los roles'
            ) : (
              <>
                <ul className="list-disc pl-4">
                  {roleChanges.map((change) => (
                    <li key={change.role}>
                      {change.label}:{' '}
                      {change.from ? `posición ${change.from.position}` : 'no estaba'} →{' '}
                      {change.to ? `posición ${change.to.position}` : 'no está'}
                    </li>
                  ))}
                </ul>
                No afecta los códigos ya emitidos.
              </>
            )}
          </Line>
        </div>
        )}

        {error && (
          <Notice tone="danger" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            {error}
          </Notice>
        )}
      </div>
    </Modal>
  );
};
