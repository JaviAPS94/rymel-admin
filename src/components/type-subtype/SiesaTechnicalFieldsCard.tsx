import { useLocation } from 'wouter';
import { IconAlertTriangle, IconArrowRight, IconFileDescription } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { useTechnicalElementFields, useTechnicalFields } from '@hooks/useSiesaTechnicalFields';
import { missingRequired, originOf } from '@/utils/siesaTechnicalFields';
import { DESCRIPTION_CODE_FIELD } from '@/utils/siesaCodes';
import { SummaryList } from './SummaryList';

/**
 * Resumen del plano Descripciones técnicas del tipo: su código y sus campos,
 * con enlace a su configuración.
 */
export const SiesaTechnicalFieldsCard = ({
  typeId,
  descriptionCode,
}: {
  typeId: number;
  descriptionCode?: string | null;
}) => {
  const [, navigate] = useLocation();
  const { data: fields = [], isLoading } = useTechnicalFields(typeId);
  const { data: elementFields = [] } = useTechnicalElementFields(typeId);
  const labelOf = (key: string) => elementFields.find((field) => field.key === key)?.label ?? key;
  const missing = missingRequired(fields);

  return (
    <SectionCard
      icon={<IconFileDescription />}
      title="Descripciones técnicas"
      description={
        isLoading ? 'Cargando…' : fields.length ? `${fields.length} campos` : 'Sin campos configurados'
      }
      actions={
        <UIButton
          variant="secondary"
          icon={<IconArrowRight className="h-[18px] w-[18px]" />}
          onClick={() => navigate(`/types/${typeId}/siesa-technical-fields`)}
          aria-label="Configurar descripciones técnicas de Siesa"
        >
          Configurar
        </UIButton>
      }
    >
      <dl className="m-0 mb-4 flex items-baseline justify-between gap-4 border-b border-gray-100 pb-4 text-sm">
        <dt className="text-gray-600">{DESCRIPTION_CODE_FIELD.label}</dt>
        <dd className="m-0 text-right" data-testid="siesa-siesaDescriptionCode">
          {descriptionCode ? (
            <span className="font-mono text-gray-900">{descriptionCode}</span>
          ) : (
            <span className="text-gray-500">Lo pone la API: {DESCRIPTION_CODE_FIELD.apiDefault}</span>
          )}
        </dd>
      </dl>
      {fields.length > 0 ? (
        <SummaryList
          rows={fields.map((field) => ({
            key: field.id,
            code: field.siesaField,
            hint: field.name !== field.siesaField ? `${field.siesaField} · ${field.name}` : undefined,
            origin: originOf(field, labelOf),
            testId: `technical-${field.siesaField}`,
          }))}
          singular="campo"
          plural="campos"
          onMore={() => navigate(`/types/${typeId}/siesa-technical-fields`)}
        />
      ) : (
        !isLoading && (
          <p className="text-sm text-gray-600">
            Sin campos no se pueden matricular las descripciones técnicas de este tipo en Siesa.
          </p>
        )
      )}
      {fields.length > 0 && missing.length > 0 && (
        <div className="mt-3">
          <Notice tone="warning" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            Faltan obligatorios de la guía: {missing.join(', ')}.
          </Notice>
        </div>
      )}
    </SectionCard>
  );
};
