import { apiClient } from './api';
import type { TypeField } from '@/types/siesaCriteria.types';
import type { TechnicalField, TechnicalFieldInput } from '@/types/siesaTechnicalFields.types';

const base = (typeId: number) => `/type/${typeId}/siesa-technical-fields`;

export const siesaTechnicalFieldsService = {
  async list(typeId: number): Promise<TechnicalField[]> {
    return (await apiClient.get<TechnicalField[]>(base(typeId))).data;
  },

  async elementFields(typeId: number): Promise<TypeField[]> {
    return (await apiClient.get<TypeField[]>(`${base(typeId)}/element-fields`)).data;
  },

  async replace(typeId: number, fields: TechnicalFieldInput[]): Promise<TechnicalField[]> {
    return (await apiClient.put<TechnicalField[]>(base(typeId), { fields })).data;
  },
};
