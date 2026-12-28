/**
 * Detalle de un tipo: sus subtipos con búsqueda y paginación, código sugerido,
 * bloqueo por uso, borrar y restaurar.
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { conflict, loadDefaults, sub, TRAFO } from "./typeSubtype.fixtures";
import { D1, format, loadSapReferenceDefaults, V1 } from "./elementFormat.fixtures";

const mocks = vi.hoisted(() => ({
  getTypes: vi.fn(),
  getSubTypes: vi.fn(),
  getFields: vi.fn(),
  getDesignTypes: vi.fn(),
  createType: vi.fn(),
  updateType: vi.fn(),
  removeType: vi.fn(),
  restoreType: vi.fn(),
  createSubType: vi.fn(),
  updateSubType: vi.fn(),
  removeSubType: vi.fn(),
  restoreSubType: vi.fn(),
}));

const sapMocks = vi.hoisted(() => ({
  list: vi.fn(),
  fieldKeys: vi.fn(),
  elements: vi.fn(),
  preview: vi.fn(),
  impact: vi.fn(),
  createDraft: vi.fn(),
  updateDraft: vi.fn(),
  activate: vi.fn(),
  discard: vi.fn(),
}));

vi.mock("@services/typeSubtypeService", () => ({ typeSubtypeService: mocks }));
vi.mock("@services/elementFormatService", () => ({ elementFormatService: sapMocks }));

const criteriaMocks = vi.hoisted(() => ({ list: vi.fn(), fields: vi.fn() }));
vi.mock("@services/siesaCriteriaService", () => ({ siesaCriteriaService: criteriaMocks }));
const technicalMocks = vi.hoisted(() => ({ list: vi.fn(), elementFields: vi.fn(), replace: vi.fn() }));
vi.mock("@services/siesaTechnicalFieldsService", () => ({ siesaTechnicalFieldsService: technicalMocks }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { TypeDetailPage } from "./TypeDetailPage";

let location: ReturnType<typeof memoryLocation>;
const renderPage = (path = "/types/1002") => {
  location = memoryLocation({ path, record: true });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path="/types/:id">
          <TypeDetailPage />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
};

const table = () =>
  within(screen.getByRole("region", { name: "Subtipos de Transformador" })).getByRole("table");
const codes = () =>
  within(table())
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).queryAllByRole("cell")[0]?.textContent);

const codeInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(/^Código/) as HTMLInputElement;
const nameInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(/^Nombre/) as HTMLInputElement;
const comboValue = (dialog: HTMLElement, name: string) =>
  (within(dialog).getByRole("combobox", { name }) as HTMLInputElement).value;

const loaded = () => screen.findByText("Convencional");

const openNewSubtype = async () => {
  renderPage();
  await loaded();
  fireEvent.click(screen.getByRole("button", { name: "Nuevo subtipo" }));
  return screen.getByRole("dialog");
};

beforeEach(() => {
  loadDefaults(mocks);
  loadSapReferenceDefaults(sapMocks);
  criteriaMocks.list.mockResolvedValue([]);
  criteriaMocks.fields.mockResolvedValue([{ key: "phases", label: "Fases" }]);
  technicalMocks.list.mockResolvedValue([]);
  technicalMocks.elementFields.mockResolvedValue([]);
});

describe("TypeDetailPage: subtipos del tipo", () => {
  it("muestra el tipo y solo sus subtipos activos, con su uso", async () => {
    renderPage();
    await loaded();

    expect(screen.getByRole("heading", { name: "Transformador" })).toBeTruthy();
    expect(screen.getByText("TRAFO")).toBeTruthy();
    expect(codes()).toEqual(["CV", "CVTC", "CVAF", "PR", "PRFV", "PM"]);
    expect(within(table()).getByText("14 elementos")).toBeTruthy();
    expect(within(table()).getAllByLabelText("Código bloqueado")).toHaveLength(3);
  });

  it("busca por nombre o código sin distinguir mayúsculas ni tildes", async () => {
    renderPage();
    await loaded();

    fireEvent.change(screen.getByLabelText("Buscar subtipo por nombre o código"), {
      target: { value: "pedestál" },
    });

    expect(codes()).toEqual(["PR", "PRFV", "PM"]);
  });

  it("pagina de 10 en 10 y al buscar vuelve a la página 1", async () => {
    mocks.getSubTypes.mockResolvedValue([
      sub(1002, "Convencional", "CV", 1),
      ...Array.from({ length: 22 }, (_, i) => sub(5000 + i, `Subtipo ${i + 1}`, `S${i + 1}`, 1)),
    ]);
    renderPage();
    await loaded();

    expect(codes()).toHaveLength(10);
    expect(screen.getByText(/Mostrando/).textContent).toContain("23");
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(codes()).toEqual(["S20", "S21", "S22"]);

    // «s1» da 11 (S1 y S10–S19): sin volver a la página 1 se vería la 2.
    fireEvent.change(screen.getByLabelText("Buscar subtipo por nombre o código"), {
      target: { value: "s1" },
    });
    expect(codes()).toHaveLength(10);
    expect(codes()[0]).toBe("S1");
  });

  it("un id que no existe muestra el error", async () => {
    renderPage("/types/999");
    expect(await screen.findByText("No existe el tipo 999")).toBeTruthy();
  });

  it("no deja borrar el tipo mientras tenga subtipos activos", async () => {
    renderPage();
    await loaded();

    expect((screen.getByRole("button", { name: "Borrar tipo" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});

describe("TypeDetailPage: subtipo nuevo y código sugerido", () => {
  it("sugiere con los hermanos del tipo y preselecciona tipo de diseño y campo", async () => {
    const dialog = await openNewSubtype();

    fireEvent.change(nameInput(dialog), { target: { value: "Pedestal Radial Antifraude" } });

    expect(codeInput(dialog).value).toBe("PRAF");
    expect(comboValue(dialog, "Tipo de diseño")).toBe("Pedestales");
    expect(comboValue(dialog, "Campo")).toMatch(/^Transformador · 2 claves/);
  });

  it("crea en el tipo del detalle", async () => {
    mocks.createSubType.mockResolvedValue({});
    const dialog = await openNewSubtype();
    fireEvent.change(nameInput(dialog), { target: { value: "Pedestal Radial Antifraude" } });

    fireEvent.click(within(dialog).getByRole("button", { name: "Crear" }));

    await waitFor(() =>
      expect(mocks.createSubType).toHaveBeenCalledWith({
        name: "Pedestal Radial Antifraude",
        code: "PRAF",
        typeId: 1002,
        fieldId: 2,
        designTypeId: 2,
      }),
    );
  });

  it("no pisa el código escrito a mano, y «Volver a sugerir» lo recupera", async () => {
    const dialog = await openNewSubtype();
    fireEvent.change(nameInput(dialog), { target: { value: "Pedestal Radial" } });
    fireEvent.change(codeInput(dialog), { target: { value: "prx-1" } });

    fireEvent.change(nameInput(dialog), { target: { value: "Pedestal Radial Antifraude" } });

    expect(codeInput(dialog).value).toBe("PRX1");
    fireEvent.click(within(dialog).getByRole("button", { name: /Volver a sugerir \(PRAF\)/ }));
    expect(codeInput(dialog).value).toBe("PRAF");
  });

  it("avisa si el código existe en cualquier tipo, incluidos los borrados", async () => {
    const dialog = await openNewSubtype();
    fireEvent.change(nameInput(dialog), { target: { value: "Otro" } });

    fireEvent.change(codeInput(dialog), { target: { value: "rs" } });
    expect(within(dialog).getByText("RS ya es de «Reactor Seco»")).toBeTruthy();

    fireEvent.change(codeInput(dialog), { target: { value: "SEF" } });
    expect(within(dialog).getByText(/SEF ya es de «Seco Clase F» \(borrado/)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Crear" }));
    expect(mocks.createSubType).not.toHaveBeenCalled();
  });

  it("muestra junto al código el 409 del back y conserva lo escrito", async () => {
    mocks.createSubType.mockRejectedValue(conflict("El código PRAF ya es del subtipo X"));
    const dialog = await openNewSubtype();
    fireEvent.change(nameInput(dialog), { target: { value: "Pedestal Radial Antifraude" } });

    fireEvent.click(within(dialog).getByRole("button", { name: "Crear" }));

    expect(await within(dialog).findByText("El código PRAF ya es del subtipo X")).toBeTruthy();
    expect(codeInput(dialog).value).toBe("PRAF");
  });
});

describe("TypeDetailPage: código bloqueado", () => {
  it("en un subtipo con elementos, el código es de solo lectura y no se envía", async () => {
    mocks.updateSubType.mockResolvedValue(undefined);
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Editar CV" }));
    const dialog = screen.getByRole("dialog");

    expect(codeInput(dialog).readOnly).toBe(true);
    expect(
      within(dialog).getByText(/14 elementos ya llevan este código en su referencia SAP/),
    ).toBeTruthy();

    fireEvent.change(nameInput(dialog), { target: { value: "Convencional estándar" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Actualizar" }));

    await waitFor(() =>
      expect(mocks.updateSubType).toHaveBeenCalledWith(1002, {
        name: "Convencional estándar",
        designTypeId: 1,
      }),
    );
  });

  it("un subtipo sin elementos sí cambia de código", async () => {
    mocks.updateSubType.mockResolvedValue(undefined);
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Editar PRFV" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.change(codeInput(dialog), { target: { value: "PRFM" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Actualizar" }));

    await waitFor(() =>
      expect(mocks.updateSubType).toHaveBeenCalledWith(
        1022,
        expect.objectContaining({ code: "PRFM", fieldId: 2 }),
      ),
    );
  });
});

describe("TypeDetailPage: borrar y restaurar", () => {
  it("al borrar un subtipo con elementos avisa que lo conservan y que el código queda reservado", async () => {
    mocks.removeSubType.mockResolvedValue(undefined);
    renderPage();
    await loaded();

    fireEvent.click(screen.getByRole("button", { name: "Borrar CVTC" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/8 elementos lo siguen usando/)).toBeTruthy();
    expect(within(dialog).getByText(/queda\s+reservado/)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Borrar" }));
    await waitFor(() => expect(mocks.removeSubType).toHaveBeenCalledWith(1003));
  });

  it("«Mostrar borrados» lista los borrados y permite restaurarlos", async () => {
    mocks.restoreSubType.mockResolvedValue(undefined);
    renderPage();
    await loaded();
    expect(screen.queryByText("Seco Clase F")).toBeNull();

    fireEvent.click(screen.getByLabelText("Mostrar borrados"));
    expect(codes()).toContain("SEF");

    fireEvent.click(screen.getByRole("button", { name: "Restaurar SEF" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Restaurar" }));
    await waitFor(() => expect(mocks.restoreSubType).toHaveBeenCalledWith(1027));
  });

  it("resume la referencia SAP activa y avisa del borrador pendiente", async () => {
    sapMocks.list.mockImplementation(async (_typeId: number, kind: string) =>
      kind === "DESCRIPTION" ? [D1] : [format(2, 2, "DRAFT"), V1],
    );
    renderPage("/types/1002?tab=formato");
    await loaded();

    const card = screen.getByText("Referencia SAP").closest("section") as HTMLElement;
    expect(await within(card).findByText(/v1 · activa desde/)).toBeTruthy();
    expect(await within(card).findByTestId("sap-reference-example")).toHaveProperty(
      "textContent",
      "1-25-220-120-CVFM-CG-NTCA-CO-ST",
    );
    expect(within(card).getByText(/Fases · Potencia \[kVA\]/)).toBeTruthy();
    expect(within(card).getByText("Hay un borrador (v2) sin activar.")).toBeTruthy();
    expect(
      within(card).getByRole("button", { name: "Configurar referencia sap" }),
    ).toBeTruthy();
  });

  it("resume la descripción activa con su largo y lleva a su configuración", async () => {
    renderPage("/types/1002?tab=formato");
    await loaded();

    const card = screen.getByText("Descripción").closest("section") as HTMLElement;
    expect(await within(card).findByText(/v1 · activa desde/)).toBeTruthy();
    expect(await within(card).findByTestId("description-example")).toHaveProperty(
      "textContent",
      "TRAFO 1F 25KVA 220/120 CG ST",
    );
    expect(within(card).getByText("28/40")).toBeTruthy();
    expect(within(card).getByText(/Tipo · Fases·F · Potencia \[kVA\]·KVA/)).toBeTruthy();
    expect(within(card).getByText("espacio")).toBeTruthy();
    expect(within(card).queryByText(/borrador/)).toBeNull();
    expect(sapMocks.list).toHaveBeenCalledWith(1002, "DESCRIPTION");
    within(card).getByRole("button", { name: "Configurar descripción" });
  });
});

describe("TypeDetailPage: códigos de Siesa", () => {
  const siesaCard = () => screen.getByRole("heading", { name: "Siesa" }).closest("section") as HTMLElement;
  const openForm = async () => {
    renderPage("/types/1002?tab=siesa");
    await loaded();
    fireEvent.click(within(siesaCard()).getByRole("button", { name: "Editar códigos de Siesa" }));
    return screen.getByRole("dialog");
  };
  const input = (dialog: HTMLElement, label: string) =>
    within(dialog).getByLabelText(new RegExp(`^${label}`)) as HTMLInputElement;

  it("muestra los tres códigos del tipo sin aviso cuando están completos", async () => {
    renderPage("/types/1002?tab=siesa");
    await loaded();

    const card = siesaCard();
    expect(within(card).getByTestId("siesa-siesaInventoryType").textContent).toBe("INV1430");
    expect(within(card).getByTestId("siesa-siesaInventoryUnit").textContent).toBe("UND");
    expect(within(card).getByTestId("siesa-siesaSerialConfig").textContent).toBe("1");
    expect(within(card).queryByText(/no se puede matricular/)).toBeNull();
  });

  it("avisa qué falta cuando el tipo no tiene todos sus códigos", async () => {
    mocks.getTypes.mockResolvedValue([{ ...TRAFO, siesaInventoryType: null, siesaSerialConfig: null }]);
    renderPage("/types/1002?tab=siesa");
    await loaded();

    const card = siesaCard();
    expect(within(card).getAllByText("Sin asignar")).toHaveLength(2);
    expect(
      within(card).getByText(
        "Sin estos códigos no se puede matricular en Siesa. Falta: Tipo de inventario, Configuración de serial.",
      ),
    ).toBeTruthy();
  });

  it("agrupa por plano; los opcionales vacíos dicen qué pone la API", async () => {
    renderPage("/types/1002?tab=siesa");
    await loaded();
    const card = siesaCard();
    const parametros = within(card).getByRole("region", { name: "Plano Parámetros" });
    expect(within(parametros).getByTestId("siesa-siesaWarehouse").textContent).toBe("RCAL");
    expect(within(parametros).getByTestId("siesa-siesaSalesUnit").textContent).toBe(
      "Lo pone la API: UND",
    );
    expect(within(card).getByTestId("siesa-siesaTaxGroup").textContent).toBe("Lo pone la API: 0001");
    expect(within(card).getByTestId("siesa-siesaDescriptionCode").textContent).toBe(
      "Lo pone la API: CV",
    );
  });

  it("sin bodega avisa que falta, aunque los opcionales estén vacíos", async () => {
    mocks.getTypes.mockResolvedValue([{ ...TRAFO, siesaWarehouse: null, siesaInventoryUnit: null }]);
    renderPage("/types/1002?tab=siesa");
    await loaded();
    expect(
      within(siesaCard()).getByText(
        "Sin estos códigos no se puede matricular en Siesa. Falta: Bodega de asignación.",
      ),
    ).toBeTruthy();
  });

  it("guarda la bodega y un opcional del formulario", async () => {
    mocks.updateType.mockResolvedValue(undefined);
    const dialog = await openForm();
    fireEvent.change(input(dialog, "Bodega de asignación"), { target: { value: " RPLT " } });
    fireEvent.change(input(dialog, "Grupo impositivo"), { target: { value: "0048" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(mocks.updateType).toHaveBeenCalledWith(
        1002,
        expect.objectContaining({ siesaWarehouse: "RPLT", siesaTaxGroup: "0048" }),
      ),
    );
  });

  it("guarda los códigos; vacío se manda como null", async () => {
    mocks.updateType.mockResolvedValue(undefined);
    const dialog = await openForm();

    fireEvent.change(input(dialog, "Configuración de serial"), { target: { value: "10" } });
    fireEvent.change(input(dialog, "Unidad de inventario"), { target: { value: "  " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.updateType).toHaveBeenCalledWith(1002, {
        siesaInventoryType: "INV1430",
        siesaInventoryUnit: null,
        siesaOrderUnit: null,
        siesaSerialConfig: "10",
        siesaTaxGroup: null,
        siesaWarehouse: "RCAL",
        siesaSalesUnit: null,
        siesaDescriptionCode: null,
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("no deja guardar un código con espacios o demasiado largo", async () => {
    const dialog = await openForm();

    fireEvent.change(input(dialog, "Tipo de inventario"), { target: { value: "INV 1430" } });
    fireEvent.change(input(dialog, "Unidad de inventario"), { target: { value: "UNIDA" } });

    expect(within(dialog).getByText("Solo letras sin tilde y números, sin espacios")).toBeTruthy();
    expect(within(dialog).getByText("Máximo 4 caracteres")).toBeTruthy();
    expect(
      (within(dialog).getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(mocks.updateType).not.toHaveBeenCalled();
  });

  it("muestra el error del servidor junto a su campo", async () => {
    mocks.updateType.mockRejectedValue({
      response: {
        status: 400,
        data: {
          message: "Validation failed",
          errors: { siesaInventoryType: ["Tipo de inventario: máximo 14 caracteres"] },
        },
      },
    });
    const dialog = await openForm();

    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));

    expect(await within(dialog).findByText("Tipo de inventario: máximo 14 caracteres")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("TypeDetailPage: criterios de Siesa", () => {
  const criteriaCard = () => screen.getByText("Criterios de Siesa").closest("section") as HTMLElement;
  const plan = (id: number, code: string, description: string, extra: object = {}) => ({
    id, typeId: 1002, plan: code, description, position: id, source: "FIXED", fixedMajor: "PM", fieldKey: null, equivalences: [], ...extra,
  });

  it("sin planes avisa que no se puede matricular Criterios", async () => {
    renderPage("/types/1002?tab=siesa");
    await loaded();
    expect(await within(criteriaCard()).findByText(/Sin criterios no se puede matricular/)).toBeTruthy();
  });

  it("lista los planes con su origen y avisa de los que no tienen equivalencias", async () => {
    criteriaMocks.list.mockResolvedValue([
      plan(1, "01", "Clase de ítem"),
      plan(2, "09", "Número de fases del TD", { source: "ELEMENT_FIELD", fixedMajor: null, fieldKey: "phases" }),
    ]);
    renderPage("/types/1002?tab=siesa");
    await loaded();
    const card = criteriaCard();
    expect((await within(card).findByTestId("criterion-01")).textContent).toContain("Fijo: PM");
    expect(within(card).getByTestId("criterion-09").textContent).toContain("Fases");
    expect(within(card).getByText(/Sin equivalencias: 09/)).toBeTruthy();
    within(card).getByRole("button", { name: "Configurar criterios de Siesa" });
  });
});

describe("TypeDetailPage: secciones", () => {
  const tab = (name: RegExp) => screen.getByRole("tab", { name });

  it("abre en Subtipos con su contador y oculta las otras secciones", async () => {
    renderPage();
    await loaded();
    expect(tab(/^Subtipos/).getAttribute("aria-selected")).toBe("true");
    expect(tab(/^Subtipos/).textContent).toContain("6");
    expect(screen.queryByRole("heading", { name: "Criterios de Siesa" })).toBeNull();
  });

  it("cambiar de pestaña la deja en la URL, y Subtipos la limpia", async () => {
    renderPage();
    await loaded();
    fireEvent.click(tab(/^Siesa/));
    expect(await screen.findByRole("heading", { name: "Criterios de Siesa" })).toBeTruthy();
    expect(location.history.at(-1)).toBe("/types/1002?tab=siesa");
    fireEvent.click(tab(/^Subtipos/));
    expect(location.history.at(-1)).toBe("/types/1002");
  });

  it("marca Siesa cuando falta configurar algo, aunque la pestaña esté oculta", async () => {
    renderPage();
    await loaded();
    // Sin criterios ni descripciones técnicas en los mocks.
    await waitFor(() => expect(within(tab(/^Siesa/)).getByRole("img", { name: "con avisos" })).toBeTruthy());
  });

  it("no marca Formato cuando ambas estructuras están activas y sin borrador", async () => {
    renderPage();
    await loaded();
    await waitFor(() => expect(sapMocks.list).toHaveBeenCalledTimes(2));
    expect(within(tab(/^Formato/)).queryByRole("img", { name: "con avisos" })).toBeNull();
  });

  it("resume solo los primeros campos de la descripción técnica y enlaza al resto", async () => {
    technicalMocks.list.mockResolvedValue(
      Array.from({ length: 9 }, (_, i) => ({
        id: i + 1, position: i, name: `Campo ${i + 1}`, siesaField: `C${i + 1}`, required: false,
        source: "FIXED", fieldKey: null, fixedValue: "X",
      })),
    );
    renderPage("/types/1002?tab=siesa");
    fireEvent.click(await screen.findByRole("button", { name: "y 4 campos más" }));
    expect(location.history.at(-1)).toBe("/types/1002/siesa-technical-fields");
  });
});
