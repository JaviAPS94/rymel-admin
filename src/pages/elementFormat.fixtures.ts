/** Datos de prueba de la referencia SAP y la descripción, con la forma de la base real (TRAFO v1). */
import type { Mock } from "vitest";
import type {
  BuiltSegment,
  ElementFormat,
  ElementFormatImpact,
  ElementFormatSegment,
} from "@/types/elementFormat.types";

const field = (fieldKey: string, role: ElementFormatSegment["role"] = null): ElementFormatSegment => ({
  source: "ELEMENT_FIELD",
  fieldKey,
  literal: null,
  role,
});

export const V1_SEGMENTS: ElementFormatSegment[] = [
  field("phases", "FASE"),
  field("power", "POTENCIA"),
  field("primaryVoltage", "TENSION_PRIMARIA"),
  field("secondaryVoltage", "TENSION_SECUNDARIA"),
  { source: "SUBTYPE_CODE", fieldKey: null, literal: null, role: "SUFIJO_FINAL" },
  field("connection"),
  { source: "NORM_NAME", fieldKey: null, literal: null, role: null },
  { source: "COUNTRY_ISO", fieldKey: null, literal: null, role: "PAIS_CODE" },
  field("specification"),
];

export const format = (
  id: number,
  version: number,
  status: ElementFormat["status"],
  segments: ElementFormatSegment[] = V1_SEGMENTS,
  extra: Partial<ElementFormat> = {},
): ElementFormat => ({
  id,
  typeId: 1002,
  kind: "SAP_REFERENCE",
  maxLength: null,
  version,
  status,
  separator: "-",
  notes: null,
  activatedAt: status === "DRAFT" ? null : "2026-12-09T21:05:00.000Z",
  activatedBy: status === "DRAFT" ? null : "migración",
  createdAt: "2026-12-09T21:05:00.000Z",
  updatedAt: `2026-12-09T21:0${version}:00.000Z`,
  elementCount: status === "ACTIVE" ? 36 : 0,
  segments: segments.map((segment, position) => ({ ...segment, position })),
  ...extra,
});

export const V1 = format(1, 1, "ACTIVE");

export const FIELD_KEYS = [
  { key: "phases", label: "Fases", missingIn: [] },
  { key: "power", label: "Potencia [kVA]", missingIn: [] },
  { key: "primaryVoltage", label: "Voltaje Primario [V]", missingIn: [] },
  { key: "secondaryVoltage", label: "Voltaje secundario [V]", missingIn: [] },
  { key: "connection", label: "Conexión", missingIn: [] },
  { key: "specification", label: "Especificación", missingIn: [] },
];

const REFERENCE_3050 = "1-25-220-120-CVFM-CG-NTCA-CO-ST";
const LABELS = ["Fases", "Potencia [kVA]", "Voltaje Primario [V]", "Voltaje secundario [V]", "Subtipo", "Conexión", "Norma", "País", "Especificación"];

export const built = (reference: string, segments = V1_SEGMENTS): BuiltSegment[] =>
  reference.split("-").map((value, position) => ({
    position,
    source: segments[position]?.source ?? "LITERAL",
    fieldKey: segments[position]?.fieldKey ?? null,
    role: segments[position]?.role ?? null,
    label: LABELS[position] ?? "Texto fijo",
    value,
    missing: !value,
    joiner: position === 0 ? "" : "-",
  }));

export const ELEMENTS = [
  { id: 3051, normName: "NTCA", subTypeCode: "CV", sapReference: "1-25-220-120-CV-CT-NTCA-CO-ST", formatId: 1, manual: false },
  { id: 3050, normName: "NTCA", subTypeCode: "CVFM", sapReference: REFERENCE_3050, formatId: 1, manual: false },
];

export const previewOf = (reference = REFERENCE_3050) => ({
  element: { id: 3050, normName: "NTCA", subTypeCode: "CVFM", current: REFERENCE_3050, manual: false },
  active: { id: 1, version: 1, reference: REFERENCE_3050 },
  format: { reference, segments: built(reference), errors: [], length: reference.length, maxLength: null },
});

