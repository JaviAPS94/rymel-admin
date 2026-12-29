import { useState } from 'react';
import { useParams } from 'wouter';
import {
  IconArrowDown,
  IconArrowUp,
  IconEdit,
  IconListDetails,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import {
  Badge,
  Button as UIButton,
  EmptyState,
  IconButton,
  Page,
  PageHeader,
  SectionCard,
  TableCard,
} from '@rymel/ui';
import { typeSectionHref } from '@/utils/typeSections';
import { Layout } from '@components/Layout';
import { Modal } from '@components/ui/Modal';
import { Button } from '@components/ui/Button';
import { CriterionPlanFormModal } from '@components/type-subtype/CriterionPlanFormModal';
import {
  CriterionDirectValues,
  CriterionEquivalences,
} from '@components/type-subtype/CriterionEquivalences';
import { useProductTypes } from '@hooks/useTypeSubtypes';
import {
  useCriterionPlans,
  useRemovePlan,
  useReorderPlans,
  useTypeFields,
} from '@hooks/useSiesaCriteria';
import { originOf } from '@/utils/siesaCriteria';
import type { CriterionPlan } from '@/types/siesaCriteria.types';

/**
 * Criterios de Siesa de un tipo (change `siesa-item-plans`): planes, de dónde
 * sale su mayor y las equivalencias de los que no son fijos.
 */
export const SiesaCriteriaPage = () => {
  const { id } = useParams<{ id: string }>();
  const typeId = Number(id);
  const { data: types = [] } = useProductTypes();
  const type = types.find((candidate) => candidate.id === typeId);
  const { data: plans = [], isLoading, error } = useCriterionPlans(typeId);
  const { data: fields = [] } = useTypeFields(typeId);
  const reorder = useReorderPlans(typeId);
  const removePlan = useRemovePlan(typeId);
  const [editing, setEditing] = useState<CriterionPlan | null | undefined>();
  const [deleting, setDeleting] = useState<CriterionPlan | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const back = { label: type?.name ?? 'Tipo', href: typeSectionHref(typeId, 'siesa') };
  const labelOf = (key: string) => fields.find((field) => field.key === key)?.label ?? key;
  const selected = plans.find((plan) => plan.id === selectedId && plan.source !== 'FIXED');

  const move = (index: number, delta: number) => {
    const ids = plans.map((plan) => plan.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    reorder.mutate(ids);
  };

  return (
    <Layout bare>
      <PageHeader icon={<IconListDetails />} back={back} title="Criterios de Siesa" />
      <Page>
        <SectionCard
          title="Planes"
          description="Se envían a Siesa en este orden, todos en una sola solicitud (guía 10.5)."
          actions={
            <UIButton
              variant="secondary"
              icon={<IconPlus className="h-[18px] w-[18px]" />}
              onClick={() => setEditing(null)}
            >
              Nuevo plan
            </UIButton>
          }
          flush
        >
          {isLoading ? (
            <div className="h-24 animate-pulse" />
          ) : error ? (
            <EmptyState tone="error" title="No se pudieron cargar los criterios" />
          ) : plans.length === 0 ? (
            <EmptyState
              title="Sin planes"
              description="Agrega los planes de criterios que Siesa espera para este tipo."
            />
          ) : (
            <TableCard aria-label="Planes de criterios">
              <table className="rm-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Descripción</th>
                    <th>Mayor</th>
                    <th>Equivalencias</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {plans.map((plan, index) => (
                    <tr
                      key={plan.id}
                      data-testid={`plan-row-${plan.plan}`}
                      className={plan.id === selectedId ? 'bg-indigo-50' : undefined}
                    >
                      <td className="font-mono">{plan.plan}</td>
                      <td>{plan.description}</td>
                      <td>{originOf(plan, labelOf)}</td>
                      <td>
                        {plan.source === 'FIXED' ? (
                          <span className="text-gray-400">—</span>
                        ) : plan.directValue ? (
                          <UIButton
                            variant="ghost"
                            onClick={() => setSelectedId(plan.id)}
                            aria-label={`Valores del plan ${plan.plan}`}
                          >
                            Valor directo
                          </UIButton>
                        ) : (
                          <UIButton
                            variant="ghost"
                            onClick={() => setSelectedId(plan.id)}
                            aria-label={`Equivalencias del plan ${plan.plan}`}
                          >
                            {plan.equivalences.length ? (
                              `${plan.equivalences.length}`
                            ) : (
                              <Badge tone="warning">Ninguna</Badge>
                            )}
                          </UIButton>
                        )}
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <IconButton
                            label={`Subir plan ${plan.plan}`}
                            disabled={index === 0}
                            onClick={() => move(index, -1)}
                          >
                            <IconArrowUp className="h-[18px] w-[18px]" />
                          </IconButton>
                          <IconButton
                            label={`Bajar plan ${plan.plan}`}
                            disabled={index === plans.length - 1}
                            onClick={() => move(index, 1)}
                          >
                            <IconArrowDown className="h-[18px] w-[18px]" />
                          </IconButton>
                          <IconButton
                            label={`Editar plan ${plan.plan}`}
                            onClick={() => setEditing(plan)}
                          >
                            <IconEdit className="h-[18px] w-[18px]" />
                          </IconButton>
                          <IconButton
                            label={`Borrar plan ${plan.plan}`}
                            onClick={() => setDeleting(plan)}
                          >
                            <IconTrash className="h-[18px] w-[18px]" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          )}
        </SectionCard>

        {selected &&
          (selected.directValue ? (
            <CriterionDirectValues key={selected.id} typeId={typeId} plan={selected} />
          ) : (
            <CriterionEquivalences key={selected.id} typeId={typeId} plan={selected} />
          ))}
      </Page>

      {editing !== undefined && (
        <CriterionPlanFormModal
          typeId={typeId}
          plan={editing ?? undefined}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <Modal
          isOpen={true}
          onClose={() => setDeleting(null)}
          title={`Borrar plan ${deleting.plan}`}
        >
          <p className="text-sm text-gray-700">
            Se borra el plan «{deleting.description}»
            {deleting.equivalences.length
              ? ` y sus ${deleting.equivalences.length} equivalencias`
              : ''}
            . Lo que ya se envió a Siesa no cambia.
          </p>
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleting(null)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              className="flex-1"
              isLoading={removePlan.isPending}
              onClick={() =>
                removePlan.mutate(deleting.id, {
                  onSuccess: () => {
                    if (selectedId === deleting.id) setSelectedId(null);
                    setDeleting(null);
                  },
                })
              }
            >
              Borrar
            </Button>
          </div>
        </Modal>
      )}
    </Layout>
  );
};
