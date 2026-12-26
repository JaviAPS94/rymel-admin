/** Datos de prueba de los conjuntos de campos, con la forma de la base real. */
import type { FieldAdminItem } from "@/types/typeSubtype.types";
import type { ElementFieldDefinition, FieldSetDetail } from "@/types/elementField.types";

/** Los 5 campos del conjunto 2, como los devuelve `GET /field/2`. */
export const REAL_FIELDS: ElementFieldDefinition[] = [
  {
    key: "phases",
    label: "Fases",
    type: "number",
    sapReference: true,
    validations: { group: [1, 3] },
    descriptionInfo: "Fases transformador, 1(Monofásicos) ó 3(trifásicos)",
  },
  {
    key: "power",
    label: "Potencia [kVA]",
    type: "number",
    sapReference: true,
    validations: { positives: true, decimalsNumber: 1 },
    descriptionInfo: "Potencia del transformador en KVA",
  },
  {
    key: "primaryVoltage",
    label: "Voltaje Primario [V]",
    type: "number",
    sapReference: true,
    validations: { positives: true, integer: true },
    descriptionInfo: "Potencia del transformador en KVA",
  },
  {
    key: "secondaryVoltage",
    label: "Voltaje secundario [V]",
    type: "string",
    sapReference: true,
    descriptionInfo: "Voltaje de salida medido en voltios",
  },
  {
    key: "connection",
    label: "Conexión",
    type: "string",
    sapReference: true,
    descriptionInfo: "Tipo de conexión en alta y en baja",
  },
];

export const FIELD_SETS: FieldAdminItem[] = [
  { id: 2, name: "Transformador", keys: REAL_FIELDS.map((f) => f.key), subTypeCount: 28 },
  { id: 3, name: "Transformador (copia)", keys: REAL_FIELDS.map((f) => f.key), subTypeCount: 0 },
];

export const TRAFO_FIELDS: FieldSetDetail = {
  id: 2,
  name: "Transformador",
  fields: REAL_FIELDS,
  subTypes: [
    { id: 1002, name: "Convencional", code: "CV", typeId: 1002, typeName: "Transformador" },
    { id: 1018, name: "Pedestal Radial", code: "PR", typeId: 1002, typeName: "Transformador" },
  ],
  warnings: [],
};