export const IMPACT_OK: ElementFormatImpact = {
  kind: "SAP_REFERENCE",
  activeVersion: 1,
  draftVersion: 2,
  elementCount: 36,
  sample: [
    { elementId: 3051, normName: "NTCA", subTypeCode: "CV", current: "1-25-220-120-CV-CT-NTCA-CO-ST", withDraft: "1-25-220-120-CV-CT-NTCA-CO-ST-TR" },
  ],
  boms: { total: 2, kept: 2, lost: [] },
  roleChanges: [],
  tooLong: null,
  problems: [],
};

// ---- Descripción ----

export const D1_SEGMENTS: ElementFormatSegment[] = [
  { source: "TYPE_CODE" },
  { source: "ELEMENT_FIELD", fieldKey: "phases", suffix: "F" },
  { source: "ELEMENT_FIELD", fieldKey: "power", suffix: "KVA" },
  { source: "ELEMENT_FIELD", fieldKey: "primaryVoltage" },
  { source: "ELEMENT_FIELD", fieldKey: "secondaryVoltage", separatorBefore: "/" },
  { source: "ELEMENT_FIELD", fieldKey: "connection" },
  { source: "SPECIFICATION_KIND", standardText: "ST", specialText: "SP" },
];

export const descriptionFormat = (
  id: number,
  version: number,
  status: ElementFormat["status"],
  segments: ElementFormatSegment[] = D1_SEGMENTS,
  extra: Partial<ElementFormat> = {},
): ElementFormat =>
  format(id, version, status, segments, {
    kind: "DESCRIPTION",
    maxLength: 40,
    separator: " ",
    ...extra,
  });

export const D1 = descriptionFormat(7, 1, "ACTIVE");

export const DESCRIPTION_3050 = "TRAFO 1F 25KVA 220/120 CG ST";

const D1_BUILT: BuiltSegment[] = [
  ["TRAFO", "Tipo", ""],
  ["1F", "Fases", " "],
  ["25KVA", "Potencia [kVA]", " "],
  ["220", "Voltaje Primario [V]", " "],
  ["120", "Voltaje secundario [V]", "/"],
  ["CG", "Conexión", " "],
  ["ST", "Estándar / especial", " "],
].map(([value, label, joiner], position) => ({
  position,
  source: D1_SEGMENTS[position].source,
  fieldKey: D1_SEGMENTS[position].fieldKey ?? null,
  role: null,
  label,
  value,
  missing: false,
  joiner,
}));

export const descriptionPreviewOf = (reference = DESCRIPTION_3050) => ({
  element: { id: 3050, normName: "NTCA", subTypeCode: "CVFM", current: DESCRIPTION_3050, manual: false },
  active: { id: 7, version: 1, reference: DESCRIPTION_3050 },
  format: { reference, segments: D1_BUILT, errors: [], length: reference.length, maxLength: 40 },
});

export const DESCRIPTION_IMPACT_OK: ElementFormatImpact = {
  kind: "DESCRIPTION",
  activeVersion: 1,
  draftVersion: 2,
  elementCount: 36,
  sample: [
    { elementId: 3051, normName: "NTCA", subTypeCode: "CV", current: "TRAFO 1F 25KVA 220/120 CT ST", withDraft: "TRAFO 1F 25KVA 220/120 CT ST" },
  ],
  boms: null,
  roleChanges: [],
  tooLong: { count: 0, maxLength: 40, longest: { elementId: 2022, length: 34 } },
  problems: [],
};

/** Carga los mocks del servicio con TRAFO v1 activa (las dos clases) y sin borradores. */
export const loadSapReferenceDefaults = (mocks: Record<string, Mock>) => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.list.mockImplementation(async (_typeId: number, kind: string) =>
    kind === "DESCRIPTION" ? [D1] : [V1],
  );
  mocks.fieldKeys.mockResolvedValue(FIELD_KEYS);
  mocks.elements.mockResolvedValue(ELEMENTS);
  mocks.preview.mockImplementation(async (id: number) =>
    id === D1.id ? descriptionPreviewOf() : previewOf(),
  );
  mocks.impact.mockResolvedValue(IMPACT_OK);
};
