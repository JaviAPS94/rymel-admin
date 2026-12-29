import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { siesaTechnicalFieldsService } from '@services/siesaTechnicalFieldsService';
import type { TechnicalFieldInput } from '@/types/siesaTechnicalFields.types';

const KEY = (typeId: number) => ['siesa-technical-fields', typeId] as const;

export const useTechnicalFields = (typeId: number, enabled = true) =>
  useQuery({
    queryKey: KEY(typeId),
    queryFn: () => siesaTechnicalFieldsService.list(typeId),
    enabled,
  });

export const useTechnicalElementFields = (typeId: number) =>
  useQuery({
    queryKey: [...KEY(typeId), 'element-fields'],
    queryFn: () => siesaTechnicalFieldsService.elementFields(typeId),
    staleTime: 5 * 60_000,
  });

/** Reemplaza la lista completa; los errores los muestra quien llama. */
export const useReplaceTechnicalFields = (typeId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fields: TechnicalFieldInput[]) =>
      siesaTechnicalFieldsService.replace(typeId, fields),
    onSuccess: (result) => queryClient.setQueryData(KEY(typeId), result),
  });
};
