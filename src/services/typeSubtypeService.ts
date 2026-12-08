import { apiClient } from './api';
import type {
  CreateProductTypeDto,
  CreateSubTypeDto,
  DesignTypeOption,
  FieldAdminItem,
  ProductTypeAdminItem,
  SubTypeAdminItem,
  UpdateProductTypeDto,
  UpdateSubTypeDto,
} from '@/types/typeSubtype.types';

/** Tipos y subtipos de producto (solo ADMIN). */
export const typeSubtypeService = {
  /**
   * Tipos y subtipos llegan siempre con los borrados: la validación del código
   * necesita todos los códigos tomados. La pantalla filtra lo que muestra.
   */
  async getTypes(): Promise<ProductTypeAdminItem[]> {
    const response = await apiClient.get<ProductTypeAdminItem[]>('/type/admin', {
      params: { includeDeleted: true },
    });
    return response.data;
  },

  async getSubTypes(): Promise<SubTypeAdminItem[]> {
    const response = await apiClient.get<SubTypeAdminItem[]>('/sub-type/admin', {
      params: { includeDeleted: true },
    });
    return response.data;
  },

  async getFields(): Promise<FieldAdminItem[]> {
    const response = await apiClient.get<FieldAdminItem[]>('/field/admin');
    return response.data;
  },

  async getDesignTypes(): Promise<DesignTypeOption[]> {
    const response = await apiClient.get<DesignTypeOption[]>('/design/types');
    return response.data;
  },

  async createType(data: CreateProductTypeDto): Promise<ProductTypeAdminItem> {
    const response = await apiClient.post<ProductTypeAdminItem>('/type', data);
    return response.data;
  },

  async updateType(id: number, data: UpdateProductTypeDto): Promise<void> {
    await apiClient.patch(`/type/${id}`, data);
  },

  async removeType(id: number): Promise<void> {
    await apiClient.delete(`/type/${id}`);
  },

  async restoreType(id: number): Promise<void> {
    await apiClient.post(`/type/${id}/restore`);
  },

  async createSubType(data: CreateSubTypeDto): Promise<SubTypeAdminItem> {
    const response = await apiClient.post<SubTypeAdminItem>('/sub-type', data);
    return response.data;
  },

  async updateSubType(id: number, data: UpdateSubTypeDto): Promise<void> {
    await apiClient.patch(`/sub-type/${id}`, data);
  },

  async removeSubType(id: number): Promise<void> {
    await apiClient.delete(`/sub-type/${id}`);
  },

  async restoreSubType(id: number): Promise<void> {
    await apiClient.post(`/sub-type/${id}/restore`);
  },
};
