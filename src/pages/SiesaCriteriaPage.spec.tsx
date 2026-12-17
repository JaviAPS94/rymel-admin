/**
 * Criterios de Siesa de un tipo: planes, origen del mayor y equivalencias
 * (change `siesa-item-plans`, spec `siesa-criteria-catalog`).
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { loadDefaults } from "./typeSubtype.fixtures";

const typeMocks = vi.hoisted(() => ({
  getTypes: vi.fn(), getSubTypes: vi.fn(), getFields: vi.fn(), getDesignTypes: vi.fn(),
  createType: vi.fn(), updateType: vi.fn(), removeType: vi.fn(), restoreType: vi.fn(),
  createSubType: vi.fn(), updateSubType: vi.fn(), removeSubType: vi.fn(), restoreSubType: vi.fn(),
}));
const mocks = vi.hoisted(() => ({
  list: vi.fn(), fields: vi.fn(), createPlan: vi.fn(), updatePlan: vi.fn(), removePlan: vi.fn(), reorder: vi.fn(),
  valuesInUse: vi.fn(), createEquivalence: vi.fn(), updateEquivalence: vi.fn(), removeEquivalence: vi.fn(),
}));
vi.mock("@services/typeSubtypeService", () => ({ typeSubtypeService: typeMocks }));
vi.mock("@services/siesaCriteriaService", () => ({ siesaCriteriaService: mocks }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { SiesaCriteriaPage } from "./SiesaCriteriaPage";

const plan = (id: number, code: string, description: string, extra: object = {}) => ({
  id, typeId: 1002, plan: code, description, position: id, source: "FIXED", fixedMajor: "PM", fieldKey: null, directValue: false, equivalences: [], ...extra,
});
const SECONDARY = plan(3, "12", "Voltajes secundarios del TD", { source: "ELEMENT_FIELD", fixedMajor: null, fieldKey: "secondaryVoltage", directValue: true });
const PHASES = plan(2, "09", "Número de fases del TD", {
  source: "ELEMENT_FIELD", fixedMajor: null, fieldKey: "phases",
  equivalences: [{ id: 7, planId: 2, sourceValue: "1", major: "1F" }],
});

const renderPage = () => {
  const location = memoryLocation({ path: "/types/1002/siesa-criteria" });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path="/types/:id/siesa-criteria">
          <SiesaCriteriaPage />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
};
const openNew = async () => {
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Nuevo plan" }));
  return screen.getByRole("dialog");
};
const input = (dialog: HTMLElement, label: string) => within(dialog).getByLabelText(new RegExp(`^${label}`)) as HTMLInputElement;

beforeEach(() => {
  Object.values(mocks).forEach((fn) => fn.mockReset());
  loadDefaults(typeMocks);
  mocks.list.mockResolvedValue([plan(1, "01", "Clase de ítem"), PHASES]);
  mocks.fields.mockResolvedValue([{ key: "phases", label: "Fases" }, { key: "primaryVoltage", label: "Voltaje Primario [V]" }]);
  mocks.valuesInUse.mockResolvedValue([
    { value: "1", elementCount: 20, major: "1F" },
    { value: "3", elementCount: 4, major: null },
  ]);
});

describe("SiesaCriteriaPage: planes", () => {
  it("lista los planes en orden con el origen del mayor", async () => {
    renderPage();
    expect((await screen.findByTestId("plan-row-01")).textContent).toContain("Fijo: PM");
    expect(screen.getByTestId("plan-row-09").textContent).toContain("Fases");
  });

  it("agrega un plan fijo; el plan va como texto con sus ceros", async () => {
    mocks.createPlan.mockResolvedValue({});
    const dialog = await openNew();
    fireEvent.change(input(dialog, "Plan(?! de la guía)"), { target: { value: "011" } });
    fireEvent.change(input(dialog, "Descripción"), { target: { value: "Clasificación" } });
    fireEvent.change(input(dialog, "Mayor"), { target: { value: "TPI" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Agregar" }));
    await waitFor(() =>
      expect(mocks.createPlan).toHaveBeenCalledWith(1002, {
        plan: "011", description: "Clasificación", source: "FIXED", fixedMajor: "TPI", fieldKey: null, directValue: false,
      }),
    );
  });

  it("no deja guardar un plan de 4 caracteres ni un fijo sin mayor", async () => {
    const dialog = await openNew();
    fireEvent.change(input(dialog, "Plan(?! de la guía)"), { target: { value: "1234" } });
    fireEvent.change(input(dialog, "Descripción"), { target: { value: "x" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Agregar" }));
    expect(within(dialog).getByText(/De 1 a 3 caracteres/)).toBeTruthy();
    expect(within(dialog).getByText(/De 1 a 4 caracteres/)).toBeTruthy();
    expect(mocks.createPlan).not.toHaveBeenCalled();
  });

  it("muestra el 409 del servidor junto al plan", async () => {
    mocks.createPlan.mockRejectedValue({ response: { status: 409, data: { message: "El plan 01 ya está en este tipo" } } });
    const dialog = await openNew();
    fireEvent.change(input(dialog, "Plan(?! de la guía)"), { target: { value: "01" } });
    fireEvent.change(input(dialog, "Descripción"), { target: { value: "x" } });
    fireEvent.change(input(dialog, "Mayor"), { target: { value: "PM" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Agregar" }));
    expect(await within(dialog).findByText("El plan 01 ya está en este tipo")).toBeTruthy();
  });

  it("sube un plan: manda el orden completo", async () => {
    mocks.reorder.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Subir plan 09" }));
    await waitFor(() => expect(mocks.reorder).toHaveBeenCalledWith(1002, [2, 1]));
  });

  it("borrar pide confirmación y avisa de sus equivalencias", async () => {
    mocks.removePlan.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Borrar plan 09" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/y sus 1 equivalencias/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Borrar" }));
    await waitFor(() => expect(mocks.removePlan).toHaveBeenCalledWith(1002, 2));
  });
});

describe("SiesaCriteriaPage: equivalencias", () => {
  const openEquivalences = async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Equivalencias del plan 09" }));
    return screen.findByRole("region", { name: "Equivalencias del plan 09" }).catch(() =>
      screen.getByText("Equivalencias del plan 09").closest("section") as HTMLElement,
    );
  };

  it("muestra los valores en uso y marca los que no tienen equivalencia", async () => {
    await openEquivalences();
    expect(await screen.findByTestId("equivalence-3")).toBeTruthy();
    expect(within(screen.getByTestId("equivalence-3")).getByText("Sin equivalencia")).toBeTruthy();
    expect((within(screen.getByTestId("equivalence-1")).getByLabelText("Mayor de 1") as HTMLInputElement).value).toBe("1F");
    expect(screen.getByText("1 valores en uso no tienen equivalencia.")).toBeTruthy();
  });

  it("guarda la equivalencia de un valor en uso", async () => {
    mocks.createEquivalence.mockResolvedValue({});
    await openEquivalences();
    const row = await screen.findByTestId("equivalence-3");
    fireEvent.change(within(row).getByLabelText("Mayor de 3"), { target: { value: "3F" } });
    fireEvent.click(within(row).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mocks.createEquivalence).toHaveBeenCalledWith(1002, 2, { sourceValue: "3", major: "3F" }));
  });

  it("no guarda un mayor con espacios", async () => {
    await openEquivalences();
    const row = await screen.findByTestId("equivalence-3");
    fireEvent.change(within(row).getByLabelText("Mayor de 3"), { target: { value: "3 F" } });
    fireEvent.click(within(row).getByRole("button", { name: "Guardar" }));
    expect(within(row).getByText(/sin espacios/)).toBeTruthy();
    expect(mocks.createEquivalence).not.toHaveBeenCalled();
  });

  it("agrega la equivalencia de un valor que todavía no usa ningún elemento", async () => {
    mocks.createEquivalence.mockResolvedValue({});
    await openEquivalences();
    fireEvent.change(await screen.findByLabelText("Valor nuevo"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Mayor nuevo"), { target: { value: "2F" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar equivalencia" }));
    await waitFor(() => expect(mocks.createEquivalence).toHaveBeenCalledWith(1002, 2, { sourceValue: "2", major: "2F" }));
  });
});

describe("SiesaCriteriaPage: valor directo", () => {
  it("el plan se marca como valor directo y muestra lo que se enviaría con cada valor", async () => {
    mocks.list.mockResolvedValue([plan(1, "01", "Clase de ítem"), SECONDARY]);
    mocks.valuesInUse.mockResolvedValue([
      { value: "120", elementCount: 2, major: "120" },
      { value: "13200", elementCount: 1, major: null },
    ]);
    renderPage();
    expect((await screen.findByTestId("plan-row-12")).textContent).toContain("(valor directo)");
    fireEvent.click(screen.getByRole("button", { name: "Valores del plan 12" }));
    expect((await screen.findByTestId("direct-120")).textContent).toContain("120");
    expect(within(screen.getByTestId("direct-13200")).getByText("No cabe en 4 caracteres")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Agregar equivalencia" })).toBeNull();
  });

  it("crear un plan de campo con valor directo lo manda al servidor", async () => {
    mocks.createPlan.mockResolvedValue({});
    const dialog = await openNew();
    fireEvent.change(input(dialog, "Plan(?! de la guía)"), { target: { value: "12" } });
    fireEvent.change(input(dialog, "Descripción"), { target: { value: "Voltajes secundarios" } });
    fireEvent.click(within(dialog).getByRole("combobox", { name: "De dónde sale el mayor" }));
    fireEvent.click(screen.getByRole("option", { name: "Campo del elemento" }));
    fireEvent.click(within(dialog).getByRole("combobox", { name: "Campo del elemento" }));
    fireEvent.click(screen.getByRole("option", { name: "Voltaje Primario [V]" }));
    fireEvent.click(within(dialog).getByLabelText(/^Valor directo/));
    fireEvent.click(within(dialog).getByRole("button", { name: "Agregar" }));
    await waitFor(() =>
      expect(mocks.createPlan).toHaveBeenCalledWith(1002, {
        plan: "12", description: "Voltajes secundarios", source: "ELEMENT_FIELD", fixedMajor: null, fieldKey: "primaryVoltage", directValue: true,
      }),
    );
  });
});
