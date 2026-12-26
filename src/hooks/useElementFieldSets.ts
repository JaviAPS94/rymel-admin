import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { elementFieldService } from '@services/elementFieldService';
import type { SaveFieldSetDto } from '@/types/elementField.types';

const FIELD_SETS_KEY = ['field-sets'] as const;
/** El modal del subtipo lista los conjuntos bajo este prefijo. */
const TYPE_SUBTYPE_KEY = ['type-subtype'] as const;

export const useFieldSets = () =>
  useQuery({
    queryKey: [...FIELD_SETS_KEY, 'list'],
    queryFn: () => elementFieldService.list(),
  });

export const useFieldSet = (id: number) =>
  useQuery({
    queryKey: [...FIELD_SETS_KEY, 'detail', id],
    queryFn: () => elementFieldService.get(id),
    enabled: Number.isInteger(id) && id > 0,
  });

/**
 * Toda escritura cambia la lista y lo que ve el modal del subtipo. Los errores
 * los muestra quien llama: el 400 va a cada campo, el 409 a su aviso.
 */
const useFieldSetMutation = <TArgs, TResult>(
  mutationFn: (args: TArgs) => Promise<TResult>,
  success: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FIELD_SETS_KEY });
      queryClient.invalidateQueries({ queryKey: TYPE_SUBTYPE_KEY });
      toast.success(success);
    },
  });
};

export const useCreateFieldSet = () =>
  useFieldSetMutation(
    (data: Required<SaveFieldSetDto>) => elementFieldService.create(data),
    'Conjunto de campos creado',
  );

export const useUpdateFieldSet = () =>
  useFieldSetMutation(
    ({ id, data }: { id: number; data: SaveFieldSetDto }) => elementFieldService.update(id, data),
    'Campos guardados',
  );

export const useDuplicateFieldSet = () =>
  useFieldSetMutation((id: number) => elementFieldService.duplicate(id), 'Conjunto duplicado');

export const useRemoveFieldSet = () =>
  useFieldSetMutation((id: number) => elementFieldService.remove(id), 'Conjunto borrado');
