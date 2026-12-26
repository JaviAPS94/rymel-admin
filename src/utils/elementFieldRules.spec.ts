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

  it.runIf(!!BACK)("es la misma regla que la del servidor", () => {
    expect(bodyOf(HERE)).toBe(bodyOf(BACK));
  });
});
