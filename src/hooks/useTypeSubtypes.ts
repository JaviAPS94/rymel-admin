import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { typeSubtypeService } from '@services/typeSubtypeService';
import type {
  CreateProductTypeDto,
  CreateSubTypeDto,
  UpdateProductTypeDto,
  UpdateSubTypeDto,
} from '@/types/typeSubtype.types';

/** Prefijo de todas las consultas de tipos y subtipos de producto. */
const TYPE_SUBTYPE_KEY = ['type-subtype'] as const;

export const useProductTypes = () =>
  useQuery({
    queryKey: [...TYPE_SUBTYPE_KEY, 'types'],
    queryFn: () => typeSubtypeService.getTypes(),
  });

export const useSubTypes = () =>
  useQuery({
    queryKey: [...TYPE_SUBTYPE_KEY, 'subtypes'],
    queryFn: () => typeSubtypeService.getSubTypes(),
  });

export const useElementFields = () =>
  useQuery({
    queryKey: [...TYPE_SUBTYPE_KEY, 'fields'],
    queryFn: () => typeSubtypeService.getFields(),
    staleTime: 5 * 60_000,
  });

export const useDesignTypeOptions = () =>
  useQuery({
    queryKey: [...TYPE_SUBTYPE_KEY, 'design-types'],
    queryFn: () => typeSubtypeService.getDesignTypes(),
    staleTime: 5 * 60_000,
  });

/**
 * Toda escritura puede mover conteos de la otra lista (subtipos por tipo), así
 * que se invalida el prefijo entero. Los errores los muestra quien llama: el
 * 409 va al campo o al diálogo.
 */
const useCatalogMutation = <TArgs,>(
  mutationFn: (args: TArgs) => Promise<unknown>,
  success: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TYPE_SUBTYPE_KEY });
      toast.success(success);
    },
  });
};

export const useCreateProductType = () =>
  useCatalogMutation(
    (data: CreateProductTypeDto) => typeSubtypeService.createType(data),
    'Tipo creado',
  );

export const useUpdateProductType = () =>
  useCatalogMutation(
    ({ id, data }: { id: number; data: UpdateProductTypeDto }) =>
      typeSubtypeService.updateType(id, data),
    'Tipo actualizado',
  );

export const useRemoveProductType = () =>
  useCatalogMutation((id: number) => typeSubtypeService.removeType(id), 'Tipo borrado');

export const useRestoreProductType = () =>
  useCatalogMutation((id: number) => typeSubtypeService.restoreType(id), 'Tipo restaurado');

export const useCreateSubType = () =>
  useCatalogMutation(
    (data: CreateSubTypeDto) => typeSubtypeService.createSubType(data),
    'Subtipo creado',
  );

export const useUpdateSubType = () =>
  useCatalogMutation(
    ({ id, data }: { id: number; data: UpdateSubTypeDto }) =>
      typeSubtypeService.updateSubType(id, data),
    'Subtipo actualizado',
  );

export const useRemoveSubType = () =>
  useCatalogMutation((id: number) => typeSubtypeService.removeSubType(id), 'Subtipo borrado');

export const useRestoreSubType = () =>
  useCatalogMutation(
    (id: number) => typeSubtypeService.restoreSubType(id),
    'Subtipo restaurado',
  );
