/** Un ítem tal como lo devuelve el ERP en `POST /accesory/by-name`. */
export interface ErpAccessory {
  id: number;
  reference: string;
  description: string;
  unitOfMeasurement: string | null;
  averageCost: number | null;
  lastCost: number | null;
}

/**
 * Un accesorio sugerido, con la forma que guarda la norma en `accesories`:
 * `id` es el del ERP y `value` la cantidad.
 */
export interface SuggestedAccessory extends ErpAccessory {
  value: number;
  semiFinished: { id: number; name: string; code: string };
}

/** Lo que recibe `PUT /sub-type/:id/accessories` por cada fila. */
export interface SuggestedAccessoryInput {
  itemId: number;
  reference: string;
  description: string;
  unitOfMeasurement: string | null;
  averageCost: number | null;
  lastCost: number | null;
  quantity: number;
  semiFinishedId: number;
}

export interface AccessoryProblem {
  path: string;
  message: string;
}
