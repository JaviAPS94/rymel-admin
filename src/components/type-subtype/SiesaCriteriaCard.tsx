import { useLocation } from 'wouter';
import { IconAlertTriangle, IconArrowRight, IconListDetails } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { useCriterionPlans, useTypeFields } from '@hooks/useSiesaCriteria';
import { incompletePlans, originOf } from '@/utils/siesaCriteria';
import { SummaryList } from './SummaryList';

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
        <SummaryList
          rows={plans.map((plan) => ({
            key: plan.id,
            code: plan.plan,
            name: plan.description,
            origin: originOf(plan, labelOf),
            testId: `criterion-${plan.plan}`,
          }))}
          singular="plan"
          plural="planes"
          onMore={() => navigate(`/types/${typeId}/siesa-criteria`)}
        />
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
