/** Datos de prueba de tipos y subtipos, con la forma de la base real. */
import type { Mock } from "vitest";
import type { ProductTypeAdminItem, SubTypeAdminItem } from "@/types/typeSubtype.types";

export const productType = (
  id: number,
  name: string,
  code: string,
  subTypeCount: number,
  deletedAt: string | null = null,
): ProductTypeAdminItem => ({
  id,
  name,
  code,
  subTypeCount,
  deletedAt,
  siesaInventoryType: null,
  siesaInventoryUnit: null,
  siesaSerialConfig: null,
  siesaOrderUnit: null,
  siesaTaxGroup: null,
  siesaWarehouse: null,
  siesaSalesUnit: null,
  siesaDescriptionCode: null,
});

/** Transformador con los códigos de Siesa de las migraciones (INV1430, UND, 1 y bodega RCAL). */
export const TRAFO: ProductTypeAdminItem = {
  ...productType(1002, "Transformador", "TRAFO", 6),
  siesaInventoryType: "INV1430",
  siesaInventoryUnit: "UND",
  siesaSerialConfig: "1",
  siesaWarehouse: "RCAL",
};
export const REACTOR = productType(2000, "Reactor", "RE", 1);

export const sub = (
  id: number,
  name: string,
  code: string,
  designTypeId: number,
  elementCount = 0,
  deletedAt: string | null = null,
  typeId = 1002,
): SubTypeAdminItem => ({
  id,
  name,
  code,
  typeId,
  fieldId: 2,
  designTypeId,
  elementCount,
  codeLocked: elementCount > 0,
  accessoryCount: 0,
  deletedAt,
});

export const SUBTYPES = [
  sub(1002, "Convencional", "CV", 1, 14),
  sub(1003, "Convencional con TC", "CVTC", 1, 8),
  sub(1007, "Convencional Antifraude", "CVAF", 1),
  sub(1018, "Pedestal Radial", "PR", 2),
  sub(1022, "Pedestal Radial Frente Muerto", "PRFV", 2),
  sub(1020, "Pedestal Malla", "PM", 2, 1),
  sub(1027, "Seco Clase F", "SEF", 4, 0, "2026-12-01T00:00:00.000Z"),
  sub(3000, "Reactor Seco", "RS", 4, 0, null, 2000),
];

/** Carga los mocks del servicio con los datos de arriba. */
export const loadDefaults = (mocks: Record<string, Mock>) => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.getTypes.mockResolvedValue([TRAFO, REACTOR]);
  mocks.getSubTypes.mockResolvedValue(SUBTYPES);
  mocks.getFields.mockResolvedValue([
    { id: 2, name: "Transformador", keys: ["phases", "power"], subTypeCount: 7 },
    { id: 3, name: "Transformador (copia)", keys: ["phases"], subTypeCount: 0 },
  ]);
  mocks.getDesignTypes.mockResolvedValue([
    { id: 1, name: "Convencionales" },
    { id: 2, name: "Pedestales" },
    { id: 4, name: "Secos" },
  ]);
};

export const conflict = (message: string) => ({ response: { status: 409, data: { message } } });
