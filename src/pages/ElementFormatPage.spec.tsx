/**
 * Referencia SAP de un tipo: versión activa, borrador con guardado automático,
 * activación con impacto o con la lista de problemas, historial.
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { loadDefaults } from "./typeSubtype.fixtures";
import {
  D1,
  D1_SEGMENTS,
  DESCRIPTION_IMPACT_OK,
  descriptionFormat,
  format,
  IMPACT_OK,
  loadSapReferenceDefaults,
  V1,
  V1_SEGMENTS,
} from "./elementFormat.fixtures";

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
const sap = vi.hoisted(() => ({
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
vi.mock("@services/elementFormatService", () => ({ elementFormatService: sap }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { ElementFormatPage } from "./ElementFormatPage";

const DRAFT = format(2, 2, "DRAFT");

const renderPage = (kind: "SAP_REFERENCE" | "DESCRIPTION" = "SAP_REFERENCE") => {
  const path = kind === "DESCRIPTION" ? "description" : "sap-reference";
  const location = memoryLocation({ path: `/types/1002/${path}` });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path={`/types/:id/${path}`}>
          <ElementFormatPage kind={kind} />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
};

const withDraft = () => sap.list.mockResolvedValue([DRAFT, V1]);
const draftTable = () => screen.findByRole("table", { name: "Segmentos del borrador" });

beforeEach(() => {
  loadDefaults(mocks);
  loadSapReferenceDefaults(sap);
  sap.updateDraft.mockImplementation(async (id: number, data: { segments: unknown[] }) =>
    format(id, 2, "DRAFT", data.segments as typeof V1_SEGMENTS, {
      updatedAt: "2026-12-09T21:30:00.000Z",
    }),
  );
});

describe("ElementFormatPage", () => {
  it("muestra la versión activa con un ejemplo real y el historial", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Referencia SAP · Transformador" })).toBeTruthy();
    const strip = await screen.findByRole("list", { name: "Segmentos de la versión activa" });
    await waitFor(() => expect(within(strip).getByText("CVFM")).toBeTruthy());
    expect(within(strip).getAllByText(/◆/)).toHaveLength(6);
    expect(screen.getByText(/Ejemplo con el elemento 3050/)).toBeTruthy();

    const history = screen.getByRole("region", { name: "Historial de versiones" });
    expect(within(history).getByText("v1")).toBeTruthy();
    expect(within(history).getByText("Activa")).toBeTruthy();
    expect(within(history).getByText("36")).toBeTruthy();
  });

  it("crea el borrador a partir de la versión activa", async () => {
    sap.createDraft.mockResolvedValue(DRAFT);
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Nuevo borrador" }));

    await waitFor(() => expect(sap.createDraft).toHaveBeenCalledWith(1002, "SAP_REFERENCE", undefined));
  });

  it("reordena un segmento y lo guarda solo, sin posiciones y con su updatedAt", async () => {
    withDraft();
    renderPage();
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Bajar segmento 1" }));

    await waitFor(() => expect(sap.updateDraft).toHaveBeenCalledTimes(1), { timeout: 2000 });
    const [id, data] = sap.updateDraft.mock.calls[0];
    expect(id).toBe(2);
    expect(data.updatedAt).toBe(DRAFT.updatedAt);
    expect(data.segments.map((s: { fieldKey: string }) => s.fieldKey).slice(0, 2)).toEqual([
      "power",
      "phases",
    ]);
    expect(data.segments[0]).not.toHaveProperty("position");
    expect(await screen.findByText("✓ Guardado")).toBeTruthy();
  });

  it("agrega un texto fijo al final", async () => {
    withDraft();
    renderPage();
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Agregar segmento" }));
    expect(screen.getByTestId("segment-row-10")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Quitar segmento 10" }));
    expect(screen.queryByTestId("segment-row-10")).toBeNull();
  });

  it("muestra la vista previa actual frente al borrador", async () => {
    withDraft();
    sap.preview.mockImplementation(async (id: number) =>
      id === 2
        ? {
            element: { id: 3050, normName: "NTCA", subTypeCode: "CVFM", current: "x", manual: false },
            active: { id: 1, version: 1, reference: "1-25-220-120-CVFM-CG-NTCA-CO-ST" },
            format: { reference: "1-25-220-120-CVFM-CG-NTCA-CO-ST-TR", segments: [], errors: [] },
          }
        : (await import("./elementFormat.fixtures")).previewOf(),
    );
    renderPage();

    expect((await screen.findByTestId("preview-draft")).textContent).toContain(
      "1-25-220-120-CVFM-CG-NTCA-CO-ST-TR",
    );
    expect(screen.getByTestId("preview-active").textContent).toBe("1-25-220-120-CVFM-CG-NTCA-CO-ST");
    expect(screen.getByText("cambia")).toBeTruthy();
  });

  it("si el borrador no se puede activar, lista los problemas y marca la fila", async () => {
    withDraft();
    sap.impact.mockResolvedValue({
      ...IMPACT_OK,
      problems: [
        "Falta el rol Potencia, necesario para el código de diseño",
        "Segmento 6: la clave «frequency» no existe en el campo de 28 subtipo(s): CV",
      ],
    });
    renderPage();
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Activar v2…" }));

    expect(await screen.findByText("No se puede activar la v2")).toBeTruthy();
    expect(screen.getByText(/Falta el rol Potencia/)).toBeTruthy();
    expect(screen.getByTestId("segment-row-6").className).toContain("bg-red-50");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sap.activate).not.toHaveBeenCalled();
  });

  it("activa después de mostrar el impacto", async () => {
    withDraft();
    sap.activate.mockResolvedValue({ ...DRAFT, status: "ACTIVE" });
    renderPage();
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Activar v2…" }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText(/Las referencias que ya existen/)).toBeTruthy();
    expect(within(dialog).getByText("Los 2 BOM se seguirán encontrando")).toBeTruthy();
    expect(within(dialog).getByText("Sin cambios en los roles")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Activar v2" }));

    await waitFor(() => expect(sap.activate).toHaveBeenCalledWith(2));
  });

  it("avisa de los BOM que se pierden y de los roles que se mueven", async () => {
    withDraft();
    sap.impact.mockResolvedValue({
      ...IMPACT_OK,
      boms: {
        total: 2,
        kept: 1,
        lost: [
          {
            code: "1-25-220-120",
            name: "Trafo 25",
            exampleElementId: 3051,
            exampleCurrent: "1-25-220-120-CV-CT-NTCA-CO-ST",
            exampleWithDraft: "CV-1-25-220-120-CT-NTCA-CO-ST",
          },
        ],
      },
      roleChanges: [
        {
          role: "SUFIJO_FINAL",
          label: "Código de subtipo",
          from: { position: 5, source: "SUBTYPE_CODE" },
          to: { position: 1, source: "SUBTYPE_CODE" },
        },
      ],
    });
    renderPage();
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Activar v2…" }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText(/«1-25-220-120»/).closest("li")?.textContent).toContain(
      "ya no se encontrará para elementos nuevos como el 3051",
    );
    expect(within(dialog).getByText(/Código de subtipo: posición 5 → posición 1/)).toBeTruthy();
    expect(within(dialog).getByText("No afecta los códigos ya emitidos.", { exact: false })).toBeTruthy();
  });

  it("descarta el borrador tras confirmar", async () => {
    withDraft();
    sap.discard.mockResolvedValue(undefined);
    renderPage();
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Descartar" }));

    await waitFor(() => expect(sap.discard).toHaveBeenCalledWith(2));
  });

  it("una versión retirada sirve de base para un borrador nuevo", async () => {
    sap.list.mockResolvedValue([format(3, 2, "ACTIVE"), format(1, 1, "RETIRED")]);
    sap.createDraft.mockResolvedValue(format(4, 3, "DRAFT"));
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Ver v1" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("list", { name: "Segmentos de la versión 1" })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Usar como base de un borrador" }));

    await waitFor(() => expect(sap.createDraft).toHaveBeenCalledWith(1002, "SAP_REFERENCE", 1));
  });

  it("un tipo sin estructura activa lo avisa y ofrece crear la primera", async () => {
    sap.list.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText(/no tiene una estructura activa/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Crear la primera versión" })).toBeTruthy();
  });
});

describe("ElementFormatPage: descripción", () => {
  const D_DRAFT = descriptionFormat(8, 2, "DRAFT");
  const withDescriptionDraft = () =>
    sap.list.mockImplementation(async (_typeId: number, kind: string) =>
      kind === "DESCRIPTION" ? [D_DRAFT, D1] : [V1],
    );

  beforeEach(() => {
    sap.updateDraft.mockImplementation(async (id: number, data: { segments: unknown[] }) =>
      descriptionFormat(id, 2, "DRAFT", data.segments as typeof D1_SEGMENTS, {
        updatedAt: "2026-12-09T21:30:00.000Z",
      }),
    );
    sap.impact.mockResolvedValue(DESCRIPTION_IMPACT_OK);
  });

  it("muestra la descripción activa con su unión, su largo y sin roles", async () => {
    renderPage("DESCRIPTION");

    expect(await screen.findByRole("heading", { name: "Descripción · Transformador" })).toBeTruthy();
    const strip = await screen.findByRole("list", { name: "Segmentos de la versión activa" });
    await waitFor(() => expect(within(strip).getByText("25KVA")).toBeTruthy());
    expect(within(strip).getByText("/")).toBeTruthy();
    expect(within(strip).queryByText(/◆/)).toBeNull();
    expect(screen.getByText("28/40")).toBeTruthy();
    expect(screen.queryByText(/código de diseño/)).toBeNull();
    expect(sap.list).toHaveBeenCalledWith(1002, "DESCRIPTION");
  });

  it("el editor tiene prefijo, sufijo, unión y el texto de estándar (el especial usa su letra), y guarda sin roles", async () => {
    withDescriptionDraft();
    renderPage("DESCRIPTION");
    const table = await draftTable();

    expect(within(table).queryByText("Rol")).toBeNull();
    expect(within(table).getByText("Unión")).toBeTruthy();
    expect(within(table).getByText("Sufijo")).toBeTruthy();
    expect((screen.getByLabelText("Texto estándar del segmento 7") as HTMLInputElement).value).toBe("ST");
    expect(screen.queryByLabelText("Texto especial del segmento 7")).toBeNull();
    expect(screen.getByTestId("special-letter-7").textContent).toBe("Letra del especial");
    expect((screen.getByLabelText("Sufijo del segmento 3") as HTMLInputElement).value).toBe("KVA");

    fireEvent.change(screen.getByLabelText("Sufijo del segmento 3"), { target: { value: "kVA" } });

    await waitFor(() => expect(sap.updateDraft).toHaveBeenCalledTimes(1), { timeout: 2000 });
    const [id, data] = sap.updateDraft.mock.calls[0];
    expect(id).toBe(8);
    expect(data.separator).toBe(" ");
    expect(data.segments[2]).toMatchObject({ fieldKey: "power", suffix: "kVA", role: null });
    expect(data.segments[4]).toMatchObject({ fieldKey: "secondaryVoltage", separatorBefore: "/" });
    expect(data.segments[0].separatorBefore).toBeNull();
    expect(data.segments[6]).not.toHaveProperty("specialText");
    expect(data.segments[6]).toMatchObject({
      source: "SPECIFICATION_KIND",
      standardText: "ST",
      prefix: null,
      suffix: null,
    });
  });

  it("si una descripción pasaría de 40, no deja activar y lo explica", async () => {
    withDescriptionDraft();
    sap.impact.mockResolvedValue({
      ...DESCRIPTION_IMPACT_OK,
      tooLong: { count: 36, maxLength: 40, longest: { elementId: 2022, length: 55 } },
      problems: ["36 elemento(s) pasarían de 40 caracteres (el más largo: 2022, 55)"],
    });
    renderPage("DESCRIPTION");
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Activar v2…" }));

    expect(await screen.findByText("No se puede activar la v2")).toBeTruthy();
    expect(screen.getByText(/36 elemento\(s\) pasarían de 40/)).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("activa mostrando el largo, sin BOM ni roles", async () => {
    withDescriptionDraft();
    sap.activate.mockResolvedValue({ ...D_DRAFT, status: "ACTIVE" });
    renderPage("DESCRIPTION");
    await draftTable();

    fireEvent.click(screen.getByRole("button", { name: "Activar v2…" }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText(/Activar la versión 2 de la descripción/)).toBeTruthy();
    expect(within(dialog).getByText(/Las descripciones que ya existen/)).toBeTruthy();
    expect(within(dialog).getByText(/caben en 40 caracteres \(el más largo: 34\)/)).toBeTruthy();
    expect(within(dialog).queryByText("Listados de materiales")).toBeNull();
    expect(within(dialog).queryByText("Código de diseño")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Activar v2" }));

    await waitFor(() => expect(sap.activate).toHaveBeenCalledWith(8));
  });

  it("crea el primer borrador de descripción con su clase", async () => {
    sap.createDraft.mockResolvedValue(D_DRAFT);
    renderPage("DESCRIPTION");

    fireEvent.click(await screen.findByRole("button", { name: "Nuevo borrador" }));

    await waitFor(() => expect(sap.createDraft).toHaveBeenCalledWith(1002, "DESCRIPTION", undefined));
  });
});
