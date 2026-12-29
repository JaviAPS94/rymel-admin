import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { elementFormatService } from '@services/elementFormatService';
import type { ElementFormatKind, UpdateElementFormatDraftDto } from '@/types/elementFormat.types';

/** Prefijo de todas las consultas de los formatos (referencia SAP y descripción). */
export const ELEMENT_FORMAT_KEY = ['element-format'] as const;

export const useElementFormats = (typeId: number, kind: ElementFormatKind, enabled = true) =>
  useQuery({
    queryKey: [...ELEMENT_FORMAT_KEY, 'list', typeId, kind],
    queryFn: () => elementFormatService.list(typeId, kind),
    enabled: enabled && Number.isFinite(typeId),
  });

export const useElementFormatFieldKeys = (typeId: number) =>
  useQuery({
    queryKey: [...ELEMENT_FORMAT_KEY, 'field-keys', typeId],
    queryFn: () => elementFormatService.fieldKeys(typeId),
    staleTime: 5 * 60_000,
  });

export const useElementFormatElements = (typeId: number, search: string) =>
  useQuery({
    queryKey: [...ELEMENT_FORMAT_KEY, 'elements', typeId, search],
    queryFn: () => elementFormatService.elements(typeId, search),
    placeholderData: keepPreviousData,
  });

/** `revision` cambia en cada guardado del borrador para volver a pedirla. */
export const useElementFormatPreview = (
  formatId: number | undefined,
  elementId: number | undefined,
  revision = '',
) =>
  useQuery({
    queryKey: [...ELEMENT_FORMAT_KEY, 'preview', formatId, elementId, revision],
    queryFn: () => elementFormatService.preview(formatId!, elementId),
    enabled: formatId !== undefined,
    placeholderData: keepPreviousData,
  });

export const useElementFormatImpact = (formatId: number | undefined) =>
  useQuery({
    queryKey: [...ELEMENT_FORMAT_KEY, 'impact', formatId],
    queryFn: () => elementFormatService.impact(formatId!),
    enabled: formatId !== undefined,
    staleTime: 0,
  });

const useInvalidate = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ELEMENT_FORMAT_KEY });
};

export const useCreateElementFormatDraft = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      typeId,
      kind,
      fromFormatId,
    }: {
      typeId: number;
      kind: ElementFormatKind;
      fromFormatId?: number;
    }) => elementFormatService.createDraft(typeId, kind, fromFormatId),
    onSuccess: (draft) => {
      invalidate();
      toast.success(`Borrador v${draft.version} creado`);
    },
  });
};

/** Guardado automático: sin toast, la pantalla muestra «Guardado». */
export const useUpdateElementFormatDraft = () =>
  useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateElementFormatDraftDto }) =>
      elementFormatService.updateDraft(id, data),
  });

export const useActivateElementFormat = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => elementFormatService.activate(id),
    onSuccess: (format) => {
      invalidate();
      toast.success(`Versión ${format.version} activada`);
    },
  });
};

export const useDiscardElementFormatDraft = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => elementFormatService.discard(id),
    onSuccess: () => {
      invalidate();
      toast.success('Borrador descartado');
    },
  });
};
