import { apiClient } from './api';
import type {
  ElementFormatElementOption,
  ElementFormatFieldKey,
  ElementFormat,
  ElementFormatPreview,
  ElementFormatImpact,
  ElementFormatKind,
  UpdateElementFormatDraftDto,
} from '@/types/elementFormat.types';

/** Estructura de los textos del elemento de cada tipo (solo ADMIN). */
export const elementFormatService = {
  async list(typeId: number, kind: ElementFormatKind): Promise<ElementFormat[]> {
    const response = await apiClient.get<ElementFormat[]>('/element-format', {
      params: { typeId, kind },
    });
    return response.data;
  },

  async fieldKeys(typeId: number): Promise<ElementFormatFieldKey[]> {
    const response = await apiClient.get<ElementFormatFieldKey[]>(
      '/element-format/field-keys',
      { params: { typeId } },
    );
    return response.data;
  },

  async elements(typeId: number, search?: string): Promise<ElementFormatElementOption[]> {
    const response = await apiClient.get<ElementFormatElementOption[]>(
      '/element-format/elements',
      { params: { typeId, search: search || undefined, limit: 50 } },
    );
    return response.data;
  },

  async preview(id: number, elementId?: number): Promise<ElementFormatPreview> {
    const response = await apiClient.get<ElementFormatPreview>(
      `/element-format/${id}/preview`,
      { params: { elementId } },
    );
    return response.data;
  },

  async impact(id: number): Promise<ElementFormatImpact> {
    const response = await apiClient.get<ElementFormatImpact>(`/element-format/${id}/impact`);
    return response.data;
  },

  async createDraft(
    typeId: number,
    kind: ElementFormatKind,
    fromFormatId?: number,
  ): Promise<ElementFormat> {
    const response = await apiClient.post<ElementFormat>('/element-format/draft', {
      typeId,
      kind,
      fromFormatId,
    });
    return response.data;
  },

  async updateDraft(id: number, data: UpdateElementFormatDraftDto): Promise<ElementFormat> {
    const response = await apiClient.patch<ElementFormat>(`/element-format/${id}`, data);
    return response.data;
  },

  async activate(id: number): Promise<ElementFormat> {
    const response = await apiClient.post<ElementFormat>(
      `/element-format/${id}/activate`,
    );
    return response.data;
  },

  async discard(id: number): Promise<void> {
    await apiClient.delete(`/element-format/${id}`);
  },
};
