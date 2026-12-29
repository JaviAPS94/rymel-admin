/**
 * Campos de la descripción técnica de Siesa por tipo (change
 * `siesa-technical-fields`): nombre en Rymel, nombre en Siesa, orden, origen
 * y copia desde otro tipo.
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { TRAFO, loadDefaults } from "./typeSubtype.fixtures";

const typeMocks = vi.hoisted(() => ({
  getTypes: vi.fn(), getSubTypes: vi.fn(), getFields: vi.fn(), getDesignTypes: vi.fn(),
  createType: vi.fn(), updateType: vi.fn(), removeType: vi.fn(), restoreType: vi.fn(),
  createSubType: vi.fn(), updateSubType: vi.fn(), removeSubType: vi.fn(), restoreSubType: vi.fn(),
}));
const mocks = vi.hoisted(() => ({ list: vi.fn(), elementFields: vi.fn(), replace: vi.fn() }));
vi.mock("@services/typeSubtypeService", () => ({ typeSubtypeService: typeMocks }));
vi.mock("@services/siesaTechnicalFieldsService", () => ({ siesaTechnicalFieldsService: mocks }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { SiesaTechnicalFieldsPage } from "./SiesaTechnicalFieldsPage";

const field = (id: number, name: string, siesaField: string, extra: object = {}) => ({
  id, position: id - 1, name, siesaField, required: true, source: "FIXED", fieldKey: null, fixedValue: "VEGETAL", provisional: false, ...extra,
});
const LIQUID = field(1, "Líquido aislante", "Liquido aislante");
const PHASES = field(2, "Fases", "Fases", { source: "SAP_SEGMENT", fieldKey: "phases", fixedValue: null });

const renderPage = (typeId = 1002) => {
  const location = memoryLocation({ path: `/types/${typeId}/siesa-technical-fields` });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path="/types/:id/siesa-technical-fields">
          <SiesaTechnicalFieldsPage />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
};
const table = () => screen.getByRole("table");
const saveBar = () => screen.getByRole("button", { name: "Guardar cambios" });

beforeEach(() => {
  Object.values(mocks).forEach((fn) => fn.mockReset());
  loadDefaults(typeMocks);
  mocks.list.mockImplementation(async (typeId: number) => (typeId === 1002 ? [LIQUID, PHASES] : []));
  mocks.elementFields.mockResolvedValue([
    { key: "phases", label: "Fases" },
    { key: "power", label: "Potencia [kVA]" },
  ]);
  mocks.replace.mockImplementation(async (_typeId: number, fields: object[]) =>
    fields.map((f, i) => ({ id: i + 1, position: i, ...f })),
  );
});

describe("SiesaTechnicalFieldsPage", () => {
  it("lista los campos con su nombre en Siesa, origen y dato", async () => {
    renderPage();
    expect(((await screen.findByLabelText("Nombre en Siesa de Líquido aislante")) as HTMLInputElement).value).toBe(
      "Liquido aislante",
    );
    expect((screen.getByLabelText("Valor fijo de Líquido aislante") as HTMLInputElement).value).toBe("VEGETAL");
    expect((within(table()).getByRole("combobox", { name: "Campo del elemento de Fases" }) as HTMLInputElement).value).toBe("Fases");
    // Faltan obligatorios de la guía 9.5 (solo hay dos campos).
    expect(screen.getByText(/Faltan obligatorios de la guía/)).toBeTruthy();
  });

  it("cambia el alias y el orden, y guarda la lista completa", async () => {
    renderPage();
    const alias = (await screen.findByLabelText("Nombre en Siesa de Líquido aislante")) as HTMLInputElement;
    fireEvent.change(alias, { target: { value: "liquido_aislante" } });
    fireEvent.click(screen.getByRole("button", { name: "Bajar Líquido aislante" }));
    fireEvent.click(saveBar());

    await waitFor(() => expect(mocks.replace).toHaveBeenCalled());
    expect(mocks.replace.mock.calls[0][0]).toBe(1002);
    expect(mocks.replace.mock.calls[0][1]).toEqual([
      { name: "Fases", siesaField: "Fases", required: true, source: "SAP_SEGMENT", fieldKey: "phases", fixedValue: null, provisional: false },
      { name: "Líquido aislante", siesaField: "liquido_aislante", required: true, source: "FIXED", fieldKey: null, fixedValue: "VEGETAL", provisional: false },
    ]);
  });

  it("marca un valor fijo como provisional y lo guarda (guía v1.2)", async () => {
    renderPage();
    await screen.findByLabelText("Valor fijo de Líquido aislante");
    const box = (await screen.findByRole("checkbox", { name: /Provisional Líquido aislante/ })) as HTMLInputElement;
    expect(box.checked).toBe(false);
    // Solo los valores fijos tienen el casillero.
    expect(screen.queryByRole("checkbox", { name: /Provisional Fases/ })).toBeNull();
    fireEvent.click(box);
    fireEvent.click(saveBar());

    await waitFor(() => expect(mocks.replace).toHaveBeenCalled());
    expect(mocks.replace.mock.calls[0][1][0]).toMatchObject({ siesaField: "Liquido aislante", provisional: true });
    expect(mocks.replace.mock.calls[0][1][1]).toMatchObject({ siesaField: "Fases", provisional: false });
  });

  it("no envía un campo nuevo incompleto ni un alias repetido: marca la fila", async () => {
    renderPage();
    await screen.findByLabelText("Nombre en Siesa de Fases");
    fireEvent.click(screen.getByRole("button", { name: "Agregar campo" }));
    fireEvent.change(screen.getByLabelText("Nombre en Rymel de fila 3"), { target: { value: "Fases 2" } });
    fireEvent.change(screen.getByLabelText("Nombre en Siesa de Fases 2"), { target: { value: "fases" } });
    fireEvent.click(saveBar());

    expect(await screen.findByText(/«fases» ya está en la fila 2/)).toBeTruthy();
    expect(screen.getByText("El valor fijo es obligatorio")).toBeTruthy();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("muestra en su fila los errores del servidor", async () => {
    mocks.replace.mockRejectedValue({
      response: { data: { problems: [{ path: "fields[1].fieldKey", message: "Ningún subtipo del tipo tiene el campo «phases»" }] } },
    });
    renderPage();
    fireEvent.click(await screen.findByRole("checkbox", { name: /Obligatorio Fases/ }));
    fireEvent.click(saveBar());
    expect(await screen.findByText("Ningún subtipo del tipo tiene el campo «phases»")).toBeTruthy();
    expect(screen.getByText("No se guardó")).toBeTruthy();
  });

  it("copia de otro tipo los campos que faltan y los guarda", async () => {
    mocks.list.mockImplementation(async (typeId: number) =>
      typeId === 1002 ? [] : [LIQUID, PHASES],
    );
    renderPage();
    await screen.findByText("Sin campos");
    fireEvent.click(screen.getByRole("combobox", { name: "Copiar de otro tipo" }));
    fireEvent.click(screen.getByRole("option", { name: "Reactor" }));
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));

    expect(await screen.findByText(/Se copiaron y guardaron 2 campos de Reactor/)).toBeTruthy();
    expect(mocks.list).toHaveBeenCalledWith(2000);
    expect(mocks.replace.mock.calls[0][1].map((f: { siesaField: string }) => f.siesaField)).toEqual([
      "Liquido aislante",
      "Fases",
    ]);
  });

  it("al copiar, un campo del elemento que este tipo no tiene queda sin guardar para corregirlo", async () => {
    mocks.list.mockImplementation(async (typeId: number) =>
      typeId === 1002 ? [] : [field(5, "Altura", "Altura", { source: "ELEMENT_FIELD", fieldKey: "height", fixedValue: null })],
    );
    renderPage();
    await screen.findByText("Sin campos");
    fireEvent.click(screen.getByRole("combobox", { name: "Copiar de otro tipo" }));
    fireEvent.click(screen.getByRole("option", { name: "Reactor" }));
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));

    expect(await screen.findByText(/sin guardar: Altura usan campos del elemento/)).toBeTruthy();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(saveBar()).toBeTruthy();
  });

  it("edita el código de descripción y lo guarda en el tipo, sin tocar los campos", async () => {
    typeMocks.updateType.mockResolvedValue(undefined);
    renderPage();
    const code = (await screen.findByRole("textbox", { name: "Código de descripción técnica" })) as HTMLInputElement;
    expect(code.placeholder).toBe("Vacío: CV");
    fireEvent.change(code, { target: { value: " CV2 " } });
    fireEvent.click(saveBar());
    await waitFor(() =>
      expect(typeMocks.updateType).toHaveBeenCalledWith(1002, { siesaDescriptionCode: "CV2" }),
    );
    expect(mocks.replace).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull());
  });

  it("vaciar el código lo manda como null; uno inválido no deja guardar", async () => {
    typeMocks.getTypes.mockResolvedValue([{ ...TRAFO, siesaDescriptionCode: "CV2" }]);
    typeMocks.updateType.mockResolvedValue(undefined);
    renderPage();
    const code = (await screen.findByRole("textbox", { name: "Código de descripción técnica" })) as HTMLInputElement;
    await waitFor(() => expect(code.value).toBe("CV2"));
    fireEvent.change(code, { target: { value: "C V" } });
    expect(screen.getByText("Solo letras sin tilde y números, sin espacios")).toBeTruthy();
    expect((saveBar() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(code, { target: { value: "" } });
    fireEvent.click(saveBar());
    await waitFor(() =>
      expect(typeMocks.updateType).toHaveBeenCalledWith(1002, { siesaDescriptionCode: null }),
    );
  });
});
