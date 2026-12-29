/**
 * Valores fijos de Siesa de un tipo (change `siesa-fixed-values`): los de los
 * planos General y Parámetros, con su propia página en vez de un modal.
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
vi.mock("@services/typeSubtypeService", () => ({ typeSubtypeService: typeMocks }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { SiesaFixedValuesPage } from "./SiesaFixedValuesPage";

let location: ReturnType<typeof memoryLocation>;
const renderPage = (typeId = 1002) => {
  location = memoryLocation({ path: `/types/${typeId}/siesa-fixed-values`, record: true });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path="/types/:id/siesa-fixed-values">
          <SiesaFixedValuesPage />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
};
const input = (label: string) => screen.getByLabelText(new RegExp(`^${label}`)) as HTMLInputElement;
const loaded = () => screen.findByRole("region", { name: "Plano General" });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

beforeEach(() => {
  loadDefaults(typeMocks);
  typeMocks.updateType.mockReset();
  typeMocks.updateType.mockResolvedValue(undefined);
});

describe("SiesaFixedValuesPage", () => {
  it("muestra General y Parámetros con los valores del tipo, sin el código de descripción", async () => {
    renderPage();
    await loaded();
    const general = screen.getByRole("region", { name: "Plano General" });
    const parametros = screen.getByRole("region", { name: "Plano Parámetros" });
    expect((within(general).getByLabelText("Tipo de inventario") as HTMLInputElement).value).toBe("INV1430");
    expect((within(parametros).getByLabelText("Bodega de asignación") as HTMLInputElement).value).toBe("RCAL");
    expect((within(parametros).getByLabelText("Unidad de venta") as HTMLInputElement).placeholder).toBe("Vacío: UND");
    expect(screen.queryByLabelText("Código de descripción técnica")).toBeNull();
    expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  });

  it("guarda solo General y Parámetros; vacío se manda como null", async () => {
    renderPage();
    await loaded();
    fireEvent.change(input("Bodega de asignación"), { target: { value: " RPLT " } });
    fireEvent.change(input("Grupo impositivo"), { target: { value: "0048" } });
    fireEvent.change(input("Unidad de inventario"), { target: { value: "  " } });
    expect(screen.getByText("Cambios sin guardar")).toBeTruthy();
    save();

    await waitFor(() =>
      expect(typeMocks.updateType).toHaveBeenCalledWith(1002, {
        siesaInventoryType: "INV1430",
        siesaInventoryUnit: null,
        siesaOrderUnit: null,
        siesaSerialConfig: "1",
        siesaTaxGroup: "0048",
        siesaWarehouse: "RPLT",
        siesaSalesUnit: null,
      }),
    );
    await waitFor(() => expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull());
  });

  it("descartar vuelve a lo guardado", async () => {
    renderPage();
    await loaded();
    fireEvent.change(input("Bodega de asignación"), { target: { value: "RPLT" } });
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(input("Bodega de asignación").value).toBe("RCAL");
    expect(typeMocks.updateType).not.toHaveBeenCalled();
  });

  it("no deja guardar un código con espacios o demasiado largo", async () => {
    renderPage();
    await loaded();
    fireEvent.change(input("Tipo de inventario"), { target: { value: "INV 1430" } });
    fireEvent.change(input("Unidad de inventario"), { target: { value: "UNIDA" } });

    expect(screen.getByText("Solo letras sin tilde y números, sin espacios")).toBeTruthy();
    expect(screen.getByText("Máximo 4 caracteres")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("avisa de los obligatorios que faltan", async () => {
    typeMocks.getTypes.mockResolvedValue([{ ...TRAFO, siesaWarehouse: null }]);
    renderPage();
    await loaded();
    expect(screen.getByText(/no se puede matricular en Siesa: Bodega de asignación/)).toBeTruthy();
  });

  it("muestra el error del servidor junto a su campo", async () => {
    typeMocks.updateType.mockRejectedValue({
      response: {
        status: 400,
        data: { message: "Validation failed", errors: { siesaInventoryType: ["Tipo de inventario: máximo 14 caracteres"] } },
      },
    });
    renderPage();
    await loaded();
    fireEvent.change(input("Tipo de inventario"), { target: { value: "INV1431" } });
    save();
    expect(await screen.findByText("Tipo de inventario: máximo 14 caracteres")).toBeTruthy();
  });

  it("volver regresa a la pestaña Siesa del tipo, y con cambios pide confirmar", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPage();
    await loaded();
    fireEvent.change(input("Bodega de asignación"), { target: { value: "RPLT" } });
    fireEvent.click(screen.getByRole("button", { name: "Transformador" }));
    expect(confirm).toHaveBeenCalled();
    expect(location.history.at(-1)).toBe("/types/1002/siesa-fixed-values");
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Transformador" }));
    expect(location.history.at(-1)).toBe("/types/1002?tab=siesa");
    confirm.mockRestore();
  });
});
