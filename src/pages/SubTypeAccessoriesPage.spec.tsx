/**
 * Accesorios sugeridos de un subtipo: buscar en el ERP y agregar, editar,
 * copiar de otro subtipo, guardar y errores por fila.
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { SUBTYPES, TRAFO } from "./typeSubtype.fixtures";
import type { SuggestedAccessory } from "@/types/subtypeAccessory.types";

const mocks = vi.hoisted(() => ({
  types: { getTypes: vi.fn(), getSubTypes: vi.fn() },
  accessories: { get: vi.fn(), replace: vi.fn(), searchErp: vi.fn() },
  semiFinished: { getAll: vi.fn() },
}));

vi.mock("@services/typeSubtypeService", () => ({ typeSubtypeService: mocks.types }));
vi.mock("@services/subtypeAccessoryService", () => ({
  subtypeAccessoryService: mocks.accessories,
  ERP_INVENTORY_TYPE: "INV1405",
}));
vi.mock("@services/semiFinishedService", () => ({ semiFinishedService: mocks.semiFinished }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { SubTypeAccessoriesPage } from "./SubTypeAccessoriesPage";

const SEMI_FINISHED = [
  { id: 1, name: "Bobina", code: "BOBINA" },
  { id: 2, name: "Núcleo", code: "NUCLEO" },
  { id: 4, name: "TanquePintado", code: "TANQUEPINTADO" },
];

const ACEITE: SuggestedAccessory = {
  id: 2634,
  reference: "10010005",
  description: "ACEITE DIELECTRICO R-TEM FLUIDO",
  unitOfMeasurement: "GLS",
  averageCost: 1.5,
  lastCost: 1.6,
  value: 2,
  semiFinished: { id: 4, name: "TanquePintado", code: "TANQUEPINTADO" },
};
const AGUA: SuggestedAccessory = {
  id: 17537,
  reference: "18010012",
  description: "AGUA DESTILADA",
  unitOfMeasurement: null,
  averageCost: null,
  lastCost: null,
  value: 1,
  semiFinished: { id: 2, name: "Núcleo", code: "NUCLEO" },
};

const renderPage = (subTypeId = 1003) => {
  const location = memoryLocation({
    path: `/types/1002/subtypes/${subTypeId}/accessories`,
    record: true,
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path="/types/:typeId/subtypes/:id/accessories">
          <SubTypeAccessoriesPage />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
  return location.history;
};

const suggested = () => screen.getByRole("region", { name: "Lista de sugeridos" });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.types.getTypes.mockResolvedValue([TRAFO]);
  // CV (1002) tiene 2 sugeridos; CVTC (1003) ninguno.
  mocks.types.getSubTypes.mockResolvedValue(
    SUBTYPES.map((s) => (s.id === 1002 ? { ...s, accessoryCount: 2 } : s)),
  );
  mocks.semiFinished.getAll.mockResolvedValue(SEMI_FINISHED);
  mocks.accessories.get.mockImplementation(async (id: number) => (id === 1002 ? [ACEITE, AGUA] : []));
  // El servidor devuelve lo guardado con la forma de la norma.
  mocks.accessories.replace.mockImplementation(
    async (_id: number, rows: (Record<string, unknown> & { itemId: number; quantity: number; semiFinishedId: number })[]) =>
      rows.map(({ itemId, quantity, semiFinishedId, ...rest }) => ({
        ...rest,
        id: itemId,
        value: quantity,
        semiFinished: SEMI_FINISHED.find((sf) => sf.id === semiFinishedId)!,
      })),
  );
});

describe("SubTypeAccessoriesPage", () => {
  it("muestra los sugeridos del subtipo en orden", async () => {
    renderPage(1002);
    expect(await screen.findByText("ACEITE DIELECTRICO R-TEM FLUIDO")).toBeTruthy();
    const rows = within(suggested()).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getAllByRole("cell")[0].textContent)).toEqual([
      "ACEITE DIELECTRICO R-TEM FLUIDO10010005",
      "AGUA DESTILADA18010012",
    ]);
    expect(
      (screen.getByRole("textbox", { name: "Cantidad de ACEITE DIELECTRICO R-TEM FLUIDO" }) as HTMLInputElement)
        .value,
    ).toBe("2");
  });

  /** 25 ítems del ERP: más de una página de resultados. */
  const ERP_ITEMS = Array.from({ length: 25 }, (_, i) => ({
    id: 5000 + i,
    reference: `REF-${String(i + 1).padStart(2, "0")}`,
    description: `ITEM ${String(i + 1).padStart(2, "0")}`,
    unitOfMeasurement: "UND",
    averageCost: 10 + i,
    lastCost: 11 + i,
  }));
  const results = () => screen.getByRole("region", { name: "Resultados del ERP" });
  const searchFor = async (value: string) => {
    fireEvent.change(screen.getByPlaceholderText("Ej: aceite dieléctrico"), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    await waitFor(() => expect(mocks.accessories.searchErp).toHaveBeenCalledWith(value));
    await screen.findByRole("region", { name: "Resultados del ERP" });
  };

  it("pagina los resultados del ERP de 10 en 10", async () => {
    mocks.accessories.searchErp.mockResolvedValue(ERP_ITEMS);
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    await searchFor("item");

    expect(within(results()).getAllByRole("row").slice(1)).toHaveLength(10);
    expect(within(results()).getByText("ITEM 01")).toBeTruthy();
    expect(within(results()).queryByText("ITEM 11")).toBeNull();
    fireEvent.click(within(results()).getByRole("button", { name: "2" }));
    expect(within(results()).getByText("ITEM 11")).toBeTruthy();
  });

  it("agrega varios seleccionados a la vez, con cantidad 1 en el semielaborado elegido", async () => {
    mocks.accessories.searchErp.mockResolvedValue(ERP_ITEMS);
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    await searchFor("item");

    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar ITEM 01" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar ITEM 03" }));
    expect(screen.getByText("accesorios seleccionados")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Agregar y guardar" }));

    // Se guarda en el momento, sin pulsar «Guardar».
    expect(await screen.findByText(/Se agregaron y guardaron 2 accesorios en Bobina/)).toBeTruthy();
    expect(mocks.accessories.replace).toHaveBeenCalledTimes(1);
    expect(within(suggested()).getAllByRole("row").slice(1)).toHaveLength(2);
    expect(within(results()).getAllByText("Agregado")).toHaveLength(2);
    expect(screen.queryByText("cambios sin guardar")).toBeNull();
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
    expect(mocks.accessories.replace.mock.calls[0]).toEqual([
      1003,
      [
        {
          itemId: 5000,
          reference: "REF-01",
          description: "ITEM 01",
          unitOfMeasurement: "UND",
          averageCost: 10,
          lastCost: 11,
          quantity: 1,
          semiFinishedId: 1,
        },
        expect.objectContaining({ itemId: 5002, quantity: 1, semiFinishedId: 1 }),
      ],
    ]);
  });

  it("selecciona la página o todos los resultados", async () => {
    mocks.accessories.searchErp.mockResolvedValue(ERP_ITEMS);
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    await searchFor("item");

    fireEvent.click(screen.getByRole("button", { name: "Seleccionar esta página" }));
    const checked = within(results())
      .getAllByRole("checkbox")
      .filter((box) => (box as HTMLInputElement).checked);
    // Las 10 filas de la página y la casilla de la cabecera.
    expect(checked).toHaveLength(11);
    fireEvent.click(screen.getByRole("button", { name: "Seleccionar los 25" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar y guardar" }));
    expect(await screen.findByText(/Se agregaron y guardaron 25 accesorios/)).toBeTruthy();
    expect(mocks.accessories.replace.mock.calls[0][1]).toHaveLength(25);
    expect(within(suggested()).getAllByRole("row").slice(1)).toHaveLength(25);
    expect(
      (screen.getByRole("button", { name: "Seleccionar los 0" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("limpiar quita la selección sin agregar", async () => {
    mocks.accessories.searchErp.mockResolvedValue(ERP_ITEMS);
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    await searchFor("item");
    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar ITEM 01" }));
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(screen.queryByRole("button", { name: "Agregar y guardar" })).toBeNull();
    expect(screen.getByText(/no tiene accesorios sugeridos/)).toBeTruthy();
  });

  it("avisa si el ERP no responde", async () => {
    mocks.accessories.searchErp.mockRejectedValue(new Error("timeout"));
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    fireEvent.change(screen.getByPlaceholderText("Ej: aceite dieléctrico"), { target: { value: "aceite" } });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(await screen.findByText(/No se pudo consultar el ERP/)).toBeTruthy();
  });

  it("copia de otro subtipo lo que falta y lo guarda", async () => {
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    fireEvent.click(screen.getByRole("combobox", { name: "Copiar de otro subtipo" }));
    fireEvent.click(screen.getByRole("option", { name: "CV · Convencional (2)" }));
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));

    expect(await screen.findByText(/Se copiaron y guardaron 2 accesorios de Convencional/)).toBeTruthy();
    expect(within(suggested()).getAllByRole("row")).toHaveLength(3);
    expect(mocks.accessories.replace.mock.calls[0][0]).toBe(1003);
    expect(mocks.accessories.replace.mock.calls[0][1]).toHaveLength(2);
  });

  it("edita la cantidad, quita y guarda la lista completa", async () => {
    renderPage(1002);
    await screen.findByText("AGUA DESTILADA");
    fireEvent.change(screen.getByRole("textbox", { name: "Cantidad de AGUA DESTILADA" }), {
      target: { value: "3,5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Quitar ACEITE DIELECTRICO R-TEM FLUIDO" }));
    save();
    await waitFor(() => expect(mocks.accessories.replace).toHaveBeenCalled());
    expect(mocks.accessories.replace.mock.calls[0][1]).toEqual([
      expect.objectContaining({ itemId: 17537, quantity: 3.5, semiFinishedId: 2 }),
    ]);
  });

  it("no envía una cantidad vacía y muestra el error en su fila", async () => {
    renderPage(1002);
    await screen.findByText("AGUA DESTILADA");
    fireEvent.change(screen.getByRole("textbox", { name: "Cantidad de AGUA DESTILADA" }), {
      target: { value: "" },
    });
    save();
    expect(await screen.findByText("La cantidad debe ser mayor que 0")).toBeTruthy();
    expect(mocks.accessories.replace).not.toHaveBeenCalled();
  });

  it("lleva el 400 del servidor a la fila que señala", async () => {
    mocks.accessories.replace.mockRejectedValue({
      response: {
        status: 400,
        data: {
          message: "Hay accesorios con problemas",
          problems: [{ path: "accessories[1].semiFinishedId", message: "El semielaborado 2 no existe o está borrado" }],
        },
      },
    });
    renderPage(1002);
    await screen.findByText("AGUA DESTILADA");
    fireEvent.change(screen.getByRole("textbox", { name: "Cantidad de AGUA DESTILADA" }), {
      target: { value: "2" },
    });
    save();
    const message = await screen.findByText("El semielaborado 2 no existe o está borrado");
    expect(message.closest("tr")?.textContent).toContain("AGUA DESTILADA");
    expect(screen.getByText("No se guardó")).toBeTruthy();
    expect(screen.getByText(/Revisa las filas marcadas en rojo/)).toBeTruthy();
  });

  it("si agregar no se guarda, avisa y deja la lista para reintentar", async () => {
    mocks.accessories.searchErp.mockResolvedValue(ERP_ITEMS);
    mocks.accessories.replace.mockRejectedValueOnce({ response: { status: 500, data: { message: "Error" } } });
    renderPage();
    await screen.findByText(/no tiene accesorios sugeridos/);
    await searchFor("item");
    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar ITEM 01" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar y guardar" }));

    expect(await screen.findByText(/No se pudieron guardar los accesorios|Error/)).toBeTruthy();
    expect(within(suggested()).getByText("ITEM 01")).toBeTruthy();
    expect(screen.getByText("cambio sin guardar")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(mocks.accessories.replace).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText("cambio sin guardar")).toBeNull());
  });

  it("los cambios de cantidad muestran la barra con «Guardar cambios» y «Descartar»", async () => {
    renderPage(1002);
    await screen.findByText("AGUA DESTILADA");
    expect(screen.queryByText("cambio sin guardar")).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Cantidad de AGUA DESTILADA" }), {
      target: { value: "4" },
    });
    expect(screen.getByText("cambio sin guardar")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(
      (screen.getByRole("textbox", { name: "Cantidad de AGUA DESTILADA" }) as HTMLInputElement).value,
    ).toBe("1");
    expect(screen.queryByText("cambio sin guardar")).toBeNull();

    fireEvent.change(screen.getByRole("textbox", { name: "Cantidad de AGUA DESTILADA" }), {
      target: { value: "4" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(mocks.accessories.replace).toHaveBeenCalled());
    expect(mocks.accessories.replace.mock.calls[0][1][1]).toEqual(
      expect.objectContaining({ itemId: 17537, quantity: 4 }),
    );
  });

  it("guardar va deshabilitado sin cambios", async () => {
    renderPage(1002);
    await screen.findByText("AGUA DESTILADA");
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("un subtipo de otro tipo muestra el error", async () => {
    renderPage(3000);
    expect(await screen.findByText("No existe el subtipo 3000 en este tipo")).toBeTruthy();
  });
});
