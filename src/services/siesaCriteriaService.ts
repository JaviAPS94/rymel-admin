import { apiClient } from './api';
import type {
  CriterionEquivalence,
  CriterionPlan,
  CriterionPlanInput,
  TypeField,
  ValueInUse,
} from '@/types/siesaCriteria.types';

const base = (typeId: number) => `/type/${typeId}/siesa-criteria`;

/** Catálogo de criterios de Siesa de un tipo (solo ADMIN). */
export const siesaCriteriaService = {
  async list(typeId: number): Promise<CriterionPlan[]> {
    return (await apiClient.get<CriterionPlan[]>(base(typeId))).data;
  },
  async fields(typeId: number): Promise<TypeField[]> {
    return (await apiClient.get<TypeField[]>(`${base(typeId)}/fields`)).data;
  },
  async createPlan(typeId: number, data: CriterionPlanInput): Promise<CriterionPlan> {
    return (await apiClient.post<CriterionPlan>(base(typeId), data)).data;
  },
  async updatePlan(
    typeId: number,
    planId: number,
    data: Partial<CriterionPlanInput>,
  ): Promise<void> {
    await apiClient.patch(`${base(typeId)}/${planId}`, data);
  },
  async removePlan(typeId: number, planId: number): Promise<void> {
    await apiClient.delete(`${base(typeId)}/${planId}`);
  },
  async reorder(typeId: number, planIds: number[]): Promise<void> {
    await apiClient.put(`${base(typeId)}/order`, { planIds });
  },
  async valuesInUse(typeId: number, planId: number): Promise<ValueInUse[]> {
    return (await apiClient.get<ValueInUse[]>(`${base(typeId)}/${planId}/values-in-use`)).data;
  },
  async createEquivalence(
    typeId: number,
    planId: number,
    data: { sourceValue: string; major: string },
  ): Promise<CriterionEquivalence> {
    return (
      await apiClient.post<CriterionEquivalence>(`${base(typeId)}/${planId}/equivalences`, data)
    ).data;
  },
  async updateEquivalence(
    typeId: number,
    planId: number,
    equivalenceId: number,
    data: { major: string },
  ): Promise<void> {
    await apiClient.patch(`${base(typeId)}/${planId}/equivalences/${equivalenceId}`, data);
  },
  async removeEquivalence(typeId: number, planId: number, equivalenceId: number): Promise<void> {
    await apiClient.delete(`${base(typeId)}/${planId}/equivalences/${equivalenceId}`);
  },
};
