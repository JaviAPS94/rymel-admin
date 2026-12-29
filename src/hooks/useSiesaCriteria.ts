import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { siesaCriteriaService } from '@services/siesaCriteriaService';
import type { CriterionPlanInput } from '@/types/siesaCriteria.types';

const KEY = (typeId: number) => ['siesa-criteria', typeId] as const;

export const useCriterionPlans = (typeId: number, enabled = true) =>
  useQuery({
    queryKey: [...KEY(typeId), 'plans'],
    queryFn: () => siesaCriteriaService.list(typeId),
    enabled,
  });

export const useTypeFields = (typeId: number) =>
  useQuery({
    queryKey: [...KEY(typeId), 'fields'],
    queryFn: () => siesaCriteriaService.fields(typeId),
    staleTime: 5 * 60_000,
  });

export const useValuesInUse = (typeId: number, planId: number | undefined) =>
  useQuery({
    queryKey: [...KEY(typeId), 'values', planId],
    queryFn: () => siesaCriteriaService.valuesInUse(typeId, planId!),
    enabled: planId !== undefined,
  });

/** Toda escritura invalida el catálogo del tipo; los errores los muestra quien llama. */
const useCriteriaMutation = <TArgs>(
  typeId: number,
  mutationFn: (args: TArgs) => Promise<unknown>,
  success?: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY(typeId) });
      if (success) toast.success(success);
    },
  });
};

export const useCreatePlan = (typeId: number) =>
  useCriteriaMutation(
    typeId,
    (data: CriterionPlanInput) => siesaCriteriaService.createPlan(typeId, data),
    'Plan agregado',
  );

export const useUpdatePlan = (typeId: number) =>
  useCriteriaMutation(
    typeId,
    ({ planId, data }: { planId: number; data: Partial<CriterionPlanInput> }) =>
      siesaCriteriaService.updatePlan(typeId, planId, data),
    'Plan actualizado',
  );

export const useRemovePlan = (typeId: number) =>
  useCriteriaMutation(
    typeId,
    (planId: number) => siesaCriteriaService.removePlan(typeId, planId),
    'Plan borrado',
  );

export const useReorderPlans = (typeId: number) =>
  useCriteriaMutation(typeId, (planIds: number[]) => siesaCriteriaService.reorder(typeId, planIds));

export const useSaveEquivalence = (typeId: number, planId: number) =>
  useCriteriaMutation(
    typeId,
    ({ id, sourceValue, major }: { id?: number; sourceValue: string; major: string }) =>
      id
        ? siesaCriteriaService.updateEquivalence(typeId, planId, id, { major })
        : siesaCriteriaService.createEquivalence(typeId, planId, { sourceValue, major }),
  );

export const useRemoveEquivalence = (typeId: number, planId: number) =>
  useCriteriaMutation(typeId, (id: number) =>
    siesaCriteriaService.removeEquivalence(typeId, planId, id),
  );
