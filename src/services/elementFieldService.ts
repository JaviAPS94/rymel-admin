import { apiClient } from './api';
import type { FieldAdminItem } from '@/types/typeSubtype.types';
import type { FieldSetDetail, SaveFieldSetDto } from '@/types/elementField.types';

/** Conjuntos de campos del elemento (solo ADMIN). */
export const elementFieldService = {
  async list(): Promise<FieldAdminItem[]> {
    return (await apiClient.get<FieldAdminItem[]>('/field/admin')).data;
  },

  async get(id: number): Promise<FieldSetDetail> {
    return (await apiClient.get<FieldSetDetail>(`/field/${id}`)).data;
  },

  async create(data: Required<SaveFieldSetDto>): Promise<FieldSetDetail> {
    return (await apiClient.post<FieldSetDetail>('/field', data)).data;
  },

  async update(id: number, data: SaveFieldSetDto): Promise<FieldSetDetail> {
    return (await apiClient.patch<FieldSetDetail>(`/field/${id}`, data)).data;
  },

  async duplicate(id: number): Promise<FieldSetDetail> {
    return (await apiClient.post<FieldSetDetail>(`/field/${id}/duplicate`)).data;
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/field/${id}`);
  },
};
