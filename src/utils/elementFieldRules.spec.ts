/**
 * Las reglas del admin son una copia de las del servidor. Si el repo del back
 * está al lado (como en desarrollo), el cuerpo debe ser idéntico.
 */
import { describe, expect, it } from "vitest";
import { validateElementFields } from "./elementFieldRules";
import { REAL_FIELDS } from "@pages/elementField.fixtures";

const raw = (files: Record<string, string>) => Object.values(files)[0];
const HERE = raw(
  import.meta.glob<string>("./elementFieldRules.ts", { query: "?raw", import: "default", eager: true }),
);
/** Vacío si el repo del back no está al lado. */
const BACK = raw(
  import.meta.glob<string>("../../../project-back/src/modules/field/element-field.rules.ts", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
const bodyOf = (source: string) => source.slice(source.indexOf("*/") + 2).trim();

describe("elementFieldRules", () => {
  it("los campos reales no tienen problemas", () => {
    expect(validateElementFields(REAL_FIELDS).problems).toEqual([]);
  });

  it("rechaza un valor por defecto fuera de los permitidos", () => {
    const fields = REAL_FIELDS.map((f, i) => (i === 0 ? { ...f, value: 2 } : f));
    expect(validateElementFields(fields).problems.map((p) => p.path)).toEqual(["fields[0].value"]);
  });

  it("acepta Fases como selección con valores numéricos y rechaza opciones repetidas", () => {
    const phases = {
      ...REAL_FIELDS[0],
      type: "select",
      valueType: "number",
      validations: undefined,
      options: [
        { label: "1 · Monofásico", value: "1" },
        { label: "3 · Trifásico", value: "3" },
      ],
    };
    const ok = REAL_FIELDS.map((f, i) => (i === 0 ? phases : f));
    expect(validateElementFields(ok).problems).toEqual([]);
    const repeated = REAL_FIELDS.map((f, i) =>
      i === 0 ? { ...phases, options: [...phases.options, { label: "Uno", value: "1" }] } : f,
    );
    expect(validateElementFields(repeated).problems.map((p) => p.path)).toEqual(["fields[0].options[2].value"]);
  });

  it.runIf(!!BACK)("es la misma regla que la del servidor", () => {
    expect(bodyOf(HERE)).toBe(bodyOf(BACK));
  });
});
