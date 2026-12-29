/**
 * Tipos y subtipos de producto (`type` / `sub_type`): los que el cliente usa
 * en normas y elementos. No confundir con `design_type` / `design_subtype`,
 * la jerarquía de los diseños.
 */

/**
 * Códigos y valores fijos de Siesa del tipo, para matricular sus productos
 * (planos General, Parámetros y Descripciones técnicas; change
 * `siesa-fixed-values`). `null` = sin asignar: en los opcionales, la API pone
 * su valor.
 */
export interface SiesaCodes {
  siesaInventoryType: string | null;
  siesaInventoryUnit: string | null;
  siesaSerialConfig: string | null;
  siesaOrderUnit: string | null;
  siesaTaxGroup: string | null;
  siesaWarehouse: string | null;
  siesaSalesUnit: string | null;
  siesaDescriptionCode: string | null;
}

export interface ProductTypeAdminItem extends SiesaCodes {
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
  /** Accesorios sugeridos al agregar un elemento de este subtipo. */
  accessoryCount: number;
  deletedAt: string | null;
}

export interface FieldAdminItem {
  id: number;
  name: string;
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

export type UpdateProductTypeDto = Partial<CreateProductTypeDto> & Partial<SiesaCodes>;

export interface CreateSubTypeDto {
  name: string;
  code: string;
  typeId: number;
  fieldId: number;
  designTypeId: number;
}

/** El tipo de un subtipo no cambia después de creado. */
export type UpdateSubTypeDto = Partial<Omit<CreateSubTypeDto, 'typeId'>>;
