import { apiClient } from './api';
import type {
  ErpAccessory,
  SuggestedAccessory,
  SuggestedAccessoryInput,
} from '@/types/subtypeAccessory.types';

/** El tipo de inventario con el que busca el cliente (`INVENTARY_TYPE_DEFAULT`). */
export const ERP_INVENTORY_TYPE = 'INV1405';

export const subtypeAccessoryService = {
  async get(subTypeId: number): Promise<SuggestedAccessory[]> {
    return (await apiClient.get<SuggestedAccessory[]>(`/sub-type/${subTypeId}/accessories`)).data;
  },

  async replace(
    subTypeId: number,
    accessories: SuggestedAccessoryInput[],
  ): Promise<SuggestedAccessory[]> {
    return (
      await apiClient.put<SuggestedAccessory[]>(`/sub-type/${subTypeId}/accessories`, {
        accessories,
      })
    ).data;
  },

  /** Búsqueda en el ERP por descripción: la misma que usa el cliente. */
  async searchErp(name: string): Promise<ErpAccessory[]> {
    return (
      await apiClient.post<ErpAccessory[]>('/accesory/by-name', {
        name,
        inventaryType: ERP_INVENTORY_TYPE,
      })
    ).data;
  },
};
