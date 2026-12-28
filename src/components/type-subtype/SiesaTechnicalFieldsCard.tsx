import { useLocation } from 'wouter';
import { IconAlertTriangle, IconArrowRight, IconFileDescription } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { useTechnicalElementFields, useTechnicalFields } from '@hooks/useSiesaTechnicalFields';
import { missingRequired, originOf } from '@/utils/siesaTechnicalFields';
import { SummaryList } from './SummaryList';

/** Resumen de las descripciones técnicas de Siesa del tipo, con enlace a su configuración. */
export const SiesaTechnicalFieldsCard = ({ typeId }: { typeId: number }) => {
  const [, navigate] = useLocation();
  const { data: fields = [], isLoading } = useTechnicalFields(typeId);
  const { data: elementFields = [] } = useTechnicalElementFields(typeId);
  const labelOf = (key: string) => elementFields.find((field) => field.key === key)?.label ?? key;
  const missing = missingRequired(fields);

  return (
    <SectionCard
      icon={<IconFileDescription />}
      title="Descripciones técnicas de Siesa"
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
