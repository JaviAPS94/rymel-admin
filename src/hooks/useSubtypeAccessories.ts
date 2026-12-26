import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { subtypeAccessoryService } from '@services/subtypeAccessoryService';
import { semiFinishedService } from '@services/semiFinishedService';
import type { SuggestedAccessoryInput } from '@/types/subtypeAccessory.types';

const KEY = ['subtype-accessories'] as const;
/** La lista de subtipos trae `accessoryCount`. */
const TYPE_SUBTYPE_KEY = ['type-subtype'] as const;

export const useSubtypeAccessories = (subTypeId: number | undefined) =>
  useQuery({
    queryKey: [...KEY, subTypeId],
    queryFn: () => subtypeAccessoryService.get(subTypeId!),
    enabled: !!subTypeId,
  });

export const useActiveSemiFinished = () =>
  useQuery({
    queryKey: ['semi-finished', 'active'],
    queryFn: () => semiFinishedService.getAll(),
    staleTime: 5 * 60_000,
  });

export const useErpSearch = () =>
  useMutation({ mutationFn: (name: string) => subtypeAccessoryService.searchErp(name) });

/** Los errores los muestra la pantalla: el 400 va a cada fila. */
export const useReplaceSubtypeAccessories = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accessories }: { id: number; accessories: SuggestedAccessoryInput[] }) =>
      subtypeAccessoryService.replace(id, accessories),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      queryClient.invalidateQueries({ queryKey: TYPE_SUBTYPE_KEY });
      toast.success('Accesorios sugeridos guardados');
    },
  });
};
