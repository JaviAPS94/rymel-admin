import { useLocation } from 'wouter';
import { IconAlertTriangle, IconArrowRight, IconListDetails } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { useCriterionPlans, useTypeFields } from '@hooks/useSiesaCriteria';
import { incompletePlans, originOf } from '@/utils/siesaCriteria';
import { MoreItems, SUMMARY_LIMIT } from './MoreItems';

/** Resumen de los criterios de Siesa del tipo, con enlace a su configuración. */
export const SiesaCriteriaCard = ({ typeId }: { typeId: number }) => {
  const [, navigate] = useLocation();
  const { data: plans = [], isLoading } = useCriterionPlans(typeId);
  const { data: fields = [] } = useTypeFields(typeId);
  const labelOf = (key: string) => fields.find((field) => field.key === key)?.label ?? key;
  const incomplete = incompletePlans(plans);

  return (
    <SectionCard
      icon={<IconListDetails />}
      title="Criterios de Siesa"
      description={
        isLoading
          ? 'Cargando…'
          : plans.length
            ? `${plans.length} planes`
            : 'Sin planes configurados'
      }
      actions={
        <UIButton
          variant="secondary"
          icon={<IconArrowRight className="h-[18px] w-[18px]" />}
          onClick={() => navigate(`/types/${typeId}/siesa-criteria`)}
          aria-label="Configurar criterios de Siesa"
        >
          Configurar
        </UIButton>
      }
    >
      {plans.length > 0 ? (
        <ul className="space-y-1 text-sm text-gray-700">
          {plans.slice(0, SUMMARY_LIMIT).map((plan) => (
            <li key={plan.id} data-testid={`criterion-${plan.plan}`}>
              <span className="font-mono">{plan.plan}</span> · {plan.description}
              <span className="ml-2 text-gray-500">{originOf(plan, labelOf)}</span>
            </li>
          ))}
          <MoreItems
            total={plans.length}
            singular="plan"
            plural="planes"
            onClick={() => navigate(`/types/${typeId}/siesa-criteria`)}
          />
        </ul>
      ) : (
        !isLoading && (
          <p className="text-sm text-gray-600">
            Sin criterios no se puede matricular el plano Criterios de este tipo en Siesa.
          </p>
        )
      )}
      {incomplete.length > 0 && (
        <div className="mt-3">
          <Notice tone="warning" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            Sin equivalencias: {incomplete.map((plan) => plan.plan).join(', ')}. Sus elementos no se
            pueden matricular hasta agregarlas.
          </Notice>
        </div>
      )}
    </SectionCard>
  );
};
