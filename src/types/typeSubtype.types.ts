/**
 * Tipos y subtipos de producto (`type` / `sub_type`): los que el cliente usa
 * en normas y elementos. No confundir con `design_type` / `design_subtype`,
 * la jerarquía de los diseños.
 */

export interface ProductTypeAdminItem {
  id: number;
  name: string;
  code: string;
  /** Subtipos activos del tipo. */
  subTypeCount: number;
  deletedAt: string | null;
}

export interface SubTypeAdminItem {
  id: number;
  name: string;
  code: string;
  typeId: number;
  fieldId: number | null;
  designTypeId: number | null;
  /** Elementos que usan el subtipo, contando los borrados. */
  elementCount: number;
  /** Código y campo de solo lectura: hay elementos con el código en su referencia SAP. */
  codeLocked: boolean;
  deletedAt: string | null;
}

export interface FieldAdminItem {
  id: number;
  keys: string[];
  /** Subtipos activos que lo usan. */
  subTypeCount: number;
}

export interface DesignTypeOption {
  id: number;
  name: string;
}

export interface CreateProductTypeDto {
  name: string;
  code: string;
}

export type UpdateProductTypeDto = Partial<CreateProductTypeDto>;

export interface CreateSubTypeDto {
  name: string;
  code: string;
  typeId: number;
  fieldId: number;
  designTypeId: number;
}

/** El tipo de un subtipo no cambia después de creado. */
export type UpdateSubTypeDto = Partial<Omit<CreateSubTypeDto, 'typeId'>>;
