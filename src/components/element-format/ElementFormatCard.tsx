import { useLocation } from 'wouter';
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBarcode,
  IconFileDescription,
} from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import {
  useElementFormatFieldKeys,
  useElementFormats,
  useElementFormatPreview,
} from '@hooks/useElementFormats';
import { decoratedName, formatDate, KIND_UI, separatorLabel } from '@/utils/elementFormat';
import type { ElementFormatKind } from '@/types/elementFormat.types';

/** Resumen de un texto del elemento (referencia SAP o descripción) con enlace a su configuración. */
export const ElementFormatCard = ({
  typeId,
  kind = 'SAP_REFERENCE',
}: {
  typeId: number;
  kind?: ElementFormatKind;
}) => {
  const [, navigate] = useLocation();
  const ui = KIND_UI[kind];
  const { data: formats = [], isLoading } = useElementFormats(typeId, kind);
  const { data: fieldKeys = [] } = useElementFormatFieldKeys(typeId);
  const active = formats.find((format) => format.status === 'ACTIVE');
  const draft = formats.find((format) => format.status === 'DRAFT');
  const preview = useElementFormatPreview(active?.id, undefined);
  const example = preview.data?.format;

  return (
    <SectionCard
      icon={kind === 'DESCRIPTION' ? <IconFileDescription /> : <IconBarcode />}
      title={ui.title}
      description={
        active
          ? `v${active.version} · activa desde ${formatDate(active.activatedAt)}`
          : isLoading
            ? 'Cargando…'
            : 'Sin estructura activa'
      }
      actions={
        <UIButton
          variant="secondary"
          icon={<IconArrowRight className="h-[18px] w-[18px]" />}
          onClick={() => navigate(`/types/${typeId}/${ui.path}`)}
          aria-label={`Configurar ${ui.title.toLowerCase()}`}
        >
          Configurar
        </UIButton>
      }
    >
      {active ? (
        <div className="space-y-2 text-sm">
          <p className="text-gray-700">
            {active.segments.map((segment) => decoratedName(segment, fieldKeys)).join(' · ')}
            <span className="ml-3 text-gray-500">
              separador <span className="font-mono">{separatorLabel(active.separator)}</span>
            </span>
          </p>
          {example && (
            <p className="text-gray-700">
              Ejemplo:{' '}
              <span className="font-mono" data-testid={`${ui.testId}-example`}>
                {example.reference}
              </span>
              {example.maxLength && (
                <span className="ml-2 text-gray-500">
                  {example.length}/{example.maxLength}
                </span>
              )}
            </p>
          )}
        </div>
      ) : (
        !isLoading && <p className="text-sm text-gray-600">{ui.noActive}</p>
      )}
      {draft && (
        <div className="mt-3">
          <Notice tone="warning" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            Hay un borrador (v{draft.version}) sin activar.
          </Notice>
        </div>
      )}
    </SectionCard>
  );
};
