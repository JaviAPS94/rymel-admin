import { useLocation } from 'wouter';
import { IconAlertTriangle, IconArrowRight, IconFileDescription } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { useTechnicalElementFields, useTechnicalFields } from '@hooks/useSiesaTechnicalFields';
import { missingRequired, originOf } from '@/utils/siesaTechnicalFields';
import { MoreItems, SUMMARY_LIMIT } from './MoreItems';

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
        <ul className="space-y-1 text-sm text-gray-700">
          {fields.slice(0, SUMMARY_LIMIT).map((field) => (
            <li key={field.id} data-testid={`technical-${field.siesaField}`}>
              <span className="font-mono">{field.siesaField}</span>
              {field.name !== field.siesaField && <> · {field.name}</>}
              <span className="ml-2 text-gray-500">{originOf(field, labelOf)}</span>
            </li>
          ))}
          <MoreItems
            total={fields.length}
            singular="campo"
            plural="campos"
            onClick={() => navigate(`/types/${typeId}/siesa-technical-fields`)}
          />
        </ul>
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
