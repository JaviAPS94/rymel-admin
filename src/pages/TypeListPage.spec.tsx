/**
 * Lista de tipos: búsqueda, paginación, entrar al detalle, crear, borrar y
 * restaurar.
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { conflict, loadDefaults, productType, REACTOR, TRAFO } from "./typeSubtype.fixtures";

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

vi.mock("@services/typeSubtypeService", () => ({ typeSubtypeService: mocks }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { TypeListPage } from "./TypeListPage";

const renderPage = () => {
  const location = memoryLocation({ path: "/types", record: true });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <TypeListPage />
      </Router>
    </QueryClientProvider>,
  );
  return location.history;
};

/** Código de cada fila (`TitleCell` lo pinta bajo el nombre). */
const rowsText = () =>
  within(screen.getByRole("region", { name: "Tipos" }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).queryAllByRole("cell")[0]?.textContent ?? "");

beforeEach(() => loadDefaults(mocks));

describe("TypeListPage", () => {
  it("lista los tipos activos con sus subtipos", async () => {
    renderPage();

    expect(await screen.findByText("Transformador")).toBeTruthy();
    expect(screen.getByText("Total: 2 tipos")).toBeTruthy();
    expect(screen.getByText("6 subtipos")).toBeTruthy();
    expect(screen.getByText("1 subtipo")).toBeTruthy();
  });

  it("con un solo tipo dice «1 tipo»", async () => {
    mocks.getTypes.mockResolvedValue([TRAFO]);
    renderPage();

    expect(await screen.findByText("Total: 1 tipo")).toBeTruthy();
  });

  it("al pulsar un tipo entra a su detalle", async () => {
    const history = renderPage();
    fireEvent.click(await screen.findByText("Reactor"));

    expect(history.at(-1)).toBe("/types/2000");
  });

  it("busca por nombre o código", async () => {
    renderPage();
    await screen.findByText("Transformador");

    fireEvent.change(screen.getByLabelText("Buscar tipo por nombre o código"), {
      target: { value: "trafo" },
    });

    expect(rowsText()).toEqual([expect.stringContaining("Transformador")]);
    expect(screen.getByText("1 de 2 tipos")).toBeTruthy();
  });

  it("pagina de 10 en 10 y al buscar vuelve a la página 1", async () => {
    mocks.getTypes.mockResolvedValue(
      Array.from({ length: 23 }, (_, i) => productType(i + 1, `Tipo ${i + 1}`, `T${i + 1}`, 0)),
    );
    renderPage();
    await screen.findByText("Tipo 1");

    expect(rowsText()).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(rowsText()).toHaveLength(3);

    // «tipo 1» da 11 (Tipo 1 y 10–19): sin volver a la página 1 se vería la 2.
    fireEvent.change(screen.getByLabelText("Buscar tipo por nombre o código"), {
      target: { value: "tipo 1" },
    });
    expect(rowsText()).toHaveLength(10);
  });

  it("no deja borrar un tipo con subtipos activos", async () => {
    renderPage();
    await screen.findByText("Transformador");

    expect(
      (screen.getByRole("button", { name: "Borrar Transformador" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("crea un tipo con el código sugerido de dos letras", async () => {
    mocks.createType.mockResolvedValue({});
    renderPage();
    await screen.findByText("Transformador");
    fireEvent.click(screen.getByRole("button", { name: "Nuevo tipo" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText(/^Nombre/), { target: { value: "Banco" } });
    expect((within(dialog).getByLabelText(/^Código/) as HTMLInputElement).value).toBe("BA");
    fireEvent.click(within(dialog).getByRole("button", { name: "Crear" }));

    await waitFor(() => expect(mocks.createType).toHaveBeenCalledWith({ name: "Banco", code: "BA" }));
  });

  it("avisa si el código ya es de otro tipo y muestra el 409 del back", async () => {
    mocks.createType.mockRejectedValue(conflict("El código BX ya es del tipo Otro"));
    renderPage();
    await screen.findByText("Transformador");
    fireEvent.click(screen.getByRole("button", { name: "Nuevo tipo" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/^Nombre/), { target: { value: "Banco" } });

    fireEvent.change(within(dialog).getByLabelText(/^Código/), { target: { value: "re" } });
    expect(within(dialog).getByText("RE ya es de «Reactor»")).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText(/^Código/), { target: { value: "BX" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Crear" }));
    expect(await within(dialog).findByText("El código BX ya es del tipo Otro")).toBeTruthy();
  });

  it("«Mostrar borrados» lista los borrados y permite restaurarlos", async () => {
    mocks.getTypes.mockResolvedValue([
      TRAFO,
      REACTOR,
      productType(3000, "Retirado", "RT", 0, "2026-12-01T00:00:00.000Z"),
    ]);
    mocks.restoreType.mockResolvedValue(undefined);
    renderPage();
    await screen.findByText("Transformador");
    expect(screen.queryByText("Retirado")).toBeNull();

    fireEvent.click(screen.getByLabelText("Mostrar borrados"));
    fireEvent.click(screen.getByRole("button", { name: "Restaurar Retirado" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Restaurar" }));

    await waitFor(() => expect(mocks.restoreType).toHaveBeenCalledWith(3000));
  });
});
